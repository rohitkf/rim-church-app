-- The Calendar takes its repeats again, and a diary keeps its word (0437).
--
--   * A repeat with a last day could not be added to the Calendar, nor one of it changed, nor one day of an event that runs over
--     several: the rule asked for the row only a repeat with no last day has. It now asks about that row where there is one, and
--     about the entry's own teams always, as before.
--   * Removing an account copied that person's diary into Recently deleted. It goes with the account now, as the privacy page
--     says, and so does anything they had deleted from it before. Somebody with a meeting booked in their diary could not remove
--     their own account at all: they can, and whoever booked it is told it is cancelled.
--   * A booked meeting that is deleted and put back is booked again, and whoever asked for it is told it is on after all. They had
--     been told it was cancelled, and nothing more. It is not put back over a meeting given to somebody else since.
--   * A request for time that nobody answered before the time passed no longer stands in the way of asking again.
--
-- Who may see or do what is otherwise as it was, and nothing here sends anything. The only rows it touches are diary entries in
-- Recently deleted whose keeper has no account any more: they go.

-- Whether the caller may add to a repeat with no last day. One that ends has no row here, and its entries answer for themselves.
create function public.event_series_open(p_series uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select not exists (
    select 1 from public.church_event_series s
    where s.id = p_series and not public.may_for_every_team(auth.uid(), 'svc.events', s.department_ids))
$$;
revoke all on function public.event_series_open(uuid) from public, anon;
grant execute on function public.event_series_open(uuid) to authenticated, service_role;

alter policy church_events_insert on public.church_events
  with check (
    created_by = (select auth.uid())
    and public.may_for_every_team((select auth.uid()), 'svc.events', department_ids)
    and (series_id is null or public.event_series_open(series_id))
  );
alter policy church_events_update on public.church_events
  with check (
    public.may_for_every_team((select auth.uid()), 'svc.events', department_ids)
    and (series_id is null or public.event_series_open(series_id))
  );

CREATE OR REPLACE FUNCTION public.diary_entry_to_bin()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  -- Only what somebody deletes: a keeper's account going takes its diary with it, and that is not binned.
  if auth.uid() is not null and coalesce(current_setting('app.diary_booking', true), 'off') <> 'on'
     and exists (select 1 from public.profiles p where p.id = old.owner_id) then
    insert into public.recycle_bin (kind, item_id, label, about, data, deleted_by, deleted_by_name)
    values (
      'diary_entry', old.id,
      old.title || ' · ' || to_char(old.starts_at at time zone 'Europe/London', 'FMDy FMDD FMMon YYYY'),
      array[old.owner_id],
      -- With the meeting somebody booked, if it is one: putting it back books them again (0437).
      to_jsonb(old) || jsonb_build_object('booking', (select k.id from public.diary_bookings k where k.entry_id = old.id limit 1)),
      auth.uid(), public.expense_person_name(auth.uid()));
  end if;
  return old;
end;
$function$;

CREATE OR REPLACE FUNCTION public.diary_entry_booking_follows()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  b record;
begin
  if tg_op = 'DELETE' then
    for b in
      update public.diary_bookings set status = 'cancelled',
        -- Nobody, when it is their own account going: they are not there to be named (0437).
        cancelled_by = (select p.id from public.profiles p where p.id = auth.uid())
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

-- What they had deleted from their diary before the account went.
create function public.diary_bin_goes_with_its_keeper()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  delete from public.recycle_bin where kind = 'diary_entry' and data->>'owner_id' = old.id::text;
  return null;
end;
$$;
revoke all on function public.diary_bin_goes_with_its_keeper() from public, anon, authenticated;
create trigger profiles_diary_bin_goes after delete on public.profiles
  for each row execute function public.diary_bin_goes_with_its_keeper();

delete from public.recycle_bin b
where b.kind = 'diary_entry' and not exists (select 1 from public.profiles p where p.id::text = b.data->>'owner_id');

CREATE OR REPLACE FUNCTION public.recycle_bin_restore(p_id uuid)
 RETURNS text
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  uid uuid := auth.uid();
  b public.recycle_bin%rowtype;
  c public.expense_claims%rowtype;
  r public.call_requests%rowtype;
  g public.guest_pastors%rowtype;
  k public.diary_bookings%rowtype;
  me text;
begin
  if uid is null then
    raise exception 'Sign in first.' using errcode = '42501';
  end if;
  select * into b from public.recycle_bin where id = p_id for update;
  if not found then
    raise exception 'That is no longer in Recently deleted.' using errcode = '22023';
  end if;
  if not public.recycle_bin_may(uid, b) then
    raise exception 'That is not yours to put back.' using errcode = '42501';
  end if;
  me := public.expense_person_name(uid);

  -- A visit goes back to its pastor, who has to be there.
  if b.kind = 'guest_visit'
     and not exists (select 1 from public.guest_pastors x where x.id = (b.data->'visits'->0->>'pastor_id')::uuid) then
    raise exception 'Their pastor is not in the directory. Put the pastor back first, then the visit.' using errcode = '22023';
  end if;

  begin
    case b.kind
      when 'expense_claim' then
        -- Deleted before the church card (0413) or self sponsored (0434) was a choice, it says nothing of it: somebody's own money, then.
        c := jsonb_populate_record(null::public.expense_claims, '{"church_card": false, "self_sponsored": false}'::jsonb || (b.data->'claim'));
        insert into public.expense_claims overriding system value select (c).*;
        -- Its items before its receipts, which may name them (0403); a claim deleted before items were kept gets its one.
        insert into public.expense_claim_items select * from jsonb_populate_recordset(null::public.expense_claim_items, coalesce(b.data->'items', '[]'::jsonb));
        perform public.expense_claim_items_backfill(c.id);
        insert into public.expense_claim_files select * from jsonb_populate_recordset(null::public.expense_claim_files, b.data->'files');
        insert into public.expense_claim_events overriding system value
          select * from jsonb_populate_recordset(null::public.expense_claim_events, b.data->'events');
        insert into public.expense_claim_file_emails
          select m.* from jsonb_populate_recordset(null::public.expense_claim_file_emails, b.data->'file_emails') m
          where exists (select 1 from public.profiles p where p.id = m.user_id);
        insert into public.expense_claim_events (claim_id, kind, by_id, by_name, note)
        values (c.id, 'edited', uid, me, 'Put back after being deleted.');
        if c.raised_by is distinct from uid then
          perform public.expense_tell(c.raised_by, uid, c.id,
            'Your expense claim ' || c.number || ' (' || public.expense_money(c.amount_pence) || ') was put back by ' || me || '.');
        else
          perform public.expense_tell_reviewers('any', uid, c.id,
            me || ' put back expense claim ' || c.number || ' (' || public.expense_money(c.amount_pence) || ').');
        end if;
        -- A guest who was told it was withdrawn is told it is back.
        if c.payee_email is not null and c.announced_at is not null and c.status not in ('paid', 'closed', 'rejected') then
          insert into public.expense_claim_payee_news (claim_id, kind, email, facts)
          values (c.id, 'sent', c.payee_email, public.expense_claim_payee_facts(c));
        end if;
      when 'call_request' then
        r := jsonb_populate_record(null::public.call_requests, b.data->'request');
        insert into public.call_requests overriding system value select (r).*;
        insert into public.call_request_events overriding system value
          select * from jsonb_populate_recordset(null::public.call_request_events, b.data->'events');
        if r.status in ('waiting', 'taken') then
          if r.taken_by is not null then
            perform public.call_tell(r.taken_by, uid, r.id, r.asked_by_name || ' put back their call request: it still needs a call.');
          else
            insert into public.notifications (user_id, type, reference_id, body)
            select t, 'call_request', r.id, r.asked_by_name || ' put back their call request: it still needs a call.'
            from public.call_takers() t where t is distinct from uid;
          end if;
        end if;
      when 'diary_entry' then
        insert into public.diary_entries select * from jsonb_populate_record(null::public.diary_entries, b.data);
        -- A meeting somebody booked is booked again, and they are told: deleting it had told them it was cancelled (0437).
        select * into k from public.diary_bookings where id = (b.data->>'booking')::uuid for update;
        if k.status = 'cancelled' and k.ends_at > now() then
          if exists (select 1 from public.diary_bookings x where x.keeper_id = k.keeper_id and x.status = 'approved'
                     and tstzrange(x.starts_at, x.ends_at) && tstzrange(k.starts_at, k.ends_at)) then
            raise exception 'Somebody else has a meeting booked at that time now. Move theirs first, then put this one back.' using errcode = '22023';
          end if;
          update public.diary_bookings set status = 'approved', cancelled_by = null, entry_id = b.item_id where id = k.id;
          insert into public.notifications (user_id, type, reference_id, body)
          values (k.asked_by, 'diary_booking', k.id, k.keeper_name || ' put your meeting back: it is on after all, ' || public.diary_when(k.starts_at, k.ends_at) || '.');
        elsif k.status = 'approved' then
          update public.diary_bookings set entry_id = b.item_id where id = k.id;
        end if;
      when 'guest_pastor' then
        g := jsonb_populate_record(null::public.guest_pastors, b.data->'pastor');
        if g.guest_id is not null and not exists (select 1 from public.guests x where x.id = g.guest_id) then
          g.guest_id := null;
        end if;
        if g.created_by is not null and not exists (select 1 from public.profiles p where p.id = g.created_by) then
          g.created_by := null;
        end if;
        -- With the number they had: it is on what the church has written about them.
        insert into public.guest_pastors overriding system value select (g).*;
        perform public.guest_bin_put_back(b.data);
      when 'guest_visit' then
        perform public.guest_bin_put_back(b.data);
    end case;
  exception
    when unique_violation then
      raise exception 'It is already back.' using errcode = '22023';
    when foreign_key_violation then
      raise exception 'It can’t be put back: somebody or something it names is no longer in the app.' using errcode = '22023';
  end;

  delete from public.recycle_bin where id = p_id;
  return b.kind;
end;
$function$;

CREATE OR REPLACE FUNCTION public.diary_book_request(p_keeper uuid, p_start timestamp with time zone, p_end timestamp with time zone, p_about text, p_how text)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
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
  -- 0382: on the five minutes, where it was the quarter hour. Five minutes is then the shortest.
  if extract(epoch from p_start)::bigint % 300 <> 0 or extract(epoch from p_end)::bigint % 300 <> 0 then
    raise exception 'Choose times on the five minutes: 10:00, 10:05, 10:10.';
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
  if exists (select 1 from public.diary_bookings b where b.asked_by = uid and b.keeper_id = p_keeper and b.status = 'waiting' and b.starts_at > now()) then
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

select public.migration_done(437, '0437_repeats_save_and_a_diary_goes_with_its_keeper', 'dbf56183e23e93fb5863e33acb1cadffe4dc0bd46d3ec75238326e6ca5425586');
