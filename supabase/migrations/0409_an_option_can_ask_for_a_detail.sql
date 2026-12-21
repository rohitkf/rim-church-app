/*
 * 0409 -- an option can ask for a detail
 *
 * The Owner, 21 December 2026: "if they want to add something extra,
 * regardless of whatever option they choose, they can add a response in the
 * text box that appears under each option ... Imagine if I want to ask if the
 * people are available on certain days and if a text box opens, I can see
 * their free text as to what time they can be available." Asked whether the
 * detail should be free text or controlled, the Owner took the suggestion:
 * the options stay controlled, so they still count; the detail is a short
 * free note tied to the option, because "after church" and "2 to 5 but I need
 * a lift" are what people actually answer.
 *
 * So an option can be marked as asking for a detail (asks_note), with the
 * asker's own prompt for it (note_prompt). Whoever picks that option may add a
 * note of up to 200 characters, change it, or clear it, while the poll is
 * open (poll_option_note_set). It is optional: the pick counts without it.
 * Taking the pick back takes the note with it.
 *
 * **Who reads the notes** is the poll's answers_seen_by, the same choice a
 * written poll has (0407): 'asker' -- whoever asked, and whoever may see an
 * anonymous poll's voters; or 'everyone' it is for. **Whose a note is**
 * follows Anonymous / Named through may_see_poll_voters(), as a vote does.
 * That is why notes are a table of their own and not a column on the vote: a
 * named poll shows everybody who picked what, and a note written for the
 * asker must not ride along with that row.
 */

-- 1 -- the option that asks ---------------------------------------------------------------------
alter table public.team_poll_options
  add column if not exists asks_note boolean not null default false,
  add column if not exists note_prompt text;
alter table public.team_poll_options drop constraint if exists team_poll_options_note_prompt_check;
alter table public.team_poll_options add constraint team_poll_options_note_prompt_check
  check (note_prompt is null or (note_prompt = btrim(note_prompt) and char_length(note_prompt) between 1 and 120));
comment on column public.team_poll_options.asks_note is
  'Whoever picks this option is offered a box for a short note (0409).';
comment on column public.team_poll_options.note_prompt is
  'What that box asks, in the asker''s words: "What time are you free?" (0409). None: a plain "Add a note".';

