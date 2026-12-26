-- 0422: who a claim or a purchase goes to is said as the lists say it: a team, the Pastors, or somebody by name.
--
-- The Owner, 26 December 2026: "I've updated what goes to who for expense claims and purchases etc. so those things must
-- reflect in the message shown like 'this request goes to pastor, church office, etc...'".
--
-- The message named people: "Church Office" on the list was read out as whoever is on that team. And a claim's final
-- approvers and payers were everybody who may (the Owner and every Admin with them), not whoever is on the list.
--
-- And one thing in who is asked. A category's team asked its Heads only, so the Food Team, with people on it and no Head,
-- was passed over, while the same team on the final approvers' list asks everybody on it. Now a category's team with no
-- Head asks everybody on it too. A team with a Head is as it was.

create or replace function public.team_has_head(p_team uuid)
returns boolean
language sql
stable
security definer
set search_path to 'public'
as $function$
  select exists (select 1 from public.user_roles r
                 where r.department_id = p_team and r.role_type in ('department_head', 'assisting_head') and not public.account_is_blocked(r.user_id))
$function$;

create or replace function public.expense_category_people(p_category uuid)
returns setof uuid language sql stable security definer set search_path to 'public' as $function$
  select x.id
  from public.expense_claim_categories k
  cross join lateral (
    select r.user_id as id from public.user_roles r
    where r.department_id = any(k.approver_teams) and r.role_type in ('department_head', 'assisting_head')
    union
    -- A team with no Head: everybody on it (0422).
    select m.user_id from public.department_members m
    where m.department_id = any(k.approver_teams) and not public.team_has_head(m.department_id)
    union
    select p.id from public.profiles p where p.id = any(k.approver_people) or (k.approver_pastors and public.is_pastor(p.id))
  ) x
  where k.id = p_category and not public.account_is_blocked(x.id)
    and (public.may(x.id, 'claims.raise') or public.expense_claims_sees_all(x.id))
$function$;

-- p_people as p_cap's list says them (its grants), or as p_category's approvers do. A team is said while somebody on it is
-- one of them, so a list with only the raiser on it is not.
create or replace function public.asked_names(p_cap text, p_category uuid, p_people uuid[])
returns text[]
language sql
stable
security definer
set search_path to 'public'
as $function$
  with teams as (
    select g.department_id as id, g.leads_only as heads
    from public.permission_grants g
    where g.capability = p_cap and g.department_id is not null and (g.expires_at is null or g.expires_at > now())
    union all
    select t, public.team_has_head(t) from public.expense_claim_categories k cross join lateral unnest(k.approver_teams) t where k.id = p_category
  ),
  people as (
    select x.id,
      array(select d.name from teams t join public.departments d on d.id = t.id
            where exists (select 1 from public.user_roles r
                          where r.user_id = x.id and r.department_id = t.id and r.role_type in ('department_head', 'assisting_head'))
               or (not t.heads and exists (select 1 from public.department_members m where m.user_id = x.id and m.department_id = t.id))) as teams,
      exists (select 1 from public.permission_grants g
              where g.capability = p_cap and g.user_id = x.id and (g.expires_at is null or g.expires_at > now()))
        or exists (select 1 from public.expense_claim_categories k where k.id = p_category and x.id = any(k.approver_people)) as named,
      public.is_pastor(x.id)
        and (p_cap is not null or exists (select 1 from public.expense_claim_categories k where k.id = p_category and k.approver_pastors)) as pastor,
      exists (select 1 from public.app_owner o where o.user_id = x.id) as owner,
      exists (select 1 from public.user_roles r where r.user_id = x.id and r.role_type = 'admin') as admin
    from (select distinct unnest(p_people) as id) x
  ),
  said as (
    select 1 as at, unnest(p.teams) as name from people p
    union
    select case when p.named then 3 when p.pastor then 2 when p.owner then 4 when p.admin then 5 else 3 end,
           case when p.named then public.expense_person_name(p.id) when p.pastor then 'the Pastors' when p.owner then 'the Owner'
                when p.admin then 'the Admins' else public.expense_person_name(p.id) end
    from people p where p.teams = '{}'
  )
  select coalesce(array_agg(s.name order by s.at, s.name), '{}') from said s
