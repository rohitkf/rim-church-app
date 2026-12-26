-- 0421: church teams beside the service teams, and a claim's category may have approvers of its own who are asked first.
--
-- The Owner, 26 December 2026: "the teams page in church shows the church departments or teams. But not everyone is like
-- responsible for the service ... church also has like church staff, church office team, church mission team, food team,
-- purchase team, events team and so on. Is there a way we can ... segregate the service related teams from the general ones".
-- And: "if the expense claim is from any team but the claim is for food, then it should go to the food team for approval and
-- only then the team head and so on." Then: "we could pre assign which team(s) it goes to first for approval for expense claims
-- based on the category they choose. Like for example we can set pastors and food team as approvers under the food and hospitality
-- category ... we could add custom approvers as well to control who this goes to".
--
--   1  departments.kind: 'service' (on the rota, asked who can serve, called for a time) or 'church' (none of those). Every
--      team there was is a service team. A church team has members, Heads and rights of its own like any other
--   2  the reminders and call times that went to every team go to the service teams
--   3  the six church teams the Owner named, empty: nobody is told and nobody gets a right from this
--   4  a category's approvers: teams (their Heads and Assisting Heads), the Pastors, people by name, or none. Any one of them
--      approves a claim under it, before the raiser's own Team Head. Kept by whoever keeps the categories (claims.decide: the
--      Pastors, the Owner, the Admins, the final approvers). With nobody to ask, or only the raiser, it is passed over, so no
--      claim waits on nobody
--   5  the claim stays 'raised' while it is with them, and expense_claim_first_people() answers with them: whatever asks who a
--      claim is with (reading, the bell, the stand-in, the buttons) follows

-- 1 -- two kinds of team ---------------------------------------------------------------------------
alter table public.departments add column if not exists kind text not null default 'service';
alter table public.departments drop constraint if exists departments_kind_check;
alter table public.departments add constraint departments_kind_check check (kind in ('service', 'church'));
-- The team that signs off the running order, and the one that keeps the set lists, serve at services.
alter table public.departments drop constraint if exists departments_service_jobs_check;
alter table public.departments add constraint departments_service_jobs_check check (kind = 'service' or not (is_service_flow or is_worship));

create or replace function public.is_service_team(p_team uuid)
returns boolean language sql stable security definer set search_path to 'public' as $function$
  select exists (select 1 from public.departments d where d.id = p_team and d.kind = 'service')
$function$;

CREATE OR REPLACE FUNCTION public.add_coordinator_role_to_new_department()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  -- A rota role, so for a team that serves at services (0421).
  if new.kind = 'service' then
    perform public.ensure_coordinator_role(new.id);
  end if;
  return new;
end;
$function$;

-- A church team made a service team gets the rota role it did not start with.
drop trigger if exists departments_kind_gets_a_coordinator on public.departments;
create trigger departments_kind_gets_a_coordinator after update of kind on public.departments
  for each row when (new.kind = 'service' and old.kind <> 'service') execute function public.add_coordinator_role_to_new_department();

-- 2 -- asked and called: the service teams ---------------------------------------------------------
CREATE OR REPLACE FUNCTION public.awaiting_availability(dept_id uuid, svc_id uuid)
 RETURNS TABLE(user_id uuid)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select m.user_id
  from public.department_members m
  where m.department_id = dept_id
    and m.member_type = 'core'
    and public.is_service_team(dept_id)
    and not exists (
      select 1 from public.availability a
      where a.user_id = m.user_id
        and a.department_id = dept_id
        and a.service_id = svc_id
    );
$function$;

CREATE OR REPLACE FUNCTION public.remind_unanswered_availability()
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  total integer := 0;
  sent integer;
  svc record;
  ahead integer := coalesce((select availability_reminder_hours from public.app_settings limit 1), 24);
  today date := (now() at time zone public.church_timezone())::date;
begin
  -- Never, or not now: nobody's phone goes in the night.
  if ahead = 0 or not public.church_is_awake() then
    return 0;
  end if;
  for svc in
    select s.id from public.services s
    -- A deadline is at most a week before its service and a reminder at
    -- most a week before that: nothing further out can be due.
    where s.date >= today and s.date <= today + 15
      and not public.availability_is_closed(s.id)
      and public.church_waking_moment(public.availability_closes_at(s.id) - make_interval(hours => ahead), 'earlier') <= now()
  loop
    insert into public.notifications (user_id, type, reference_id, body)
    select w.user_id, 'availability_reminder', svc.id, public.availability_reminder_text(w.user_id, svc.id)
    from (
      select distinct m.user_id
      from public.department_members m
      where m.member_type = 'core'
        and public.is_service_team(m.department_id)
        and not exists (
          select 1 from public.availability a
          where a.user_id = m.user_id
            and a.department_id = m.department_id
            and a.service_id = svc.id
        )
    ) w
    where public.can_open_page(w.user_id, 'availability')
      and not exists (
        select 1 from public.notifications n
        where n.user_id = w.user_id
          and n.type = 'availability_reminder'
          and n.reference_id = svc.id
          and (n.read_boolean = false or n.created_at > now() - interval '6 days')
      );
    get diagnostics sent = row_count;
    total := total + sent;
  end loop;
  return total;
end;
$function$;

CREATE OR REPLACE FUNCTION public.nudge_availability_all(svc_id uuid)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  inserted integer;
begin
  if not public.may(auth.uid(), 'avail.nudge', null, svc_id) then
    raise exception 'Reminding every team is not open to you.' using errcode = '42501';
  end if;
  if public.service_has_finished(svc_id) then
    raise exception 'That service has finished — there is nothing left to answer for.';
  end if;

  insert into public.notifications (user_id, type, reference_id, body)
  select w.user_id, 'availability_reminder', svc_id, public.availability_reminder_text(w.user_id, svc_id)
  from (
    select distinct m.user_id
    from public.department_members m
    where m.member_type = 'core'
      and public.is_service_team(m.department_id)
      and not exists (
        select 1 from public.availability a
        where a.user_id = m.user_id and a.department_id = m.department_id and a.service_id = svc_id
      )
  ) w
  where w.user_id <> auth.uid()
    and not exists (
      select 1 from public.notifications n
      where n.user_id = w.user_id
        and n.type = 'availability_reminder'
        and n.reference_id = svc_id
        and (n.read_boolean = false or n.created_at > now() - interval '6 hours')
    );
  get diagnostics inserted = row_count;
  return inserted;
end;
$function$;

CREATE OR REPLACE FUNCTION public.availability_reminder_text(uid uuid, svc uuid)
 RETURNS text
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  with waiting as (
    select d.name
    from public.department_members m
    join public.departments d on d.id = m.department_id
    where m.user_id = uid
      and m.member_type = 'core'
      and d.kind = 'service'
      and not exists (
        select 1 from public.availability a
        where a.user_id = uid and a.department_id = m.department_id and a.service_id = svc
      )
  ), named as (
    select count(*) as n,
           array_agg(name order by name) as names
    from waiting
  )
  select case when named.n = 0 then null else
    format(
      'Can you serve at the %s on %s? %s %s waiting on your %s.%s',
      s.service_type,
      to_char(s.date, 'FMDay FMDD FMMonth'),
      case when named.n = 1 then named.names[1]
           else array_to_string(named.names[1:named.n - 1], ', ') || ' and ' || named.names[named.n] end,
      case when named.n = 1 then 'is' else 'are' end,
      case when named.n = 1 then 'answer' else 'answers' end,
      -- When, on the church's clock: a deadline nobody is told is one they miss.
      coalesce(' Answers close ' || to_char(public.availability_closes_at(svc) at time zone public.church_timezone(), 'FMDay "at" HH24:MI') || '.', '')
    ) end
  from named, public.services s
  where s.id = svc;
