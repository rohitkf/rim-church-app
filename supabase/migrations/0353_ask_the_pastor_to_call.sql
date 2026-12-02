/*
 * Call Requests (the Owner, 2 December 2026, for the Pastor: "a page like
 * Prayer Requests, where people can raise request to Pastor in cases where
 * they wanna ask Pastor to call them immediately … when he's unavailable …
 * so that way he doesn't miss out on it").
 *
 *   - Two rows in the grid. `calls.ask`: anybody signed in, out of the box.
 *     `calls.take`: a Pastor, out of the box; anybody else as the church
 *     gives it. The Owner passes, as always, but is not told of every
 *     request as Owner (pastoral, and not theirs) — unless nobody else
 *     takes calls, so a request never goes unheard.
 *   - A request: the number to call, what it is about, how soon (as soon
 *     as possible, today, this week) and the best times. Whoever takes calls
 *     is pushed at once, and it stays on their Dashboard until somebody says
 *     they will call; that person then has it on theirs until it is done.
 *   - Steps, by whoever takes calls (never on a request of their own, bar
 *     the Owner): I'll call · Couldn't reach (the asker is told) · Called ·
 *     Close with a reason (the asker is told). The asker sees where it stands
 *     and can withdraw it. The history, with any note about the call, is the
 *     takers' alone.
 *   - Kept 90 days after it is finished, then cleared by a nightly job: it is
 *     pastoral, and nothing needs it longer. A request is the asker's data,
 *     so it goes with their account and is in their download (my_data()).
 *
 * Tables are read under row security and written only through the functions.
 */

-- 1 -- the rights --------------------------------------------------------------------------
insert into public.permission_catalog (capability, role_key, reaches, default_reach) values
  ('calls.ask', 'admin', '{none,all}', 'all'),
  ('calls.ask', 'head', '{none,all}', 'all'),
  ('calls.ask', 'assistant', '{none,all}', 'all'),
  ('calls.ask', 'coordinator', '{none,all}', 'none'),
  ('calls.ask', 'member', '{none,all}', 'all'),
  ('calls.ask', 'newcomer', '{none,all}', 'all'),
  ('calls.ask', 'pastor', '{none,all}', 'all'),
  ('calls.ask', 'overwatch', '{none,all}', 'none'),
  ('calls.take', 'admin', '{none,all}', 'none'),
  ('calls.take', 'head', '{none,all}', 'none'),
  ('calls.take', 'assistant', '{none,all}', 'none'),
  ('calls.take', 'coordinator', '{none,all}', 'none'),
  ('calls.take', 'member', '{none,all}', 'none'),
  ('calls.take', 'newcomer', '{none,all}', 'none'),
  ('calls.take', 'pastor', '{none,all}', 'all'),
  ('calls.take', 'overwatch', '{none,all}', 'none')
on conflict (capability, role_key) do update
  set reaches = excluded.reaches, default_reach = excluded.default_reach;

-- 2 -- the requests ------------------------------------------------------------------------
create table if not exists public.call_requests (
  id uuid primary key default gen_random_uuid(),
  number integer generated always as identity unique,
  -- The asker's own: it goes with their account, and is in their download.
  asked_by uuid not null references public.profiles(id) on delete cascade,
  asked_by_name text not null,
  phone text not null check (char_length(btrim(phone)) between 6 and 30),
  about text not null check (char_length(btrim(about)) between 1 and 500),
  urgency text not null check (urgency in ('now', 'today', 'week')),
  best_times text check (best_times is null or char_length(btrim(best_times)) between 1 and 200),
  status text not null default 'waiting' check (status in ('waiting', 'taken', 'done', 'withdrawn')),
  taken_by uuid references public.profiles(id) on delete set null,
  taken_by_name text,
  taken_at timestamptz,
  done_by uuid references public.profiles(id) on delete set null,
  -- Called, or closed without a call (close_reason says why; the asker sees it).
  called boolean,
  close_reason text check (close_reason is null or char_length(close_reason) <= 500),
  finished_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check ((status in ('done', 'withdrawn')) = (finished_at is not null))
);
comment on table public.call_requests is
  'Somebody asking the Pastor to call them (0353). Read by the asker and whoever holds calls.take; written only through the call_request_* functions; cleared 90 days after it is finished.';
