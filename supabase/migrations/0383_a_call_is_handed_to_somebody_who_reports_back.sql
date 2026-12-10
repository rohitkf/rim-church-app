/*
 * 0383 -- a call request has a category, is handed to somebody, and comes
 *         back with a report the Pastor closes
 *
 * 0353 let anybody ask the Pastor for a call, and whoever takes calls said
 * "I'll call", then "Called". The Owner, 10 December 2026, of what Call
 * Requests should be:
 *
 *   "people can raise request to call pastor in case it's urgent or just
 *   casual etc (can choose from categories). We could add more categories
 *   later in settings too."
 *
 *   "pastor or anyone pastor assigns can choose which all people they
 *   should call and understand their prayer requests and pray for them and
 *   they should submit a report which is then sent to that assigned person
 *   and pastor."
 *
 *   "pastor can then choose to like close this prayer request or not etc"
 *
 * Asked one by one, the Owner chose: assigning is for the requests people
 * raise; the report is for the Pastor and whoever made the call, never
 * whoever asked; the starting categories are the seven below; and what is
 * heard on a call can be added as a private prayer request for that person.
 *
 * 1. Categories. call_categories is the church's list, kept by whoever
 *    oversees calls, hidden and never deleted so a request keeps its own.
 *    A request names one (call_requests.category_id). How soon is still its
 *    own question.
 *
 * 2. Two rights.
 *      calls.oversee  hand a request to somebody, read the reports, and
 *                     close a request or send it back for a follow-up.
 *                     A Pastor's and an Admin's out of the box.
 *      calls.help     be handed a request: see only those, ring, and report.
 *                     A Pastor's and an Admin's out of the box; anybody
 *                     else's as the church gives it, by role, team or name.
 *    calls.take is as it was: see every request, and say "I'll call".
 *    An Admin starts at Yes on both, by the standing rule (AGENTS §6). The
 *    Owner chose "Pastor and the caller only" for reports, so that is one
 *    cell for the Owner to turn off: it is said in the report, not closed
 *    here.
 *
 * 3. Handing a request over. call_request_assign(): whoever oversees names
 *    the person; they are told, and so is whoever asked. Only somebody who
 *    may be handed one (calls.help) or takes calls. Naming nobody puts it
 *    back to waiting.
 *
 * 4. The report. "Called" by somebody who does not oversee calls needs a
 *    report, and the request is then `reported`: whoever oversees is told,
 *    and whoever handed it over. They close it (`finish`) or send it back
 *    with what is still needed (`follow_up`). Somebody who oversees calls
 *    and makes the call themselves finishes it in one, as before.
 *
 * 5. Who reads a report. A `called` event is read by whoever wrote it and
 *    whoever oversees calls. Everybody else who takes calls still reads the
 *    rest of a request's history, as before, and no reports. Whoever asked
 *    reads none of it, as before.
 *
 * 7. Whoever oversees calls names, in Settings > Call Requests, the people
 *    and teams a call may be handed to (permission_room, 0277).
 *
 * 6. A prayer request from a call. With "Called", the caller may give what
 *    to pray for: a private prayer request is made in the name of whoever
 *    asked for the call (0197), with a line saying who added it and that it
 *    came from a call. The pastors are told of it as of any private request.
 *    The caller ticks that the person agreed; the database cannot know that.
 */

-- 1 -- the rights ----------------------------------------------------------------------------
insert into public.permission_catalog (capability, role_key, reaches, default_reach) values
  ('calls.oversee', 'admin', '{none,all}', 'all'),
  ('calls.oversee', 'head', '{none,all}', 'none'),
  ('calls.oversee', 'assistant', '{none,all}', 'none'),
  ('calls.oversee', 'coordinator', '{none,all}', 'none'),
  ('calls.oversee', 'member', '{none,all}', 'none'),
  ('calls.oversee', 'newcomer', '{none,all}', 'none'),
  ('calls.oversee', 'pastor', '{none,all}', 'all'),
  ('calls.oversee', 'overwatch', '{none,all}', 'none'),
  ('calls.help', 'admin', '{none,all}', 'all'),
  ('calls.help', 'head', '{none,all}', 'none'),
  ('calls.help', 'assistant', '{none,all}', 'none'),
  ('calls.help', 'coordinator', '{none,all}', 'none'),
  ('calls.help', 'member', '{none,all}', 'none'),
  ('calls.help', 'newcomer', '{none,all}', 'none'),
  ('calls.help', 'pastor', '{none,all}', 'all'),
  ('calls.help', 'overwatch', '{none,all}', 'none')