$function$;

CREATE OR REPLACE FUNCTION public.availability_closed_line(dept uuid, svc uuid)
 RETURNS text
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  with asked as (
    select m.user_id,
           coalesce(nullif(btrim(coalesce(p.first_name, '') || ' ' || coalesce(p.last_name, '')), ''), 'Somebody') as name,
           (select a.status::text from public.availability a
             where a.user_id = m.user_id and a.department_id = m.department_id and a.service_id = svc) as said
    from public.department_members m
    left join public.profiles p on p.id = m.user_id
    where m.department_id = dept and m.member_type = 'core' and public.is_service_team(dept)
  ), counted as (
    select count(*) as n,
           count(*) filter (where said = 'available') as yes,
           count(*) filter (where said = 'tentative') as maybe,
           count(*) filter (where said = 'unavailable') as no,
           count(*) filter (where said is null) as silent,
           array_agg(name order by name) filter (where said is null) as names
    from asked
  )
  select case when c.n = 0 then null else
    (select d.name from public.departments d where d.id = dept) || ': '
      || c.yes || ' yes'
      || case when c.maybe > 0 then ', ' || c.maybe || ' maybe' else '' end
      || ', ' || c.no || ' no'
      || case when c.silent = 0 then ', everybody answered'
              else ', ' || c.silent || ' not answered ('
                || array_to_string(c.names[1:5], ', ')
                || case when c.silent > 5 then ' and ' || (c.silent - 5) || ' more' else '' end || ')' end
      || '.' end
  from counted c;
$function$;

CREATE OR REPLACE FUNCTION public.my_open_requests()
 RETURNS TABLE(kind text, ref_id uuid, title text, detail text, on_date date, due_at timestamp with time zone, created_at timestamp with time zone)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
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
    -- A poll answered in words is answered once the words are in (0407).
    and not exists (
      select 1 from public.team_poll_answers a where a.poll_id = p.id and a.user_id = me.uid
    )

  union all

  -- Can I serve? Asked of a team's core members.
  select 'availability'::text, s.id, s.service_type, string_agg(d.name, ', ' order by d.name),
         s.date, public.availability_closes_at(s.id), null::timestamptz
  from public.services s
  join public.department_members m on m.member_type = 'core'
  join public.departments d on d.id = m.department_id and d.kind = 'service'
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
$function$;

CREATE OR REPLACE FUNCTION public.call_times_text(uid uuid, d date)
 RETURNS text
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select 'Call times for ' || public.call_time_day(d) || ': '
         || string_agg(dp.name || ' ' || to_char(public.call_time_on(dp.id, d), 'HH24:MI'), ', ' order by public.call_time_on(dp.id, d), dp.name)
         || '.'
  from public.departments dp
  where dp.kind = 'service' and exists (select 1 from public.team_people(dp.id) p where p.user_id = uid)
  having count(*) > 0;
$function$;

-- 3 -- the church teams ----------------------------------------------------------------------------
insert into public.departments (name, kind, color)
select t.name, 'church', t.color
from (values
  ('Church Staff', '#64748b'),
  ('Church Office', '#0ea5e9'),
  ('Church Missions', '#10b981'),
  ('Food Team', '#f97316'),
  ('Purchase Team', '#8b5cf6'),
  ('Events Team', '#ec4899')) t(name, color)
where not exists (select 1 from public.departments d where lower(btrim(d.name)) = lower(t.name));

-- 4 -- a category's approvers ----------------------------------------------------------------------
-- On the category itself: read, written and refused as its name is (0352). An id of a team or a person since gone asks nobody.
alter table public.expense_claim_categories add column if not exists approver_teams uuid[] not null default '{}';
alter table public.expense_claim_categories add column if not exists approver_people uuid[] not null default '{}';
alter table public.expense_claim_categories add column if not exists approver_pastors boolean not null default false;
alter table public.expense_claim_categories drop constraint if exists expense_claim_categories_approvers_check;
alter table public.expense_claim_categories add constraint expense_claim_categories_approvers_check
  check (cardinality(approver_teams) <= 50 and cardinality(approver_people) <= 50);
alter table public.expense_claims add column if not exists category_ok uuid[] not null default '{}';
comment on column public.expense_claims.category_ok is 'The categories it has been approved for, in the order it was (0421).';

update public.expense_claim_categories k set approver_teams = array[d.id]
from public.departments d
where k.name = 'Food and hospitality' and k.approver_teams = '{}' and d.name = 'Food Team' and d.kind = 'church';

alter table public.expense_claim_events drop constraint if exists expense_claim_events_kind_check;
alter table public.expense_claim_events add constraint expense_claim_events_kind_check
  check (kind in ('raised', 'edited', 'file_added', 'checked', 'asked', 'answered', 'approved', 'rejected', 'paid', 'closed', 'bank_wiped',
                  'first_approved', 'proof_added', 'stand_in_asked', 'stand_in_set', 'stand_in_declined', 'emailed', 'email_failed',
                  'category_approved'));

-- Who a category goes to first: whoever could open the claim, as with a stand-in (0416).
create or replace function public.expense_category_people(p_category uuid)
returns setof uuid language sql stable security definer set search_path to 'public' as $function$
  select x.id
  from public.expense_claim_categories k
  cross join lateral (
    select r.user_id as id from public.user_roles r
    where r.department_id = any(k.approver_teams) and r.role_type in ('department_head', 'assisting_head')
    union
    select p.id from public.profiles p where p.id = any(k.approver_people) or (k.approver_pastors and public.is_pastor(p.id))
  ) x
  where k.id = p_category and not public.account_is_blocked(x.id)
    and (public.may(x.id, 'claims.raise') or public.expense_claims_sees_all(x.id))
$function$;

-- The categories a claim is approved for first, in the order they are asked: those it has been, then, while it waits, those still to.
create or replace function public.expense_claim_category_stages(p_claim uuid)
returns table (category_id uuid, name text, done boolean, sort bigint)
language sql stable security definer set search_path to 'public' as $function$
  select t.id, t.name, t.done, row_number() over (order by not t.done, t.pos, t.name)
  from (
    select k.id, k.name, true as done, array_position(c.category_ok, k.id) as pos
    from public.expense_claims c
    join public.expense_claim_categories k on k.id = any(c.category_ok)
    where c.id = p_claim
    union all
    select k.id, k.name, false, k.position
    from public.expense_claims c
    join public.expense_claim_categories k on k.id in (select i.category_id from public.expense_claim_items i where i.claim_id = c.id)
    where c.id = p_claim
      and (c.status = 'raised' or (c.status = 'question' and c.held_status = 'raised'))
      and k.id <> all(c.category_ok)
      and exists (select 1 from public.expense_category_people(k.id) x(id) where x.id is distinct from c.raised_by and x.id is distinct from c.owed_to)
  ) t
