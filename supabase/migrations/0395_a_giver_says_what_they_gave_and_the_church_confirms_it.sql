-- 0395: a giver says what they gave, and the church confirms it.
--
-- The Owner, 10 December 2026, having given through the PayPal link and found
-- nothing recorded: "What if someone clicks PayPal and when they come back
-- they're asked if they paid and how much etc ? Wouldn't that work".
--
-- It would, with one thing kept true: the giving records are what the church
-- received, and what somebody says they gave is not that until somebody has
-- seen the money. So what a giver says is a REPORT, kept beside the gifts and
-- never among them. It is in no total, no statement and no Gift Aid claim.
-- Whoever keeps the records confirms it against PayPal or the bank, and only
-- then is there a gift: made by `gift_save()` as any other, or, where the bank
-- statement had already brought the same money in, the report is tied to
-- the gift that is there and no second one is made.
--
--   * `gift_reports`: who, how much, the day, how it was given, the fund, the
--     link it was given through, a note; `waiting` until it is `confirmed`
--     (with the gift), `declined` (with why) or `withdrawn` by the giver.
--     Read by the giver whose it is and by whoever keeps the records; written
--     only through the functions.
--   * `gift_report_mine()`: any member who may open Giving. It puts them on
--     the records if they are not (as their giving reference does). Not for a
--     day to come, nor one more than a year gone; ten waiting at most; the
--     same gift said twice is one report.
--   * `gift_report_withdraw()`: the giver, while it waits.
--   * `gift_report_confirm()` / `gift_report_decline()`: `giving.records`.
--     Confirming may correct the amount, the day, the method and the fund to
--     what the money really was.
--   * `my_open_requests()`: one line on the Dashboard of whoever keeps the
--     records while any report waits. Copied whole from 0390 with that
--     branch added; the next change to it starts from this one.
--
-- Nobody is sent anything: the giver reads where their report stands on
-- their own Giving page, and the keeper reads the Dashboard.

create table if not exists public.gift_reports (
  id uuid primary key default gen_random_uuid(),
  giver_id uuid not null references public.givers(id) on delete cascade,
  amount_pence integer not null check (amount_pence > 0 and amount_pence <= 10000000),
  given_on date not null,
  method text not null check (method in ('bank', 'standing_order', 'card', 'cash', 'cheque', 'other')),
  fund text not null default 'General' check (char_length(btrim(fund)) between 1 and 40),
  via text check (via is null or char_length(via) <= 60),
  note text check (note is null or char_length(note) <= 300),
  status text not null default 'waiting' check (status in ('waiting', 'confirmed', 'declined', 'withdrawn')),
  gift_id uuid references public.gifts(id) on delete set null,
  decided_by uuid references public.profiles(id) on delete set null,
  decided_by_name text,
  decided_at timestamptz,
  reason text check (reason is null or char_length(reason) <= 300),
  created_at timestamptz not null default now()
);
comment on table public.gift_reports is
  'What a giver says they gave (0395): not a gift until whoever keeps the records confirms it. In no total and no Gift Aid claim.';
create index if not exists gift_reports_waiting on public.gift_reports (status, created_at);
create index if not exists gift_reports_giver on public.gift_reports (giver_id, created_at);
alter table public.gift_reports enable row level security;
revoke all on public.gift_reports from anon;
revoke insert, update, delete, truncate on public.gift_reports from authenticated;
grant select on public.gift_reports to authenticated;
-- The app is told as reports change, so the keeper's list and the giver's own follow (lib/liveTables).
drop trigger if exists gift_reports_live on public.gift_reports;
create trigger gift_reports_live after insert or update or delete on public.gift_reports
  for each statement execute function public.live_table_changed();
drop policy if exists gift_reports_read on public.gift_reports;
create policy gift_reports_read on public.gift_reports
  for select to authenticated using (
    public.may(auth.uid(), 'giving.records')
    or exists (select 1 from public.givers g where g.id = gift_reports.giver_id and g.user_id = auth.uid()));

create or replace function public.gift_report_mine(
  p_amount_pence integer,
  p_given_on date,
  p_method text,
  p_fund text default null,
  p_via text default null,
  p_note text default null
)
returns uuid
language plpgsql
security definer
set search_path = public
as $function$
declare
  uid uuid := auth.uid();
  v_giver uuid;
  v_fund text := coalesce(nullif(btrim(coalesce(p_fund, '')), ''), 'General');
  v_via text := nullif(left(btrim(coalesce(p_via, '')), 60), '');
  v_note text := nullif(btrim(coalesce(p_note, '')), '');
  made uuid;
