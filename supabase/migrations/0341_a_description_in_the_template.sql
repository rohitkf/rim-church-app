/*
 * A description in the template, so it is not written again every week.
 *
 * 0339 and 0340 let whoever plans a service write, for each person on a
 * session, what they should do in it. The Owner, the same day: "I hope
 * that we can add it in the template too so that we don't need to add it
 * everytime" (28 November 2026).
 *
 * So a template says, session by session, what whoever takes it should
 * do: "Worship: three songs, then hand over to the MC". Every service
 * made from that template carries it. Whoever is put on that session
 * reads it on their Dashboard, in the same box a description written for
 * them alone is read in.
 *
 * Nothing is copied. The description is looked up when it is read, by the
 * service's template and the session's name, so:
 *
 *   - changing it in the template changes it for every service still to
 *     come, at once, with nothing left behind saying the old thing;
 *   - a description written for one person in the running order is read
 *     by them instead of the template's;
 *   - a session renamed in one service is a different session and reads
 *     nothing from the template.
 *
 * It is for whoever takes the session or stands in for them. A translator
 * is doing something else and is not shown it.
 *
 * A service made by a repeat knows its template through its series. A
 * service made once, from a template, did not: it was handed the
 * template's sessions and nothing said where they came from. It keeps the
 * template's name on it from here on (`services.template_id`).
 *
 * The descriptions are in a table of their own and not a column on the
 * template's sessions. That table is read by everybody signed in (the
 * form that makes a service reads it), and these are read by whoever
 * builds templates, whoever plans the service, and the person the session
 * is given to.
 */

-- 1 -- a service made once from a template says which ---------------------------
alter table public.services
  add column if not exists template_id uuid references public.service_templates(id) on delete set null;
comment on column public.services.template_id is
  'The template a service made once was made from (0341). A service made by a repeat reads its series'' template instead; see service_template_of().';
create index if not exists services_template_id on public.services (template_id) where template_id is not null;

create or replace function public.service_template_of(p_service uuid)
returns uuid
language sql
stable
security definer
set search_path = public
as $function$
  select coalesce(v.template_id, r.template_id)
  from public.services v left join public.service_series r on r.id = v.series_id
  where v.id = p_service;
$function$;

-- 2 -- what a template says to do, session by session -----------------------------
create table if not exists public.service_template_descriptions (
  template_id uuid not null references public.service_templates(id) on delete cascade,
  /* The session's name, lower case and trimmed: a template's sessions are deleted and written again on every save, so their ids do not last. Its name does. */
  session_key text not null check (session_key = lower(btrim(session_key)) and session_key <> ''),
  note text not null check (char_length(note) between 1 and 2000 and note = btrim(note)),
  updated_at timestamptz not null default now(),
  primary key (template_id, session_key)
);
comment on table public.service_template_descriptions is
  'What whoever takes a session should do, said once in the template (0341). Read by whoever builds templates; reaches a person through my_sessions() and a planner through service_template_descriptions_for(). Written through save_service_template_described().';

alter table public.service_template_descriptions enable row level security;
revoke all on public.service_template_descriptions from anon, authenticated;
grant select on public.service_template_descriptions to authenticated;

drop policy if exists "Whoever builds templates" on public.service_template_descriptions;
create policy "Whoever builds templates" on public.service_template_descriptions
  for select to authenticated
  using (public.may((select auth.uid()), 'svc.templates'));

drop trigger if exists service_template_descriptions_live on public.service_template_descriptions;
create trigger service_template_descriptions_live
  after insert or update or delete on public.service_template_descriptions
  for each statement execute function public.live_table_changed();

-- 3 -- a description as it is kept ------------------------------------------------
-- Its lines kept, each one tidied: no spaces trailing, no run of blank lines, nothing either end, no longer than the most.
-- The same tidying session_person_note_set() does, and lib/sessionPersonNotes.ts on the phone.
create or replace function public.description_tidied(p text)
returns text
language sql
immutable
set search_path = ''
as $function$
  select nullif(btrim(left(btrim(
    regexp_replace(regexp_replace(regexp_replace(
      replace(replace(coalesce(p, ''), E'\r\n', E'\n'), E'\r', E'\n'),
      '[ \t]+', ' ', 'g'), ' ?\n ?', E'\n', 'g'), '\n{3,}', E'\n\n', 'g'),
    E' \n'), 2000), E' \n'), '');