$function$;

-- The one it is with now, or null.
create or replace function public.expense_claim_category_now(p_claim uuid)
returns uuid language sql stable security definer set search_path to 'public' as $function$
  select t.category_id from public.expense_claim_category_stages(p_claim) t where not t.done order by t.sort limit 1
$function$;

create or replace function public.expense_claim_first_people(p_claim uuid)
returns setof uuid language sql stable security definer set search_path to 'public' as $function$
  select x.id
  from public.expense_claims c
  cross join lateral (select public.expense_claim_category_now(c.id) as category) w
  cross join lateral (
    select c.stand_in as id where c.stand_in_status = 'set' and c.stand_in is not null
    union
    -- Whoever its category goes to, while it is with them (0421); then the raiser's own team.
    select p from public.expense_category_people(w.category) p
    union
    select r.user_id from public.user_roles r
    where w.category is null and r.department_id = c.department_id and r.role_type in ('department_head', 'assisting_head')
  ) x
  where c.id = p_claim and x.id is distinct from c.raised_by and x.id is distinct from c.owed_to
    and not public.account_is_blocked(x.id)
$function$;

-- After a change to a waiting claim: with somebody else than it was? Then whoever stood in did so for the old ones, and the
-- new ones are told.
create or replace function public.expense_claim_stage_moved(p_claim uuid, p_was uuid, p_uid uuid, p_tell boolean)
returns void language plpgsql security definer set search_path to 'public' as $function$
declare
  c public.expense_claims%rowtype;
begin
  select * into c from public.expense_claims where id = p_claim;
  if not (c.status = 'raised' or (c.status = 'question' and c.held_status = 'raised'))
     or public.expense_claim_category_now(p_claim) is not distinct from p_was then
    return;
  end if;
  update public.expense_claims
     set stand_in_status = null, stand_in = null, stand_in_set_by = null, stand_in_reason = null, stand_in_suggested = null
   where id = p_claim;
  if p_tell and c.announced_at is not null and exists (select 1 from public.expense_claim_first_people(p_claim)) then
    perform public.expense_tell_reviewers('any', p_uid, p_claim,
      'Expense claim ' || c.number || ' (' || public.expense_money(c.amount_pence) || ') from ' || c.raised_by_name || ' was changed and is now for you to approve.');
  end if;
end;
$function$;