begin
  if uid is null or public.account_is_blocked(uid) then
    raise exception 'Sign in first.' using errcode = '42501';
  end if;
  if not public.can_open_page(uid, 'giving') then
    raise exception 'Giving is not open to you.' using errcode = '42501';
  end if;
  if p_amount_pence is null or p_amount_pence <= 0 then
    raise exception 'Say how much you gave.' using errcode = '22023';
  end if;
  if p_amount_pence > 10000000 then
    raise exception 'That is more than one gift is recorded as here. Ask whoever keeps the giving records to add it.' using errcode = '22023';
  end if;
  if p_given_on is null or p_given_on > current_date then
    raise exception 'A gift is given on a day that has come.' using errcode = '22023';
  end if;
  if p_given_on < (current_date - interval '1 year')::date then
    raise exception 'That is more than a year ago. Ask whoever keeps the giving records to add it.' using errcode = '22023';
  end if;
  if p_method is null or p_method not in ('bank', 'standing_order', 'card', 'cash', 'cheque', 'other') then
    raise exception 'Say how you gave it.' using errcode = '22023';
  end if;
  if char_length(v_fund) > 40 then
    raise exception 'Keep what it was for to 40 letters.' using errcode = '22023';
  end if;
  if char_length(coalesce(v_note, '')) > 300 then
    raise exception 'Keep the note to 300 letters.' using errcode = '22023';
  end if;
  v_giver := public.giving_me();

  -- Said twice (a second press, the page opened in two places): the one report.
  select r.id into made from public.gift_reports r
   where r.giver_id = v_giver and r.status = 'waiting' and r.amount_pence = p_amount_pence
     and r.given_on = p_given_on and r.method = p_method
   order by r.created_at limit 1;
  if made is not null then
    return made;
  end if;
  if (select count(*) from public.gift_reports r where r.giver_id = v_giver and r.status = 'waiting') >= 10 then
    raise exception 'You have ten gifts waiting to be confirmed already. Give the church time to catch up.' using errcode = '22023';
  end if;
  insert into public.gift_reports (giver_id, amount_pence, given_on, method, fund, via, note)
  values (v_giver, p_amount_pence, p_given_on, p_method, v_fund, v_via, v_note)
  returning id into made;
  return made;
end;
$function$;
revoke all on function public.gift_report_mine(integer, date, text, text, text, text) from public, anon;
grant execute on function public.gift_report_mine(integer, date, text, text, text, text) to authenticated;

create or replace function public.gift_report_withdraw(p_report uuid)
returns void
language plpgsql
security definer
set search_path = public
as $function$
declare
  uid uuid := auth.uid();
  r public.gift_reports%rowtype;
begin
  if uid is null then
    raise exception 'Sign in first.' using errcode = '42501';
  end if;
  select x.* into r from public.gift_reports x join public.givers g on g.id = x.giver_id
   where x.id = p_report and g.user_id = uid for update of x;
  if not found then
    raise exception 'That is not a gift you told the church about.' using errcode = '22023';
  end if;
  if r.status <> 'waiting' then
    raise exception 'It has already been looked at.' using errcode = '22023';
  end if;
  update public.gift_reports set status = 'withdrawn', decided_at = now() where id = p_report;
end;
$function$;
revoke all on function public.gift_report_withdraw(uuid) from public, anon;
grant execute on function public.gift_report_withdraw(uuid) to authenticated;

-- Confirming: the money has been seen. With `p_gift`, it is already on the records (the bank
-- statement brought it in) and the report is tied to that gift; without, the gift is made here,
-- with anything the keeper corrected to what the money really was.
create or replace function public.gift_report_confirm(
  p_report uuid,
  p_amount_pence integer default null,
  p_given_on date default null,
  p_method text default null,
  p_fund text default null,
  p_gift uuid default null
)
returns uuid
language plpgsql
security definer
set search_path = public
as $function$
declare
  uid uuid := auth.uid();
  r public.gift_reports%rowtype;
  v_gift uuid;
begin
  perform public.giving_keeper();
  select * into r from public.gift_reports where id = p_report for update;
  if not found then
    raise exception 'That report is not there.' using errcode = '22023';
  end if;
  if r.status <> 'waiting' then
    raise exception 'That report has already been dealt with.' using errcode = '22023';
  end if;
  if p_gift is not null then
    if not exists (select 1 from public.gifts g where g.id = p_gift and g.giver_id = r.giver_id) then
      raise exception 'That gift is not this giver’s.' using errcode = '22023';
    end if;
    if exists (select 1 from public.gift_reports x where x.gift_id = p_gift) then
      raise exception 'Another report is already tied to that gift.' using errcode = '22023';
    end if;
    v_gift := p_gift;
  else
    v_gift := public.gift_save(null, r.giver_id, coalesce(p_amount_pence, r.amount_pence), coalesce(p_given_on, r.given_on),
      coalesce(p_method, r.method), coalesce(nullif(btrim(coalesce(p_fund, '')), ''), r.fund), true,
      left('Told to the church by the giver' || coalesce(', through ' || r.via, '') || coalesce(': ' || r.note, ''), 300));
  end if;
  update public.gift_reports set status = 'confirmed', gift_id = v_gift, decided_by = uid,
    decided_by_name = public.expense_person_name(uid), decided_at = now() where id = p_report;
  return v_gift;