$function$;

-- 4 -- saving a template with its descriptions ------------------------------------
-- save_service_template() does what it did, unchanged: who may, the template, its sessions, the services a repeat made.
-- This goes round it and keeps "description" from each session it was handed, in the same transaction.
create or replace function public.save_service_template_described(
  p_id uuid, p_name text, p_start time without time zone, p_sessions jsonb, p_upcoming text default 'keep')
returns jsonb
language plpgsql
security definer
set search_path = public
as $function$
declare
  uid uuid := auth.uid();
  answer jsonb;
  tpl uuid;
  fresh jsonb;
  gone text[];
  writer text;
  told int := 0;
begin
  answer := public.save_service_template(p_id, p_name, p_start, p_sessions, p_upcoming);
  tpl := (answer ->> 'id')::uuid;

  -- What is new to read: a description where there was none, or one that says something else.
  with wanted as (
    select distinct on (w.key) w.key, w.note
    from (
      select lower(btrim(e ->> 'session_name')) as key, public.description_tidied(e ->> 'description') as note, o
      from jsonb_array_elements(p_sessions) with ordinality as x(e, o)
    ) w
    where w.key <> '' and w.note is not null
    order by w.key, w.o
  )
  select
    (select coalesce(jsonb_agg(jsonb_build_object('key', w.key, 'is_new', d.note is null)), '[]'::jsonb)
     from wanted w left join public.service_template_descriptions d on d.template_id = tpl and d.session_key = w.key
     where d.note is distinct from w.note),
    (select coalesce(array_agg(d.session_key), '{}')
     from public.service_template_descriptions d
     where d.template_id = tpl and not exists (select 1 from wanted w where w.key = d.session_key))
  into fresh, gone;

  delete from public.service_template_descriptions d where d.template_id = tpl and d.session_key = any (gone);

  insert into public.service_template_descriptions (template_id, session_key, note)
  select distinct on (w.key) tpl, w.key, w.note
  from (
    select lower(btrim(e ->> 'session_name')) as key, public.description_tidied(e ->> 'description') as note, o
    from jsonb_array_elements(p_sessions) with ordinality as x(e, o)
  ) w
  where w.key <> '' and w.note is not null
  order by w.key, w.o
  on conflict (template_id, session_key) do update
    set note = excluded.note, updated_at = now()
    where public.service_template_descriptions.note is distinct from excluded.note;

  -- Whoever is already on such a session is told there is something to read: once each, for the one soonest,
  -- never what it says, not whoever is saving it, and not somebody who has a description of their own.
  if jsonb_array_length(fresh) > 0 then
    select nullif(btrim(coalesce(p.first_name, '')), '') into writer from public.profiles p where p.id = uid;
    with hit as (
      select a.user_id, s.id as session_id, s.session_name, f.is_new,
             row_number() over (partition by a.user_id order by s.start_time, s.order_index, a.id) as k
      from jsonb_to_recordset(fresh) as f(key text, is_new boolean)
      join public.service_sessions s on lower(btrim(s.session_name)) = f.key
      join public.services v on v.id = s.service_id
      left join public.service_series r on r.id = v.series_id
      join public.service_session_assignees a on a.session_id = s.id
      where coalesce(v.template_id, r.template_id) = tpl
        and v.date >= public.church_today()
        and s.skipped_at is null
        and not public.service_has_finished(v.id)
        and s.start_time + make_interval(mins => coalesce(s.duration_minutes, 0) + coalesce(s.added_minutes, 0)) > now()
        and a.user_id is not null and a.user_id is distinct from uid
        and not a.is_translator
        and not exists (select 1 from public.session_person_notes n where n.assignee_id = a.id)
    )
    insert into public.notifications (user_id, type, reference_id, body)
    select h.user_id, 'session_description', h.session_id,
      coalesce(writer, 'Somebody') || case when h.is_new then ' wrote what to do in ' else ' changed what to do in ' end
        || btrim(h.session_name) || ' (' || public.session_when_words(h.session_id) || '). It is on your Dashboard.'
    from hit h
    where h.k = 1
      and not exists (
        select 1 from public.notifications n
        where n.user_id = h.user_id and n.type = 'session_description' and n.reference_id = h.session_id
          and n.created_at > now() - interval '30 minutes'
      );
    get diagnostics told = row_count;
  end if;

  -- Taken out of the template: the unread word about it would point at nothing, unless they have one of their own.
  if cardinality(gone) > 0 then
    delete from public.notifications n
    using public.service_sessions s, public.services v
    where n.type = 'session_description' and n.read_boolean = false and n.reference_id = s.id
      and v.id = s.service_id
      and public.service_template_of(v.id) = tpl
      and lower(btrim(s.session_name)) = any (gone)
      and not exists (
        select 1 from public.session_person_notes pn
        join public.service_session_assignees a on a.id = pn.assignee_id
        where a.session_id = s.id and a.user_id = n.user_id
      );
  end if;

  return answer || jsonb_build_object('told', told);
