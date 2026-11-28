/*
 * Your sessions, and a note for the person taking one.
 *
 * Somebody put on a session of a service found out by opening the running
 * order and reading down it for their name. The Owner asked for it to be
 * on their Dashboard, "so that they are alerted and they know that they
 * should be the one leading for that session", and for an optional note
 * "which only that person can see and which describes what they should be
 * doing in that session" (28 November 2026).
 *
 * Two things, then.
 *
 * my_sessions() answers the person asking with the sessions they are on
 * in services still to come or under way: taking it, standing in, or
 * translating; when it starts and how long it runs; who else is on it;
 * the session's own note (0316); and the note written for them. Theirs
 * and nobody else's, whatever the Service Planner page is open to: a
 * person is told what they have been put down for.
 *
 * session_person_notes is that note: one a person a session, hung on the
 * row that puts them on it (service_session_assignees), so it goes when
 * they are taken off and with the service when that is deleted. It
 * cannot be a column there: everybody signed in reads that table. Its own
 * read rule is the person it is for, and whoever could have written it.
 * Writing it is for whoever may put that person on the session: the
 * planner (svc.sessions), or the holder of the substitute's or the
 * translator's button for a row of that kind (0184, 0318).
 *
 * Only an account can be shown a note, so a guest's row takes none.
 */

-- 1 -- the note ---------------------------------------------------------------
create table if not exists public.session_person_notes (
  /* The row that puts them on the session: off the session, the note goes. */
  assignee_id uuid primary key references public.service_session_assignees(id) on delete cascade,
  /* Who it is for. Said here as well as there, so the read rule is one comparison and it is in their copy of their data. */
  for_user uuid not null references public.profiles(id) on delete cascade,
  note text not null check (char_length(note) between 1 and 500 and note = btrim(note)),
  written_by uuid references public.profiles(id) on delete set null,
  updated_at timestamptz not null default now()
);
comment on table public.session_person_notes is
  'A note for one person about a session they are on (0339): read by them and by whoever may put them on it. Written through session_person_note_set().';

create index if not exists session_person_notes_for_user on public.session_person_notes (for_user);
create index if not exists session_person_notes_written_by on public.session_person_notes (written_by);