-- 2 -- the notes --------------------------------------------------------------------------------
create table if not exists public.team_poll_option_notes (
  option_id uuid not null references public.team_poll_options(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  poll_id uuid not null references public.team_polls(id) on delete cascade,
  note text not null check (note = btrim(note) and char_length(note) between 1 and 200),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (option_id, user_id)
);
comment on table public.team_poll_option_notes is
  'A short note somebody added to an option they picked (0409). Written through poll_option_note_set; each person reads their own here, and the rest through poll_option_notes(), which keeps the poll''s rules on who reads them and whose they are.';
create index if not exists team_poll_option_notes_poll on public.team_poll_option_notes (poll_id);
create index if not exists team_poll_option_notes_user on public.team_poll_option_notes (user_id);

alter table public.team_poll_option_notes enable row level security;
drop policy if exists team_poll_option_notes_own on public.team_poll_option_notes;
create policy team_poll_option_notes_own on public.team_poll_option_notes for select to authenticated
  using (user_id = (select auth.uid()));
drop trigger if exists team_poll_option_notes_live on public.team_poll_option_notes;
create trigger team_poll_option_notes_live after insert or update or delete on public.team_poll_option_notes
  for each statement execute function public.live_table_changed();

-- A pick taken back takes its note with it: by hand, or when a pick-one poll moves the pick.
create or replace function public.poll_vote_gone_takes_its_note()
returns trigger
language plpgsql
security definer
set search_path = public
as $function$
begin
  delete from public.team_poll_option_notes n where n.option_id = old.option_id and n.user_id = old.user_id;
  return old;
end;
$function$;
revoke all on function public.poll_vote_gone_takes_its_note() from public, anon, authenticated;
drop trigger if exists team_poll_votes_note_goes on public.team_poll_votes;
create trigger team_poll_votes_note_goes after delete on public.team_poll_votes
  for each row execute function public.poll_vote_gone_takes_its_note();

-- 3 -- who reads what people wrote: a written poll's answers, or a choice poll's notes -----------
-- poll_answers_readable() (0407) without its "written polls only": the same people.
create or replace function public.poll_words_readable(p_poll uuid, p_uid uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $function$
  select exists (
    select 1 from public.team_polls p
    where p.id = p_poll
      and public.may_see_poll(p_poll)
      and (
        p.created_by = p_uid
        or p.answers_seen_by = 'everyone'
        or public.is_super_admin(p_uid)
        or (
          (select s.poll_voters_seen_by from public.app_settings s limit 1) in ('admins', 'leads')
          and public.is_admin(p_uid)
        )
        or (
          (select s.poll_voters_seen_by from public.app_settings s limit 1) = 'leads'
          and p.department_id is not null
          and public.is_dept_head_or_assisting(p_uid, p.department_id)
        )
      )
  );
$function$;
revoke all on function public.poll_words_readable(uuid, uuid) from public, anon, authenticated;

-- {"<poll id>": {"mine": {"<option id>": "after 2pm"},
--                "notes": [{"option_id", "note", "name" | null, "mine"}] | null}}
-- notes is null for somebody who may not read them; name is null where they may not see whose.
-- Only polls that have something to say: an option that asks, or a note.
create or replace function public.poll_option_notes(p_polls uuid[])
returns jsonb
language sql
stable
security definer
set search_path = public
as $function$
  select coalesce(jsonb_object_agg(p.id, jsonb_build_object(
      'mine', coalesce((
          select jsonb_object_agg(n.option_id, n.note)
          from public.team_poll_option_notes n
          where n.poll_id = p.id and n.user_id = auth.uid()
        ), '{}'::jsonb),
      'notes', case when public.poll_words_readable(p.id, auth.uid()) then coalesce((
          select jsonb_agg(jsonb_build_object(
              'option_id', n.option_id,
              'note', n.note,
              'name', case when public.may_see_poll_voters(p.id) or n.user_id = auth.uid()
                        then coalesce(nullif(btrim(coalesce(pr.first_name, '') || ' ' || coalesce(pr.last_name, '')), ''), 'Somebody')
                      end,
              'mine', n.user_id = auth.uid()
            ) order by n.created_at, n.user_id)
          from public.team_poll_option_notes n
          join public.profiles pr on pr.id = n.user_id
          where n.poll_id = p.id
        ), '[]'::jsonb) end
    )), '{}'::jsonb)
  from public.team_polls p
  where p.id = any (p_polls)
    and auth.uid() is not null
    and public.may_see_poll(p.id)
    and (
      exists (select 1 from public.team_poll_options o where o.poll_id = p.id and o.asks_note)
      or exists (select 1 from public.team_poll_option_notes n where n.poll_id = p.id)
    );
$function$;
revoke all on function public.poll_option_notes(uuid[]) from public, anon;
grant execute on function public.poll_option_notes(uuid[]) to authenticated;

-- 4 -- adding a note ----------------------------------------------------------------------------
-- The words, or nothing to clear it. For an option that asks, that the person has picked, while the poll is open.
create or replace function public.poll_option_note_set(p_option uuid, p_note text)
returns void
language plpgsql
security definer
set search_path = public
as $function$
declare
  uid uuid := auth.uid();
  words text := btrim(coalesce(p_note, ''));
  opt record;
begin
  select o.id, o.poll_id, o.asks_note into opt from public.team_poll_options o where o.id = p_option;
  if not found or uid is null or not public.may_see_poll(opt.poll_id) then
    raise exception 'This poll is not one of yours.' using errcode = '42501';
  end if;
  if not public.poll_is_open(opt.poll_id) then
    raise exception 'The deadline has passed; answers are final.' using errcode = '42501';
  end if;
  if words = '' then
    delete from public.team_poll_option_notes where option_id = p_option and user_id = uid;
    return;
  end if;
  if not opt.asks_note then
    raise exception 'This option does not ask for a note.' using errcode = '22023';
  end if;
  if not exists (select 1 from public.team_poll_votes v where v.option_id = p_option and v.user_id = uid) then
    raise exception 'Pick the option first, then add your note.' using errcode = '22023';
  end if;
  if char_length(words) > 200 then
    raise exception 'Keep a note to 200 characters.' using errcode = '22023';
  end if;
  insert into public.team_poll_option_notes (option_id, user_id, poll_id, note)
  values (p_option, uid, opt.poll_id, words)
  on conflict (option_id, user_id) do update
    set note = excluded.note, updated_at = now()
    where public.team_poll_option_notes.note is distinct from excluded.note;
end;
$function$;
revoke all on function public.poll_option_note_set(uuid, text) from public, anon;
grant execute on function public.poll_option_note_set(uuid, text) to authenticated;

notify pgrst, 'reload schema';
select public.migration_done(409, '0409_an_option_can_ask_for_a_detail', 'e73e60982407f70641d4f6bd81e822e9c0a7322e8f086c1ba05b45e9ebeaedac');
