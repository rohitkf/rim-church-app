-- Registrations keep to what the pages say (0438).
--
--   * Bank details given for a refund are deleted when the refund is no longer owed: when it is marked as sent, as before, and now
--     when the registration is put back, or the cancelling of it undone. The nightly clear-up deletes any left over from before.
--     Rows it touches: registration_refund_details whose registration has no refund owed, and no other.
--   * The nightly clear-up leaves somebody who is still owed a refund as they are, name, address, bank details, receipt and
--     messages, so that whoever does refunds can reach them. They are cleared the night after the refund is marked as sent.
--   * The files nothing points at any more, receipts and event pictures, are removed each night and not only when somebody opens
--     Registrations. registration-email does it, because only the Storage API can take a file away.
--   * Publishing reaches the calendar however long the title, the place or the description: each is cut to what the calendar holds.
--   * An event is saved whole or not at all (registration_event_save), and the same save sent twice is one event.
--   * The counts and sums on the list of events are worked out here (registration_event_counts), over every registration the
--     reader may see: the Data API hands back a thousand rows at most, and the list was adding up those.
--
-- Nobody is told anything by this, and no row is changed by running it.

create or replace function public.registration_anonymise()
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  keep_days integer := (select registration_retention_days from public.app_settings limit 1);
begin
  -- Bank details are only ever for a refund that is owed (0438), whatever the event's age and however long registrations are kept.
  delete from public.registration_refund_details r
  using public.registration_orders o
  where o.id = r.order_id and o.refund_status is distinct from 'owed';
  if keep_days is null then return; end if;
  create temp table if not exists _reg_done (event_id uuid primary key) on commit drop;
  insert into _reg_done
  select e.id from public.registration_events e
  where (select max(coalesce(d.ends_at, d.starts_at)) from public.registration_event_dates d where d.event_id = e.id)
        < now() - make_interval(days => keep_days);
  -- Somebody still owed a refund is left as they are until it is marked as sent (0438): the church has to be able to reach them.
  delete from public.registration_messages m
  where m.event_id in (select event_id from _reg_done)
    and not exists (select 1 from public.registration_orders o where o.id = m.order_id and o.refund_status = 'owed');
  update public.registration_order_tickets t
  set attendee_name = null
  from public.registration_orders o
  where t.order_id = o.id and o.anonymised_at is null and t.attendee_name is not null
    and o.refund_status is distinct from 'owed'
    and o.event_id in (select event_id from _reg_done);
  update public.registration_orders o
  set name = 'Anonymised',
      email = 'anonymised@removed.invalid',
      phone = null,
      notes = null,
      email_ref = null,
      email_status = null,
      email_status_at = null,
      email_status_detail = null,
      email_before = null,
      proof_path = null,
      proof_reference = null,
      anonymised_at = now()
  where o.anonymised_at is null and o.refund_status is distinct from 'owed' and o.event_id in (select event_id from _reg_done);
  -- Its invitations (0295): who each was for, and the address it was kept to.
  update public.registration_invites i
  set label = 'Anonymised', locked_email = null, active = false, anonymised_at = now()
  where i.anonymised_at is null and i.event_id in (select event_id from _reg_done);
  -- An event anonymised before this let go of nothing; do those once.
  update public.registration_orders o
  set proof_path = null, proof_reference = null
  where o.anonymised_at is not null and (o.proof_path is not null or o.proof_reference is not null);
end;
$function$;

