-- What is left of the faults found writing the documentation (0450).
--
--   * An event editor left open no longer puts back a date, an agenda item, a ticket type or a promo code that somebody else has
--     taken out: the save says which rows it was opened with (`had`), and one of those that has gone stays gone. A page from
--     before this says nothing, and is saved as it was.
--   * Two promo codes can be given each other's words in one save. The rule that a code is used once an event is asked at the end
--     of the step, and not row by row.
--   * A service with every session skipped finishes, when its running order was to have ended. It had no end at all, so nothing
--     on it ever locked. The page and the database agree (lib/serviceState).
--   * What one press does to a running order, and what Undo puts back, is written whole or not at all
--     (service_sessions_apply). It was a write a session, and a service that locked on the way kept half.
--   * An event's picture that was chosen and not saved is kept a week before the nightly clear-up takes it, not a day. A
--     receipt that belongs to nothing still goes after a day.
--
-- Nobody is told anything by this, and no row is changed by running it.

-- 1. An event, saved by two people.
alter table public.registration_promo_codes
  drop constraint registration_promo_codes_event_id_code_key,
  add constraint registration_promo_codes_event_id_code_key unique (event_id, code) deferrable initially immediate;

create or replace function public.registration_event_save(p_id uuid, p_new boolean, p_draft jsonb)
returns uuid
language plpgsql
security invoker
set search_path to 'public'
as $function$
declare
  gone uuid[] := array(select jsonb_array_elements_text(coalesce(p_draft -> 'gone', '[]'::jsonb))::uuid);
  -- What the draft was opened with and still holds (0450). One of these that is not there any more was taken out by somebody else.
  had uuid[] := array(select jsonb_array_elements_text(coalesce(p_draft -> 'had', '[]'::jsonb))::uuid);
  e public.registration_events%rowtype := jsonb_populate_record(null::public.registration_events, p_draft -> 'event');
