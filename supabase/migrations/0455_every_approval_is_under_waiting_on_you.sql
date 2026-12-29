-- Every approval is under Waiting on you (0455).
--
-- The Owner, 29 December 2026: "any and all approvals etc should be shown under WAITING ON YOU with subsections based on the
-- pages or something like that so that purchase request approvals or availability change after time requests doesn't all get
-- mixed up".
--
-- my_open_requests() (0178) had the claims, the purchases, the card and the calls. It now has the rest of what somebody asks
-- and somebody else answers, each for exactly whoever its own function or policy lets answer it:
--
--   late_answer      a change to an answer after the deadline       avail.late_decide, for that team
--   release_request  another team asking for somebody on the rota   rota.release_decide, for that team
--   join_request     somebody asking to join a team                 team.join, for that team
--   clock_in_request somebody the phone could not clock in          clockin.approve; their own only for the Owner (0392)
--   family_request   somebody saying you are their family           the person named
--   diary_request    a meeting asked for                            whoever may answer in that diary (diary_may)
--   stage_move       a locked block somebody wants moved            Admins; one line for each service
--   stage_template   a layout somebody wants kept                   Admins and settings.stage
--   owner_offer      the app itself, offered to you                 the person it is offered to
--   guest_pastor     a guest pastor who registered themselves       guests.pastors
--   reg_payment      people who say they have paid                  reg.manage or reg.approve; one line for each event
--   reg_refund       refunds owed                                   reg.manage or reg.refund; one line for each event
--   dbs_check        DBS details nobody has checked                 people.compliance; one line; own only for the Owner
--
-- The app sorts them under their pages. A build from before this leaves a kind it does not know out of the list.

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

  -- Named on the board or in a team's chat, not yet opened.
  select n.type, n.reference_id, coalesce(n.body, ''), null::text, null::date, null::timestamptz, n.created_at
  from public.notifications n, me
  where me.uid is not null
    and n.user_id = me.uid
    and n.type in ('mention', 'team_mention')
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

  -- The church card (0447), being given to me, or that somebody says they have while it is in my name.
  select case when o.kind = 'claim' then 'card_claim' else 'card_offer' end, o.card_id,
         case when o.kind = 'claim' then o.to_name || ' says they have the church card now'
              else o.from_name || ' is giving you the church card' end,
         o.reason, null::date, null::timestamptz, o.created_at
  from public.church_card_offers o, me
  where me.uid is not null
    and me.uid = case when o.kind = 'claim' then o.from_id else o.to_id end
    and public.may(me.uid, 'card.hold')

  union all

  -- Claims and purchase requests waiting on me, and questions about mine (0422).
  select w.kind, w.ref_id, w.title, w.detail, null::date, null::timestamptz, w.created_at
  from me cross join lateral public.requests_waiting_on(me.uid) w
  where me.uid is not null

  union all

  -- What follows is asked by one person and answered by another (0455). A change to an answer once the deadline has passed.
  select 'late_answer'::text, r.service_id,
         public.expense_person_name(r.user_id) || ' asks to change to '
           || case r.requested_status when 'available' then 'Yes' when 'unavailable' then 'No' else 'Maybe' end,
         concat_ws(' · ', d.name, s.service_type, nullif(btrim(coalesce(r.reason, '')), '')),
         s.date, null::timestamptz, r.created_at
  from public.availability_change_requests r
  join public.services s on s.id = r.service_id
  join public.departments d on d.id = r.department_id
  cross join me
  where me.uid is not null
    and r.status = 'pending'
    and not public.service_has_finished(r.service_id)
    and public.may(me.uid, 'avail.late_decide', r.department_id, r.service_id)

  union all

  -- Another team asking for somebody who is down for this one.
  select 'release_request'::text, a.service_id,
         want.name || ' asks for ' || coalesce(public.expense_person_name(a.user_id), 'Somebody'),
         concat_ws(' · ', 'Now ' || a.role_label || ', ' || d.name, s.service_type),
         s.date, null::timestamptz, r.created_at
  from public.rota_release_requests r
  join public.rota_assignments a on a.id = r.assignment_id
  join public.services s on s.id = a.service_id
  join public.departments d on d.id = a.department_id
  join public.departments want on want.id = r.requesting_department_id
  cross join me
  where me.uid is not null
    and r.status = 'pending'
    and not public.service_has_finished(a.service_id)
    and public.may(me.uid, 'rota.release_decide', a.department_id, a.service_id)

  union all

  select 'join_request'::text, r.id, public.expense_person_name(r.user_id) || ' asks to join ' || d.name,
         nullif(btrim(coalesce(r.note, '')), ''), null::date, null::timestamptz, r.created_at
  from public.team_join_requests r
  join public.departments d on d.id = r.department_id
  cross join me
  where me.uid is not null
    and r.status = 'pending'
    and r.user_id <> me.uid
    and public.may(me.uid, 'team.join', r.department_id)

  union all

  select 'clock_in_request'::text, r.id, public.expense_person_name(r.user_id) || ' asks to be clocked in',
         null::text, r.on_date, null::timestamptz, r.created_at
  from public.clock_in_requests r, me
  where me.uid is not null
    and r.status = 'pending'
    and public.may_approve_clock_ins(me.uid)
    and (r.user_id <> me.uid or exists (select 1 from public.app_owner o where o.user_id = me.uid))

  union all

  select 'family_request'::text, r.id, public.expense_person_name(r.from_user) || ' says you are their ' || r.relation,
         null::text, null::date, null::timestamptz, r.created_at
  from public.family_link_requests r, me
  where me.uid is not null
    and r.to_user = me.uid

  union all

  -- Time asked for in a diary, until the time itself has gone by.
  select 'diary_request'::text, b.id,
         b.asked_by_name || ' asks to meet ' || case when b.keeper_id = me.uid then 'you' else b.keeper_name end,
         public.diary_when(b.starts_at, b.ends_at) || ': ' || b.about, null::date, b.starts_at, b.created_at
  from public.diary_bookings b, me
  where me.uid is not null
    and b.status = 'waiting'
    and b.starts_at > now()
    and public.diary_may(b.keeper_id)

  union all

  select 'stage_move'::text, l.service_id,
         case count(*) when 1 then min(public.expense_person_name(r.requested_by)) || ' asks to move ' || min(b.label)
              else count(*) || ' locked blocks people ask to move' end,
         s.service_type, s.date, null::timestamptz, min(r.requested_at)
  from public.stage_move_requests r
  join public.stage_blocks b on b.id = r.block_id
  join public.stage_layouts l on l.id = r.layout_id
  join public.services s on s.id = l.service_id
  cross join me
  where me.uid is not null
    and r.status = 'pending'
    and public.is_admin(me.uid)
    and not public.service_has_finished(l.service_id)
  group by l.service_id, s.service_type, s.date

  union all

  select 'stage_template'::text, r.id,
         coalesce(public.expense_person_name(r.requested_by), 'Somebody') || ' asks to keep “' || r.name || '” as a template',
         null::text, null::date, null::timestamptz, r.requested_at
  from public.stage_template_requests r, me
  where me.uid is not null
    and r.status = 'pending'
    and (public.is_admin(me.uid) or public.may(me.uid, 'settings.stage'))

  union all

  select 'owner_offer'::text, t.id, public.expense_person_name(t.from_user) || ' offers you ownership of the app',
         null::text, null::date, null::timestamptz, t.created_at
  from public.ownership_transfers t, me
  where me.uid is not null
    and t.status = 'pending'
    and t.to_user = me.uid

  union all

  select 'guest_pastor'::text, g.id, btrim(coalesce(g.title, '') || ' ' || g.name) || ' registered as a guest pastor',
         nullif(concat_ws(' · ', nullif(g.home_church, ''), nullif(g.place, '')), ''), null::date, null::timestamptz, g.created_at
  from public.guest_pastors g, me
  where me.uid is not null
    and g.pending
    and public.may(me.uid, 'guests.pastors')

  union all

  -- Said to be paid by the attendee, and by nobody else yet.
  select 'reg_payment'::text, e.id, e.title,
         case count(*) when 1 then '1 person says they have paid' else count(*) || ' people say they have paid' end,
         null::date, null::timestamptz, min(coalesce(o.proof_at, o.created_at))
  from public.registration_orders o
  join public.registration_events e on e.id = o.event_id
  cross join me
  where me.uid is not null
    and o.payment_status = 'reported'
    and o.total_pence > 0
    and o.refund_status is null
    and o.payment_verified_at is null
    and public.registration_can(me.uid, 'approve')
  group by e.id, e.title

  union all

  select 'reg_refund'::text, e.id, e.title,
         case count(*) when 1 then '1 refund is owed' else count(*) || ' refunds are owed' end,
         null::date, null::timestamptz, min(coalesce(o.cancelled_at, o.created_at))
  from public.registration_orders o
  join public.registration_events e on e.id = o.event_id
  cross join me
  where me.uid is not null
    and o.refund_status = 'owed'
    and public.registration_can(me.uid, 'refund')
  group by e.id, e.title

  union all

  select 'dbs_check'::text, null::uuid,
         case count(*) when 1 then min(public.expense_person_name(d.user_id)) || ' has given their DBS details'
              else count(*) || ' people have given their DBS details' end,
         null::text, null::date, null::timestamptz, min(d.updated_at)
  from public.dbs_details d, me
  where me.uid is not null
    and d.verified_at is null
    and (d.user_id <> me.uid or exists (select 1 from public.app_owner o where o.user_id = me.uid))
    and public.may(me.uid, 'people.compliance')
  having count(*) > 0;
$function$;

notify pgrst, 'reload schema';
select public.migration_done(455, '0455_every_approval_is_under_waiting_on_you', '542bea9baeb66681fbf317de64179b58ae88d96a19c8c82b6cbf91345cc74cc8');
