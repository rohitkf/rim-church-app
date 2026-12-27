-- 0448: a reason each time the church card changes hands, and how long its record is kept.
--
-- The Owner, 27 December 2026: "reason for giving card to another person can also be added when handing over or request
-- raised... keep it mandatory in order to finish the transfer of card ownership", and "add section which controls how
-- far back we should keep the data".
--
--   A reason is asked for wherever the card comes into somebody's name: scanned, chosen by name, "I have the card now",
--   and taken from the safe. The other person reads it before they say yes, and it is the note on the line it writes.
--   Putting it back in the safe needs none.
--
--   app_settings.church_card_keep_months: null, as it starts, keeps the record for ever. Only the Owner changes it.

-- 1 -- the reason ------------------------------------------------------------------------------------
alter table public.church_card_offers add column if not exists reason text check (char_length(reason) <= 200);

create or replace function public.church_card_reason(p_reason text)
returns text
language plpgsql
immutable
set search_path = public
as $function$
declare
  -- The sentence it goes into has its own full stop.
  v text := nullif(btrim(regexp_replace(coalesce(p_reason, ''), '[\s.]+$', '')), '');
begin
  -- Nothing sent at all is an app from before this: it has no box to write in.
  if p_reason is null then
    raise exception 'Say what the card is for. If there is nowhere to write it, close the app and open it again.' using errcode = '22023';
  end if;
  if v is null then raise exception 'Say what the card is for.' using errcode = '22023'; end if;
  if char_length(v) > 200 then raise exception 'Keep the reason under 200 characters.' using errcode = '22023'; end if;
  return v;
end;
$function$;
revoke all on function public.church_card_reason(text) from public, anon, authenticated;

drop function if exists public.church_card_offer(uuid, uuid);
drop function if exists public.church_card_scan(uuid, text);
drop function if exists public.church_card_claim(uuid);
drop function if exists public.church_card_safe(uuid, boolean);
drop function if exists public.church_card_give(public.church_cards, uuid, text);

create or replace function public.church_card_give(c public.church_cards, p_to uuid, p_kind text, p_reason text)
returns void
language plpgsql
security definer
set search_path = public
as $function$
declare
  uid uuid := auth.uid();
  o public.church_card_offers%rowtype;
  v_reason text := public.church_card_reason(p_reason);
begin
  if c.holder_id is distinct from uid then
    raise exception '%', case when c.in_safe then 'The card is in the safe. Take it from there first.' else c.holder_name || ' has the card now.' end using errcode = '22023';
  end if;
  if p_to = uid then raise exception 'That is you.' using errcode = '22023'; end if;
  if not public.may(p_to, 'card.hold') then
    raise exception '% is not on the card list.', coalesce(public.expense_person_name(p_to), 'That person') using errcode = '22023';
  end if;
  select * into o from public.church_card_offers where card_id = c.id;
  if found and o.kind = 'claim' and o.to_id <> p_to then
    raise exception '% says they have the card. Answer that first.', o.to_name using errcode = '22023';
  end if;
  -- Their code scanned while a name was still waiting: the scan is the one that counts.
  delete from public.church_card_offers where card_id = c.id;
  insert into public.church_card_offers (card_id, kind, from_id, from_name, to_id, to_name, reason)
  values (c.id, p_kind, uid, public.expense_person_name(uid), p_to, public.expense_person_name(p_to), v_reason);
  perform public.church_card_tell(array[p_to], uid, c.id,
    public.expense_person_name(uid) || ' is giving you ' || public.church_card_said(c) || '. For: ' || v_reason || '. Say yes once it is in your hand.');
end;
$function$;
revoke all on function public.church_card_give(public.church_cards, uuid, text, text) from public, anon, authenticated;

create or replace function public.church_card_offer(p_card uuid, p_to uuid, p_reason text default null)
returns void
language plpgsql
security definer
set search_path = public
as $function$
begin
  perform public.church_card_give(public.church_card_usable(p_card), p_to, 'name', p_reason);
end;
$function$;
revoke all on function public.church_card_offer(uuid, uuid, text) from public, anon;
grant execute on function public.church_card_offer(uuid, uuid, text) to authenticated;

create or replace function public.church_card_scan(p_card uuid, p_code text, p_reason text default null)
returns text
language plpgsql
security definer
set search_path = public
as $function$
declare
  c public.church_cards%rowtype := public.church_card_usable(p_card);
  v_to uuid;
begin
  select k.user_id into v_to from public.church_card_codes k where k.code = lower(btrim(p_code));
  if v_to is null then
    raise exception 'That code is not in use any more. Ask them to open “My code” again.' using errcode = '22023';
  end if;
  perform public.church_card_give(c, v_to, 'scan', p_reason);
  return public.expense_person_name(v_to);
