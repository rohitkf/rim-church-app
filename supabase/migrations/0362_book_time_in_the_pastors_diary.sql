-- 0362: book time in the Pastor's diary.
--
-- The Owner, 3 December 2026: "I want the pastor's diary to be like in
-- teams where you can drag and select the range of hours which then opens
-- the modal where you can mark if you're available or unavailable. The rest
-- of the people can see pastor's available slots and then raise a request.
-- Once approved by pastor, that slot is then blocked for that person. But
-- again, be mindful of the feature. Some people might try to book like every
-- free slot or something. So we either handle it smartly or just leave it to
-- pastor to approve and reject." And the Add button: "no option for
-- repeating".
--
--   * Repeats beyond once a week: `repeat_days` (the days of the week it
--     falls on, 1 Monday … 7 Sunday; none is the day it starts) and
--     `repeat_every` (every week, or every other week), until
--     `repeat_weekly_until` as before. Every day, every weekday, every week
--     and every two weeks are all these.
--   * `diary_occurrences()` is every time a diary's entries fall in a span,
--     repeats included, in the church's time zone — what the app draws, here
--     for the database's own use.
--   * `diary.book`: whoever may ask for time in a keeper's diary. Yes in
--     every column out of the box, as asking for a call is (0356).
--   * `diary_free_slots()`: a keeper's free time — what they marked Free,
--     less anything unavailable, any appointment and any meeting booked —
--     from two hours from now to six weeks ahead. That is all anybody else
--     sees of the diary: when, never what.
--   * `diary_bookings`: asking for a time inside that, saying what it is
--     about and how (in person, by phone, by video). The keeper — or whoever
--     opens their diary — says yes or no; yes puts the meeting in the diary,
--     which blocks the time, and turns down anybody else waiting on the same
--     time. The asker may cancel; the keeper deleting the meeting cancels it,
--     and moving it moves it. Everybody concerned is told.
--   * Against somebody taking every free slot, besides the keeper saying yes
--     to each: one request waiting at a time with a keeper; two meetings
--     booked ahead with them at most; six requests a week; two hours at
--     most, on the quarter hour; at least two hours' notice, six weeks ahead
--     at most.

-- 1 -- repeats ----------------------------------------------------------------------------------
alter table public.diary_entries
  add column if not exists repeat_days smallint[],
  add column if not exists repeat_every smallint not null default 1;
alter table public.diary_entries drop constraint if exists diary_entries_repeat_days_check;
alter table public.diary_entries add constraint diary_entries_repeat_days_check
  check (repeat_days is null or (cardinality(repeat_days) between 1 and 7 and repeat_days <@ array[1,2,3,4,5,6,7]::smallint[]));
alter table public.diary_entries drop constraint if exists diary_entries_repeat_every_check;
alter table public.diary_entries add constraint diary_entries_repeat_every_check check (repeat_every in (1, 2));

-- 2 -- every time a diary's entries fall in a span -----------------------------------------------
create or replace function public.diary_occurrences(p_keeper uuid, p_from timestamptz, p_to timestamptz)
returns table (entry_id uuid, kind text, starts_at timestamptz, ends_at timestamptz, all_day boolean)
language sql
stable
security definer
set search_path = public
as $function$
  with e as (
    select d.id, d.kind, d.all_day, d.repeat_weekly_until, d.repeat_days, d.repeat_every,
           (d.starts_at at time zone public.church_timezone()) as local_start,
           d.ends_at - d.starts_at as len
    from public.diary_entries d
    where d.owner_id = p_keeper
      and d.starts_at < p_to
      and (d.repeat_weekly_until is not null or d.ends_at > p_from)
  ),
  days as (
    select e.*, g::date as day
    from e, generate_series(
      greatest(e.local_start::date, (p_from at time zone public.church_timezone())::date - 32),
      least(coalesce(e.repeat_weekly_until, e.local_start::date), (p_to at time zone public.church_timezone())::date),
      interval '1 day') g
  ),
  hits as (
    select id, kind, all_day, len, (day + local_start::time) at time zone public.church_timezone() as at
    from days
    where day = local_start::date
       or (repeat_weekly_until is not null
           and extract(isodow from day)::smallint = any (coalesce(repeat_days, array[extract(isodow from local_start)::smallint]))
           and ((day - (local_start::date - (extract(isodow from local_start)::int - 1))) / 7) % repeat_every = 0)
  )
  select id, kind, at, at + len, all_day
  from hits
  where at < p_to and at + len > p_from
  order by at