$function$;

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
  ),
  finals as materialized (select h as id from public.named_holders('claims.decide') h),
  payers as materialized (select h as id from public.named_holders('claims.handle') h)
  select c.id,
    -- With whoever approves its category, as the category's list says it; with its own team, by name (0422).
    case when now_.category is not null
      then public.asked_names(null, now_.category, array(select f from public.expense_claim_first_people(c.id) f))
      else coalesce((select array_agg(w.name order by w.name) from who w where w.id in (select f from public.expense_claim_first_people(c.id) f)), '{}')
    end,
    auth.uid() in (select f from public.expense_claim_first_people(c.id) f),
    -- Whoever is on the list; with none of them left to ask, whoever else may (0422).
    public.asked_names('claims.decide', null, coalesce(
      (select array_agg(f.id) from finals f where f.id is distinct from c.raised_by and f.id is distinct from c.owed_to and f.id is distinct from c.checked_by),
      (select array_agg(w.id) from who w
       where w.decides and w.id is distinct from c.raised_by and w.id is distinct from c.owed_to and w.id is distinct from c.checked_by))),
    public.asked_names('claims.handle', null, coalesce(
      (select array_agg(f.id) from payers f where f.id is distinct from c.raised_by and f.id is distinct from c.owed_to and f.id is distinct from c.decided_by),
      (select array_agg(w.id) from who w
       where (w.decides or w.handles) and w.id is distinct from c.raised_by and w.id is distinct from c.owed_to and w.id is distinct from c.decided_by))),
    c.stand_in_status, c.stand_in_reason, c.stand_in_suggested,
    public.expense_person_name(c.stand_in_suggested), public.expense_person_name(c.stand_in),
    coalesce((select jsonb_agg(jsonb_build_object('id', t.category_id, 'name', t.name, 'done', t.done,
      -- Its teams that ask everybody on them, having no Head (0422): a preview works out whose turn it is from these.
      'whole_teams', (select coalesce(jsonb_agg(x), '[]'::jsonb) from public.expense_claim_categories k cross join lateral unnest(k.approver_teams) x
                      where k.id = t.category_id and not public.team_has_head(x))) order by t.sort) from public.expense_claim_category_stages(c.id) t), '[]'::jsonb),
    -- Whether the raiser's own team has somebody to ask, after a category's approvers if there are any (0421).
    exists (select 1 from public.user_roles r
            where r.department_id = c.department_id and r.role_type in ('department_head', 'assisting_head')
              and r.user_id is distinct from c.raised_by and r.user_id is distinct from c.owed_to
              and not public.account_is_blocked(r.user_id))
  from public.expense_claims c
  cross join lateral (select public.expense_claim_category_now(c.id) as category) now_
  where public.expense_claim_readable(auth.uid(), c.id)
$function$;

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
        select k.name, k.position, public.asked_names(null, k.id, array_agg(x.id)) as people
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
    'final', to_jsonb(public.asked_names('claims.decide', null, coalesce(
      (select array_agg(h) from public.named_holders('claims.decide') h where h is distinct from auth.uid() and h is distinct from p_owed_to),
      (select array_agg(p.id) from public.profiles p
       where p.id is distinct from auth.uid() and p.id is distinct from p_owed_to and public.may(p.id, 'claims.decide'))))),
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