create index if not exists call_requests_asked_by on public.call_requests (asked_by);
create index if not exists call_requests_open on public.call_requests (status, created_at desc);

create table if not exists public.call_request_events (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null references public.call_requests(id) on delete cascade,
  kind text not null check (kind in ('asked', 'taken', 'tried', 'called', 'closed', 'withdrawn')),
  by_id uuid references public.profiles(id) on delete set null,
  by_name text,
  note text check (note is null or char_length(note) <= 1000),
  at timestamptz not null default clock_timestamp()
);
comment on table public.call_request_events is
  'What happened to a call request, with any note about the call (0353). Read only by whoever holds calls.take.';
create index if not exists call_request_events_request on public.call_request_events (request_id);

alter table public.call_requests enable row level security;
alter table public.call_request_events enable row level security;
drop policy if exists call_requests_read on public.call_requests;
create policy call_requests_read on public.call_requests
  for select to authenticated using (asked_by = auth.uid() or public.may(auth.uid(), 'calls.take'));
drop policy if exists call_request_events_read on public.call_request_events;
create policy call_request_events_read on public.call_request_events
  for select to authenticated using (public.may(auth.uid(), 'calls.take'));
grant select on public.call_requests, public.call_request_events to authenticated;

drop trigger if exists call_requests_live on public.call_requests;
create trigger call_requests_live after insert or update or delete on public.call_requests
  for each statement execute function public.live_table_changed();
drop trigger if exists call_request_events_live on public.call_request_events;
create trigger call_request_events_live after insert or update or delete on public.call_request_events
  for each statement execute function public.live_table_changed();

-- 3 -- who is told -------------------------------------------------------------------------
-- Whoever takes calls, but the Owner as Owner; the Owner when nobody else does.
create or replace function public.call_takers()
returns setof uuid
language sql
stable
security definer
set search_path = public
as $function$
  with takers as (
    select p.id from public.profiles p
    where public.may(p.id, 'calls.take')
      and not exists (select 1 from public.account_blocks k where k.user_id = p.id)
  ),
  others as (
    select t.id from takers t where not exists (select 1 from public.app_owner o where o.user_id = t.id)
  )
  select id from others
  union all
  select t.id from takers t where not exists (select 1 from others)
$function$;
revoke all on function public.call_takers() from public, anon, authenticated;

create or replace function public.call_tell(who uuid, actor uuid, request uuid, said text)
returns void
language sql
security definer
set search_path = public
as $function$
  insert into public.notifications (user_id, type, reference_id, body)
  select who, 'call_request', request, said
  where who is not null and who is distinct from actor
$function$;
revoke all on function public.call_tell(uuid, uuid, uuid, text) from public, anon, authenticated;

create or replace function public.call_urgency_words(u text)
returns text
language sql
immutable
as $function$
  select case u when 'now' then 'as soon as possible' when 'today' then 'today' else 'this week' end
$function$;

-- 4 -- asking ------------------------------------------------------------------------------
create or replace function public.call_request_ask(p_phone text, p_about text, p_urgency text, p_best_times text default null)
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
  if (select count(*) from public.call_requests r where r.asked_by = uid and r.status in ('waiting', 'taken')) >= 3 then
    raise exception 'You already have three requests waiting. Withdraw one, or wait for a call.' using errcode = '22023';
  end if;
  v_name := public.expense_person_name(uid);
  insert into public.call_requests (asked_by, asked_by_name, phone, about, urgency, best_times)
  values (uid, v_name, v_phone, v_about, p_urgency, v_times)
  returning id into v_id;
  insert into public.call_request_events (request_id, kind, by_id, by_name) values (v_id, 'asked', uid, v_name);
  insert into public.notifications (user_id, type, reference_id, body)
  select t, 'call_request', v_id,
         v_name || ' asks for a call ' || public.call_urgency_words(p_urgency) || ': ' || left(v_about, 100)
  from public.call_takers() t
  where t is distinct from uid;
  return v_id;