-- Whether the caller may put somebody on this row's session, as this kind of row: the planner, or the holder of that row's button.
create or replace function public.may_write_session_person(p_assignee uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $function$
  select auth.uid() is not null and exists (
    select 1 from public.service_session_assignees a
    where a.id = p_assignee
      and (
        public.may(auth.uid(), 'svc.sessions', null::uuid, public.session_service(a.session_id))
        or (a.is_substitute and public.planner_control('substitute'))
        or (a.is_translator and public.planner_control('translator'))
      )
  );
$function$;

alter table public.session_person_notes enable row level security;
revoke all on public.session_person_notes from anon, authenticated;
grant select on public.session_person_notes to authenticated;

drop policy if exists "The person it is for, and whoever could write it" on public.session_person_notes;
create policy "The person it is for, and whoever could write it" on public.session_person_notes
  for select to authenticated
  using (for_user = (select auth.uid()) or public.may_write_session_person(assignee_id));

drop trigger if exists session_person_notes_live on public.session_person_notes;
create trigger session_person_notes_live
  after insert or update or delete on public.session_person_notes
  for each statement execute function public.live_table_changed();

-- 2 -- writing it -------------------------------------------------------------
create or replace function public.session_person_note_set(p_assignee uuid, p_note text)
returns text
language plpgsql
security definer
set search_path = public
as $function$
declare
  uid uuid := auth.uid();
  a public.service_session_assignees%rowtype;
  svc uuid;
  tidy text;
begin
  if uid is null then
    raise exception 'Sign in first.' using errcode = '42501';
  end if;
  select * into a from public.service_session_assignees where id = p_assignee;
  if not found then
    raise exception 'That person is not on that session any more.' using errcode = 'P0002';
  end if;
  if not public.may_write_session_person(p_assignee) then
    raise exception 'Writing a note for somebody on a session is for whoever plans the service.' using errcode = '42501';
  end if;
  if a.user_id is null then
    raise exception 'They have no account yet, so there is nowhere to show them a note.';
  end if;
  svc := public.session_service(a.session_id);
  if public.service_has_finished(svc) then
    raise exception 'That service is over.';
  end if;

  -- One run of text, as a session's own note is kept (0316).
  tidy := nullif(btrim(left(btrim(regexp_replace(coalesce(p_note, ''), '\s+', ' ', 'g')), 500)), '');
  if tidy is null then
    delete from public.session_person_notes where assignee_id = p_assignee;
    return null;
  end if;

  insert into public.session_person_notes (assignee_id, for_user, note, written_by, updated_at)
  values (p_assignee, a.user_id, tidy, uid, now())
  on conflict (assignee_id) do update
    set note = excluded.note, for_user = excluded.for_user, written_by = excluded.written_by, updated_at = excluded.updated_at;
  return tidy;
end;
$function$;

-- 3 -- what somebody is down for ---------------------------------------------
create or replace function public.my_sessions()
returns jsonb
language sql
stable
security definer
set search_path = public
as $function$
  select coalesce(jsonb_agg(jsonb_build_object(
      'assignee_id', a.id,
      'part', case when a.is_substitute then 'substitute' when a.is_translator then 'translator' else 'lead' end,
      'session_id', s.id,
      'session_name', s.session_name,
      'starts_at', s.start_time,
      'minutes', coalesce(s.duration_minutes, 0) + coalesce(s.added_minutes, 0),
      'note', nullif(btrim(coalesce(s.note, '')), ''),
      'my_note', n.note,
      'service', jsonb_build_object('id', v.id, 'date', v.date, 'service_type', v.service_type),
      'with', (
        select coalesce(jsonb_agg(jsonb_build_object(
            'name', coalesce(nullif(btrim(coalesce(p.first_name, '') || ' ' || coalesce(p.last_name, '')), ''), g.name, 'Somebody'),
            'part', case when o.is_substitute then 'substitute' when o.is_translator then 'translator' else 'lead' end
          ) order by o.is_substitute, o.is_translator, o.order_index, o.created_at), '[]'::jsonb)
        from public.service_session_assignees o
        left join public.profiles p on p.id = o.user_id
        left join public.guests g on g.id = o.guest_id
        where o.session_id = s.id and o.id <> a.id
      )
    ) order by s.start_time, s.order_index), '[]'::jsonb)
  from public.service_session_assignees a
  join public.service_sessions s on s.id = a.session_id
  join public.services v on v.id = s.service_id
  left join public.session_person_notes n on n.assignee_id = a.id
  where a.user_id = auth.uid()
    and auth.uid() is not null
    and v.date >= public.church_today()
    and s.skipped_at is null
    and not public.service_has_finished(v.id)
    -- Until the session itself is over.
    and s.start_time + make_interval(mins => coalesce(s.duration_minutes, 0) + coalesce(s.added_minutes, 0)) > now();
$function$;

-- 4 -- who may call what -------------------------------------------------------
revoke all on function public.may_write_session_person(uuid) from public, anon;
grant execute on function public.may_write_session_person(uuid) to authenticated;
revoke all on function public.session_person_note_set(uuid, text) from public, anon;
grant execute on function public.session_person_note_set(uuid, text) to authenticated;
revoke all on function public.my_sessions() from public, anon;
grant execute on function public.my_sessions() to authenticated;
comment on function public.my_sessions() is
  'The sessions the caller is on in services still to come: when, with whom, the session''s note and the note written for them (0339).';
comment on function public.session_person_note_set(uuid, text) is
  'Writes, changes or (with nothing) takes off the note for one person on a session. For whoever may put them on it (0339).';

notify pgrst, 'reload schema';
select public.migration_done(339, '0339_your_sessions_and_a_note_for_you', 'a2d586f3f0391c4ad7402a88e8e747bfc810bfc2c9adfd01eacb21ef366082d7');