$function$;
revoke all on function public.diary_occurrences(uuid, timestamptz, timestamptz) from public, anon, authenticated;

-- 3 -- who may ask for time ----------------------------------------------------------------------
insert into public.permission_catalog (capability, role_key, reaches, default_reach) values
  ('diary.book', 'admin', '{none,all}', 'all'),
  ('diary.book', 'head', '{none,all}', 'all'),
  ('diary.book', 'assistant', '{none,all}', 'all'),
  ('diary.book', 'coordinator', '{none,all}', 'all'),
  ('diary.book', 'member', '{none,all}', 'all'),
  ('diary.book', 'newcomer', '{none,all}', 'all'),
  ('diary.book', 'pastor', '{none,all}', 'all'),
  ('diary.book', 'overwatch', '{none,all}', 'all')
on conflict (capability, role_key) do update
  set reaches = excluded.reaches, default_reach = excluded.default_reach;

-- 4 -- the meetings asked for -------------------------------------------------------------------
create table if not exists public.diary_bookings (
  id uuid primary key default gen_random_uuid(),
  keeper_id uuid not null references public.profiles(id) on delete cascade,
  keeper_name text not null,
  asked_by uuid not null references public.profiles(id) on delete cascade,
  asked_by_name text not null,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  about text not null check (char_length(btrim(about)) between 3 and 500),
  how text not null check (how in ('in_person', 'phone', 'video')),
  status text not null default 'waiting' check (status in ('waiting', 'approved', 'declined', 'cancelled')),
  reply text check (reply is null or char_length(reply) <= 500),
  decided_by uuid references public.profiles(id) on delete set null,
  decided_at timestamptz,
  cancelled_by uuid references public.profiles(id) on delete set null,
  entry_id uuid references public.diary_entries(id) on delete set null,
  created_at timestamptz not null default now(),
  check (ends_at > starts_at)
);
create index if not exists diary_bookings_keeper on public.diary_bookings (keeper_id, status, starts_at);
create index if not exists diary_bookings_asker on public.diary_bookings (asked_by, created_at);
alter table public.diary_bookings enable row level security;
revoke all on public.diary_bookings from anon;
revoke insert, update, delete on public.diary_bookings from authenticated;
grant select on public.diary_bookings to authenticated;
drop policy if exists diary_bookings_read on public.diary_bookings;
-- The asker, and whoever keeps (or opens) that diary. Written only by the functions below.
create policy diary_bookings_read on public.diary_bookings
  for select to authenticated using (asked_by = auth.uid() or public.diary_may(keeper_id));

-- 5 -- a keeper's free time ---------------------------------------------------------------------
-- The ranges marked Free, less what is unavailable, booked or an appointment. No checks: for the functions here.
create or replace function public.diary_free_ranges(p_keeper uuid, p_from timestamptz, p_to timestamptz)
returns tstzmultirange
language plpgsql
stable
security definer
set search_path = public
as $function$
declare
  free tstzmultirange;
  busy tstzmultirange;