end;
$function$;

-- 5 -- dealing with it ---------------------------------------------------------------------
create or replace function public.call_request_step(p_request uuid, p_step text, p_note text default null)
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
begin
  if uid is null or public.account_is_blocked(uid) then
    raise exception 'Sign in first.' using errcode = '42501';
  end if;
  select * into r from public.call_requests where id = p_request for update;
  if not found then
    raise exception 'That request is not there.' using errcode = '22023';
  end if;
  if not public.may(uid, 'calls.take') then
    raise exception 'Taking call requests is not open to you.' using errcode = '42501';
  end if;
  if r.asked_by = uid and not exists (select 1 from public.app_owner o where o.user_id = uid) then
    raise exception 'Somebody else takes a request of your own.' using errcode = '42501';
  end if;
  if r.status not in ('waiting', 'taken') then
    raise exception 'This request is finished.' using errcode = '22023';
  end if;
  if v_note is not null and char_length(v_note) > 1000 then
    raise exception 'Keep it under 1,000 characters.' using errcode = '22023';
  end if;
  me := public.expense_person_name(uid);

  case p_step
    when 'take' then
      update public.call_requests set status = 'taken', taken_by = uid, taken_by_name = me, taken_at = now(), updated_at = now() where id = p_request;
      perform public.call_tell(r.asked_by, uid, p_request, me || ' will call you back about your request.');
    when 'tried' then
      update public.call_requests set status = 'taken', taken_by = coalesce(r.taken_by, uid), taken_by_name = coalesce(r.taken_by_name, me),
        taken_at = coalesce(r.taken_at, now()), updated_at = now() where id = p_request;
      perform public.call_tell(r.asked_by, uid, p_request, me || ' tried to call you on ' || r.phone || ' and could not get through. They will try again.');
    when 'called' then
      update public.call_requests set status = 'done', called = true, done_by = uid, finished_at = now(),
        taken_by = coalesce(r.taken_by, uid), taken_by_name = coalesce(r.taken_by_name, me), updated_at = now() where id = p_request;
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

create or replace function public.call_request_withdraw(p_request uuid)
returns void
language plpgsql
security definer
set search_path = public
as $function$
declare
  uid uuid := auth.uid();
  r public.call_requests%rowtype;
begin
  select * into r from public.call_requests where id = p_request for update;
  if not found or r.asked_by is distinct from uid then
    raise exception 'That request is not yours to withdraw.' using errcode = '42501';
  end if;
  if r.status not in ('waiting', 'taken') then
    raise exception 'This request is already finished.' using errcode = '22023';
  end if;
  update public.call_requests set status = 'withdrawn', finished_at = now(), updated_at = now() where id = p_request;
  insert into public.call_request_events (request_id, kind, by_id, by_name) values (p_request, 'withdrawn', uid, r.asked_by_name);
  -- Whoever said they would call, or everybody it went to.
  if r.taken_by is not null then
    perform public.call_tell(r.taken_by, uid, p_request, r.asked_by_name || ' withdrew their call request: no need to call.');
  else
    insert into public.notifications (user_id, type, reference_id, body)
    select t, 'call_request', p_request, r.asked_by_name || ' withdrew their call request: no need to call.'
    from public.call_takers() t where t is distinct from uid;
  end if;
end;
$function$;

revoke all on function public.call_request_ask(text, text, text, text) from public, anon;
grant execute on function public.call_request_ask(text, text, text, text) to authenticated;
revoke all on function public.call_request_step(uuid, text, text) from public, anon;
grant execute on function public.call_request_step(uuid, text, text) to authenticated;
revoke all on function public.call_request_withdraw(uuid) from public, anon;
grant execute on function public.call_request_withdraw(uuid) to authenticated;

-- 6 -- cleared 90 days after it is finished --------------------------------------------------
create or replace function public.clear_finished_call_requests()
returns integer
language sql
security definer
set search_path = public
as $function$
  with gone as (
    delete from public.call_requests where finished_at < now() - interval '90 days' returning 1
  )
  select count(*)::integer from gone