CREATE OR REPLACE FUNCTION public.expense_claim_readable(uid uuid, claim uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select uid is not null and not public.account_is_blocked(uid) and (
    exists (select 1 from public.expense_claims c where c.id = claim and (c.raised_by = uid or c.checked_by = uid or c.decided_by = uid))
    -- Whoever approved it for its category keeps it, as whoever approved it for the raiser's own team does (0421).
    or exists (select 1 from public.expense_claim_events e where e.claim_id = claim and e.kind = 'category_approved' and e.by_id = uid)
    or public.expense_claims_sees_all(uid)
    or (exists (select 1 from public.expense_claims c where c.id = claim and (c.status = 'raised' or (c.status = 'question' and c.held_status = 'raised')))
        and uid in (select f from public.expense_claim_first_people(claim) f))
  )
$function$;

drop function if exists public.expense_claim_stages();
CREATE OR REPLACE FUNCTION public.expense_claim_stages()
 RETURNS TABLE(claim_id uuid, first_people text[], first_mine boolean, final_people text[], pay_people text[], stand_in_status text, stand_in_reason text, stand_in_suggested uuid, stand_in_suggested_name text, stand_in_name text, categories jsonb, own_team boolean)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  with who as materialized (
    select p.id, public.expense_person_name(p.id) as name, public.may(p.id, 'claims.decide') as decides,
           public.may(p.id, 'claims.handle') as handles
    from public.profiles p
  )
  select c.id,
    coalesce((select array_agg(w.name order by w.name) from who w where w.id in (select f from public.expense_claim_first_people(c.id) f)), '{}'),
    auth.uid() in (select f from public.expense_claim_first_people(c.id) f),
    coalesce((select array_agg(w.name order by w.name) from who w
              where w.decides and w.id is distinct from c.raised_by and w.id is distinct from c.owed_to and w.id is distinct from c.checked_by), '{}'),
    coalesce((select array_agg(w.name order by w.name) from who w
              where (w.decides or w.handles) and w.id is distinct from c.raised_by and w.id is distinct from c.owed_to and w.id is distinct from c.decided_by), '{}'),
    c.stand_in_status, c.stand_in_reason, c.stand_in_suggested,
    public.expense_person_name(c.stand_in_suggested), public.expense_person_name(c.stand_in),
    coalesce((select jsonb_agg(jsonb_build_object('id', t.category_id, 'name', t.name, 'done', t.done) order by t.sort) from public.expense_claim_category_stages(c.id) t), '[]'::jsonb),
    -- Whether the raiser's own team has somebody to ask, after a category's approvers if there are any (0421).
    exists (select 1 from public.user_roles r
            where r.department_id = c.department_id and r.role_type in ('department_head', 'assisting_head')
              and r.user_id is distinct from c.raised_by and r.user_id is distinct from c.owed_to
              and not public.account_is_blocked(r.user_id))
  from public.expense_claims c
  where public.expense_claim_readable(auth.uid(), c.id)
$function$;

drop function if exists public.expense_claim_route(uuid, uuid);
CREATE OR REPLACE FUNCTION public.expense_claim_route(p_department uuid, p_owed_to uuid DEFAULT NULL::uuid, p_categories uuid[] DEFAULT NULL::uuid[])
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select jsonb_build_object(
    -- Who its categories go to before the raiser's own team (0421).
    'category', coalesce((
      select jsonb_agg(jsonb_build_object('name', t.name, 'people', t.people) order by t.position, t.name) from (
        select k.name, k.position, array_agg(public.expense_person_name(x.id) order by public.expense_person_name(x.id)) as people
        from public.expense_claim_categories k
        cross join lateral public.expense_category_people(k.id) x(id)
        where k.id = any(p_categories) and x.id is distinct from auth.uid() and x.id is distinct from p_owed_to
        group by k.id, k.name, k.position) t), '[]'::jsonb),
    'first', coalesce((
      select jsonb_agg(n order by n) from (
        select distinct public.expense_person_name(r.user_id) as n
        from public.user_roles r
        where r.department_id = p_department and r.role_type in ('department_head', 'assisting_head')
          and r.user_id is distinct from auth.uid() and r.user_id is distinct from p_owed_to
          and not public.account_is_blocked(r.user_id)) s), '[]'::jsonb),
    'final', coalesce((
      select jsonb_agg(public.expense_person_name(p.id) order by public.expense_person_name(p.id))
      from public.profiles p
      where p.id is distinct from auth.uid() and p.id is distinct from p_owed_to and public.may(p.id, 'claims.decide')), '[]'::jsonb),
    -- Who somebody they lead may not name as owed it: expense_claim_raise() refuses, so the form does not offer them.
    'not_owed', coalesce((
      select jsonb_agg(distinct r.user_id)
      from public.user_roles r
      where r.department_id = p_department and r.role_type in ('department_head', 'assisting_head')
        and not public.expense_claims_sees_all(auth.uid())
        and not exists (select 1 from public.user_roles me where me.user_id = auth.uid() and me.department_id = p_department and me.role_type in ('department_head', 'assisting_head'))), '[]'::jsonb))
  where auth.uid() is not null and public.may(auth.uid(), 'claims.raise')
    and (public.expense_on_team(auth.uid(), p_department) or public.expense_claims_sees_all(auth.uid()))
$function$;

-- 5 -- moving it on --------------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.expense_claim_step(p_claim uuid, p_step text, p_note text DEFAULT NULL::text)
 RETURNS text
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  uid uuid := auth.uid();
  c public.expense_claims%rowtype;
  me text;
  note text := nullif(btrim(coalesce(p_note, '')), '');
  handles boolean;
  decides boolean;
  is_owner boolean := exists (select 1 from public.app_owner o where o.user_id = auth.uid());
  -- Whoever gives the first approval (0416): the team's Head or Assisting Head, or who stands in for them.
  gives_first boolean;
  at_first boolean;
  label text;
  -- The category whose approvers it is with, if it is (0421).
  v_cat uuid;
  v_cat_name text;
  v_next text;
begin
  if uid is null then
    raise exception 'Sign in first.' using errcode = '42501';
  end if;
  select * into c from public.expense_claims where id = p_claim for update;
  if not found then
    raise exception 'That claim is not there.' using errcode = '22023';
  end if;
  handles := public.may(uid, 'claims.handle');
  decides := public.may(uid, 'claims.decide');
  gives_first := uid in (select f from public.expense_claim_first_people(p_claim) f);
  -- Still with the team: raised, or asked about before anybody approved it.
  at_first := (c.status = 'raised' or (c.status = 'question' and c.held_status = 'raised'))
              and exists (select 1 from public.expense_claim_first_people(p_claim));
  if not (handles or decides or (gives_first and at_first)) then
    raise exception 'Dealing with expense claims is not open to you.' using errcode = '42501';
  end if;
  -- Nobody deals with a claim they raised or are owed, bar the Owner.
  if (c.raised_by = uid or c.owed_to = uid) and not is_owner then
    raise exception 'Somebody else has to deal with a claim of your own.' using errcode = '42501';
  end if;
  if note is not null and char_length(note) > 1000 then
    raise exception 'Keep it under 1,000 characters.' using errcode = '22023';
  end if;
  me := public.expense_person_name(uid);
  label := 'Claim ' || c.number || ' (' || public.expense_money(c.amount_pence) || ')';

  case p_step
    -- The first approval (0416): the team's, before anybody final sees it.
    when 'check' then
      if c.status <> 'raised' then
        raise exception 'The first approval is given while the claim is waiting.' using errcode = '22023';
      end if;
      if not at_first then
        raise exception 'This claim has no Team Head to approve it first, so it goes straight to the final approvers.' using errcode = '22023';
      end if;
      if not gives_first and not is_owner then
        raise exception 'The first approval is for %. A final approver can choose somebody to stand in for them.', public.expense_claim_names(array(select f from public.expense_claim_first_people(p_claim) f)) using errcode = '42501';
      end if;
      if public.expense_claim_receipt_missing(p_claim) then
        raise exception 'Something on this claim has no receipt and no reason for it: ask % for one before approving.', c.raised_by_name using errcode = '22023';
      end if;
      -- With a category's approvers first (0421): one approval sends it on to the next, and whoever is asked for both gives both at once.
      v_cat := public.expense_claim_category_now(p_claim);
      if v_cat is not null then
        while v_cat is not null loop
          update public.expense_claims
             set category_ok = category_ok || v_cat, stand_in_status = null, stand_in = null, stand_in_set_by = null,
                 stand_in_reason = null, stand_in_suggested = null, updated_at = now()
           where id = p_claim;
          v_cat_name := (select k.name from public.expense_claim_categories k where k.id = v_cat);
          insert into public.expense_claim_events (claim_id, kind, by_id, by_name, note)
          values (p_claim, 'category_approved', uid, me, concat_ws(': ', v_cat_name, note));
          v_cat := public.expense_claim_category_now(p_claim);
          exit when uid not in (select f from public.expense_claim_first_people(p_claim) f);
        end loop;
        if exists (select 1 from public.expense_claim_first_people(p_claim))
           and (v_cat is not null or uid not in (select f from public.expense_claim_first_people(p_claim) f)) then
          perform public.expense_tell(c.raised_by, uid, p_claim, label || ' was approved for ' || v_cat_name || ' by ' || me || '. It is now with '
            || public.expense_claim_names(array(select f from public.expense_claim_first_people(p_claim) f)) || '.');
          perform public.expense_tell_reviewers('any', uid, p_claim, label || ' from ' || c.raised_by_name || ' was approved for ' || v_cat_name || ' by ' || me || ' and is now for you to approve.');
          return 'raised';
        end if;
        -- No Team Head to ask after them: theirs is the first approval, so somebody else gives the final one.
        if not exists (select 1 from public.expense_claim_first_people(p_claim)) then
          update public.expense_claims set status = 'checked', checked_by = uid, checked_at = now(), updated_at = now() where id = p_claim;
          perform public.expense_tell(c.raised_by, uid, p_claim, label || ' was approved for ' || v_cat_name || ' by ' || me || '. It is now with the final approvers.');
          perform public.expense_tell_reviewers('claims.decide', uid, p_claim, label || ' from ' || c.raised_by_name || ' was approved for ' || v_cat_name || ' by ' || me || ' and needs your final approval.');
          return 'checked';
        end if;
      end if;
      update public.expense_claims
         set status = 'checked', checked_by = uid, checked_at = now(), updated_at = now(),
             stand_in_status = nullif(stand_in_status, 'asked')
       where id = p_claim;
      v_next := 'checked';
      perform public.expense_tell(c.raised_by, uid, p_claim, label || ' was approved by ' || me || '. It is now with the final approvers.');
      perform public.expense_tell_reviewers('claims.decide', uid, p_claim, label || ' from ' || c.raised_by_name || ' was approved by ' || me || ' and needs your final approval.');

    when 'ask' then
      if c.status not in ('raised', 'checked', 'approved') then
        raise exception 'A question can be asked while the claim is waiting, checked or approved.' using errcode = '22023';
      end if;
      if note is null then
        raise exception 'Write the question.' using errcode = '22023';
      end if;
      update public.expense_claims set held_status = c.status, status = 'question', updated_at = now() where id = p_claim;
      v_next := 'question';
      perform public.expense_tell(c.raised_by, uid, p_claim, me || ' has a question about claim ' || c.number || ': ' || left(note, 120));

    when 'approve' then
      if not decides then
        raise exception 'The final approval is for the final approvers.' using errcode = '42501';
      end if;
      if c.status not in ('raised', 'checked') then
        raise exception 'Only a waiting claim is approved.' using errcode = '22023';
      end if;
      if at_first then
        raise exception 'The team approves this claim first: it is with %.', public.expense_claim_names(array(select f from public.expense_claim_first_people(p_claim) f)) using errcode = '22023';
      end if;
      -- Two people approve every claim (0416): whoever gave the first approval does not give the final one, the Owner aside.
      if c.checked_by = uid and not is_owner then
        raise exception 'You gave the first approval, so somebody else gives the final one.' using errcode = '42501';
      end if;
      -- A receipt or a reason for each item whose category expects one (0352: an honorarium does not; 0403: item by item).
      if public.expense_claim_receipt_missing(p_claim) then
        raise exception 'Something on this claim has no receipt and no reason for it: ask % for one before approving.', c.raised_by_name using errcode = '22023';
      end if;
      -- A payment to a guest, or for somebody's time, waits for the tax declaration (0355).
      if c.tax_declared_at is null and public.expense_claim_needs_declaration(p_claim) then
        raise exception 'This claim needs the tax declaration: % has to accept it on the claim before it is approved.', c.raised_by_name using errcode = '22023';
      end if;
      update public.expense_claims set status = 'approved', decided_by = uid, decided_at = now(), updated_at = now() where id = p_claim;
      v_next := 'approved';
      perform public.expense_tell(c.raised_by, uid, p_claim, label || ' was approved by ' || me || '.');
      if c.owed_to is distinct from c.raised_by then
        perform public.expense_tell(c.owed_to, uid, p_claim, 'The claim for your ' || public.expense_money(c.amount_pence) || ' was approved.');
      end if;
      perform public.expense_tell_reviewers('claims.handle', uid, p_claim, label || ' from ' || c.raised_by_name
        || case when c.church_card then ' is approved. The church card paid, so there is nothing to pay back.' else ' is approved and ready to pay.' end);

    when 'reject' then
      if not decides and not (gives_first and at_first) then
        raise exception 'Rejecting is for whoever the claim is with.' using errcode = '42501';
      end if;
      if c.status not in ('raised', 'checked', 'approved', 'question') then
        raise exception 'A paid or closed claim cannot be rejected.' using errcode = '22023';
      end if;
      if note is null then
        raise exception 'Say why it is rejected.' using errcode = '22023';
      end if;
      update public.expense_claims set status = 'rejected', held_status = null, decided_by = uid, decided_at = now(), reject_reason = note, updated_at = now() where id = p_claim;
      v_next := 'rejected';
      perform public.expense_tell(c.raised_by, uid, p_claim, label || ' was not approved: ' || left(note, 120));
      if c.owed_to is distinct from c.raised_by then
        perform public.expense_tell(c.owed_to, uid, p_claim, 'The claim for your ' || public.expense_money(c.amount_pence) || ' was not approved.');
      end if;

    when 'pay' then
      if not (handles or decides) then
        raise exception 'Marking a claim paid is for the accounts and the final approvers.' using errcode = '42501';
      end if;
      if c.church_card then
        raise exception 'The church card paid for this, so there is nothing to pay back. Close it once it is approved.' using errcode = '22023';
      end if;
      if c.status <> 'approved' then
        raise exception 'A claim is paid once it is approved.' using errcode = '22023';
      end if;
      -- Two people see every payment: whoever approved it is not who pays it (the Owner aside, as everywhere).
      if c.decided_by = uid and not is_owner then
        raise exception 'You approved this claim, so somebody else marks it paid.' using errcode = '42501';
      end if;
      update public.expense_claims set status = 'paid', paid_by = uid, paid_at = now(), updated_at = now() where id = p_claim;
      v_next := 'paid';
      perform public.expense_tell(c.owed_to, uid, p_claim, public.expense_money(c.amount_pence) || ' has been paid to the account ending ' || c.account_last4 || ' — ' || left(c.what_for, 60) || '.');
      if c.owed_to is distinct from c.raised_by then
        perform public.expense_tell(c.raised_by, uid, p_claim, label || ' for ' || c.owed_to_name || ' has been paid.');
      end if;
      perform public.expense_tell_reviewers('claims.decide', uid, p_claim, label || ' from ' || c.raised_by_name || ' has been paid by ' || me || ' and is ready to close.');
      -- The whole record, by email, to everybody on the final approvers' list: whoever paid it as well.
      perform public.expense_claim_mail_record(p_claim, false);

    when 'close' then
      if not decides then
        raise exception 'Closing is the Pastor''s.' using errcode = '42501';
      end if;
      -- What the church card paid has nothing left to pay: it is closed once approved.
      if c.status <> (case when c.church_card then 'approved' else 'paid' end) then
        raise exception 'A claim is closed once it is %.', case when c.church_card then 'approved' else 'paid' end using errcode = '22023';
      end if;
      update public.expense_claims set status = 'closed', closed_by = uid, closed_at = now(), updated_at = now() where id = p_claim;
      v_next := 'closed';

    else
      raise exception 'There is no step called %.', p_step using errcode = '22023';
  end case;

  insert into public.expense_claim_events (claim_id, kind, by_id, by_name, note)
  values (p_claim, case p_step when 'check' then 'first_approved' when 'ask' then 'asked' when 'approve' then 'approved'
                               when 'reject' then 'rejected' when 'pay' then 'paid' else 'closed' end,
          uid, me, note);
  return v_next;
end;
$function$;

CREATE OR REPLACE FUNCTION public.expense_claim_edit_items(p_claim uuid, p_items jsonb, p_account_name text, p_sort_code text, p_account_number text, p_certification text DEFAULT NULL::text, p_church_card boolean DEFAULT NULL::boolean)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  uid uuid := auth.uid();
  c public.expense_claims%rowtype;
  -- Changed while a question is open on a checked or approved claim: it is no longer what was checked or approved.
  v_back boolean;
  v_sort text := public.expense_digits(p_sort_code);
  v_account text := public.expense_digits(p_account_number);
  -- Whether the church's card paid (0413): not said, it is as it was.
  v_card boolean;
  ids uuid[];
  v_words text := nullif(btrim(coalesce(p_certification, '')), '');
  -- What its items said before, and what the change comes to, for its history (0420).
  v_was text;
  v_now text;
  v_changed text;
  -- Which category's approvers it was with (0421).
  v_cat uuid := public.expense_claim_category_now(p_claim);
begin
  select * into c from public.expense_claims where id = p_claim for update;
  if not found or c.raised_by is distinct from uid or public.account_is_blocked(uid) then
    raise exception 'That claim is not yours to change.' using errcode = '42501';
  end if;
  if c.status not in ('raised', 'question') then
    raise exception 'This claim is being dealt with; ask the Pastor or the accounts to change it.' using errcode = '22023';
  end if;
  v_card := coalesce(p_church_card, c.church_card);
  if v_card and c.owed_guest is not null then
    raise exception 'This claim is owed to a guest, so it was not paid with the church card.' using errcode = '22023';
  end if;
  -- Where to pay it, asked only when somebody is owed it.
  if not v_card then
    if nullif(btrim(coalesce(p_account_name, '')), '') is null or char_length(btrim(p_account_name)) > 70 then
      raise exception 'Give the name on the account.' using errcode = '22023';
    end if;
    if v_sort !~ '^[0-9]{6}$' then
      raise exception 'A sort code is six digits.' using errcode = '22023';
    end if;
    if v_account !~ '^[0-9]{8}$' then
      raise exception 'An account number is eight digits.' using errcode = '22023';
    end if;
  end if;
  if v_words is not null and char_length(v_words) not between 40 and 1000 then
    raise exception 'That is not the confirmation.' using errcode = '22023';
  end if;
  v_was := public.expense_claim_items_said(p_claim);
  v_back := c.status = 'question' and c.held_status in ('checked', 'approved');
  update public.expense_claims set
    held_status = case when v_back then 'raised' else held_status end,
    checked_by = case when v_back then null else checked_by end,
    checked_at = case when v_back then null else checked_at end,
    decided_by = case when v_back then null else decided_by end,
    decided_at = case when v_back then null else decided_at end,
    church_card = v_card,
    -- Nobody is owed what the card paid. Put back to somebody's own money, it is whoever raised it who is owed.
    owed_to = case when v_card then null when c.church_card then c.raised_by else owed_to end,
    owed_to_name = case when v_card then 'Church card' when c.church_card then c.raised_by_name else owed_to_name end,
    account_name = case when v_card then '' else btrim(p_account_name) end,
    sort_code = case when not v_card then v_sort end,
    account_number = case when not v_card then v_account end,
    account_last4 = case when v_card then '' else right(v_account, 4) end,
    -- Confirmed again as changed (0404); a change from the app before that keeps the first.
    certification = coalesce(v_words, certification),
    certified_at = case when v_words is not null then now() else certified_at end,
    certified_by_name = case when v_words is not null then public.expense_person_name(uid) else certified_by_name end,
    updated_at = now()
  where id = p_claim;
  ids := public.expense_claim_put_items(p_claim, p_items, uid);
  if v_card and exists (select 1 from public.expense_claim_items i where i.claim_id = p_claim and i.kind = 'journey') then
    raise exception 'A journey is paid back by the mile, so it cannot go on a church card claim: send it as a claim of its own.' using errcode = '22023';
  end if;
  v_now := public.expense_claim_items_said(p_claim);
  -- What was approved for its categories is not what it says now: they are asked again (0421).
  if v_back or v_was is distinct from v_now then
    update public.expense_claims set category_ok = '{}' where id = p_claim;
  end if;
  -- Never the account itself: only that it was changed.
  v_changed := concat_ws(' ',
    (select 'Amount: ' || public.expense_money(c.amount_pence) || ', now ' || public.expense_money(n.amount_pence) || '.'
     from public.expense_claims n where n.id = p_claim and n.amount_pence is distinct from c.amount_pence),
    case when v_was is distinct from v_now then 'Items: ' || left(v_was, 350) || '. Now: ' || left(v_now, 350) || '.' end,
    case when v_card and not c.church_card then 'Now paid with the church card.' when c.church_card and not v_card then 'No longer paid with the church card.' end,
    case when not v_card and not c.church_card and (btrim(p_account_name), v_sort, v_account) is distinct from (c.account_name, c.sort_code, c.account_number)
         then 'Where to pay it was changed.' end);
  insert into public.expense_claim_events (claim_id, kind, by_id, by_name, note)
  values (p_claim, 'edited', uid, public.expense_person_name(uid),
          nullif(concat_ws(' ', case when v_back then 'Changed after it was ' || c.held_status || ', so it waits to be approved again.' end, nullif(v_changed, '')), ''));
  perform public.expense_claim_stage_moved(p_claim, v_cat, uid, not v_back);
  if v_back then
    perform public.expense_tell_reviewers('any', uid, p_claim,
      'Claim ' || c.number || ' was changed by ' || c.raised_by_name || ' after it was ' || c.held_status
      || ': it needs approving again once the question is answered.');
  end if;
  return jsonb_build_object('items', to_jsonb(ids));
end;
$function$;

CREATE OR REPLACE FUNCTION public.expense_claim_item_set_category(p_item uuid, p_category uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  uid uuid := auth.uid();
  i public.expense_claim_items%rowtype;
  c public.expense_claims%rowtype;
  k public.expense_claim_categories%rowtype;
  v_own boolean;
  v_deals boolean;
  many boolean;
  v_cat uuid;
begin
  if uid is null or public.account_is_blocked(uid) then
    raise exception 'Sign in first.' using errcode = '42501';
  end if;
  select * into i from public.expense_claim_items where id = p_item;
  if not found then
    raise exception 'That item is not there.' using errcode = '22023';
  end if;
  select * into c from public.expense_claims where id = i.claim_id for update;
  v_own := c.raised_by = uid or c.owed_to = uid;
  v_deals := (public.may(uid, 'claims.handle') or public.may(uid, 'claims.decide'))
             and (not v_own or exists (select 1 from public.app_owner o where o.user_id = uid));
  if not (
       (c.raised_by = uid and c.status in ('raised', 'question'))
    or (v_deals and c.status not in ('closed', 'rejected'))
  ) then
    raise exception 'The category of this claim is not yours to change now.' using errcode = '42501';
  end if;
  if p_category is not distinct from i.category_id then
    return;
  end if;
  if p_category is not null then
    select * into k from public.expense_claim_categories where id = p_category;
    if not found or k.hidden then
      raise exception 'Choose one of the categories in the list.' using errcode = '22023';
    end if;
  end if;
  v_cat := public.expense_claim_category_now(c.id);
  update public.expense_claim_items set category_id = p_category where id = p_item;
  perform public.expense_claim_sync(c.id);
  many := (select count(*) from public.expense_claim_items where claim_id = c.id) > 1;
  insert into public.expense_claim_events (claim_id, kind, by_id, by_name, note)
  values (c.id, 'edited', uid, public.expense_person_name(uid),
          case when many then 'Item ' || i.position || ', ' else '' end
          || coalesce('Category: ' || k.name, case when many then 'its category was taken off.' else 'The category was taken off.' end));
  perform public.expense_claim_stage_moved(c.id, v_cat, uid, true);
end;
$function$;

CREATE OR REPLACE FUNCTION public.expense_claim_ask_stand_in(p_claim uuid, p_reason text, p_suggested uuid DEFAULT NULL::uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  uid uuid := auth.uid();
  c public.expense_claims%rowtype;
  -- Who is away (0421): whoever approves for the category it is with, or the Team Head.
  v_who text := coalesce('whoever approves ' || (select k.name from public.expense_claim_categories k where k.id = public.expense_claim_category_now(p_claim)), 'the Team Head');
  why text := nullif(btrim(coalesce(p_reason, '')), '');
begin
  select * into c from public.expense_claims where id = p_claim for update;
  if not found or c.raised_by is distinct from uid or public.account_is_blocked(uid) then
    raise exception 'That claim is not yours.' using errcode = '42501';
  end if;
  if c.status <> 'raised' or not exists (select 1 from public.expense_claim_first_people(p_claim)) then
    raise exception 'This claim is not waiting on a Team Head.' using errcode = '22023';
  end if;
  if c.stand_in_status is not null then
    raise exception 'The final approvers have been told already.' using errcode = '22023';
  end if;
  if why is null or char_length(why) > 500 then
    raise exception 'Say why the Team Head cannot approve it, under 500 characters.' using errcode = '22023';
  end if;
  if p_suggested is not null and not public.expense_claim_may_stand_in(p_claim, p_suggested) then
    raise exception 'That person cannot approve this claim. Suggest somebody else on a team.' using errcode = '22023';
  end if;
  update public.expense_claims
     set stand_in_status = 'asked', stand_in_reason = why, stand_in_suggested = p_suggested, updated_at = now()
   where id = p_claim;
  insert into public.expense_claim_events (claim_id, kind, by_id, by_name, note)
  values (p_claim, 'stand_in_asked', uid, public.expense_person_name(uid),
          why || coalesce(' Suggested: ' || public.expense_person_name(p_suggested) || '.', ''));
  perform public.expense_tell_reviewers('claims.decide', uid, p_claim,
    c.raised_by_name || ' says ' || v_who || ' is not available for claim ' || c.number || ' (' || public.expense_money(c.amount_pence)
    || '). Choose who approves it first.');
end;
$function$;

CREATE OR REPLACE FUNCTION public.expense_claim_set_stand_in(p_claim uuid, p_who uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  uid uuid := auth.uid();
  c public.expense_claims%rowtype;
  me text;
begin
  select * into c from public.expense_claims where id = p_claim for update;
  if not found or not public.may(uid, 'claims.decide') then
    raise exception 'Choosing who stands in is for the final approvers.' using errcode = '42501';
  end if;
  if (c.raised_by = uid or c.owed_to = uid) and not exists (select 1 from public.app_owner o where o.user_id = uid) then
    raise exception 'Somebody else has to deal with your own claim.' using errcode = '42501';
  end if;
  if not (c.status = 'raised' or (c.status = 'question' and c.held_status = 'raised')) then
    raise exception 'This claim has had its first approval already.' using errcode = '22023';
  end if;
  if p_who is not null and not public.expense_claim_may_stand_in(p_claim, p_who) then
    raise exception 'That person cannot approve this claim: they raised it, are owed it, or cannot open Expense Claims.' using errcode = '22023';
  end if;
  me := public.expense_person_name(uid);
  update public.expense_claims
     set stand_in_status = case when p_who is not null then 'set' end,
         stand_in = p_who, stand_in_set_by = case when p_who is not null then uid end, updated_at = now()
   where id = p_claim;
  insert into public.expense_claim_events (claim_id, kind, by_id, by_name, note)
  values (p_claim, case when p_who is null then 'stand_in_declined' else 'stand_in_set' end, uid, me,
          case when p_who is not null then public.expense_person_name(p_who) end);
  if p_who is not null then
    perform public.expense_tell(p_who, uid, p_claim, me || ' asked you to give the first approval for claim ' || c.number || ' ('
      || public.expense_money(c.amount_pence) || ') from ' || c.raised_by_name || ', while whoever it is with is not available.');
    perform public.expense_tell(c.raised_by, uid, p_claim, public.expense_person_name(p_who) || ' will give the first approval for your claim ' || c.number || '.');
  else
    perform public.expense_tell(c.raised_by, uid, p_claim, 'Your claim ' || c.number || ' stays with '
      || coalesce(nullif(public.expense_claim_names(array(select f from public.expense_claim_first_people(p_claim) f)), 'nobody'), 'the final approvers') || ' for its approval.');
  end if;
end;
$function$;

CREATE OR REPLACE FUNCTION public.expense_claim_mail_record(p_claim uuid, p_proof boolean)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  c public.expense_claims%rowtype;
  v_subject text;
  v_headline text;
  v_account text;
  v_files jsonb;
  v_team boolean;
  v_sent uuid[];
begin
  select * into c from public.expense_claims where id = p_claim;
  if not found then return; end if;
  v_subject := case when p_proof then 'Proof of payment for expense claim ' when c.church_card then 'Closed: expense claim ' else 'Paid: expense claim ' end
    || c.number || ', ' || public.expense_money(c.amount_pence) || ' from ' || c.raised_by_name;
  v_headline := case when p_proof then 'Proof of payment was added to expense claim ' || c.number || '.'
                     when c.church_card then 'Expense claim ' || c.number || ' is closed. The church card paid for it.'
                     else 'Expense claim ' || c.number || ' has been paid.' end;
  v_account := case when c.church_card or (select s.expense_claim_email_bank from public.app_settings s limit 1) = 'none' then ''
                    else ', account ending ' || c.account_last4 end;
  -- A claim from before the team approved first (0416) was never shown to its Heads, and is not now.
  v_team := not p_proof and exists (select 1 from public.expense_claim_events e where e.claim_id = p_claim and e.kind in ('first_approved', 'category_approved'));
  select coalesce(jsonb_agg(jsonb_build_object('bucket', 'expense-receipts', 'path', f.path, 'name', f.file_name, 'bytes', f.bytes) order by f.created_at), '[]'::jsonb)
    into v_files
  from public.expense_claim_files f where f.claim_id = p_claim and f.kind = 'payment_proof';

  with people as (
    select x.id, min(x.part) as part
    from (
      select h as id, 1 as part from public.named_holders('claims.decide') h
      union all select c.raised_by, 2
      union all select f, 3 from public.expense_claim_first_people(p_claim) f where v_team
      union all select c.checked_by, 3 where v_team
      -- Whoever approved it for its categories (0421), and whoever else was asked to.
      union all select e.by_id, 3 from public.expense_claim_events e where v_team and e.claim_id = p_claim and e.kind = 'category_approved'
      union all select p, 3 from unnest(c.category_ok) k cross join lateral public.expense_category_people(k) p where v_team
    ) x
    where x.id is not null and not public.account_is_blocked(x.id)
    group by x.id
  ),
  put as (
    insert into public.staff_mail (kind, to_user, email, claim_id, facts, files)
    select 'claim_paid', p.id, a.email, p_claim,
      jsonb_build_object(
        'subject', v_subject, 'headline', v_headline,
        'lines', (
          select jsonb_agg(jsonb_build_array(k, v) order by n)
          from (values
            (10, 'Claim', c.number::text),
            (20, 'Amount', public.expense_money(c.amount_pence)),
            (30, 'Raised by', c.raised_by_name),
            (40, case when c.church_card then 'Paid with' else 'Paid to' end,
                case when c.church_card then 'The church card' else c.owed_to_name || case when p.part < 3 then v_account else '' end end),
            (50, 'Team', coalesce(c.team_name, 'None')),
            (60, 'What for', c.what_for),
            (61, 'Approved for', (select string_agg(distinct e.note || ', by ' || e.by_name, '; ') from public.expense_claim_events e
                                where v_team and e.claim_id = p_claim and e.kind = 'category_approved')),
            (70, 'First approval', coalesce(public.expense_person_name(c.checked_by), 'Not needed: no Team Head for this claim')),
            (80, 'Final approval', coalesce(public.expense_person_name(c.decided_by), 'Unknown')),
            (90, case when c.church_card then 'Closed by' else 'Marked paid by' end,
                coalesce(public.expense_person_name(case when c.church_card then c.closed_by else c.paid_by end), 'Unknown'))
          ) l(n, k, v) where v is not null),
        'button', 'Open Expense Claims',
        'path', '/expenses',
        'why', case p.part when 1 then 'You are sent this because you are on the final approvers'' list for expense claims.'
                           when 2 then 'You are sent this because you raised this claim.'
                           else 'You are sent this because this claim came to you or your team to approve.' end),
      case when p.part < 3 then v_files else '[]'::jsonb end
    from people p
    cross join lateral (
      -- To the addresses they listed on the page (0345), else the one on their account.
      select t.email from public.expense_claim_email_to t where t.user_id = p.id
      union
      select q.email from public.profiles q
      where q.id = p.id and nullif(btrim(q.email), '') is not null
        and not exists (select 1 from public.expense_claim_email_to t where t.user_id = p.id)) a
    returning to_user
  )
  select array_agg(to_user) into v_sent from put;
  if v_sent is not null then
    -- A moment on: the step that sends this writes its own line just after.
    insert into public.expense_claim_events (claim_id, kind, note, at)
    values (p_claim, 'emailed', left(public.names_listed(v_sent), 1000), clock_timestamp() + interval '20 milliseconds');
  end if;
end;
$function$;

CREATE OR REPLACE FUNCTION public.expense_claim_pdf_facts(p_claim uuid, p_for uuid, p_mode text)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  c public.expense_claims%rowtype;
  guest boolean := p_mode = 'guest';
  setting text;
  full_bank jsonb;
  bank jsonb;
begin
  select * into c from public.expense_claims where id = p_claim;
  if not found or p_mode not in ('download', 'email', 'guest') then
    return null;
  end if;
  if guest then
    if c.owed_guest is null then return null; end if;
  elsif p_for is null or not public.expense_claim_readable(p_for, c.id) then
    return null;
  end if;
  select s.expense_claim_email_bank into setting from public.app_settings s limit 1;
  full_bank := jsonb_build_object('name', c.account_name, 'sort_code', c.sort_code, 'account_number', c.account_number, 'last4', c.account_last4);
  bank := case
    when c.church_card then null
    when guest then jsonb_build_object('name', c.account_name, 'sort_code', c.sort_code, 'last4', c.account_last4)
    when p_mode = 'download' and (c.raised_by = p_for or public.expense_claims_sees_all(p_for)) then full_bank
    when p_mode = 'email' and public.expense_claims_sees_all(p_for) then
      case coalesce(setting, 'last4') when 'none' then null when 'full' then full_bank
        else jsonb_build_object('name', c.account_name, 'last4', c.account_last4) end
    -- Whoever only gives the first approval sees nothing of the account (0416).
    when c.raised_by = p_for then jsonb_build_object('name', c.account_name, 'last4', c.account_last4)
    else null
  end;
  return jsonb_build_object(
    'number', c.number,
    'status', c.status,
    'held_status', c.held_status,
    'raised_by', c.raised_by_name,
    'raised_on', (c.created_at at time zone public.church_timezone())::date,
    'owed_to', c.owed_to_name,
    'guest', c.owed_guest is not null,
    'for_somebody', not c.church_card and c.owed_to is distinct from c.raised_by,
    'church_card', c.church_card,
    'team', c.team_name,
    'category', (select k.name from public.expense_claim_categories k where k.id = c.category_id),
    'amount', public.expense_money(c.amount_pence),
    'spent_on', c.spent_on,
    'what_for', c.what_for,
    'bank', bank,
    'bank_wiped', c.bank_wiped_at is not null,
    'receipts', coalesce((select jsonb_agg(f.file_name order by f.created_at) from public.expense_claim_files f where f.claim_id = c.id and f.kind is distinct from 'payment_proof'), '[]'::jsonb),
    -- Item by item (0403): what each was, its receipts by name, and how a journey's amount was reached.
    'items', coalesce((
      select jsonb_agg(jsonb_build_object(
               'kind', i.kind, 'label', public.expense_item_label(i), 'what_for', i.what_for, 'spent_on', i.spent_on,
               'category', (select k.name from public.expense_claim_categories k where k.id = i.category_id),
               'team', i.team_name, 'amount', public.expense_money(i.amount_pence),
               'miles', i.miles, 'return_trip', i.return_trip, 'vehicle', i.vehicle, 'passengers', i.passengers, 'rate_note', i.rate_note,
               'no_receipt_reason', i.no_receipt_reason,
               'receipts', coalesce((select jsonb_agg(f.file_name order by f.created_at) from public.expense_claim_files f where f.item_id = i.id), '[]'::jsonb))
             order by i.position, i.created_at)
      from public.expense_claim_items i where i.claim_id = c.id
    ), '[]'::jsonb),
    'no_receipt_reason', c.no_receipt_reason,
    'reject_reason', case when guest then null else c.reject_reason end,
    'certification', c.certification,
    'certified_by', c.certified_by_name,
    'certified_at', c.certified_at,
    'declaration', c.tax_declaration,
    'declared_by', c.tax_declared_by_name,
    'declared_at', c.tax_declared_at,
    'confirmed_at', c.payee_confirmed_at,
    -- The guest's confirmation names their account.
    'confirmation', case when guest or public.expense_claim_reads_bank(p_for, c.id) then c.payee_confirmation end,
    'paid_at', c.paid_at,
    'link', case when c.owed_guest is not null then c.status_token end,
    'history', coalesce((
      select jsonb_agg(jsonb_build_object(
               -- Said as the team's approval, which its note names the category of: the PDF knows the one word for both (0421).
               'at', e.at, 'kind', case when e.kind = 'category_approved' then 'first_approved' else e.kind end,
               'by', case when guest then null else e.by_name end,
               'note', case when guest then null else e.note end) order by e.at)
      from public.expense_claim_events e
      where e.claim_id = c.id
        -- Who was emailed is the app's own note, not the claim's record (0420).
        and e.kind not in ('emailed', 'email_failed')
        and (not guest or e.kind in ('raised', 'approved', 'paid', 'rejected'))
    ), '[]'::jsonb)
  );
end;
$function$;

-- 6 -- who may call what ---------------------------------------------------------------------------
revoke all on function public.is_service_team(uuid) from public, anon, authenticated;
revoke all on function public.expense_category_people(uuid) from public, anon, authenticated;
revoke all on function public.expense_claim_category_stages(uuid) from public, anon, authenticated;
revoke all on function public.expense_claim_category_now(uuid) from public, anon, authenticated;
revoke all on function public.expense_claim_first_people(uuid) from public, anon, authenticated;
revoke all on function public.expense_claim_stage_moved(uuid, uuid, uuid, boolean) from public, anon, authenticated;
revoke all on function public.expense_claim_stages() from public, anon;
grant execute on function public.expense_claim_stages() to authenticated;
revoke all on function public.expense_claim_route(uuid, uuid, uuid[]) from public, anon;
grant execute on function public.expense_claim_route(uuid, uuid, uuid[]) to authenticated;

notify pgrst, 'reload schema';
select public.migration_done(421, '0421_church_teams_and_who_approves_a_category_first', '73df19720d31131735bd1bf309a10a86e7d0209b1fefed259c3e303c6f3b8880');