begin
  if p_to <= p_from then
    return '{}'::tstzmultirange;
  end if;
  select coalesce(range_agg(tstzrange(o.starts_at, o.ends_at)), '{}'::tstzmultirange) into free
    from public.diary_occurrences(p_keeper, p_from, p_to) o where o.kind = 'available';
  select coalesce(range_agg(tstzrange(o.starts_at, o.ends_at)), '{}'::tstzmultirange) into busy
    from public.diary_occurrences(p_keeper, p_from, p_to) o where o.kind <> 'available';
  busy := busy + coalesce((select range_agg(tstzrange(b.starts_at, b.ends_at)) from public.diary_bookings b
    where b.keeper_id = p_keeper and b.status = 'approved' and b.ends_at > p_from and b.starts_at < p_to), '{}'::tstzmultirange);
  return (free - busy) * tstzmultirange(tstzrange(p_from, p_to));
end;
$function$;
revoke all on function public.diary_free_ranges(uuid, timestamptz, timestamptz) from public, anon, authenticated;

-- What anybody who may book sees: free time from two hours ahead to six weeks ahead, a quarter of an hour or more.
create or replace function public.diary_free_slots(p_keeper uuid, p_from timestamptz, p_to timestamptz)
returns table (starts_at timestamptz, ends_at timestamptz)
language plpgsql
stable
security definer
set search_path = public
as $function$
declare
  uid uuid := auth.uid();
  lo timestamptz := greatest(p_from, now() + interval '2 hours');
  hi timestamptz := least(p_to, now() + interval '42 days');
begin
  if uid is null or not (public.may(uid, 'diary.book') or public.diary_may(p_keeper)) or not public.may(p_keeper, 'diary.keep') then
    return;
  end if;
  return query
    select lower(r), upper(r)
    from unnest(public.diary_free_ranges(p_keeper, lo, hi)) r
    where upper(r) - lower(r) >= interval '15 minutes'
    order by 1;
end;
$function$;
revoke all on function public.diary_free_slots(uuid, timestamptz, timestamptz) from public, anon;
grant execute on function public.diary_free_slots(uuid, timestamptz, timestamptz) to authenticated;

-- Whose diary there is time in: everybody who keeps one and has any free time ahead, but yourself.
create or replace function public.diary_bookable()
returns table (id uuid, name text)
language sql
stable
security definer
set search_path = public
as $function$
  select p.id, btrim(coalesce(p.first_name, '') || ' ' || coalesce(p.last_name, ''))
  from public.profiles p
  where auth.uid() is not null
    and public.may(auth.uid(), 'diary.book')
    and p.id <> auth.uid()
    and public.may(p.id, 'diary.keep')
    and exists (select 1 from public.diary_entries d where d.owner_id = p.id and d.kind = 'available'
                and (d.ends_at > now() or d.repeat_weekly_until >= current_date))
    and not isempty(public.diary_free_ranges(p.id, now() + interval '2 hours', now() + interval '42 days'))
  order by 2
$function$;
revoke all on function public.diary_bookable() from public, anon;
grant execute on function public.diary_bookable() to authenticated;

-- 6 -- asking for a time ------------------------------------------------------------------------
create or replace function public.diary_when(p_start timestamptz, p_end timestamptz)
returns text
language sql
stable
set search_path = public
as $function$
  select to_char(p_start at time zone public.church_timezone(), 'FMDy FMDD FMMon, HH24:MI') || '–'
      || to_char(p_end at time zone public.church_timezone(), 'HH24:MI')
$function$;

create or replace function public.diary_book_request(p_keeper uuid, p_start timestamptz, p_end timestamptz, p_about text, p_how text)
returns uuid
language plpgsql
security definer
set search_path = public
as $function$
declare
  uid uuid := auth.uid();
  about text := btrim(coalesce(p_about, ''));
  keeper text;
  me text;
  new_id uuid;
