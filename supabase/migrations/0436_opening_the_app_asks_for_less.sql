-- Opening the app asks the database for less (0436).
--
-- 26 December 2026: for a few seconds at a time every request waited, up to twelve seconds, with the app on "Loading…". No one
-- question was slow. Opening the app is some fifty requests at once, on the smallest machine there is, and when that machine
-- falls behind they all wait together, the database's own scheduled jobs with them.
--
-- Two of those requests were most of the work, and gave the same answer every time. Who may see what is exactly as it was:
--
--   * events: may_see_event() asked "may this person open Events, may they add events for everybody, may they read this team"
--     again for every event, 171 of them. The rule is now in the policy itself, with each of those asked once;
--   * what is waiting on me: everybody who oversees calls, approves claims, pays them and buys was worked out on every open,
--     by asking the permissions of the whole church four times over. Now the overseers are named only when a report is
--     waiting, and the others only for somebody who holds that right themselves: for anybody else the answer is no without them.

alter policy church_events_select on public.church_events
  using (
    (select public.can_open_page(auth.uid(), 'events'))
    and (
      cardinality(coalesce(department_ids, '{}')) = 0
      or created_by = (select auth.uid())
      or (select public.may(auth.uid(), 'svc.events', null::uuid))
      or (select public.is_admin(auth.uid()) or public.is_overwatch(auth.uid()))
      or department_ids && (select array(select d.id from public.departments d where public.may_read_team(d.id)))
    )
  );

-- Word for word the same, so the rows a series makes and the row that makes them never disagree.
alter policy church_event_series_select on public.church_event_series
  using (
    (select public.can_open_page(auth.uid(), 'events'))
    and (
      cardinality(coalesce(department_ids, '{}')) = 0
      or created_by = (select auth.uid())
      or (select public.may(auth.uid(), 'svc.events', null::uuid))
      or (select public.is_admin(auth.uid()) or public.is_overwatch(auth.uid()))
      or department_ids && (select array(select d.id from public.departments d where public.may_read_team(d.id)))
    )
  );

drop function public.may_see_event(uuid[], uuid);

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
    -- Asked only once a report is waiting (0436): naming the overseers was most of what this function cost.
    and case when r.status = 'reported' then me.uid in (select public.call_overseers()) else false end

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

create or replace function public.requests_waiting_on(uid uuid)
returns table (kind text, ref_id uuid, title text, detail text, created_at timestamptz)
language sql
stable
security definer
set search_path to 'public'
as $function$
  with owner_ as (select exists (select 1 from public.app_owner o where o.user_id = uid) as yes),
  -- Each list is only asked about by whoever holds the right themselves, so nobody else has it worked out (0436).
  finals as materialized (select h as id from public.named_holders('claims.decide') h where (select public.may(uid, 'claims.decide'))),
  payers as materialized (select h as id from public.named_holders('claims.handle') h
                          where (select public.may(uid, 'claims.handle') or public.may(uid, 'claims.decide'))),
  buyers as materialized (select h as id from public.named_holders('buy.purchase') h where (select public.may(uid, 'buy.purchase'))),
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
          or (c.owed_to is distinct from uid
              and (uid in (select id from payers)
                   or ((public.may(uid, 'claims.handle') or public.may(uid, 'claims.decide'))
                       and not exists (select 1 from payers p where p.id is distinct from c.raised_by and p.id is distinct from c.owed_to))))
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
          then case when uid = any (coalesce(r.question_to, array[r.submitted_by, r.requested_by, r.responsible_id])) then 'purchase_question' end
        when r.step = 'head' then case when (select yes from owner_) or uid in (select h from public.purchase_head_people(r.id) h) then 'purchase_check' end
        when r.step = 'second' then case when (select yes from owner_) or uid in (select h from public.purchase_second_people(r.id) h) then 'purchase_approve' end
        when r.step = 'buying' then case when (select yes from owner_) or uid in (select id from buyers) then 'purchase_buy' end
        -- Sent back to whoever asked: a month to put it right, then it is let go of here. It stays on its page.
        when r.step = 'declined' and r.updated_at > now() - interval '30 days' and uid in (r.submitted_by, r.requested_by) then 'purchase_back'
        -- Bought, and not said yet whether it goes in the inventory (0423).
        when r.step = 'bought' then case when uid in (select h from public.purchase_inventory_people(r.id) h) then 'purchase_inventory' end
      end as waits
    from public.purchase_requests r
    where r.step in ('head', 'second', 'buying', 'declined')
       or (r.step = 'bought'
           -- Put in, or left out, by anybody. An item deleted since was put in, and is not asked about again.
           and not exists (select 1 from public.purchase_request_events e where e.request_id = r.id and e.kind in ('in_inventory', 'not_inventory'))
           and not exists (select 1 from public.purchase_inventory_later l where l.request_id = r.id and l.user_id = uid and l.until > now()))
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
  select r.waits, r.id, public.expense_money(round(coalesce(r.paid_total, r.head_total, r.estimated_cost * r.quantity, 0) * 100)::integer) || ' · ' || left(r.item_name, 120),
    case r.waits
      when 'purchase_question' then (select e.by_name || ' asked: ' || left(e.note, 160) from public.purchase_request_events e
                                     where e.request_id = r.id and e.kind = 'asked' order by e.at desc limit 1)
      when 'purchase_back' then 'Change it and send it again'
      else 'For ' || (select d.name from public.departments d where d.id = r.department_id) || ', asked for by ' || public.expense_person_name(coalesce(r.requested_by, r.submitted_by))
    end, r.updated_at
  from buys r
  where r.waits is not null and not public.account_is_blocked(uid)
$function$;

select public.migration_done(436, '0436_opening_the_app_asks_for_less', 'bb8a93e6d5ea478147623fe9ad9574e11cdc3dd60cc82dc6b74309fd26e6bece');