on conflict (capability, role_key) do update
  set reaches = excluded.reaches, default_reach = excluded.default_reach;

-- 2 -- the categories ------------------------------------------------------------------------
create table if not exists public.call_categories (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(btrim(name)) between 1 and 40),
  position integer not null default 0,
  -- Taken out of the list for new requests; a request that has it keeps it.
  hidden boolean not null default false,
  created_at timestamptz not null default now()
);
comment on table public.call_categories is
  'What a call request is about, as the church sorts them (0383). Kept by whoever holds calls.oversee; hidden, never deleted.';
create unique index if not exists call_categories_name on public.call_categories (lower(btrim(name)));

alter table public.call_categories enable row level security;
-- The names are not private: anybody signed in reads the list to choose from it.
drop policy if exists call_categories_read on public.call_categories;
create policy call_categories_read on public.call_categories
  for select to authenticated using (true);
drop policy if exists call_categories_add on public.call_categories;
create policy call_categories_add on public.call_categories
  for insert to authenticated with check (public.may(auth.uid(), 'calls.oversee'));
drop policy if exists call_categories_change on public.call_categories;
create policy call_categories_change on public.call_categories
  for update to authenticated using (public.may(auth.uid(), 'calls.oversee')) with check (public.may(auth.uid(), 'calls.oversee'));
revoke all on public.call_categories from anon;
grant select, insert, update on public.call_categories to authenticated;

drop trigger if exists call_categories_live on public.call_categories;
create trigger call_categories_live after insert or update or delete on public.call_categories
  for each statement execute function public.live_table_changed();

insert into public.call_categories (name, position) values
  ('Prayer', 1),
  ('Counselling or advice', 2),
  ('Family or marriage', 3),
  ('Illness or hospital', 4),
  ('Bereavement', 5),
  ('Just to talk', 6),
  ('Something else', 7)
on conflict do nothing;

-- 3 -- what a request gains --------------------------------------------------------------------
alter table public.call_requests
  add column if not exists category_id uuid references public.call_categories(id) on delete set null,
  -- Who handed it to whoever is to call (taken_by); null where they said "I'll call" themselves.
  add column if not exists assigned_by uuid references public.profiles(id) on delete set null,
  add column if not exists assigned_by_name text,
  -- When the report came in; null until it has, and again once it is sent back for a follow-up.
  add column if not exists reported_at timestamptz;
create index if not exists call_requests_taken_by on public.call_requests (taken_by) where taken_by is not null;

-- `reported`: called, the report is in, and whoever oversees calls has not yet closed it. Not finished.
alter table public.call_requests drop constraint if exists call_requests_status_check;
alter table public.call_requests add constraint call_requests_status_check
  check (status in ('waiting', 'taken', 'reported', 'done', 'withdrawn'));

alter table public.call_request_events drop constraint if exists call_request_events_kind_check;
alter table public.call_request_events add constraint call_request_events_kind_check
  check (kind in ('asked', 'taken', 'tried', 'called', 'closed', 'withdrawn', 'assigned', 'unassigned', 'follow_up', 'finished'));

-- 4 -- who reads what --------------------------------------------------------------------------
-- A request: whoever asked, whoever takes calls, whoever oversees them, and whoever it was handed to.
drop policy if exists call_requests_read on public.call_requests;
create policy call_requests_read on public.call_requests
  for select to authenticated using (
    asked_by = auth.uid()
    or taken_by = auth.uid()
    or public.may(auth.uid(), 'calls.take')
    or public.may(auth.uid(), 'calls.oversee'));