$function$;
revoke all on function public.clear_finished_call_requests() from public, anon, authenticated;

do $cron$
begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.unschedule(jobid) from cron.job where jobname = 'clear-finished-call-requests';
    perform cron.schedule('clear-finished-call-requests', '45 3 * * *', 'select public.clear_finished_call_requests()');
  end if;
end
$cron$;

-- 7 -- on the Dashboard until somebody deals with it ---------------------------------------
-- my_open_requests() restated whole from 0183, with two kinds added at the end.
create or replace function public.my_open_requests()
returns table (
  kind text,
  ref_id uuid,
  title text,
  detail text,
  on_date date,
  due_at timestamptz,
  created_at timestamptz
)
language sql
stable
security definer
set search_path = public
as $$
  with me as (select auth.uid() as uid)
  -- Polls asked of me.
  select 'poll'::text, p.id, p.question, null::text, null::date, p.closes_at, p.created_at
  from public.team_polls p, me
  where me.uid is not null
    and public.can_open_page(me.uid, 'polls')
    and p.created_by <> me.uid
    and p.clears_at > now()
    and (p.closes_at is null or p.closes_at > now())
    and me.uid = any (public.poll_recipients(p))
    and not exists (
      select 1 from public.team_poll_votes v where v.poll_id = p.id and v.user_id = me.uid
    )

  union all

  -- Can I serve? Asked of a team's core members.
  select 'availability'::text, s.id, s.service_type, string_agg(d.name, ', ' order by d.name),
         s.date, public.availability_closes_at(s.id), null::timestamptz
  from public.services s
  join public.department_members m on m.member_type = 'core'
  join public.departments d on d.id = m.department_id
  cross join me
  where me.uid is not null
    and m.user_id = me.uid
    and public.can_open_page(me.uid, 'availability')
    and s.date >= current_date
    and s.date <= current_date + coalesce((select rota_window_days from public.app_settings limit 1), 7)
    and not public.availability_is_closed(s.id)
    -- Not while today's services are still on: next week's question waits
    -- until the last one today has ended (End service, or its last
    -- session's planned end — service_ended_at, the moment every page
    -- calls a service over). A service with no running order holds
    -- nothing back.
    and not exists (
      select 1 from public.services t
      where t.date = (now() at time zone public.church_timezone())::date
        and t.date < s.date
        and public.service_ended_at(t.id) > now()
    )
    and not exists (
      select 1 from public.availability a
      where a.user_id = me.uid and a.department_id = m.department_id and a.service_id = s.id
    )
  group by s.id, s.service_type, s.date

  union all

  -- Named on a board, not yet opened.
  select 'mention'::text, n.reference_id, coalesce(n.body, ''), null::text, null::date, null::timestamptz, n.created_at
  from public.notifications n, me
  where me.uid is not null
    and n.user_id = me.uid
    and n.type = 'mention'
    and n.read_boolean = false

  union all

  -- Somebody asked to be called back (0353): for whoever takes calls — not the
  -- Owner as Owner — until somebody says they will call.
  select 'call_request'::text, r.id, r.asked_by_name, r.about, null::date, null::timestamptz, r.created_at
  from public.call_requests r, me
  where me.uid is not null
    and r.status = 'waiting'
    and r.asked_by is distinct from me.uid
    and public.may(me.uid, 'calls.take')
    and not exists (select 1 from public.app_owner o where o.user_id = me.uid)

  union all

  -- A call you said you would make (0353), until it is made or closed.
  select 'call_promised'::text, r.id, r.asked_by_name, r.about, null::date, null::timestamptz, r.taken_at
  from public.call_requests r, me
  where me.uid is not null
    and r.status = 'taken'
    and r.taken_by = me.uid;
$$;
revoke all on function public.my_open_requests() from public, anon;
grant execute on function public.my_open_requests() to authenticated;

notify pgrst, 'reload schema';
select public.migration_done(353, '0353_ask_the_pastor_to_call', '17ca0a56a728aff35e4d1e052fb897a29e317561378b347ad977ce41a1f43654');