end;
$function$;
revoke all on function public.church_card_scan(uuid, text, text) from public, anon;
grant execute on function public.church_card_scan(uuid, text, text) to authenticated;

create or replace function public.church_card_claim(p_card uuid, p_reason text default null)
returns text
language plpgsql
security definer
set search_path = public
as $function$
declare
  uid uuid := auth.uid();
  me text := public.expense_person_name(auth.uid());
  c public.church_cards%rowtype := public.church_card_usable(p_card);
  o public.church_card_offers%rowtype;
  v_reason text;
begin
  if not public.may(uid, 'card.hold') then raise exception 'You are not on the card list.' using errcode = '42501'; end if;
  if c.in_safe then raise exception 'The card is in the safe: press “Take it from the safe”.' using errcode = '22023'; end if;
  if c.holder_id = uid then raise exception 'You already have the card.' using errcode = '22023'; end if;
  v_reason := public.church_card_reason(p_reason);
  select * into o from public.church_card_offers where card_id = c.id;
  if found then
    if o.to_id = uid and o.kind <> 'claim' then raise exception '% is giving it to you: say yes to that.', o.from_name using errcode = '22023'; end if;
    raise exception '%', case when o.kind = 'claim' then o.to_name || ' says they have the card, and ' || o.from_name || ' has been asked.'
                              else o.from_name || ' is giving the card to ' || o.to_name || '. One of them has to finish that or cancel it.' end using errcode = '22023';
  end if;
  -- Nobody left to ask: their account is gone, or they are off the list and cannot open the page.
  if c.holder_id is null or not public.may(c.holder_id, 'card.hold') then
    perform public.church_card_move(c, 'unasked', uid, false, v_reason);
    perform public.church_card_tell(public.church_card_keepers(), uid, c.id,
      me || ' says they have ' || public.church_card_said(c) || '. ' || c.holder_name || ' is no longer on the card list, so was not asked. For: ' || v_reason || '.');
    return 'moved';
  end if;
  insert into public.church_card_offers (card_id, kind, from_id, from_name, to_id, to_name, reason)
  values (c.id, 'claim', c.holder_id, c.holder_name, uid, me, v_reason);
  perform public.church_card_tell(array[c.holder_id], uid, c.id, me || ' says they have ' || public.church_card_said(c) || ' now, for: ' || v_reason || '. Is that right?');
  return 'asked';
end;
$function$;
revoke all on function public.church_card_claim(uuid, text) from public, anon;
grant execute on function public.church_card_claim(uuid, text) to authenticated;

create or replace function public.church_card_answer(p_offer uuid, p_yes boolean)
returns void
language plpgsql
security definer
set search_path = public
as $function$
declare
  uid uuid := auth.uid();
  c public.church_cards%rowtype;
  o public.church_card_offers%rowtype;
begin
  select * into o from public.church_card_offers where id = p_offer;
  if found then
    c := public.church_card_usable(o.card_id);
    -- Read again now the card is held: it may have been answered or cancelled while this waited.
    select * into o from public.church_card_offers where id = p_offer;
  end if;
  if o.id is null then
    raise exception 'That has already been answered or cancelled.' using errcode = '22023';
  end if;
  if uid is distinct from (case when o.kind = 'claim' then o.from_id else o.to_id end) then
    raise exception 'That is not yours to answer.' using errcode = '42501';
  end if;

  if p_yes then
    if not public.may(o.to_id, 'card.hold') then
      raise exception '% is no longer on the card list.', o.to_name using errcode = '22023';
    end if;
    perform public.church_card_move(c, o.kind, o.to_id, false, o.reason);
    if o.kind = 'claim' then
      perform public.church_card_tell(array[o.to_id], uid, c.id, o.from_name || ' agreed: ' || public.church_card_said(c) || ' is in your name now.');
    elsif o.kind = 'name' then
      perform public.church_card_tell(array[o.from_id], uid, c.id, o.to_name || ' has ' || public.church_card_said(c) || ' now.');
    end if;
    return;
  end if;

  delete from public.church_card_offers where id = o.id;
  insert into public.church_card_events (card_id, kind, person_id, person_name, from_id, from_name, by_id, by_name, note)
  values (c.id, case when o.kind = 'claim' then 'disputed' else 'declined' end, o.to_id, o.to_name, o.from_id, o.from_name, uid, public.expense_person_name(uid), o.reason);
  if o.kind = 'claim' then
    perform public.church_card_tell(array[o.to_id], uid, c.id, o.from_name || ' says they still have ' || public.church_card_said(c) || '. Whoever keeps the tracker has been told.');
    perform public.church_card_tell(array(select k from unnest(public.church_card_keepers()) k where k <> o.to_id), uid, c.id,
      o.to_name || ' and ' || o.from_name || ' both say they have ' || public.church_card_said(c) || '.');
  else
    perform public.church_card_tell(array[o.from_id], uid, c.id, o.to_name || ' does not have ' || public.church_card_said(c) || '. It is still in your name.');
  end if;