-- Its history: all of it for whoever oversees calls; a report (`called`) for whoever wrote it; and every
-- other line for whoever takes calls or was handed the request. Whoever asked reads none of it, as before.
drop policy if exists call_request_events_read on public.call_request_events;
create policy call_request_events_read on public.call_request_events
  for select to authenticated using (
    public.may(auth.uid(), 'calls.oversee')
    or (kind = 'called' and by_id = auth.uid())
    or (kind <> 'called' and (
      public.may(auth.uid(), 'calls.take')
      or exists (select 1 from public.call_requests r where r.id = request_id and r.taken_by = auth.uid()))));

-- 5 -- who is told -----------------------------------------------------------------------------
-- Whoever oversees calls, but the Owner as Owner; the Owner when nobody else does. As call_takers() is.
create or replace function public.call_overseers()
returns setof uuid
language sql
stable
security definer
set search_path = public
as $function$
  with overseers as (
    select p.id from public.profiles p
    where public.may(p.id, 'calls.oversee')
      and not exists (select 1 from public.account_blocks k where k.user_id = p.id)
  ),
  others as (
    select t.id from overseers t where not exists (select 1 from public.app_owner o where o.user_id = t.id)
  )
  select id from others
  union all
  select t.id from overseers t where not exists (select 1 from others)
$function$;
revoke all on function public.call_overseers() from public, anon, authenticated;

-- Who a request can be handed to, by name: for whoever oversees calls, and nobody else.
create or replace function public.call_assignable()
returns table (id uuid, name text)
language sql
stable
security definer
set search_path = public
as $function$
  select p.id, public.expense_person_name(p.id)
  from public.profiles p
  where auth.uid() is not null
    and public.may(auth.uid(), 'calls.oversee')
    and (public.may(p.id, 'calls.help') or public.may(p.id, 'calls.take'))
    and not public.account_is_blocked(p.id)
  order by 2
$function$;
revoke all on function public.call_assignable() from public, anon;
grant execute on function public.call_assignable() to authenticated;

-- 6 -- asking, with a category -------------------------------------------------------------------
-- One function of the name: a page still sending four arguments reaches this one, whose fifth is null.
drop function if exists public.call_request_ask(text, text, text, text);
create or replace function public.call_request_ask(p_phone text, p_about text, p_urgency text, p_best_times text default null, p_category uuid default null)
returns uuid
language plpgsql
security definer
set search_path = public
as $function$
declare
  uid uuid := auth.uid();
  v_phone text := btrim(coalesce(p_phone, ''));
  v_about text := btrim(coalesce(p_about, ''));
  v_times text := nullif(btrim(coalesce(p_best_times, '')), '');
  v_name text;
  v_category text;
  v_id uuid;
begin
  if uid is null or public.account_is_blocked(uid) then
    raise exception 'Sign in first.' using errcode = '42501';
  end if;
  if not public.may(uid, 'calls.ask') then
    raise exception 'Asking for a call is not open to you.' using errcode = '42501';
  end if;
  if char_length(regexp_replace(v_phone, '[^0-9]', '', 'g')) < 6 or v_phone !~ '^[0-9+() .-]+$' or char_length(v_phone) > 30 then
    raise exception 'Give a phone number to call, like 07700 900123.' using errcode = '22023';
  end if;
  if v_about = '' or char_length(v_about) > 500 then
    raise exception 'Say what it is about, in under 500 characters.' using errcode = '22023';
  end if;
  if p_urgency is null or p_urgency not in ('now', 'today', 'week') then
    raise exception 'Say how soon.' using errcode = '22023';
  end if;
  if v_times is not null and char_length(v_times) > 200 then
    raise exception 'Keep the best times under 200 characters.' using errcode = '22023';
  end if;
  if p_category is not null then
    select k.name into v_category from public.call_categories k where k.id = p_category and not k.hidden;
    if v_category is null then
      raise exception 'Choose what it is about from the list.' using errcode = '22023';
    end if;
  end if;
  if (select count(*) from public.call_requests r where r.asked_by = uid and r.status in ('waiting', 'taken')) >= 3 then
    raise exception 'You already have three requests waiting. Withdraw one, or wait for a call.' using errcode = '22023';
  end if;
  v_name := public.expense_person_name(uid);
  insert into public.call_requests (asked_by, asked_by_name, phone, about, urgency, best_times, category_id)
  values (uid, v_name, v_phone, v_about, p_urgency, v_times, p_category)
  returning id into v_id;
  insert into public.call_request_events (request_id, kind, by_id, by_name) values (v_id, 'asked', uid, v_name);
  insert into public.notifications (user_id, type, reference_id, body)
  select t, 'call_request', v_id,
         v_name || ' asks for a call ' || public.call_urgency_words(p_urgency)
           || coalesce(' (' || v_category || ')', '') || ': ' || left(v_about, 100)
  from (select public.call_takers() union select public.call_overseers()) x(t)
  where t is distinct from uid;
  return v_id;