CREATE OR REPLACE FUNCTION public.purchase_stages()
 RETURNS TABLE(request_id uuid, head_people text[], second_people text[], buy_people text[], mine boolean)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  with owner_ as (select exists (select 1 from public.app_owner o where o.user_id = auth.uid()) as is_owner),
  buyers as materialized (select h as id from public.named_holders('buy.purchase') h),
  approvers as materialized (select h as id from public.named_holders('buy.approve') h)
  select r.id,
    -- Its team's Heads by name; with none to ask it goes to the approvers, as their list says them (0422).
    case when exists (select 1 from public.purchase_head_people(r.id) h join public.user_roles u on u.user_id = h
                      where u.department_id = r.department_id and u.role_type in ('department_head', 'assisting_head'))
      then (select array_agg(public.expense_person_name(h) order by public.expense_person_name(h)) from public.purchase_head_people(r.id) h)
      else public.asked_names('buy.approve', null, array(select h from public.purchase_head_people(r.id) h))
    end,
    public.asked_names('buy.approve', null, array(select a.id from approvers a
      where a.id is distinct from r.requested_by and a.id is distinct from r.submitted_by and a.id is distinct from r.head_by)),
    public.asked_names('buy.purchase', null, array(select b.id from buyers b)),
    case r.step
      when 'head' then auth.uid() in (select h from public.purchase_head_people(r.id) h) or (select is_owner from owner_)
      when 'second' then (select is_owner from owner_)
        or (public.may(auth.uid(), 'buy.approve') and auth.uid() is distinct from r.requested_by and auth.uid() is distinct from r.submitted_by
            and auth.uid() is distinct from r.head_by)
      when 'buying' then public.may(auth.uid(), 'buy.purchase')
      else false
    end
  from public.purchase_requests r
  where r.step is not null and public.purchase_readable(auth.uid(), r.id)
$function$;