end;
$function$;

create or replace function public.church_card_safe(p_card uuid, p_in boolean, p_reason text default null)
returns void
language plpgsql
security definer
set search_path = public
as $function$
declare
  uid uuid := auth.uid();
  me text := public.expense_person_name(auth.uid());
  c public.church_cards%rowtype := public.church_card_usable(p_card);
  v_reason text;
begin
  if p_in then
    if c.holder_id is distinct from uid then raise exception 'You do not have the card.' using errcode = '22023'; end if;
    if exists (select 1 from public.church_card_offers o where o.card_id = c.id and o.kind = 'claim') then
      raise exception 'Somebody says they have the card. Answer that first.' using errcode = '22023';
    end if;
    perform public.church_card_move(c, 'safe_in', null, true);
  else
    if not public.may(uid, 'card.hold') then raise exception 'You are not on the card list.' using errcode = '42501'; end if;
    if not c.in_safe then raise exception '% has the card.', c.holder_name using errcode = '22023'; end if;
    v_reason := public.church_card_reason(p_reason);
    perform public.church_card_move(c, 'safe_out', uid, false, v_reason);
  end if;
  perform public.church_card_tell(public.church_card_keepers(), uid, c.id,
    me || case when p_in then ' put ' || public.church_card_said(c) || ' back in the safe.' else ' took ' || public.church_card_said(c) || ' from the safe. For: ' || v_reason || '.' end);
end;
$function$;
revoke all on function public.church_card_safe(uuid, boolean, text) from public, anon;
grant execute on function public.church_card_safe(uuid, boolean, text) to authenticated;

-- 2 -- how long the record is kept -------------------------------------------------------------------
alter table public.app_settings add column if not exists church_card_keep_months integer
  check (church_card_keep_months between 1 and 240);

-- From when the record is kept; null is from the beginning.
create or replace function public.church_card_kept_from()
returns timestamptz
language sql
stable
security definer
set search_path = public
as $function$
  select now() - make_interval(months => s.church_card_keep_months) from public.app_settings s where s.church_card_keep_months is not null limit 1
$function$;
revoke all on function public.church_card_kept_from() from public, anon, authenticated;

-- Whether a line may go. Who had the card when the kept time starts always stays, however long ago they were given it:
-- without it the record would open with nobody, and a card that has not moved for years would have no record at all.
create or replace function public.church_card_line_past(e public.church_card_events)
returns boolean
language sql
stable
security definer
set search_path = public
as $function$
  select coalesce(e.at < k.kept_from and (not e.moves or exists (
    select 1 from public.church_card_events n
    where n.card_id = e.card_id and n.moves and n.at <= k.kept_from and (n.at, n.seq) > (e.at, e.seq))), false)
  from (select public.church_card_kept_from() as kept_from) k
$function$;
revoke all on function public.church_card_line_past(public.church_card_events) from public, anon, authenticated;

create or replace function public.church_card_events_stay()
returns trigger
language plpgsql
security definer
set search_path = public
as $function$
begin
  if tg_op = 'UPDATE'
     -- An account that is removed lets go of the line and leaves its name on it. (`moves` is worked out after this runs.)
     and (to_jsonb(new) - array['person_id', 'from_id', 'by_id', 'moves']) = (to_jsonb(old) - array['person_id', 'from_id', 'by_id', 'moves'])
     and (new.person_id is null or new.person_id = old.person_id)
     and (new.from_id is null or new.from_id = old.from_id)
     and (new.by_id is null or new.by_id = old.by_id) then
    return new;
  end if;
  -- Past the time the Owner chose to keep it for (0448). The line itself is asked, so nothing else can delete one.
  if tg_op = 'DELETE' and public.church_card_line_past(old) then
    return old;
  end if;
  raise exception 'The card''s record is added to, never changed.' using errcode = '42501';
end;
$function$;
revoke all on function public.church_card_events_stay() from public, anon, authenticated;

create or replace function public.church_card_tidy()
returns void
language plpgsql
security definer
set search_path = public
as $function$
begin
  if public.church_card_kept_from() is null then return; end if;
  delete from public.church_card_events e where public.church_card_line_past(e);
end;
$function$;
revoke all on function public.church_card_tidy() from public, anon, authenticated;

-- Not written in from memory further back than that: it would be gone the same night.
create or replace function public.church_card_remember(p_card uuid, p_at timestamptz, p_in_safe boolean, p_holder uuid, p_name text, p_note text)
returns void
language plpgsql
security definer
set search_path = public
as $function$
declare
  v_name text := nullif(btrim(coalesce(p_name, '')), '');
  c public.church_cards%rowtype;