end;
$function$;
revoke all on function public.call_request_ask(text, text, text, text, uuid) from public, anon;
grant execute on function public.call_request_ask(text, text, text, text, uuid) to authenticated;

-- 7 -- handing it to somebody --------------------------------------------------------------------
create or replace function public.call_request_assign(p_request uuid, p_person uuid)
returns void
language plpgsql
security definer
set search_path = public
as $function$
declare
  uid uuid := auth.uid();
  r public.call_requests%rowtype;
  me text;
  them text;
begin
  if uid is null or public.account_is_blocked(uid) then
    raise exception 'Sign in first.' using errcode = '42501';
  end if;
  if not public.may(uid, 'calls.oversee') then
    raise exception 'Handing a call to somebody is not open to you.' using errcode = '42501';
  end if;
  select * into r from public.call_requests where id = p_request for update;
  if not found then
    raise exception 'That request is not there.' using errcode = '22023';
  end if;
  if r.status not in ('waiting', 'taken') then
    raise exception 'This request is past being handed to somebody.' using errcode = '22023';
  end if;
  me := public.expense_person_name(uid);

  if p_person is null then
    if r.taken_by is null then
      return;
    end if;
    update public.call_requests set status = 'waiting', taken_by = null, taken_by_name = null, taken_at = null,
      assigned_by = null, assigned_by_name = null, updated_at = now() where id = p_request;
    insert into public.call_request_events (request_id, kind, by_id, by_name, note) values (p_request, 'unassigned', uid, me, r.taken_by_name);
    perform public.call_tell(r.taken_by, uid, p_request, me || ' took ' || r.asked_by_name || '’s call request back: no need to call.');
    return;
  end if;

  if p_person = r.asked_by then
    raise exception 'Somebody else calls them: that is who asked.' using errcode = '22023';
  end if;
  if not exists (select 1 from public.profiles p where p.id = p_person) or public.account_is_blocked(p_person)
     or not (public.may(p_person, 'calls.help') or public.may(p_person, 'calls.take')) then
    raise exception 'That person cannot be handed a call. Give them “Make the calls they are handed” in Access & Privileges first.' using errcode = '22023';
  end if;
  if p_person is not distinct from r.taken_by then
    return;
  end if;
  them := public.expense_person_name(p_person);
  update public.call_requests set status = 'taken', taken_by = p_person, taken_by_name = them, taken_at = now(),
    assigned_by = uid, assigned_by_name = me, updated_at = now() where id = p_request;
  insert into public.call_request_events (request_id, kind, by_id, by_name, note) values (p_request, 'assigned', uid, me, them);
  -- Whoever was to call before, the person now to call, and whoever asked.
  if r.taken_by is not null then
    perform public.call_tell(r.taken_by, uid, p_request, them || ' will call ' || r.asked_by_name || ' instead: no need for you to.');
  end if;
  perform public.call_tell(p_person, uid, p_request,
    me || ' asks you to call ' || r.asked_by_name || ' ' || public.call_urgency_words(r.urgency) || ': ' || left(r.about, 100));
  perform public.call_tell(r.asked_by, uid, p_request, them || ' will call you back about your request.');
end;
$function$;
revoke all on function public.call_request_assign(uuid, uuid) from public, anon;
grant execute on function public.call_request_assign(uuid, uuid) to authenticated;