begin
  if uid is null or not public.may(uid, 'diary.book') then
    raise exception 'You can’t ask for time in a diary.';
  end if;
  if p_keeper = uid then
    raise exception 'That is your own diary.';
  end if;
  if not public.may(p_keeper, 'diary.keep') then
    raise exception 'That person doesn’t keep a diary.';
  end if;
  -- One asker at a time, so two quick presses cannot both get under the limits.
  perform pg_advisory_xact_lock(hashtextextended('diary-book:' || uid::text, 0));
  keeper := public.expense_person_name(p_keeper);
  me := public.expense_person_name(uid);
  if char_length(about) < 3 or char_length(about) > 500 then
    raise exception 'Say what it is about, in a few words.';
  end if;
  if p_how is null or p_how not in ('in_person', 'phone', 'video') then
    raise exception 'Say how you would like to meet.';
  end if;
  if p_start is null or p_end is null or p_end <= p_start then
    raise exception 'The end has to be after the start.';
  end if;
  if extract(epoch from p_start)::bigint % 900 <> 0 or extract(epoch from p_end)::bigint % 900 <> 0 then
    raise exception 'Choose a time on the quarter hour.';
  end if;
  if p_end - p_start > interval '2 hours' then
    raise exception 'Ask for two hours at most.';
  end if;
  if p_start < now() + interval '2 hours' then
    raise exception 'Ask at least two hours ahead.';
  end if;
  if p_start > now() + interval '42 days' then
    raise exception 'Ask for a time in the next six weeks.';
  end if;
  if exists (select 1 from public.diary_bookings b where b.asked_by = uid and b.keeper_id = p_keeper and b.status = 'waiting') then
    raise exception 'You already have a request waiting with %. Wait for an answer, or cancel it, before asking for another.', keeper;
  end if;
  if (select count(*) from public.diary_bookings b where b.asked_by = uid and b.keeper_id = p_keeper and b.status = 'approved' and b.ends_at > now()) >= 2 then
    raise exception 'You already have two meetings booked with %. Ask for another once one has happened.', keeper;
  end if;
  if (select count(*) from public.diary_bookings b where b.asked_by = uid and b.created_at > now() - interval '7 days') >= 6 then
    raise exception 'You have asked six times this week. Try again in a few days.';
  end if;
  if not (tstzrange(p_start, p_end) <@ public.diary_free_ranges(p_keeper, p_start - interval '1 day', p_end + interval '1 day')) then
    raise exception 'That time isn’t free in %’s diary any more. Choose another.', keeper;
  end if;
  insert into public.diary_bookings (keeper_id, keeper_name, asked_by, asked_by_name, starts_at, ends_at, about, how)
  values (p_keeper, keeper, uid, me, p_start, p_end, about, p_how)
  returning id into new_id;
  insert into public.notifications (user_id, type, reference_id, body)
  values (p_keeper, 'diary_booking', new_id,
          me || ' asked to meet you ' || public.diary_when(p_start, p_end) || ': ' || left(about, 120));
  return new_id;
end;
$function$;
revoke all on function public.diary_book_request(uuid, timestamptz, timestamptz, text, text) from public, anon;
grant execute on function public.diary_book_request(uuid, timestamptz, timestamptz, text, text) to authenticated;

-- 7 -- yes or no -------------------------------------------------------------------------------
create or replace function public.diary_book_decide(p_booking uuid, p_approve boolean, p_reply text)
returns void
language plpgsql
security definer
set search_path = public
as $function$
declare
  uid uuid := auth.uid();
  b public.diary_bookings%rowtype;
  v_reply text := nullif(btrim(coalesce(p_reply, '')), '');
  entry uuid;
  other record;
  how_said text;