end;
$function$;
revoke all on function public.gift_report_confirm(uuid, integer, date, text, text, uuid) from public, anon;
grant execute on function public.gift_report_confirm(uuid, integer, date, text, text, uuid) to authenticated;

create or replace function public.gift_report_decline(p_report uuid, p_reason text)
returns void
language plpgsql
security definer
set search_path = public
as $function$
declare
  uid uuid := auth.uid();
  r public.gift_reports%rowtype;
  v_reason text := nullif(btrim(coalesce(p_reason, '')), '');
begin
  perform public.giving_keeper();
  if v_reason is null then
    raise exception 'Say why: the giver reads it.' using errcode = '22023';
  end if;
  select * into r from public.gift_reports where id = p_report for update;
  if not found then
    raise exception 'That report is not there.' using errcode = '22023';
  end if;
  if r.status <> 'waiting' then
    raise exception 'That report has already been dealt with.' using errcode = '22023';
  end if;
  update public.gift_reports set status = 'declined', reason = left(v_reason, 300), decided_by = uid,
    decided_by_name = public.expense_person_name(uid), decided_at = now() where id = p_report;
end;
$function$;
revoke all on function public.gift_report_decline(uuid, text) from public, anon;
grant execute on function public.gift_report_decline(uuid, text) to authenticated;

-- The Dashboard's list, copied whole from 0390 with the last branch added.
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
    and r.taken_by = me.uid

  union all

  -- A report on a call, in and waiting to be read (0383): for whoever oversees calls, until they
  -- close the request or send it back. Whoever call_overseers() names: not the Owner as Owner,
  -- unless nobody else oversees calls, so a report is never left with nobody to read it.
  select 'call_report'::text, r.id, r.asked_by_name,
         coalesce(r.taken_by_name, 'Somebody') || ' called them and wrote a report',
         null::date, null::timestamptz, coalesce(r.reported_at, r.updated_at)
  from public.call_requests r, me
  where me.uid is not null
    and r.status = 'reported'
    and r.asked_by is distinct from me.uid
    and me.uid in (select public.call_overseers())

  union all

  -- Your own Gift Aid declaration, a year on from when it was made or last said to be right
  -- (0390): until you say it still is, change your details, or cancel it.
  select 'gift_aid_check'::text, d.id, 'Your Gift Aid declaration',
         'Is it still right? You pay enough UK tax, and your name and address are the same',
         null::date, null::timestamptz,
         (coalesce(d.confirmed_on, d.made_on) + interval '1 year')::timestamptz
  from public.gift_aid_declarations d
  join public.givers v on v.id = d.giver_id
  cross join me
  where me.uid is not null
    and v.user_id = me.uid
    and d.cancelled_on is null
    and coalesce(d.confirmed_on, d.made_on) <= (current_date - interval '1 year')::date
    and public.can_open_page(me.uid, 'giving')

  union all

  -- Gifts that givers have told the church about and nobody has confirmed yet (0395): one line
  -- for whoever keeps the giving records, however many wait, until each is confirmed or
  -- turned down. The oldest decides how long it has been waiting.
  select 'gift_report'::text, (array_agg(r.id order by r.created_at))[1], 'Gifts to confirm',
         case count(*) when 1 then '1 gift a giver told the church about is waiting to be confirmed'
              else count(*) || ' gifts givers told the church about are waiting to be confirmed' end,
         null::date, null::timestamptz, min(r.created_at)
  from public.gift_reports r, me
  where me.uid is not null
    and r.status = 'waiting'
    and public.may(me.uid, 'giving.records')
  group by me.uid;
$$;
revoke all on function public.my_open_requests() from public, anon;
grant execute on function public.my_open_requests() to authenticated;

notify pgrst, 'reload schema';
select public.migration_done(395, '0395_a_giver_says_what_they_gave_and_the_church_confirms_it', 'e6280ce45fbaca2a0c2df7bb196ebc207c04139437c3d51821e18c59dcbc8064');