-- 8 -- dealing with it ---------------------------------------------------------------------------
-- One function of the name: a page still sending three arguments reaches this one.
drop function if exists public.call_request_step(uuid, text, text);
create or replace function public.call_request_step(p_request uuid, p_step text, p_note text default null, p_prayer text default null)
returns text
language plpgsql
security definer
set search_path = public
as $function$
declare
  uid uuid := auth.uid();
  r public.call_requests%rowtype;
  me text;
  v_note text := nullif(btrim(coalesce(p_note, '')), '');
  v_prayer text := nullif(btrim(coalesce(p_prayer, '')), '');
  takes boolean;
  oversees boolean;
  handed boolean;
  v_prayer_id uuid;
begin
  if uid is null or public.account_is_blocked(uid) then
    raise exception 'Sign in first.' using errcode = '42501';
  end if;
  select * into r from public.call_requests where id = p_request for update;
  if not found then
    raise exception 'That request is not there.' using errcode = '22023';
  end if;
  takes := public.may(uid, 'calls.take');
  oversees := public.may(uid, 'calls.oversee');
  -- Handed this one, and still somebody who may be.
  handed := coalesce(r.taken_by = uid, false) and public.may(uid, 'calls.help');
  if not (takes or oversees or handed) then
    raise exception 'Taking call requests is not open to you.' using errcode = '42501';
  end if;
  if r.asked_by = uid and not exists (select 1 from public.app_owner o where o.user_id = uid) then
    raise exception 'Somebody else takes a request of your own.' using errcode = '42501';
  end if;
  if v_note is not null and char_length(v_note) > 1000 then
    raise exception 'Keep it under 1,000 characters.' using errcode = '22023';
  end if;
  if v_prayer is not null and p_step <> 'called' then
    raise exception 'A prayer request is added when you say you called.' using errcode = '22023';
  end if;
  me := public.expense_person_name(uid);

  if p_step in ('finish', 'follow_up') then
    -- The report is in: whoever oversees calls closes it, or sends it back.
    if not oversees then
      raise exception 'Closing a call after its report is for whoever oversees calls.' using errcode = '42501';
    end if;
    if r.status <> 'reported' then
      raise exception 'There is no report waiting on this request.' using errcode = '22023';
    end if;
    if p_step = 'finish' then
      update public.call_requests set status = 'done', called = true, finished_at = now(), updated_at = now() where id = p_request;
      perform public.call_tell(r.done_by, uid, p_request, me || ' read your report on ' || r.asked_by_name || ' and closed the request.' || coalesce(' ' || left(v_note, 200), ''));
    else
      if v_note is null then
        raise exception 'Say what still needs doing; whoever called is told.' using errcode = '22023';
      end if;
      update public.call_requests set status = 'taken', called = null, done_by = null, reported_at = null, updated_at = now() where id = p_request;
      perform public.call_tell(r.taken_by, uid, p_request, me || ' asks you to follow up with ' || r.asked_by_name || ': ' || left(v_note, 200));
    end if;
    insert into public.call_request_events (request_id, kind, by_id, by_name, note)
    values (p_request, case p_step when 'finish' then 'finished' else 'follow_up' end, uid, me, v_note);
    return (select status from public.call_requests where id = p_request);
  end if;

  if r.status not in ('waiting', 'taken') then
    raise exception 'This request is finished.' using errcode = '22023';
  end if;
  -- Somebody only handed this one rings and reports; saying "I'll call" and closing without a call are not theirs.
  if p_step in ('take', 'close') and not (takes or oversees) then
    raise exception 'That is for whoever takes calls.' using errcode = '42501';
  end if;

  case p_step
    when 'take' then
      update public.call_requests set status = 'taken', taken_by = uid, taken_by_name = me, taken_at = now(),
        assigned_by = null, assigned_by_name = null, updated_at = now() where id = p_request;
      perform public.call_tell(r.asked_by, uid, p_request, me || ' will call you back about your request.');
    when 'tried' then
      update public.call_requests set status = 'taken', taken_by = coalesce(r.taken_by, uid), taken_by_name = coalesce(r.taken_by_name, me),
        taken_at = coalesce(r.taken_at, now()), updated_at = now() where id = p_request;
      perform public.call_tell(r.asked_by, uid, p_request, me || ' tried to call you on ' || r.phone || ' and could not get through. They will try again.');
    when 'called' then
      if oversees then
        -- Whoever oversees calls reads their own report: it is finished in one, as it always was.
        update public.call_requests set status = 'done', called = true, done_by = uid, finished_at = now(), reported_at = now(),
          taken_by = coalesce(r.taken_by, uid), taken_by_name = coalesce(r.taken_by_name, me), updated_at = now() where id = p_request;
      else
        if v_note is null then
          raise exception 'Write a few words on the call: the Pastor reads it.' using errcode = '22023';
        end if;
        update public.call_requests set status = 'reported', called = true, done_by = uid, reported_at = now(),
          taken_by = coalesce(r.taken_by, uid), taken_by_name = coalesce(r.taken_by_name, me), updated_at = now() where id = p_request;
        insert into public.notifications (user_id, type, reference_id, body)
        select t, 'call_request', p_request, me || ' called ' || r.asked_by_name || ' and wrote a report. Read it, and close the request or ask for a follow-up.'
        from (select public.call_overseers() union select r.assigned_by) x(t)
        where t is not null and t is distinct from uid;
      end if;
      if v_prayer is not null then
        if char_length(v_prayer) > 2000 then
          raise exception 'Keep what to pray for under 2,000 characters.' using errcode = '22023';
        end if;
        -- In the name of whoever asked for the call, private to the pastors (0197), saying where it came from.
        insert into public.prayer_requests (author_id, kind, body, anonymous)
        values (r.asked_by, 'private', v_prayer, false)
        returning id into v_prayer_id;
        insert into public.prayer_updates (request_id, body)
        values (v_prayer_id, 'Added by ' || me || ' after a call, with ' || r.asked_by_name || '’s agreement.');
      end if;
    when 'close' then
      if v_note is null then
        raise exception 'Say why it is closed without a call; they are told.' using errcode = '22023';
      end if;
      update public.call_requests set status = 'done', called = false, close_reason = left(v_note, 500), done_by = uid, finished_at = now(), updated_at = now() where id = p_request;
      perform public.call_tell(r.asked_by, uid, p_request, 'Your call request was closed by ' || me || ': ' || left(v_note, 120));
    else
      raise exception 'There is no step called %.', p_step using errcode = '22023';
  end case;

  insert into public.call_request_events (request_id, kind, by_id, by_name, note)
  values (p_request, case p_step when 'take' then 'taken' when 'tried' then 'tried' when 'called' then 'called' else 'closed' end, uid, me, v_note);
  return (select status from public.call_requests where id = p_request);