begin
  if not public.registration_can(auth.uid(), 'edit') then
    raise exception 'Making and editing events is not one of your rights.' using errcode = '42501';
  end if;
  if p_new then
    insert into public.registration_events (id, slug, title, created_by) values (p_id, e.slug, e.title, auth.uid())
    on conflict (id) do nothing;
  end if;
  update public.registration_events t
  set slug = e.slug, title = e.title, description = e.description,
      image_path = e.image_path, image_focus_x = e.image_focus_x, image_focus_y = e.image_focus_y,
      date_mode = e.date_mode, location_name = e.location_name, address = e.address, latitude = e.latitude, longitude = e.longitude,
      registration_opens_at = e.registration_opens_at, registration_closes_at = e.registration_closes_at,
      min_per_order = e.min_per_order, max_per_order = e.max_per_order,
      payment_links = e.payment_links, payment_accounts = e.payment_accounts,
      payment_use_church_giving = e.payment_use_church_giving, payment_note = e.payment_note,
      allow_pay_at_reception = e.allow_pay_at_reception, add_to_diary = e.add_to_diary,
      attendance = e.attendance, join_url = e.join_url, join_details = e.join_details
  where t.id = p_id;
  if not found then
    raise exception 'That event is not there any more.' using errcode = 'P0002';
  end if;

  -- What the draft let go of. A new event's second press has no list of it: there, whatever is not in the draft.
  delete from public.registration_event_dates t
  where t.event_id = p_id and (t.id = any (gone) or p_new and t.id not in (select (x ->> 'id')::uuid from jsonb_array_elements(p_draft -> 'dates') x));
  delete from public.registration_event_agenda t
  where t.event_id = p_id and (t.id = any (gone) or p_new and t.id not in (select (x ->> 'id')::uuid from jsonb_array_elements(p_draft -> 'agenda') x));
  delete from public.registration_ticket_types t
  where t.event_id = p_id and (t.id = any (gone) or p_new and t.id not in (select (x ->> 'id')::uuid from jsonb_array_elements(p_draft -> 'types') x));
  delete from public.registration_promo_codes t
  where t.event_id = p_id and (t.id = any (gone) or p_new and t.id not in (select (x ->> 'id')::uuid from jsonb_array_elements(p_draft -> 'promos') x));

  insert into public.registration_event_dates as t (id, event_id, starts_at, ends_at, label, sort_order)
  select d.id, p_id, d.starts_at, d.ends_at, d.label, d.sort_order
  from jsonb_populate_recordset(null::public.registration_event_dates, p_draft -> 'dates') d
  where d.id <> all (had) or exists (select 1 from public.registration_event_dates x where x.id = d.id)
  on conflict (id) do update
    set starts_at = excluded.starts_at, ends_at = excluded.ends_at, label = excluded.label, sort_order = excluded.sort_order
    where t.event_id = p_id;

  -- After the dates: an item may name one, and it may be a day somebody else has taken out.
  if exists (
    select 1 from jsonb_populate_recordset(null::public.registration_event_agenda, p_draft -> 'agenda') a
    where a.date_id = any (had) and a.id <> all (had)
      and not exists (select 1 from public.registration_event_dates x where x.id = a.date_id)
  ) then
    raise exception 'Somebody else has taken out one of the days you gave something to in the agenda. Open the event again to see its days as they are now.';
  end if;
  insert into public.registration_event_agenda as t (id, event_id, date_id, sort_order, title, details, starts, ends)
  select a.id, p_id, a.date_id, a.sort_order, a.title, a.details, a.starts, a.ends
  from jsonb_populate_recordset(null::public.registration_event_agenda, p_draft -> 'agenda') a
  where a.id <> all (had) or exists (select 1 from public.registration_event_agenda x where x.id = a.id)
  on conflict (id) do update
    set date_id = excluded.date_id, sort_order = excluded.sort_order, title = excluded.title, details = excluded.details,
        starts = excluded.starts, ends = excluded.ends
    where t.event_id = p_id;

  insert into public.registration_ticket_types as t (id, event_id, name, description, kind, price_pence, min_donation_pence, quantity, sort_order)
  select y.id, p_id, y.name, y.description, y.kind, y.price_pence, y.min_donation_pence, y.quantity, y.sort_order
  from jsonb_populate_recordset(null::public.registration_ticket_types, p_draft -> 'types') y
  where y.id <> all (had) or exists (select 1 from public.registration_ticket_types x where x.id = y.id)
  on conflict (id) do update
    set name = excluded.name, description = excluded.description, kind = excluded.kind, price_pence = excluded.price_pence,
        min_donation_pence = excluded.min_donation_pence, quantity = excluded.quantity, sort_order = excluded.sort_order
    where t.event_id = p_id;

  insert into public.registration_promo_codes as t (id, event_id, code, kind, value, ticket_type_ids, max_uses, active, tickets_covered)
  select p.id, p_id, p.code, p.kind, p.value, p.ticket_type_ids, p.max_uses, p.active, p.tickets_covered
  from jsonb_populate_recordset(null::public.registration_promo_codes, p_draft -> 'promos') p
  where p.id <> all (had) or exists (select 1 from public.registration_promo_codes x where x.id = p.id)
  on conflict (id) do update
    set code = excluded.code, kind = excluded.kind, value = excluded.value, ticket_type_ids = excluded.ticket_type_ids,
        max_uses = excluded.max_uses, active = excluded.active, tickets_covered = excluded.tickets_covered
    where t.event_id = p_id;

  -- Two people each took out what the other kept.
  if not exists (select 1 from public.registration_event_dates t where t.event_id = p_id)
     or not exists (select 1 from public.registration_ticket_types t where t.event_id = p_id) then
    raise exception 'Somebody else has changed this event since you opened it, and this would leave it with no date or no ticket. Open it again to see it as it is now.';
  end if;

  -- A date or a ticket type with registrations on it is refused here, not at the very end.
  set constraints all immediate;
  return p_id;
end;
$function$;

-- 2. When a service ends: with every session skipped, when they would have.
create or replace function public.service_ended_at(svc_id uuid)
 returns timestamp with time zone
 language sql
 stable security definer
 set search_path to 'public'
as $function$
  select coalesce(
    (select ended_at from public.services where id = svc_id),
    (select coalesce(max(ends) filter (where skipped_at is null), max(ends))
     from (select skipped_at, start_time + make_interval(mins => coalesce(duration_minutes, 0) + coalesce(added_minutes, 0)) as ends
             from public.service_sessions where service_id = svc_id) s)
  );
$function$;

create or replace function public.service_has_finished(svc_id uuid)
 returns boolean
 language sql
 stable security definer
 set search_path to 'public'