-- What of the claims and purchase requests waits on somebody, for the Dashboard's Waiting on you. The Owner, the same day:
-- "anything that needs to be brought to attention like responding to a question or a claim ... waiting for approval is shown
-- in the dashboard". One row each, for whoever its message names; the Owner, who may do every step, as those two pages have
-- it under To do and Waiting on you. It goes when the step is taken. A paid claim still to be closed is not one: nothing waits on it.
create or replace function public.requests_waiting_on(uid uuid)
returns table (kind text, ref_id uuid, title text, detail text, created_at timestamptz)
language sql
stable
security definer
set search_path to 'public'
as $function$
  with owner_ as (select exists (select 1 from public.app_owner o where o.user_id = uid) as yes),
  finals as materialized (select h as id from public.named_holders('claims.decide') h),
  payers as materialized (select h as id from public.named_holders('claims.handle') h),
  buyers as materialized (select h as id from public.named_holders('buy.purchase') h),
  open_claims as (
    select c.*, c.raised_by is not distinct from uid as own,
      c.status = 'raised' and exists (select 1 from public.expense_claim_first_people(c.id)) as with_team,
      c.status = 'raised' and public.expense_claim_receipt_missing(c.id) as no_receipt,
      c.status in ('raised', 'checked') and c.tax_declared_at is null and public.expense_claim_needs_declaration(c.id) as no_tax
    from public.expense_claims c
    where c.status in ('raised', 'checked', 'approved', 'question')
  ),
  claims as (
    select c.*,
      case
        when c.status = 'question' then case when c.own then 'claim_question' end
        when c.own then case when c.no_receipt or c.no_tax then 'claim_needs' end
        when c.with_team and uid in (select f from public.expense_claim_first_people(c.id) f) then 'claim_first'
        when c.with_team then case when c.stand_in_status = 'asked' and d.decides then 'claim_stand_in' end
        when c.status in ('raised', 'checked') then case when d.decides and (c.no_receipt or not c.no_tax) then 'claim_approve' end
        when c.church_card then case when d.decides then 'claim_close' end
        when (select yes from owner_)
          or (c.owed_to is distinct from uid and c.decided_by is distinct from uid
              and (uid in (select id from payers)
                   or ((public.may(uid, 'claims.handle') or public.may(uid, 'claims.decide'))
                       and not exists (select 1 from payers p where p.id is distinct from c.raised_by and p.id is distinct from c.owed_to and p.id is distinct from c.decided_by))))
          then 'claim_pay'
      end as waits
    from open_claims c
    cross join lateral (
      -- Whoever is on the final approvers' list; with none of them left to ask, whoever else may, as expense_claim_stages() has it.
      select (select yes from owner_)
        or (c.owed_to is distinct from uid and (c.checked_by is distinct from uid or c.status = 'approved')
            and (uid in (select id from finals)
                 or (public.may(uid, 'claims.decide')
                     and not exists (select 1 from finals f where f.id is distinct from c.raised_by and f.id is distinct from c.owed_to and f.id is distinct from c.checked_by)))) as decides
    ) d
  ),
  buys as (
    select r.*,
      case
        when r.step in ('head', 'second', 'buying') and r.question_at is not null
          then case when uid in (r.submitted_by, r.requested_by, r.responsible_id) then 'purchase_question' end
        when r.step = 'head' then case when (select yes from owner_) or uid in (select h from public.purchase_head_people(r.id) h) then 'purchase_check' end
        when r.step = 'second' then case when (select yes from owner_) or uid in (select h from public.purchase_second_people(r.id) h) then 'purchase_approve' end
        when r.step = 'buying' then case when (select yes from owner_) or uid in (select id from buyers) then 'purchase_buy' end
        -- Sent back to whoever asked: a month to put it right, then it is let go of here. It stays on its page.
        when r.step = 'declined' and r.updated_at > now() - interval '30 days' and uid in (r.submitted_by, r.requested_by) then 'purchase_back'
      end as waits
    from public.purchase_requests r
    where r.step in ('head', 'second', 'buying', 'declined')
  )
  select c.waits, c.id, public.expense_money(c.amount_pence) || case when c.own then '' else ' · ' || c.raised_by_name end,
    case c.waits
      when 'claim_question' then (select e.by_name || ' asked: ' || left(e.note, 160) from public.expense_claim_events e
                                  where e.claim_id = c.id and e.kind = 'asked' order by e.at desc limit 1)
      when 'claim_needs' then case when c.no_receipt then 'Add the receipt, or say why there is not one' else 'Accept the tax declaration' end
      else left(c.what_for, 160) || case when c.no_receipt then '. No receipt yet' else '' end
    end, c.updated_at
  from claims c
  where c.waits is not null and not public.account_is_blocked(uid)
  union all
  select r.waits, r.id, public.expense_money(round(coalesce(r.head_total, r.estimated_cost * r.quantity, 0) * 100)::integer) || ' · ' || left(r.item_name, 120),
    case r.waits
      when 'purchase_question' then (select e.by_name || ' asked: ' || left(e.note, 160) from public.purchase_request_events e
                                     where e.request_id = r.id and e.kind = 'asked' order by e.at desc limit 1)
      when 'purchase_back' then 'Change it and send it again'
      else 'For ' || (select d.name from public.departments d where d.id = r.department_id) || ', asked for by ' || public.expense_person_name(coalesce(r.requested_by, r.submitted_by))
    end, r.updated_at
  from buys r
  where r.waits is not null and not public.account_is_blocked(uid)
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
  group by me.uid

  union all

  -- Claims and purchase requests waiting on me, and questions about mine (0422).
  select w.kind, w.ref_id, w.title, w.detail, null::date, null::timestamptz, w.created_at
  from me cross join lateral public.requests_waiting_on(me.uid) w
  where me.uid is not null;
$function$;

revoke all on function public.team_has_head(uuid) from public, anon, authenticated;
revoke all on function public.expense_category_people(uuid) from public, anon, authenticated;
revoke all on function public.asked_names(text, uuid, uuid[]) from public, anon, authenticated;
revoke all on function public.requests_waiting_on(uuid) from public, anon, authenticated;
revoke all on function public.my_open_requests() from public, anon;
grant execute on function public.my_open_requests() to authenticated;
revoke all on function public.expense_claim_stages() from public, anon;
grant execute on function public.expense_claim_stages() to authenticated;
revoke all on function public.expense_claim_route(uuid, uuid, uuid[]) from public, anon;
grant execute on function public.expense_claim_route(uuid, uuid, uuid[]) to authenticated;
revoke all on function public.purchase_stages() from public, anon;
grant execute on function public.purchase_stages() to authenticated;

notify pgrst, 'reload schema';
select public.migration_done(422, '0422_who_it_goes_to_as_the_lists_say_it', 'ea22781a19bb13c70b3031417a2d16423dab759cb88be1d2efa8ccac2afbdbdc');
