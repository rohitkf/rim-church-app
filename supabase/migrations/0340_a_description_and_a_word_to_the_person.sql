/*
 * What the person on a session is told: a description, and a notification.
 *
 * 0339 put somebody's sessions on their Dashboard with a one-line note
 * for them. The Owner's answer the same day: "What I meant was like a
 * description kinda thing", and "I hope they get a notification as well"
 * (28 November 2026).
 *
 * A description. What somebody should do in a session is several lines,
 * not one: the songs, the order, who to hand over to. So what is written
 * for a person keeps its line breaks and runs to 2,000 characters where
 * it stopped at one run of 500. It is the same thing in the same place,
 * read by the same people; only its shape is new, and the table and its
 * column keep their names.
 *
 * A notification, twice.
 *
 *   - Put on a session (taking it, standing in or translating), somebody
 *     with an account is told once: which session, which service, the day
 *     and the time. Not for a service that is over or a session that was
 *     skipped, not when they put themselves on, and not a second time
 *     inside half an hour, so a name moved from one list to another while
 *     the plan is being written is one message and not three. Taken off
 *     again, the unread message goes with them.
 *
 *   - Given a description, or a changed one, they are told there is
 *     something for them to read. What it says is not in the message: it
 *     is theirs alone, and a phone shows a notification on its lock
 *     screen.
 *
 * Both land on the Dashboard, where the session and the description are.
 */

-- 1 -- room for a description ---------------------------------------------------
alter table public.session_person_notes drop constraint if exists session_person_notes_note_check;
alter table public.session_person_notes
  add constraint session_person_notes_note_check check (char_length(note) between 1 and 2000 and note = btrim(note));
comment on table public.session_person_notes is
  'What one person should do in a session they are on (0339; a description since 0340): read by them and by whoever may put them on it. Written through session_person_note_set().';

-- 2 -- the day and time, as a message says them ---------------------------------
create or replace function public.session_when_words(p_session uuid)
returns text
language sql
stable
security definer
set search_path = public
as $function$
  select v.service_type || ' on ' || public.call_time_day(v.date) || ', '
      || to_char(s.start_time at time zone public.church_timezone(), 'HH24:MI')
  from public.service_sessions s join public.services v on v.id = s.service_id
  where s.id = p_session;
$function$;

-- 3 -- writing it, and saying so ------------------------------------------------
create or replace function public.session_person_note_set(p_assignee uuid, p_note text)
returns text
language plpgsql
security definer
set search_path = public
as $function$
declare
  uid uuid := auth.uid();
  a public.service_session_assignees%rowtype;
  s public.service_sessions%rowtype;
  before text;
  tidy text;
  writer text;
begin
  if uid is null then
    raise exception 'Sign in first.' using errcode = '42501';
  end if;
  select * into a from public.service_session_assignees where id = p_assignee;
  if not found then
    raise exception 'That person is not on that session any more.' using errcode = 'P0002';
  end if;
  if not public.may_write_session_person(p_assignee) then
    raise exception 'Writing a description for somebody on a session is for whoever plans the service.' using errcode = '42501';
  end if;
  if a.user_id is null then
    raise exception 'They have no account yet, so there is nowhere to show them a description.';
  end if;
  select * into s from public.service_sessions where id = a.session_id;
  if public.service_has_finished(s.service_id) then
    raise exception 'That service is over.';
  end if;

  -- Its lines kept, each one tidied: no spaces trailing, no run of blank lines, nothing either end.
  tidy := replace(replace(coalesce(p_note, ''), E'\r\n', E'\n'), E'\r', E'\n');
  tidy := regexp_replace(tidy, '[ \t]+', ' ', 'g');
  tidy := regexp_replace(tidy, ' ?\n ?', E'\n', 'g');
  tidy := regexp_replace(tidy, '\n{3,}', E'\n\n', 'g');
  tidy := nullif(btrim(left(btrim(tidy, E' \n'), 2000), E' \n'), '');

  select note into before from public.session_person_notes where assignee_id = p_assignee;

  if tidy is null then
    delete from public.session_person_notes where assignee_id = p_assignee;
    -- Nothing left to read: the unread word about it goes too.
    delete from public.notifications n
    where n.user_id = a.user_id and n.type = 'session_description' and n.reference_id = a.session_id and n.read_boolean = false;
    return null;
  end if;

  insert into public.session_person_notes (assignee_id, for_user, note, written_by, updated_at)
  values (p_assignee, a.user_id, tidy, uid, now())
  on conflict (assignee_id) do update
    set note = excluded.note, for_user = excluded.for_user, written_by = excluded.written_by, updated_at = excluded.updated_at;

  -- Told when there is something new to read: not what it says, and not for each keystroke's worth of change.
  if a.user_id <> uid and before is distinct from tidy
     and not exists (
       select 1 from public.notifications n
       where n.user_id = a.user_id and n.type = 'session_description' and n.reference_id = a.session_id
         and n.created_at > now() - interval '30 minutes'
     ) then
    select nullif(btrim(coalesce(p.first_name, '')), '') into writer from public.profiles p where p.id = uid;
    insert into public.notifications (user_id, type, reference_id, body)
    values (a.user_id, 'session_description', a.session_id,
      coalesce(writer, 'Somebody') || case when before is null then ' wrote what to do in ' else ' changed what to do in ' end
        || s.session_name || ' (' || public.session_when_words(s.id) || '). It is on your Dashboard.');
  end if;
  return tidy;