as $function$
  with svc as (
    select ended_at, end_held_at from public.services where id = svc_id
  ),
  plan as (
    select coalesce(max(ends) filter (where skipped_at is null), max(ends)) as ends,
           coalesce(bool_or(held_at is not null and skipped_at is null), false) as waiting
      from (select skipped_at, held_at, start_time + make_interval(mins => coalesce(duration_minutes, 0) + coalesce(added_minutes, 0)) as ends
              from public.service_sessions where service_id = svc_id) s
  ),
  grace as (
    select make_interval(mins => (select edit_grace_minutes from public.app_settings)) as allowed
  )
  select coalesce(
    case
      -- The end was called: that is when it ended.
      when (select ended_at from svc) is not null
        then (select ended_at from svc) + (select allowed from grace) < now()
      -- Held open: a session not started yet, or the service not ended.
      when ((select end_held_at from svc) is not null or (select waiting from plan))
           and now() < (select ends from plan) + interval '6 hours'
        then false
      else (select ends from plan) + (select allowed from grace) < now()
    end,
    false
  );
$function$;

-- 3. What one press writes to a running order, whole or not at all. Who may, and that it is not finished, are asked once, before
-- the first: the same two questions the table's own policies ask at every row. Which button may change what is still the
-- trigger's (planner_controls_guard_session). In order, because each start that moves re-times those after it.
create function public.service_sessions_apply(p_service uuid, p_writes jsonb)
 returns void
 language plpgsql
 security definer
 set search_path to 'public'
as $function$
declare
  w jsonb;
  s public.service_sessions%rowtype;
begin
  if not coalesce(
    public.may(auth.uid(), 'svc.sessions', null, p_service)
    or public.planner_control('start', 'hold', 'add_time', 'skip', 'add_below', 'remove'), false) then
    raise exception 'Changing the running order is not open to you.' using errcode = '42501';
  end if;
  if p_writes is null or jsonb_typeof(p_writes) <> 'array' then
    raise exception 'Send the changes as a list.' using errcode = '22023';
  end if;
  -- One press at a time on a service.
  perform 1 from public.services where id = p_service for update;
  if public.service_has_finished(p_service) then
    raise exception 'This service has finished, and its running order can no longer be changed.' using errcode = '42501';
  end if;
  for w in select value from jsonb_array_elements(p_writes) loop
    if exists (
      select 1 from jsonb_object_keys(w -> 'patch') k
      where k not in ('start_time', 'duration_minutes', 'session_name', 'note', 'skipped_at', 'skip_reason', 'held_at', 'added_minutes', 'added_grants')
    ) then
      raise exception 'That is not something a session can be changed by.' using errcode = '22023';
    end if;
    -- One somebody has since removed is passed over: there is nothing to change on it.
    select * into s from public.service_sessions where id = (w ->> 'id')::uuid and service_id = p_service for update;
    continue when not found;
    s := jsonb_populate_record(s, w -> 'patch');
    update public.service_sessions
       set start_time = s.start_time, duration_minutes = s.duration_minutes, session_name = s.session_name, note = s.note,
           skipped_at = s.skipped_at, skip_reason = s.skip_reason, held_at = s.held_at,
           added_minutes = s.added_minutes, added_grants = s.added_grants
     where id = s.id;
  end loop;
end;
$function$;

revoke all on function public.service_sessions_apply(uuid, jsonb) from public, anon;
grant execute on function public.service_sessions_apply(uuid, jsonb) to authenticated;

-- 4. The files nothing points at.
create or replace function public.registration_files_unused()
returns table(bucket text, name text)
language sql
stable security definer
set search_path to 'public', 'storage'
as $function$
  select o.bucket_id, o.name
    from storage.objects o
   where o.created_at < now() - case o.bucket_id when 'registration-images' then interval '7 days' else interval '1 day' end
     and (
       (o.bucket_id = 'registration-proofs'
         and not exists (select 1 from public.registration_orders r where r.proof_path = o.name))
       or
       (o.bucket_id = 'registration-images'
         and not exists (select 1 from public.registration_events e where e.image_path = o.name))
     )
   order by o.bucket_id, o.name
   limit 500
$function$;

notify pgrst, 'reload schema';
select public.migration_done(450, '0450_two_people_at_once_and_a_running_order_changed_whole', 'ab20b427077e6d115d170a3765fe10b6bffd72783bcfa61bc5afbdf8c6876d02');