begin
  select * into b from public.diary_bookings where id = p_booking for update;
  if not found or not public.diary_may(b.keeper_id) then
    raise exception 'That request isn’t yours to answer.';
  end if;
  if b.status <> 'waiting' then
    raise exception 'That request has been answered already.';
  end if;
  if v_reply is not null and char_length(v_reply) > 500 then
    raise exception 'Keep the reply to 500 characters.';
  end if;
  if not p_approve then
    update public.diary_bookings set status = 'declined', reply = v_reply, decided_by = uid, decided_at = now() where id = b.id;
    insert into public.notifications (user_id, type, reference_id, body)
    values (b.asked_by, 'diary_booking', b.id,
            b.keeper_name || ' can’t meet ' || public.diary_when(b.starts_at, b.ends_at) || coalesce(': ' || left(v_reply, 120), '. Choose another free time.'));
    return;
  end if;
  if b.starts_at < now() then
    raise exception 'That time has passed.';
  end if;
  -- Nothing else in the diary then: free time was what was asked for, and it may have filled since.
  if exists (select 1 from public.diary_occurrences(b.keeper_id, b.starts_at, b.ends_at) o where o.kind <> 'available')
     or exists (select 1 from public.diary_bookings x where x.keeper_id = b.keeper_id and x.status = 'approved'
                and tstzrange(x.starts_at, x.ends_at) && tstzrange(b.starts_at, b.ends_at)) then
    raise exception 'Something else is in the diary then. Decline it, or move what is there first.';
  end if;
  how_said := case b.how when 'phone' then 'By phone' when 'video' then 'By video call' else 'In person' end;
  insert into public.diary_entries (owner_id, kind, title, starts_at, ends_at, place, notes, added_by)
  values (b.keeper_id, 'appointment', left('Meeting with ' || b.asked_by_name, 120), b.starts_at, b.ends_at, how_said, left(b.about, 2000), uid)
  returning id into entry;
  update public.diary_bookings set status = 'approved', reply = v_reply, decided_by = uid, decided_at = now(), entry_id = entry where id = b.id;
  insert into public.notifications (user_id, type, reference_id, body)
  values (b.asked_by, 'diary_booking', b.id,
          b.keeper_name || ' will meet you ' || public.diary_when(b.starts_at, b.ends_at) || ' (' || lower(how_said) || ')' || coalesce(': ' || left(v_reply, 120), '.'));
  -- Anybody else waiting on the same time is told it has gone.
  for other in
    update public.diary_bookings set status = 'declined', reply = 'That time was given to somebody else.', decided_by = uid, decided_at = now()
    where keeper_id = b.keeper_id and status = 'waiting' and id <> b.id and tstzrange(starts_at, ends_at) && tstzrange(b.starts_at, b.ends_at)
    returning id, asked_by, starts_at, ends_at
  loop
    insert into public.notifications (user_id, type, reference_id, body)
    values (other.asked_by, 'diary_booking', other.id,
            b.keeper_name || ' can’t meet ' || public.diary_when(other.starts_at, other.ends_at) || ': that time was given to somebody else. Choose another free time.');
  end loop;
end;
$function$;
revoke all on function public.diary_book_decide(uuid, boolean, text) from public, anon;
grant execute on function public.diary_book_decide(uuid, boolean, text) to authenticated;

-- 8 -- cancelling -------------------------------------------------------------------------------
-- The asker, while it waits or before it happens. A meeting that was booked comes out of the diary.
create or replace function public.diary_book_cancel(p_booking uuid)
returns void
language plpgsql
security definer
set search_path = public
as $function$
declare
  uid uuid := auth.uid();
  b public.diary_bookings%rowtype;
begin
  select * into b from public.diary_bookings where id = p_booking for update;
  if not found or b.asked_by is distinct from uid then
    raise exception 'That request isn’t yours to cancel.';
  end if;
  if b.status not in ('waiting', 'approved') or (b.status = 'approved' and b.starts_at <= now()) then
    raise exception 'That can’t be cancelled now.';
  end if;
  update public.diary_bookings set status = 'cancelled', cancelled_by = uid where id = b.id;
  if b.entry_id is not null then
    -- Not into Recently deleted: it was the asker's meeting, and it is cancelled, not deleted.
    perform set_config('app.diary_booking', 'on', true);
    delete from public.diary_entries where id = b.entry_id;
    perform set_config('app.diary_booking', 'off', true);
  end if;
  insert into public.notifications (user_id, type, reference_id, body)
  values (b.keeper_id, 'diary_booking', b.id,
          b.asked_by_name || case when b.status = 'approved' then ' cancelled the meeting ' else ' no longer needs to meet ' end
          || public.diary_when(b.starts_at, b.ends_at) || '.');