begin
  perform public.church_card_must_manage();
  c := public.church_card_open(p_card);
  if p_at is null then raise exception 'Say when they had it from.' using errcode = '22023'; end if;
  if p_at >= c.held_since then
    raise exception 'That is after % had it. If the tracker is wrong now, put it right instead.', c.holder_name using errcode = '22023';
  end if;
  if p_at < public.church_card_kept_from() then
    raise exception 'That is further back than the record is kept.' using errcode = '22023';
  end if;
  if not p_in_safe and p_holder is null and v_name is null then raise exception 'Say who had it.' using errcode = '22023'; end if;
  if char_length(v_name) > 120 or char_length(p_note) > 500 then raise exception 'That is too long.' using errcode = '22023'; end if;
  if p_holder is not null and not exists (select 1 from public.profiles p where p.id = p_holder) then raise exception 'There is no such person.' using errcode = '22023'; end if;
  insert into public.church_card_events (card_id, at, kind, in_safe, person_id, person_name, by_id, by_name, note)
  values (p_card, p_at, 'memory', p_in_safe, case when not p_in_safe then p_holder end,
          case when p_in_safe then c.safe_name when p_holder is not null then public.expense_person_name(p_holder) else v_name end,
          auth.uid(), public.expense_person_name(auth.uid()), nullif(btrim(coalesce(p_note, '')), ''));
end;
$function$;

-- Each night, with everything else that has a time to be kept for.
CREATE OR REPLACE FUNCTION public.apply_retention()
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  s public.app_settings%rowtype;
  today date;
begin
  select * into s from public.app_settings limit 1;
  if not found then
    return;
  end if;
  today := (now() at time zone public.church_timezone())::date;

  delete from public.services
  where date < today - s.service_retention_days;

  if s.notification_retention_days is not null then
    delete from public.notifications
    where created_at < now() - make_interval(days => s.notification_retention_days);
  end if;
  -- In case the limit was lowered since a person's last notification.
  perform public.keep_newest_notifications(null);

  if s.team_chat_retention_days is not null then
    delete from public.team_messages
    where created_at < now() - make_interval(days => s.team_chat_retention_days);
  end if;

  perform public.expire_timed_posts();

  if s.feedback_retention_days is not null then
    delete from public.app_feedback
    where status in ('done', 'wont_do')
      and coalesce(status_changed_at, created_at) < now() - make_interval(days => s.feedback_retention_days);
  end if;

  -- A church event goes this long after its last day (0219).
  if s.church_event_retention_days is not null then
    delete from public.church_events
    where coalesce(ends_on, event_date) < today - s.church_event_retention_days;
  end if;

  perform public.church_card_tidy();
end;
$function$;

CREATE OR REPLACE FUNCTION public.app_settings_guard_rooms()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  me uuid := auth.uid();
  was jsonb := to_jsonb(old);
  now_ jsonb := to_jsonb(new);
  col text;
  rooms text[];
  room text;
  held boolean;
begin
  if me is null then
    return new;
  end if;
  for col in select key from jsonb_object_keys(now_) as key loop
    if (now_ -> col) is not distinct from (was -> col) then
      continue;
    end if;
    -- The Owner's alone, whatever Access & Privileges says (0414).
    if col = 'ui_look' then
      if public.is_super_admin(me) then
        continue;
      end if;
      raise exception 'Only the Owner can change how the app looks.'
        using errcode = '42501', detail = col;
    end if;
    -- So is how long the card's record is kept: whoever had the card must not be able to shorten it (0448).
    if col = 'church_card_keep_months' then
      if public.is_super_admin(me) then
        continue;
      end if;
      raise exception 'Only the Owner can change how long the card''s record is kept.'
        using errcode = '42501', detail = col;
    end if;
    rooms := public.app_setting_rooms(col);
    if col = 'call_time_notice_sent_on' then
      raise exception 'Changing that setting is not open to you.'
        using errcode = '42501', detail = col;
    end if;
    if rooms is null then
      continue;
    end if;
    held := false;
    foreach room in array rooms loop
      if public.may(me, room) then
        held := true;
        exit;
      end if;
    end loop;
    if not held then
      raise exception 'Changing that setting is not open to you.'
        using errcode = '42501', detail = col;
    end if;
  end loop;
  return new;
end;
$function$;

notify pgrst, 'reload schema';
select public.migration_done(448, '0448_a_reason_for_each_handover_and_how_long_the_record_is_kept', '8f6ae1dea8de74e258f59b7bc7f20fff9db1014d6675ab8b57745d9b35193aa1');