end;
$function$;
revoke all on function public.call_request_step(uuid, text, text, text) from public, anon;
grant execute on function public.call_request_step(uuid, text, text, text) to authenticated;

-- 9 -- whoever oversees calls names who may be handed one ------------------------------------------
-- 0277 lets the holder of a Settings room give out the rights that belong to it, by team or by name.
-- "Make the calls they are handed" belongs to Settings > Call Requests, which whoever oversees calls
-- holds: a Pastor names the people he may hand a call to without being given the whole grid. Only that
-- one right; overseeing calls itself is still the grid's to give.
create or replace function public.permission_room(p_cap text)
returns text
language sql
immutable
set search_path = public
as $$
  select case
    when p_cap like 'prayer.%' then 'settings.prayer'
    when p_cap like 'clockin.%' then 'settings.clockin'
    when p_cap like 'stage.%' then 'settings.stage'
    when p_cap like 'planner.%' then 'settings.pages'
    when p_cap = 'calls.help' then 'calls.oversee'
  end;
$$;
revoke all on function public.permission_room(text) from public, anon, authenticated;

notify pgrst, 'reload schema';
select public.migration_done(383, '0383_a_call_is_handed_to_somebody_who_reports_back', 'a8c0ee3e14a254764c7c3717dc10d564eee6b8d897f38a017a453f36ff434f1e');