end;
$function$;
revoke all on function public.diary_book_cancel(uuid) from public, anon;
grant execute on function public.diary_book_cancel(uuid) to authenticated;

-- The keeper deleting a booked meeting cancels it; moving it moves it. The asker is told either way.
create or replace function public.diary_entry_booking_follows()
returns trigger
language plpgsql
security definer
set search_path = public
as $function$
declare
  b record;
begin
  if tg_op = 'DELETE' then
    for b in
      update public.diary_bookings set status = 'cancelled', cancelled_by = auth.uid()
      where entry_id = old.id and status = 'approved' and ends_at > now()
      returning id, asked_by, keeper_name, starts_at, ends_at
    loop
      insert into public.notifications (user_id, type, reference_id, body)
      values (b.asked_by, 'diary_booking', b.id, b.keeper_name || ' cancelled your meeting ' || public.diary_when(b.starts_at, b.ends_at) || '.');
    end loop;
    return old;
  end if;
  if new.starts_at is distinct from old.starts_at or new.ends_at is distinct from old.ends_at then
    for b in
      update public.diary_bookings set starts_at = new.starts_at, ends_at = new.ends_at
      where entry_id = new.id and status = 'approved'
      returning id, asked_by, keeper_name
    loop
      insert into public.notifications (user_id, type, reference_id, body)
      values (b.asked_by, 'diary_booking', b.id, b.keeper_name || ' moved your meeting to ' || public.diary_when(new.starts_at, new.ends_at) || '.');
    end loop;
  end if;
  return new;
end;
$function$;
-- Before the delete, not after: the booking's own key to the entry is cleared by a trigger of its own
-- that would otherwise run first, and the meeting could no longer be found.
drop trigger if exists diary_entries_booking_follows on public.diary_entries;
drop trigger if exists diary_entries_booking_gone on public.diary_entries;
create trigger diary_entries_booking_gone
  before delete on public.diary_entries
  for each row execute function public.diary_entry_booking_follows();
drop trigger if exists diary_entries_booking_moved on public.diary_entries;
create trigger diary_entries_booking_moved
  after update of starts_at, ends_at on public.diary_entries
  for each row execute function public.diary_entry_booking_follows();

-- Restated from 0359: a meeting cancelled by its asker is not "deleted", so not binned.
create or replace function public.diary_entry_to_bin()
returns trigger
language plpgsql
security definer
set search_path = public
as $function$
begin
  -- Only what somebody deletes: a keeper's account going takes its diary with it, and that is not binned.
  if auth.uid() is not null and coalesce(current_setting('app.diary_booking', true), 'off') <> 'on' then
    insert into public.recycle_bin (kind, item_id, label, about, data, deleted_by, deleted_by_name)
    values (
      'diary_entry', old.id,
      old.title || ' · ' || to_char(old.starts_at at time zone 'Europe/London', 'FMDy FMDD FMMon YYYY'),
      array[old.owner_id],
      to_jsonb(old),
      auth.uid(), public.expense_person_name(auth.uid()));
  end if;
  return old;
end;
$function$;

-- A request asked or answered shows at once, on the asker's screen and the keeper's.
drop trigger if exists diary_bookings_live on public.diary_bookings;
create trigger diary_bookings_live after insert or update or delete on public.diary_bookings
  for each statement execute function public.live_table_changed();

notify pgrst, 'reload schema';
select public.migration_done(362, '0362_book_time_in_the_pastors_diary', 'de022cd3940ea628ef4b2304e585e6aef57169c8efe0ed5ab996812dd6a02d0a');