end;
$function$;

-- 4 -- put on a session: told once ----------------------------------------------
create or replace function public.session_assignee_is_told()
returns trigger
language plpgsql
security definer
set search_path = public
as $function$
declare
  s public.service_sessions%rowtype;
  v public.services%rowtype;
begin
  if tg_op = 'DELETE' then
    -- Off the session: a message nobody has read yet would now be wrong.
    if old.user_id is not null then
      delete from public.notifications n
      where n.user_id = old.user_id and n.reference_id = old.session_id and n.read_boolean = false
        and n.type in ('session_assigned', 'session_description')
        -- Unless they are still on it another way (moved from one list to another).
        and not exists (
          select 1 from public.service_session_assignees o
          where o.session_id = old.session_id and o.user_id = old.user_id and o.id <> old.id
        );
    end if;
    return null;
  end if;

  -- Only an account can be told, and nobody needs telling what they did themselves.
  if new.user_id is null or new.user_id is not distinct from auth.uid() then
    return null;
  end if;
  select * into s from public.service_sessions where id = new.session_id;
  if not found or s.skipped_at is not null then
    return null;
  end if;
  select * into v from public.services where id = s.service_id;
  if not found or v.date < public.church_today() or public.service_has_finished(v.id) then
    return null;
  end if;
  -- Once: a name moved between lists while the plan is written is one message.
  if exists (
    select 1 from public.notifications n
    where n.user_id = new.user_id and n.type = 'session_assigned' and n.reference_id = new.session_id
      and n.created_at > now() - interval '30 minutes'
  ) then
    return null;
  end if;

  insert into public.notifications (user_id, type, reference_id, body)
  values (new.user_id, 'session_assigned', new.session_id,
    case
      when new.is_substitute then 'You are standing in for '
      when new.is_translator then 'You are translating '
      else 'You are leading '
    end || s.session_name || ' at ' || public.session_when_words(s.id) || '.');
  return null;
end;
$function$;

drop trigger if exists session_assignee_told on public.service_session_assignees;
create trigger session_assignee_told
  after insert or delete on public.service_session_assignees
  for each row execute function public.session_assignee_is_told();

-- 5 -- who may call what ----------------------------------------------------------
revoke all on function public.session_when_words(uuid) from public, anon, authenticated;
revoke all on function public.session_assignee_is_told() from public, anon, authenticated;
revoke all on function public.session_person_note_set(uuid, text) from public, anon;
grant execute on function public.session_person_note_set(uuid, text) to authenticated;
comment on function public.session_person_note_set(uuid, text) is
  'Writes, changes or (with nothing) takes off what one person should do in a session, and tells them there is something to read. For whoever may put them on it (0339, 0340).';

notify pgrst, 'reload schema';
select public.migration_done(340, '0340_a_description_and_a_word_to_the_person', 'b74cfb4e64a6fe67e3942770cc0355ab51205e842aaffd9f9b2b8b66a17f8f42');