end;
$function$;

-- 5 -- your sessions: your own description, or the template's -----------------------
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
      -- Written for them, or else what the template says whoever takes it should do.
      'my_note', coalesce(n.note, d.note),
      'my_note_from', case when n.note is not null then 'person' when d.note is not null then 'template' end,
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
  left join public.service_series r on r.id = v.series_id
  left join public.session_person_notes n on n.assignee_id = a.id
  left join public.service_template_descriptions d
    on d.template_id = coalesce(v.template_id, r.template_id)
   and d.session_key = lower(btrim(s.session_name))
   and not a.is_translator
  where a.user_id = auth.uid()
    and auth.uid() is not null
    and v.date >= public.church_today()
    and s.skipped_at is null
    and not public.service_has_finished(v.id)
    -- Until the session itself is over.
    and s.start_time + make_interval(mins => coalesce(s.duration_minutes, 0) + coalesce(s.added_minutes, 0)) > now();
$function$;

-- 6 -- the running order: what the template says for each session of one service ------
-- For whoever plans that service or builds templates, and whoever may put a stand-in on (they write for one).
-- {"<session id>": "what to do"}; nothing for anybody else.
create or replace function public.service_template_descriptions_for(p_service uuid)
returns jsonb
language sql
stable
security definer
set search_path = public
as $function$
  select case
    when auth.uid() is not null and (
      public.may(auth.uid(), 'svc.sessions', null::uuid, p_service)
      or public.may(auth.uid(), 'svc.templates')
      or public.planner_control('substitute')
    ) then coalesce((
      select jsonb_object_agg(s.id, d.note)
      from public.service_sessions s
      join public.service_template_descriptions d
        on d.template_id = public.service_template_of(p_service)
       and d.session_key = lower(btrim(s.session_name))
      where s.service_id = p_service
    ), '{}'::jsonb)
    else '{}'::jsonb
  end;
$function$;

-- 7 -- who may call what ------------------------------------------------------------
revoke all on function public.service_template_of(uuid) from public, anon, authenticated;
revoke all on function public.description_tidied(text) from public, anon, authenticated;
revoke all on function public.save_service_template_described(uuid, text, time without time zone, jsonb, text) from public, anon;
grant execute on function public.save_service_template_described(uuid, text, time without time zone, jsonb, text) to authenticated;
revoke all on function public.service_template_descriptions_for(uuid) from public, anon;
grant execute on function public.service_template_descriptions_for(uuid) to authenticated;
revoke all on function public.my_sessions() from public, anon;
grant execute on function public.my_sessions() to authenticated;
comment on function public.save_service_template_described(uuid, text, time without time zone, jsonb, text) is
  'save_service_template(), and what each session says to do ("description" on each one handed in). Tells whoever is already on such a session that there is something to read (0341).';
comment on function public.service_template_descriptions_for(uuid) is
  'What the template says to do in each session of one service, by session id. For whoever plans it (0341).';
comment on function public.my_sessions() is
  'The sessions the caller is on in services still to come: when, with whom, the session''s note, and what to do — written for them, or else said in the template (0339, 0341).';

notify pgrst, 'reload schema';
select public.migration_done(341, '0341_a_description_in_the_template', '2bc1270403e21aa7bd4a5e1a772437279e693ee7b1759e8c34c61dcd5e9f0534');