create or replace function public.registration_order_mark(p_id uuid, p_action text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  o public.registration_orders%rowtype;
  line record;
  tt public.registration_ticket_types%rowtype;
  ev public.registration_events%rowtype;
  need text := case p_action
    when 'received' then 'take_payment'
    -- Letting a payment go, or putting one back to not paid: the office's, and the door's own
    -- when it holds "Sort out problems" (0312).
    when 'waived' then 'waive'
    when 'awaiting' then 'waive'
    when 'check_in' then 'check_in'
    when 'undo_check_in' then 'check_in'
    -- One registration, not the event: 'cancel' is still what cancelling an event asks for.
    when 'cancel' then 'cancel_order'
    when 'restore' then 'cancel_order'
    when 'refunded' then 'refund'
  end;
begin
  if need is null then raise exception 'Unknown action: %', p_action; end if;
  if not public.registration_can(auth.uid(), need) then
    raise exception '%', case need
      when 'take_payment' then 'Taking payments is not one of your rights here.'
      when 'waive' then 'Waiving a payment, or putting one back to not paid, is not one of your rights here.'
      when 'check_in' then 'Checking people in is not one of your rights here.'
      when 'cancel_order' then 'Cancelling a registration, or putting one back, is not one of your rights here.'
      else 'Refunds are not one of your rights here.'
    end using errcode = '42501';
  end if;
  -- Reception for some events only (0313): not a registration of an event that is not theirs.
  perform public.registration_order_guard(p_id);
  select * into o from public.registration_orders where id = p_id for update;
  if not found then raise exception 'No such registration.'; end if;
  select * into ev from public.registration_events where id = o.event_id;

  if p_action in ('received', 'waived') then
    if o.payment_status = 'not_needed' then raise exception 'There is nothing to pay on this registration.'; end if;
    -- 0336: a cancelled registration whose payment was reported can still be marked paid:
    -- that is the office saying the money did arrive, which is what owes it a refund.
    if o.status <> 'confirmed' and not (p_action = 'received' and o.payment_status = 'reported') then
      raise exception 'This registration is cancelled. Put it back before taking a payment on it.';
    end if;
    update public.registration_orders
    set payment_status = p_action, received_at = now(), received_by = auth.uid(),
        payment_method = coalesce(payment_method, 'reception'),
        -- Money confirmed on a registration that is not going ahead is money to give back.
        refund_status = case
          when p_action = 'received' and refund_status is null and total_pence > 0
               and (status = 'cancelled' or ev.cancelled_at is not null) then 'owed'
          else refund_status end
    where id = p_id;
  elsif p_action = 'awaiting' then
    if o.payment_status = 'not_needed' then raise exception 'There is nothing to pay on this registration.'; end if;
    if o.refund_status is not null then raise exception 'This registration is being refunded.'; end if;
    update public.registration_orders set payment_status = 'awaiting', received_at = null, received_by = null where id = p_id;
  elsif p_action = 'check_in' then
    if o.status <> 'confirmed' then raise exception 'A cancelled registration cannot be checked in. Put it back first.'; end if;
    if ev.cancelled_at is not null then raise exception 'This event was cancelled.'; end if;
    update public.registration_orders set checked_in_at = now(), checked_in_by = auth.uid() where id = p_id;
  elsif p_action = 'undo_check_in' then
    update public.registration_orders set checked_in_at = null, checked_in_by = null where id = p_id;
  elsif p_action = 'cancel' then
    update public.registration_orders
    set status = 'cancelled', cancelled_at = now(), checked_in_at = null, checked_in_by = null,
        -- 0336: owed only for money the church has confirmed arrived.
        refund_status = case when public.registration_money_confirmed(o) and refund_status is null then 'owed' else refund_status end
    where id = p_id and status = 'confirmed';
  elsif p_action = 'restore' then
    if o.status = 'confirmed' then return; end if;
    if ev.cancelled_at is not null then raise exception 'This event was cancelled.'; end if;
    if o.refund_status = 'refunded' then raise exception 'This registration was refunded; register them again instead.'; end if;
    -- The invitation it came by (0296) must still have a use for it: its
    -- uses are its live orders, and somebody may have taken this one's.
    -- Asked before the ticket types are locked (0300): the invitation, then
    -- the code, then the ticket types is the order registering locks them in.
    if o.invite_id is not null then
      perform 1 from public.registration_invites i where i.id = o.invite_id for update;
      if exists (select 1 from public.registration_invites i
                 where i.id = o.invite_id and i.max_uses is not null
                   and public.registration_invite_uses(i.id) >= i.max_uses) then
        raise exception 'The invite link this registration came by has been used again since, and has no uses left. Register them again instead.';
      end if;
    end if;
    -- …and so must the use of its promo code (0300): a cancelled registration
    -- holds none, so coming back takes one, if the code still has it to give.
    if o.promo_code_id is not null and not public.registration_promo_has_use(o.promo_code_id) then
      raise exception 'The promo code on this registration has been used again since, and has no uses left. Register them again instead.';
    end if;
    perform 1 from public.registration_ticket_types where event_id = o.event_id for update;
    for line in
      select t.ticket_type_id, count(*)::int as n from public.registration_order_tickets t where t.order_id = o.id group by 1
    loop
      select * into tt from public.registration_ticket_types where id = line.ticket_type_id;
      if tt.quantity is not null and public.registration_sold(tt.id, o.date_id) + line.n > tt.quantity then
        raise exception 'Not enough "%" left to put this registration back.', tt.name;
      end if;
    end loop;
    -- Back on: nothing is owed back after all.
    update public.registration_orders
    set status = 'confirmed', cancelled_at = null, refund_status = case when refund_status = 'owed' then null else refund_status end
    where id = p_id;
    -- After the update (0438), so that Undo remembers them, as it does for 'refunded'.
    delete from public.registration_refund_details where order_id = p_id;
  elsif p_action = 'refunded' then
    if o.refund_status is distinct from 'owed' then raise exception 'There is no refund owed on this registration.'; end if;
    update public.registration_orders set refund_status = 'refunded', refund_at = now(), refund_by = auth.uid() where id = p_id;
    delete from public.registration_refund_details where order_id = p_id;
  else
    raise exception 'Unknown action: %', p_action;
  end if;
end;
$function$;

create or replace function public.registration_order_undo(p_id uuid)
 RETURNS text
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  me uuid := auth.uid();
  o public.registration_orders%rowtype;
  u public.registration_order_undos%rowtype;
  ev public.registration_events%rowtype;
  tt public.registration_ticket_types%rowtype;
  line record;
  address_back boolean;
  code_back uuid;
begin
  if me is null or not public.registration_may_work(me) then
    raise exception 'Undoing is for whoever works registrations.' using errcode = '42501';
  end if;
  -- Reception for some events only (0313): not a registration of an event that is not theirs.
  perform public.registration_order_guard(p_id);
  select * into o from public.registration_orders where id = p_id for update;
  if not found then
    raise exception 'That registration is not there any more.' using errcode = 'P0002';
  end if;
  select * into u from public.registration_order_undos where order_id = p_id;
  if not found then
    raise exception 'There is nothing to undo on this registration.';
  end if;
  if u.done_by <> me then
    raise exception 'That was somebody else''s change. Only they can undo it; use the menu to put it right.';
  end if;
  if u.done_at < now() - interval '10 minutes' then
    raise exception 'That was too long ago to undo. Use the menu to put it right.';
  end if;
  -- A memory from before 0298 has no price in it: it is held to what it did
  -- remember, not refused for what it never knew.
  if (case when u.became ? 'total_pence' then public.registration_order_state(o)
           else public.registration_order_state(o) - 'discount_pence' - 'total_pence' - 'promo_code' - 'promo_code_id' end)
     is distinct from u.became then
    raise exception 'This registration has changed since. Use the menu to put it right.';
  end if;

  perform set_config('rim.registration_undoing', '1', true);

  if u.was = '{}'::jsonb then
    -- It was made by the press: unmade.
    delete from public.registration_orders where id = p_id;
  else
    -- Coming back from cancelled, its places must still be there, as Put back checks (0245).
    if u.was ->> 'status' = 'confirmed' and o.status <> 'confirmed' then
      select * into ev from public.registration_events where id = o.event_id;
      if ev.cancelled_at is not null then
        perform set_config('rim.registration_undoing', '', true);
        raise exception 'This event was cancelled.';
      end if;
      -- The use of the invitation it came by must still be there, as Put back
      -- checks (0296), and the use of its promo code (0300) — asked before the
      -- ticket types are locked, in the order registering locks them.
      if o.invite_id is not null then
        perform 1 from public.registration_invites i where i.id = o.invite_id for update;
        if exists (select 1 from public.registration_invites i
                   where i.id = o.invite_id and i.max_uses is not null
                     and public.registration_invite_uses(i.id) >= i.max_uses) then
          perform set_config('rim.registration_undoing', '', true);
          raise exception 'The invite link this registration came by has been used again since, and has no uses left. Register them again instead.';
        end if;
      end if;
      if o.promo_code_id is not null and not public.registration_promo_has_use(o.promo_code_id) then
        perform set_config('rim.registration_undoing', '', true);
        raise exception 'The promo code on this registration has been used again since, and has no uses left. Register them again instead.';
      end if;
      perform 1 from public.registration_ticket_types where event_id = o.event_id for update;
      for line in
        select t.ticket_type_id, count(*)::int as n from public.registration_order_tickets t where t.order_id = o.id group by 1
      loop
        select * into tt from public.registration_ticket_types where id = line.ticket_type_id;
        if tt.quantity is not null and public.registration_sold(tt.id, o.date_id) + line.n > tt.quantity then
          perform set_config('rim.registration_undoing', '', true);
          raise exception 'Not enough "%" left to put this registration back.', tt.name;
        end if;
      end loop;
    end if;

    -- A promo code the press put on (0298) or took off (0299): the code's
    -- count follows the registration (0300), so nothing is added or taken
    -- here. Putting one back on uses the code again, so the code must still
    -- be there and still have the use.
    if (u.was ->> 'promo_code_id') is not null and o.promo_code_id is null then
      code_back := (u.was ->> 'promo_code_id')::uuid;
      perform 1 from public.registration_promo_codes p where p.id = code_back for update;
      if not found then
        perform set_config('rim.registration_undoing', '', true);
        raise exception 'That promo code has been deleted since. Use the menu to put a code on this registration.';
      end if;
      if not public.registration_promo_has_use(code_back) then
        perform set_config('rim.registration_undoing', '', true);
        raise exception 'That promo code has been used again since, and has no uses left.';
      end if;
    end if;

    -- The address moved in what is being undone (0283).
    address_back := (u.was ? 'email') and (u.was ->> 'email') is distinct from o.email;

    update public.registration_orders t
       set status = b.status,
           cancelled_at = b.cancelled_at,
           payment_status = b.payment_status,
           payment_method = b.payment_method,
           received_at = b.received_at,
           received_by = b.received_by,
           checked_in_at = b.checked_in_at,
           checked_in_by = b.checked_in_by,
           refund_status = b.refund_status,
           refund_at = b.refund_at,
           refund_by = b.refund_by,
           payment_verified_at = b.payment_verified_at,
           payment_verified_by = b.payment_verified_by,
           notes = b.notes,
           -- The price and the code (0298) — only from a memory that holds them:
           -- one written before 0298 has no such keys, and must not blank a total.
           discount_pence = case when u.was ? 'total_pence' then b.discount_pence else t.discount_pence end,
           total_pence = case when u.was ? 'total_pence' then b.total_pence else t.total_pence end,
           promo_code = case when u.was ? 'total_pence' then b.promo_code else t.promo_code end,
           promo_code_id = case when u.was ? 'total_pence' then b.promo_code_id else t.promo_code_id end,
           email = case when address_back then b.email else t.email end,
           email_sent_at = case when address_back then (t.email_before ->> 'email_sent_at')::timestamptz else t.email_sent_at end,
           email_ref = case when address_back then (t.email_before ->> 'email_ref')::uuid else t.email_ref end,
           email_status = case when address_back then t.email_before ->> 'email_status' else t.email_status end,
           email_status_at = case when address_back then (t.email_before ->> 'email_status_at')::timestamptz else t.email_status_at end,
           email_status_detail = case when address_back then t.email_before ->> 'email_status_detail' else t.email_status_detail end,
           email_changed_at = case when address_back then (t.email_before ->> 'email_changed_at')::timestamptz else t.email_changed_at end,
           email_changed_by = case when address_back then (t.email_before ->> 'email_changed_by')::uuid else t.email_changed_by end,
           email_before = case
             when not address_back then t.email_before
             when t.email_before ->> 'was' is null then null
             else jsonb_build_object('email', t.email_before ->> 'was')
           end
      from jsonb_populate_record(null::public.registration_orders, u.was) b
     where t.id = p_id;

    if u.refund_details is not null then
      insert into public.registration_refund_details
      select (jsonb_populate_record(null::public.registration_refund_details, u.refund_details)).*
      on conflict (order_id) do nothing;
    end if;
    -- Undoing what made the refund owed leaves nothing to pay back (0438).
    delete from public.registration_refund_details r
    using public.registration_orders t
    where r.order_id = p_id and t.id = p_id and t.refund_status is distinct from 'owed';
  end if;

  delete from public.registration_order_undos where order_id = p_id;
  perform set_config('rim.registration_undoing', '', true);
  return u.what;
end;
$function$;

create or replace function public.registration_sync_diary(p_event uuid, p_register_url text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  ev public.registration_events%rowtype;
  d record;
  tz text := public.church_timezone();
  row_id uuid;
begin
  if not public.registration_can(auth.uid(), 'edit') then
    raise exception 'Running registrations is not open to you.' using errcode = '42501';
  end if;
  select * into ev from public.registration_events where id = p_event;
  if not found then return; end if;

  if not ev.add_to_diary or ev.status <> 'published' then
    delete from public.church_events e
    where e.id in (select diary_event_id from public.registration_event_dates where event_id = ev.id and diary_event_id is not null);
    return;
  end if;

  -- What the diary's columns hold (0438): a title of 120, a place of 160, details of 1000.
  for d in select * from public.registration_event_dates where event_id = ev.id order by starts_at loop
    row_id := d.diary_event_id;
    if row_id is not null and not exists (select 1 from public.church_events where id = row_id) then
      row_id := null;
    end if;
    if row_id is null then
      insert into public.church_events (title, details, event_date, ends_on, start_time, end_time, location, department_ids, links, created_by)
      values (
        left(ev.title, 120),
        left(ev.description, 1000),
        (d.starts_at at time zone tz)::date,
        case when d.ends_at is not null and (d.ends_at at time zone tz)::date > (d.starts_at at time zone tz)::date
             then (d.ends_at at time zone tz)::date end,
        (d.starts_at at time zone tz)::time,
        (d.ends_at at time zone tz)::time,
        left(coalesce(ev.location_name, ev.address), 160),
        '{}',
        jsonb_build_array(jsonb_build_object('label', 'Register', 'url', p_register_url)),
        auth.uid()
      )
      returning id into row_id;
      update public.registration_event_dates set diary_event_id = row_id where id = d.id;
    else
      update public.church_events
      set title = left(ev.title, 120),
          details = left(ev.description, 1000),
          event_date = (d.starts_at at time zone tz)::date,
          ends_on = case when d.ends_at is not null and (d.ends_at at time zone tz)::date > (d.starts_at at time zone tz)::date
                         then (d.ends_at at time zone tz)::date end,
          start_time = (d.starts_at at time zone tz)::time,
          end_time = (d.ends_at at time zone tz)::time,
          location = left(coalesce(ev.location_name, ev.address), 160),
          links = jsonb_build_array(jsonb_build_object('label', 'Register', 'url', p_register_url))
      where id = row_id;
    end if;
  end loop;
end;
$function$;

-- The files nothing points at, for the nightly sweep; and the same list for somebody who could remove them, as it was.
create function public.registration_files_unused()
returns table(bucket text, name text)
language sql
stable security definer
set search_path to 'public', 'storage'
as $function$
  select o.bucket_id, o.name
    from storage.objects o
   where o.created_at < now() - interval '1 day'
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

create or replace function public.registration_orphan_files()
returns table(bucket text, name text)
language sql
stable security definer
set search_path to 'public', 'storage'
as $function$
  select f.bucket, f.name from public.registration_files_unused() f
   where public.registration_can(auth.uid(), 'delete') or public.may(auth.uid(), 'reg.manage')
$function$;

revoke all on function public.registration_files_unused() from public, anon, authenticated;
grant execute on function public.registration_files_unused() to service_role;

-- Asks registration-email to remove them. The Vault holds push-notify's address and the key it takes; this is its neighbour.
create function public.registration_files_sweep()
returns void
language plpgsql
security definer
set search_path to 'public'
as $function$
declare
  target text;
  key text;
begin
  if not exists (select 1 from public.registration_files_unused())
     or to_regprocedure('net.http_post(text,jsonb,jsonb,jsonb,integer)') is null or to_regclass('vault.decrypted_secrets') is null then
    return;
  end if;
  execute $q$
    select (select decrypted_secret from vault.decrypted_secrets where name = 'push_notify_url'),
           (select decrypted_secret from vault.decrypted_secrets where name = 'push_notify_key')
  $q$ into target, key;
  if coalesce(target, '') !~ '/push-notify/?$' or coalesce(key, '') = '' then
    return;
  end if;
  execute $q$ select net.http_post(url := $1, body := $2, headers := $3, timeout_milliseconds := 30000) $q$
    using regexp_replace(target, '/push-notify/?$', '/registration-email'), jsonb_build_object('kind', 'sweep'),
          jsonb_build_object('Content-Type', 'application/json', 'Authorization', 'Bearer ' || key);
end;
$function$;

revoke all on function public.registration_files_sweep() from public, anon, authenticated;
grant execute on function public.registration_files_sweep() to service_role;

-- Twenty minutes after the clear-up (03:35), which lets go of the receipts this then removes.
do $cron$
begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.unschedule(jobid) from cron.job where jobname = 'registration-files';
    perform cron.schedule('registration-files', '55 3 * * *', 'select public.registration_files_sweep()');
  end if;
end;
$cron$;

-- The event, its dates, agenda, ticket types and promo codes in one transaction. Every row carries the id the app gave it, so an
-- answer that was lost and a second press write the same rows again. As whoever is asking: the tables' own rules are what decide.
-- p_draft: event, dates, agenda, types, promos, and gone (the ids taken out of the draft).
create function public.registration_event_save(p_id uuid, p_new boolean, p_draft jsonb)
returns uuid
language plpgsql
security invoker
set search_path to 'public'
as $function$
declare
  gone uuid[] := array(select jsonb_array_elements_text(coalesce(p_draft -> 'gone', '[]'::jsonb))::uuid);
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
  on conflict (id) do update
    set starts_at = excluded.starts_at, ends_at = excluded.ends_at, label = excluded.label, sort_order = excluded.sort_order
    where t.event_id = p_id;

  -- After the dates: an item may name one.
  insert into public.registration_event_agenda as t (id, event_id, date_id, sort_order, title, details, starts, ends)
  select a.id, p_id, a.date_id, a.sort_order, a.title, a.details, a.starts, a.ends
  from jsonb_populate_recordset(null::public.registration_event_agenda, p_draft -> 'agenda') a
  on conflict (id) do update
    set date_id = excluded.date_id, sort_order = excluded.sort_order, title = excluded.title, details = excluded.details,
        starts = excluded.starts, ends = excluded.ends
    where t.event_id = p_id;

  insert into public.registration_ticket_types as t (id, event_id, name, description, kind, price_pence, min_donation_pence, quantity, sort_order)
  select y.id, p_id, y.name, y.description, y.kind, y.price_pence, y.min_donation_pence, y.quantity, y.sort_order
  from jsonb_populate_recordset(null::public.registration_ticket_types, p_draft -> 'types') y
  on conflict (id) do update
    set name = excluded.name, description = excluded.description, kind = excluded.kind, price_pence = excluded.price_pence,
        min_donation_pence = excluded.min_donation_pence, quantity = excluded.quantity, sort_order = excluded.sort_order
    where t.event_id = p_id;

  insert into public.registration_promo_codes as t (id, event_id, code, kind, value, ticket_type_ids, max_uses, active, tickets_covered)
  select p.id, p_id, p.code, p.kind, p.value, p.ticket_type_ids, p.max_uses, p.active, p.tickets_covered
  from jsonb_populate_recordset(null::public.registration_promo_codes, p_draft -> 'promos') p
  on conflict (id) do update
    set code = excluded.code, kind = excluded.kind, value = excluded.value, ticket_type_ids = excluded.ticket_type_ids,
        max_uses = excluded.max_uses, active = excluded.active, tickets_covered = excluded.tickets_covered
    where t.event_id = p_id;

  -- A date or a ticket type with registrations on it is refused here, not at the very end.
  set constraints all immediate;
  return p_id;
end;
$function$;

revoke all on function public.registration_event_save(uuid, boolean, jsonb) from public, anon;
grant execute on function public.registration_event_save(uuid, boolean, jsonb) to authenticated;

-- As whoever is asking: the registrations they may see are the ones counted.
create function public.registration_event_counts()
returns table(event_id uuid, orders integer, tickets integer, received_pence bigint, waived_pence bigint, to_come_pence bigint,
              awaiting integer, reported integer, owed integer, anonymised boolean)
language sql
stable security invoker
set search_path to 'public'
as $function$
  select o.event_id,
         count(*) filter (where o.status = 'confirmed')::int,
         coalesce(sum(o.quantity) filter (where o.status = 'confirmed'), 0)::int,
         coalesce(sum(o.total_pence) filter (where o.status = 'confirmed' and o.payment_status = 'received'), 0)::bigint,
         coalesce(sum(o.total_pence) filter (where o.status = 'confirmed' and o.payment_status = 'waived'), 0)::bigint,
         coalesce(sum(o.total_pence) filter (where o.status = 'confirmed' and o.payment_status in ('awaiting', 'reported')), 0)::bigint,
         count(*) filter (where o.status = 'confirmed' and o.payment_status in ('awaiting', 'reported'))::int,
         count(*) filter (where o.status = 'confirmed' and o.payment_status = 'reported')::int,
         count(*) filter (where o.refund_status = 'owed')::int,
         bool_or(o.anonymised_at is not null)
  from public.registration_orders o
  group by o.event_id
$function$;

revoke all on function public.registration_event_counts() from public, anon;
grant execute on function public.registration_event_counts() to authenticated;

notify pgrst, 'reload schema';
select public.migration_done(438, '0438_registrations_keep_to_what_the_pages_say', '156cff0bcfa58d27030a5cfb1248c0310d627da210100fa86050d6b8d67be3f7');
