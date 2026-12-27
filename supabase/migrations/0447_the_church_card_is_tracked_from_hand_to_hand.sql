-- 0447: the church card is tracked from hand to hand.
--
-- The Owner, 27 December 2026: the church's bank card is passed around for purchases, and nobody could say who had it
-- last. Whoever has it gives it to somebody by scanning that person's own code or choosing their name, and it is
-- theirs only once they say yes, on their own phone. Every hand it has been in is kept, back to the first.
--
--   card.hold    on the card list: may be given the card, and sees who has it now.
--   card.manage  keeps the tracker: the cards, the whole record, and who is on the list.
--
-- Only a card's last four digits are ever kept. The app cannot stop a card: a lost one is the bank's to stop.

-- 1 -- the two rights --------------------------------------------------------------------------------
insert into public.permission_catalog (capability, role_key, reaches, default_reach) values
  ('card.hold', 'admin', '{none,all}', 'all'),
  ('card.hold', 'pastor', '{none,all}', 'all'),
  ('card.hold', 'overwatch', '{none,all}', 'none'),
  ('card.hold', 'head', '{none,all}', 'none'),
  ('card.hold', 'assistant', '{none,all}', 'none'),
  ('card.hold', 'coordinator', '{none,all}', 'none'),
  ('card.hold', 'member', '{none,all}', 'none'),
  ('card.hold', 'newcomer', '{none,all}', 'none'),
  ('card.manage', 'admin', '{none,all}', 'none'),
  ('card.manage', 'pastor', '{none,all}', 'all'),
  ('card.manage', 'overwatch', '{none,all}', 'none'),
  ('card.manage', 'head', '{none,all}', 'none'),
  ('card.manage', 'assistant', '{none,all}', 'none'),
  ('card.manage', 'coordinator', '{none,all}', 'none'),
  ('card.manage', 'member', '{none,all}', 'none'),
  ('card.manage', 'newcomer', '{none,all}', 'none')
on conflict (capability, role_key) do update set reaches = excluded.reaches, default_reach = excluded.default_reach;
-- The Owner, 27 December 2026: the page is for the Pastors, the Admins and themselves, and for whoever is added to the
-- list. Keeping the tracker, which adds people, starts at No for an Admin: "only pastor or owner can add people".

-- Whoever keeps the tracker says who is on the card list, on the page itself, without holding Permissions.
create or replace function public.permission_room(p_cap text)
returns text
language sql
immutable
set search_path to 'public'
as $function$
  select case
    when p_cap like 'prayer.%' then 'settings.prayer'
    when p_cap like 'clockin.%' then 'settings.clockin'
    when p_cap like 'stage.%' then 'settings.stage'
    when p_cap like 'planner.%' then 'settings.pages'
    when p_cap = 'calls.help' then 'calls.oversee'
    when p_cap = 'card.hold' then 'card.manage'
  end;
$function$;

-- 2 -- what is kept ----------------------------------------------------------------------------------
create table if not exists public.church_cards (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(btrim(name)) between 1 and 60),
  last_four text not null check (last_four ~ '^[0-9]{4}$'),
  name_on_card text check (char_length(name_on_card) <= 80),
  -- What the place it is kept in is called: a holder like any other.
  safe_name text not null default 'The office safe' check (char_length(btrim(safe_name)) between 1 and 60),
  in_safe boolean not null default true,
  -- Who has it now. The name is kept too, for when the account is gone.
  holder_id uuid references public.profiles(id) on delete set null,
  holder_name text not null,
  held_since timestamptz not null default now(),
  lost_at timestamptz,
  lost_by_name text,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  check (not in_safe or holder_id is null)
);
create index if not exists church_cards_holder_idx on public.church_cards (holder_id);

-- The record. Lines are added and never changed: a mistake is put right by another line.
create table if not exists public.church_card_events (
  id uuid primary key default gen_random_uuid(),
  seq bigint generated always as identity,
  card_id uuid not null references public.church_cards(id),
  -- When it happened, which for a handover written in from memory is not when it was written.
  at timestamptz not null default clock_timestamp(),
  written_at timestamptz not null default clock_timestamp(),
  kind text not null check (kind in (
    -- These change who has it.
    'start', 'scan', 'name', 'claim', 'unasked', 'safe_in', 'safe_out', 'correct', 'memory',
    -- These do not.
    'declined', 'disputed', 'lost', 'found', 'details', 'retired', 'back')),
  moves boolean generated always as (kind in ('start', 'scan', 'name', 'claim', 'unasked', 'safe_in', 'safe_out', 'correct', 'memory')) stored,
  in_safe boolean not null default false,
  -- Who had it from this line on, or whom the line is about.
  person_id uuid references public.profiles(id) on delete set null,
  person_name text,
  from_id uuid references public.profiles(id) on delete set null,
  from_name text,
  by_id uuid references public.profiles(id) on delete set null,
  by_name text,
  note text check (char_length(note) <= 500)
);
create index if not exists church_card_events_card_idx on public.church_card_events (card_id, at desc, seq desc);
create index if not exists church_card_events_person_idx on public.church_card_events (person_id);
create index if not exists church_card_events_from_idx on public.church_card_events (from_id);

-- One handover being asked about, on a card: gone once it is answered, and the record says how.
create table if not exists public.church_card_offers (
  id uuid primary key default gen_random_uuid(),
  card_id uuid not null unique references public.church_cards(id),
  -- scan, name: from_id is giving it and to_id is asked. claim: to_id says they have it and from_id is asked.
  kind text not null check (kind in ('scan', 'name', 'claim')),
  from_id uuid not null references public.profiles(id) on delete cascade,
  from_name text not null,
  to_id uuid not null references public.profiles(id) on delete cascade,
  to_name text not null,
  created_at timestamptz not null default now(),
  check (from_id <> to_id)
);
create index if not exists church_card_offers_from_idx on public.church_card_offers (from_id);
create index if not exists church_card_offers_to_idx on public.church_card_offers (to_id);

-- Each person's own code. A copy of it is no use to anybody: its owner still has to say yes.
create table if not exists public.church_card_codes (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  code text not null unique,
  made_at timestamptz not null default now()
);

create or replace function public.church_card_events_stay()
returns trigger
language plpgsql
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
  raise exception 'The card''s record is added to, never changed.' using errcode = '42501';
end;
$function$;
revoke all on function public.church_card_events_stay() from public, anon, authenticated;
drop trigger if exists church_card_events_stay on public.church_card_events;
create trigger church_card_events_stay before update or delete on public.church_card_events
  for each row execute function public.church_card_events_stay();

drop trigger if exists church_cards_live on public.church_cards;
create trigger church_cards_live after insert or update or delete on public.church_cards
  for each statement execute function public.live_table_changed();
drop trigger if exists church_card_events_live on public.church_card_events;
create trigger church_card_events_live after insert or update or delete on public.church_card_events
  for each statement execute function public.live_table_changed();
drop trigger if exists church_card_offers_live on public.church_card_offers;
create trigger church_card_offers_live after insert or update or delete on public.church_card_offers
  for each statement execute function public.live_table_changed();

-- 3 -- who reads it ----------------------------------------------------------------------------------
-- Written only through the functions below.
alter table public.church_cards enable row level security;
alter table public.church_card_events enable row level security;
alter table public.church_card_offers enable row level security;
alter table public.church_card_codes enable row level security;
revoke all on public.church_cards, public.church_card_events, public.church_card_offers, public.church_card_codes from anon, authenticated;
grant select on public.church_cards, public.church_card_events, public.church_card_offers, public.church_card_codes to authenticated;

drop policy if exists church_cards_read on public.church_cards;
create policy church_cards_read on public.church_cards for select to authenticated
  using ((select public.may((select auth.uid()), 'card.hold') or public.may((select auth.uid()), 'card.manage')));
drop policy if exists church_card_events_read on public.church_card_events;
create policy church_card_events_read on public.church_card_events for select to authenticated
  using ((select public.may((select auth.uid()), 'card.manage')));
drop policy if exists church_card_offers_read on public.church_card_offers;
create policy church_card_offers_read on public.church_card_offers for select to authenticated
  using (from_id = (select auth.uid()) or to_id = (select auth.uid()) or (select public.may((select auth.uid()), 'card.manage')));
drop policy if exists church_card_codes_read on public.church_card_codes;
create policy church_card_codes_read on public.church_card_codes for select to authenticated
  using (user_id = (select auth.uid()));

-- 4 -- the pieces the steps are made of --------------------------------------------------------------
create or replace function public.church_card_said(c public.church_cards)
returns text
language sql
immutable
set search_path = public
as $function$
  select 'the church card ending ' || c.last_four
$function$;

-- The Owner, and whoever keeps the tracker.
create or replace function public.church_card_keepers()
returns uuid[]
language sql
stable
security definer
set search_path = public
as $function$
  select array(select h from public.named_holders('card.manage') h union select o.user_id from public.app_owner o)
$function$;

create or replace function public.church_card_tell(p_people uuid[], p_actor uuid, p_card uuid, p_said text)
returns void
language sql
security definer
set search_path = public
as $function$
  insert into public.notifications (user_id, type, reference_id, body)
  select distinct x, 'church_card', p_card, p_said
  from unnest(p_people) x
  where x is not null and x is distinct from p_actor and not public.account_is_blocked(x)
$function$;

-- The card, held while it is dealt with, so two people pressing at once are taken one after the other.
create or replace function public.church_card_open(p_card uuid)
returns public.church_cards
language plpgsql
security definer
set search_path = public
as $function$
declare
  c public.church_cards%rowtype;
begin
  select * into c from public.church_cards where id = p_card for update;
  if not found or not (public.may(auth.uid(), 'card.hold') or public.may(auth.uid(), 'card.manage') or coalesce(c.holder_id = auth.uid(), false)) then
    raise exception 'The church card is not open to you.' using errcode = '42501';
  end if;
  return c;
end;
$function$;

-- The same, for passing it on: not one that is lost or no longer used.
create or replace function public.church_card_usable(p_card uuid)
returns public.church_cards
language plpgsql
security definer
set search_path = public
as $function$
declare
  c public.church_cards%rowtype := public.church_card_open(p_card);
begin
  if not c.active then raise exception 'That card is no longer used.' using errcode = '22023'; end if;
  if c.lost_at is not null then raise exception 'That card is reported lost. Do not use it.' using errcode = '22023'; end if;
  return c;
end;
$function$;

-- It changes hands: one line in the record, and the card says who has it.
create or replace function public.church_card_move(c public.church_cards, p_kind text, p_to uuid, p_in_safe boolean, p_note text default null)
returns void
language plpgsql
security definer
set search_path = public
as $function$
declare
  v_name text := case when p_in_safe then c.safe_name else public.expense_person_name(p_to) end;
  v_at timestamptz := clock_timestamp();
begin
  delete from public.church_card_offers where card_id = c.id;
  insert into public.church_card_events (card_id, at, kind, in_safe, person_id, person_name, from_id, from_name, by_id, by_name, note)
  values (c.id, v_at, p_kind, p_in_safe, case when not p_in_safe then p_to end, v_name, c.holder_id, c.holder_name, auth.uid(), public.expense_person_name(auth.uid()), p_note);
  update public.church_cards
  set in_safe = p_in_safe, holder_id = case when not p_in_safe then p_to end, holder_name = v_name, held_since = v_at
  where id = c.id;
end;
$function$;

create or replace function public.church_card_give(c public.church_cards, p_to uuid, p_kind text)
returns void
language plpgsql
security definer
set search_path = public
as $function$
declare
  uid uuid := auth.uid();
  o public.church_card_offers%rowtype;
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
  insert into public.church_card_offers (card_id, kind, from_id, from_name, to_id, to_name)
  values (c.id, p_kind, uid, public.expense_person_name(uid), p_to, public.expense_person_name(p_to));
  perform public.church_card_tell(array[p_to], uid, c.id,
    public.expense_person_name(uid) || ' is giving you ' || public.church_card_said(c) || '. Say yes once it is in your hand.');
end;
$function$;

-- 5 -- what people on the list press -----------------------------------------------------------------
create or replace function public.my_church_card_code(p_new boolean default false)
returns text
language plpgsql
security definer
set search_path = public
as $function$
declare
  uid uuid := auth.uid();
  v_code text;
begin
  if not public.may(uid, 'card.hold') then
    raise exception 'You are not on the card list.' using errcode = '42501';
  end if;
  insert into public.church_card_codes (user_id, code) values (uid, replace(gen_random_uuid()::text, '-', ''))
  on conflict (user_id) do update
    set code = case when p_new then excluded.code else church_card_codes.code end,
        made_at = case when p_new then now() else church_card_codes.made_at end
  returning code into v_code;
  return v_code;
end;
$function$;

create or replace function public.church_card_people()
returns table (id uuid, name text)
language plpgsql
stable
security definer
set search_path = public
as $function$
begin
  if not (public.may(auth.uid(), 'card.hold') or public.may(auth.uid(), 'card.manage')) then
    raise exception 'The church card is not open to you.' using errcode = '42501';
  end if;
  return query
    select p.id, public.expense_person_name(p.id) from public.profiles p where public.may(p.id, 'card.hold') order by 2;
end;
$function$;

create or replace function public.church_card_offer(p_card uuid, p_to uuid)
returns void
language plpgsql
security definer
set search_path = public
as $function$
begin
  perform public.church_card_give(public.church_card_usable(p_card), p_to, 'name');
end;
$function$;

create or replace function public.church_card_scan(p_card uuid, p_code text)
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
  perform public.church_card_give(c, v_to, 'scan');
  return public.expense_person_name(v_to);
end;
$function$;

create or replace function public.church_card_claim(p_card uuid)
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
begin
  if not public.may(uid, 'card.hold') then raise exception 'You are not on the card list.' using errcode = '42501'; end if;
  if c.in_safe then raise exception 'The card is in the safe: press “Take it from the safe”.' using errcode = '22023'; end if;
  if c.holder_id = uid then raise exception 'You already have the card.' using errcode = '22023'; end if;
  select * into o from public.church_card_offers where card_id = c.id;
  if found then
    if o.to_id = uid and o.kind <> 'claim' then raise exception '% is giving it to you: say yes to that.', o.from_name using errcode = '22023'; end if;
    raise exception '%', case when o.kind = 'claim' then o.to_name || ' says they have the card, and ' || o.from_name || ' has been asked.'
                              else o.from_name || ' is giving the card to ' || o.to_name || '. One of them has to finish that or cancel it.' end using errcode = '22023';
  end if;
  -- Nobody left to ask: their account is gone, or they are off the list and cannot open the page.
  if c.holder_id is null or not public.may(c.holder_id, 'card.hold') then
    perform public.church_card_move(c, 'unasked', uid, false);
    perform public.church_card_tell(public.church_card_keepers(), uid, c.id,
      me || ' says they have ' || public.church_card_said(c) || '. ' || c.holder_name || ' is no longer on the card list, so was not asked.');
    return 'moved';
  end if;
  insert into public.church_card_offers (card_id, kind, from_id, from_name, to_id, to_name) values (c.id, 'claim', c.holder_id, c.holder_name, uid, me);
  perform public.church_card_tell(array[c.holder_id], uid, c.id, me || ' says they have ' || public.church_card_said(c) || ' now. Is that right?');
  return 'asked';
end;
$function$;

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
    perform public.church_card_move(c, o.kind, o.to_id, false);
    if o.kind = 'claim' then
      perform public.church_card_tell(array[o.to_id], uid, c.id, o.from_name || ' agreed: ' || public.church_card_said(c) || ' is in your name now.');
    elsif o.kind = 'name' then
      perform public.church_card_tell(array[o.from_id], uid, c.id, o.to_name || ' has ' || public.church_card_said(c) || ' now.');
    end if;
    return;
  end if;

  delete from public.church_card_offers where id = o.id;
  insert into public.church_card_events (card_id, kind, person_id, person_name, from_id, from_name, by_id, by_name)
  values (c.id, case when o.kind = 'claim' then 'disputed' else 'declined' end, o.to_id, o.to_name, o.from_id, o.from_name, uid, public.expense_person_name(uid));
  if o.kind = 'claim' then
    perform public.church_card_tell(array[o.to_id], uid, c.id, o.from_name || ' says they still have ' || public.church_card_said(c) || '. Whoever keeps the tracker has been told.');
    perform public.church_card_tell(array(select k from unnest(public.church_card_keepers()) k where k <> o.to_id), uid, c.id,
      o.to_name || ' and ' || o.from_name || ' both say they have ' || public.church_card_said(c) || '.');
  else
    perform public.church_card_tell(array[o.from_id], uid, c.id, o.to_name || ' does not have ' || public.church_card_said(c) || '. It is still in your name.');
  end if;
end;
$function$;

create or replace function public.church_card_cancel(p_offer uuid)
returns void
language plpgsql
security definer
set search_path = public
as $function$
declare
  uid uuid := auth.uid();
  o public.church_card_offers%rowtype;
begin
  select * into o from public.church_card_offers where id = p_offer;
  if not found then return; end if;
  perform public.church_card_open(o.card_id);
  if uid is distinct from (case when o.kind = 'claim' then o.to_id else o.from_id end) and not public.may(uid, 'card.manage') then
    raise exception 'That is not yours to cancel.' using errcode = '42501';
  end if;
  delete from public.church_card_offers where id = p_offer;
end;
$function$;

-- Into the safe, or out of it. Nobody is there to agree, so it is recorded at once and whoever keeps the tracker is told.
create or replace function public.church_card_safe(p_card uuid, p_in boolean)
returns void
language plpgsql
security definer
set search_path = public
as $function$
declare
  uid uuid := auth.uid();
  me text := public.expense_person_name(auth.uid());
  c public.church_cards%rowtype := public.church_card_usable(p_card);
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
    perform public.church_card_move(c, 'safe_out', uid, false);
  end if;
  perform public.church_card_tell(public.church_card_keepers(), uid, c.id,
    me || case when p_in then ' put ' || public.church_card_said(c) || ' back in the safe.' else ' took ' || public.church_card_said(c) || ' from the safe.' end);
end;
$function$;

create or replace function public.church_card_lost(p_card uuid, p_lost boolean)
returns void
language plpgsql
security definer
set search_path = public
as $function$
declare
  uid uuid := auth.uid();
  me text := public.expense_person_name(auth.uid());
  c public.church_cards%rowtype := public.church_card_open(p_card);
begin
  -- Whoever has it, whoever keeps the tracker, and anybody on the list who finds the safe empty.
  if c.holder_id is distinct from uid and not public.may(uid, 'card.manage') and not c.in_safe then
    raise exception '% has the card, so this is theirs to say.', c.holder_name using errcode = '42501';
  end if;
  if not c.active then raise exception 'That card is no longer used.' using errcode = '22023'; end if;
  if (c.lost_at is not null) = p_lost then return; end if;
  delete from public.church_card_offers where card_id = c.id;
  update public.church_cards set lost_at = case when p_lost then clock_timestamp() end, lost_by_name = case when p_lost then me end where id = c.id;
  insert into public.church_card_events (card_id, kind, in_safe, person_id, person_name, by_id, by_name)
  values (c.id, case when p_lost then 'lost' else 'found' end, c.in_safe, c.holder_id, c.holder_name, uid, me);
  perform public.church_card_tell(public.church_card_keepers() || c.holder_id, uid, c.id,
    case when p_lost then me || ' says ' || public.church_card_said(c) || ' is lost. Call the bank now: the app cannot stop the card.'
         else me || ' says ' || public.church_card_said(c) || ' has been found.' end);
end;
$function$;

-- 6 -- what whoever keeps the tracker presses ---------------------------------------------------------
create or replace function public.church_card_must_manage()
returns void
language plpgsql
stable
security definer
set search_path = public
as $function$
begin
  if not public.may(auth.uid(), 'card.manage') then
    raise exception 'Keeping the church card tracker is not open to you.' using errcode = '42501';
  end if;
end;
$function$;

-- A new card, with who has it as its first line; or a card's details put right.
create or replace function public.church_card_save(
  p_card uuid, p_name text, p_last_four text, p_name_on_card text, p_safe_name text, p_in_safe boolean default true, p_holder uuid default null, p_since timestamptz default null)
returns uuid
language plpgsql
security definer
set search_path = public
as $function$
declare
  uid uuid := auth.uid();
  me text := public.expense_person_name(auth.uid());
  v_name text := btrim(coalesce(p_name, ''));
  v_safe text := coalesce(nullif(btrim(coalesce(p_safe_name, '')), ''), 'The office safe');
  v_on text := nullif(btrim(coalesce(p_name_on_card, '')), '');
  v_who text;
  v_since timestamptz := coalesce(p_since, clock_timestamp());
  c public.church_cards%rowtype;
  v_id uuid;
begin
  perform public.church_card_must_manage();
  if v_name = '' then raise exception 'Give the card a name.' using errcode = '22023'; end if;
  if coalesce(p_last_four, '') !~ '^[0-9]{4}$' then raise exception 'Give the last four digits on the card, and no more.' using errcode = '22023'; end if;
  if p_card is not null then
    c := public.church_card_open(p_card);
    update public.church_cards
    set name = v_name, last_four = p_last_four, name_on_card = v_on, safe_name = v_safe, holder_name = case when in_safe then v_safe else holder_name end
    where id = p_card;
    if c.last_four <> p_last_four then
      insert into public.church_card_events (card_id, kind, by_id, by_name, note)
      values (p_card, 'details', uid, me, 'The card ending ' || c.last_four || ' is now the one ending ' || p_last_four || '.');
    end if;
    return p_card;
  end if;
  if not p_in_safe and (p_holder is null or not public.may(p_holder, 'card.hold')) then
    raise exception 'Whoever has it has to be on the card list. Add them first.' using errcode = '22023';
  end if;
  if v_since > now() + interval '1 minute' then raise exception 'That is still to come.' using errcode = '22023'; end if;
  v_who := case when p_in_safe then v_safe else public.expense_person_name(p_holder) end;
  insert into public.church_cards (name, last_four, name_on_card, safe_name, in_safe, holder_id, holder_name, held_since)
  values (v_name, p_last_four, v_on, v_safe, p_in_safe, case when not p_in_safe then p_holder end, v_who, v_since)
  returning id into v_id;
  insert into public.church_card_events (card_id, at, kind, in_safe, person_id, person_name, by_id, by_name)
  values (v_id, v_since, 'start', p_in_safe, case when not p_in_safe then p_holder end, v_who, uid, me);
  if not p_in_safe then
    perform public.church_card_tell(array[p_holder], uid, v_id, 'The church card ending ' || p_last_four || ' is in your name on the card tracker.');
  end if;
  return v_id;
end;
$function$;

-- A card that is cancelled or has run out is put away, with its record; or taken back out.
create or replace function public.church_card_use(p_card uuid, p_active boolean)
returns void
language plpgsql
security definer
set search_path = public
as $function$
declare
  c public.church_cards%rowtype;
begin
  perform public.church_card_must_manage();
  c := public.church_card_open(p_card);
  if c.active = p_active then return; end if;
  delete from public.church_card_offers where card_id = c.id;
  update public.church_cards set active = p_active where id = c.id;
  insert into public.church_card_events (card_id, kind, in_safe, person_id, person_name, by_id, by_name)
  values (c.id, case when p_active then 'back' else 'retired' end, c.in_safe, c.holder_id, c.holder_name, auth.uid(), public.expense_person_name(auth.uid()));
end;
$function$;

-- The tracker is wrong: another line says who has it, and why.
create or replace function public.church_card_correct(p_card uuid, p_in_safe boolean, p_holder uuid, p_note text)
returns void
language plpgsql
security definer
set search_path = public
as $function$
declare
  uid uuid := auth.uid();
  v_note text := nullif(btrim(coalesce(p_note, '')), '');
  c public.church_cards%rowtype;
begin
  perform public.church_card_must_manage();
  c := public.church_card_open(p_card);
  if not c.active then raise exception 'That card is no longer used.' using errcode = '22023'; end if;
  if v_note is null then raise exception 'Say why it is being put right.' using errcode = '22023'; end if;
  if char_length(v_note) > 500 then raise exception 'Keep the reason under 500 characters.' using errcode = '22023'; end if;
  if not p_in_safe and (p_holder is null or not public.may(p_holder, 'card.hold')) then
    raise exception 'Whoever has it has to be on the card list. Add them first.' using errcode = '22023';
  end if;
  if (p_in_safe and c.in_safe) or (not p_in_safe and c.holder_id is not distinct from p_holder) then
    raise exception 'That is who the tracker says has it already.' using errcode = '22023';
  end if;
  perform public.church_card_move(c, 'correct', p_holder, p_in_safe, v_note);
  perform public.church_card_tell(array[c.holder_id, case when not p_in_safe then p_holder end], uid, c.id,
    public.expense_person_name(uid) || ' put the card tracker right: ' ||
    case when p_in_safe then public.church_card_said(c) || ' is in the safe.' else public.expense_person_name(p_holder) || ' has ' || public.church_card_said(c) || '.' end);
end;
$function$;

-- Somebody who had it before the app kept count, written in from memory and marked as such.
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
  if not p_in_safe and p_holder is null and v_name is null then raise exception 'Say who had it.' using errcode = '22023'; end if;
  if char_length(v_name) > 120 or char_length(p_note) > 500 then raise exception 'That is too long.' using errcode = '22023'; end if;
  if p_holder is not null and not exists (select 1 from public.profiles p where p.id = p_holder) then raise exception 'There is no such person.' using errcode = '22023'; end if;
  insert into public.church_card_events (card_id, at, kind, in_safe, person_id, person_name, by_id, by_name, note)
  values (p_card, p_at, 'memory', p_in_safe, case when not p_in_safe then p_holder end,
          case when p_in_safe then c.safe_name when p_holder is not null then public.expense_person_name(p_holder) else v_name end,
          auth.uid(), public.expense_person_name(auth.uid()), nullif(btrim(coalesce(p_note, '')), ''));
end;
$function$;

-- What was bought on a church card, from the expense claims, to stand beside whoever had it that day. Never a claim's bank details.
create or replace function public.church_card_purchases()
returns table (id uuid, claim_id uuid, number integer, people uuid[], spent_on date, amount_pence integer, what_for text, status text, receipt boolean)
language plpgsql
stable
security definer
set search_path = public
as $function$
begin
  perform public.church_card_must_manage();
  return query
    select coalesce(i.id, c.id), c.id, c.number, array_remove(array[c.raised_by, c.owed_to], null), coalesce(i.spent_on, c.spent_on),
           coalesce(i.amount_pence, c.amount_pence), left(coalesce(i.what_for, c.what_for), 200), c.status,
           exists (select 1 from public.expense_claim_files f where f.claim_id = c.id and f.kind = 'receipt' and (f.item_id is null or i.id is null or f.item_id = i.id))
    from public.expense_claims c
    left join public.expense_claim_items i on i.claim_id = c.id
    where c.church_card and c.self_sponsored is not true and c.status <> 'rejected'
    order by 5 desc;
end;
$function$;

-- 7 -- the Dashboard asks until it is answered --------------------------------------------------------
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
         null::text, null::date, null::timestamptz, o.created_at
  from public.church_card_offers o, me
  where me.uid is not null
    and me.uid = case when o.kind = 'claim' then o.from_id else o.to_id end
    and public.may(me.uid, 'card.hold')

  union all

  -- Claims and purchase requests waiting on me, and questions about mine (0422).
  select w.kind, w.ref_id, w.title, w.detail, null::date, null::timestamptz, w.created_at
  from me cross join lateral public.requests_waiting_on(me.uid) w
  where me.uid is not null;
$function$;

-- 8 -- who may call what ------------------------------------------------------------------------------
revoke all on function public.church_card_said(public.church_cards) from public, anon, authenticated;
revoke all on function public.church_card_keepers() from public, anon, authenticated;
revoke all on function public.church_card_tell(uuid[], uuid, uuid, text) from public, anon, authenticated;
revoke all on function public.church_card_open(uuid) from public, anon, authenticated;
revoke all on function public.church_card_usable(uuid) from public, anon, authenticated;
revoke all on function public.church_card_move(public.church_cards, text, uuid, boolean, text) from public, anon, authenticated;
revoke all on function public.church_card_give(public.church_cards, uuid, text) from public, anon, authenticated;
revoke all on function public.church_card_must_manage() from public, anon, authenticated;
revoke all on function public.my_church_card_code(boolean) from public, anon;
grant execute on function public.my_church_card_code(boolean) to authenticated;
revoke all on function public.church_card_people() from public, anon;
grant execute on function public.church_card_people() to authenticated;
revoke all on function public.church_card_offer(uuid, uuid) from public, anon;
grant execute on function public.church_card_offer(uuid, uuid) to authenticated;
revoke all on function public.church_card_scan(uuid, text) from public, anon;
grant execute on function public.church_card_scan(uuid, text) to authenticated;
revoke all on function public.church_card_claim(uuid) from public, anon;
grant execute on function public.church_card_claim(uuid) to authenticated;
revoke all on function public.church_card_answer(uuid, boolean) from public, anon;
grant execute on function public.church_card_answer(uuid, boolean) to authenticated;
revoke all on function public.church_card_cancel(uuid) from public, anon;
grant execute on function public.church_card_cancel(uuid) to authenticated;
revoke all on function public.church_card_safe(uuid, boolean) from public, anon;
grant execute on function public.church_card_safe(uuid, boolean) to authenticated;
revoke all on function public.church_card_lost(uuid, boolean) from public, anon;
grant execute on function public.church_card_lost(uuid, boolean) to authenticated;
revoke all on function public.church_card_save(uuid, text, text, text, text, boolean, uuid, timestamptz) from public, anon;
grant execute on function public.church_card_save(uuid, text, text, text, text, boolean, uuid, timestamptz) to authenticated;
revoke all on function public.church_card_use(uuid, boolean) from public, anon;
grant execute on function public.church_card_use(uuid, boolean) to authenticated;
revoke all on function public.church_card_correct(uuid, boolean, uuid, text) from public, anon;
grant execute on function public.church_card_correct(uuid, boolean, uuid, text) to authenticated;
revoke all on function public.church_card_remember(uuid, timestamptz, boolean, uuid, text, text) from public, anon;
grant execute on function public.church_card_remember(uuid, timestamptz, boolean, uuid, text, text) to authenticated;
revoke all on function public.church_card_purchases() from public, anon;
grant execute on function public.church_card_purchases() to authenticated;

-- 9 -- only the Owner, or whoever they choose, adds people -----------------------------------------
-- Whoever holds Permissions may give anything, and an Admin holds it, so an Admin could have added people to
-- the card list. "Only pastor or owner can add people to this list" (the Owner, 27 December 2026): the card's two
-- rights are taken out of an Admin's reach by name and by role. A keeper adds to the list; the Owner names keepers.
CREATE OR REPLACE FUNCTION public.set_permission_grants(p_changes jsonb)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  change jsonb;
  v_cap text;
  v_reach text;
  v_person uuid;
  v_team uuid;
  v_leads boolean;
  v_dated boolean;
  v_until timestamptz;
  -- Whoever may change the grid may give anything a grant can hold.
  v_all boolean := public.may(auth.uid(), 'app.permissions');
  -- But the church card's list is the Owner's and the tracker's keepers' to give, and never an Admin's (0447).
  v_owner boolean := public.is_super_admin(auth.uid());
begin
  if p_changes is null or jsonb_typeof(p_changes) <> 'array' then
    raise exception 'Send the changes as a list.' using errcode = '22023';
  end if;

  for change in select value from jsonb_array_elements(p_changes) loop
    v_cap := change ->> 'capability';
    v_reach := change ->> 'reach';
    v_person := nullif(change ->> 'person', '')::uuid;
    v_team := nullif(change ->> 'team', '')::uuid;
    v_leads := coalesce((change ->> 'leads_only')::boolean, false);
    -- An end date (0218): said, as a time or null for good, or not mentioned.
    v_dated := change ? 'until';
    v_until := nullif(change ->> 'until', '')::timestamptz;
    if v_until is not null and v_until <= now() then
      raise exception 'An end date has to be later than now.' using errcode = '22023';
    end if;

    -- Anybody else may give only what belongs to a room of Settings they
    -- hold (0277): the Clock in room's holder, who sees the clock-ins.
    if not (v_all and (v_owner or v_cap not in ('card.hold', 'card.manage')))
       and not coalesce(public.may(auth.uid(), public.permission_room(v_cap)), false) then
      raise exception 'Giving that out is not open to you.' using errcode = '42501';
    end if;

    if (v_person is null) = (v_team is null) then
      raise exception 'A grant is for one person or one team.' using errcode = '22023';
    end if;
    if v_leads and v_team is null then
      raise exception 'Only a team''s grant can be for its Heads alone.' using errcode = '22023';
    end if;
    if v_person is not null and not exists (select 1 from public.profiles p where p.id = v_person) then
      raise exception 'There is no such person.' using errcode = '22023';
    end if;
    if v_team is not null and not exists (select 1 from public.departments d where d.id = v_team) then
      raise exception 'There is no such team.' using errcode = '22023';
    end if;

    if v_reach is null then
      delete from public.permission_grants g
      where g.capability = v_cap
        and (g.user_id = v_person or g.department_id = v_team);
      continue;
    end if;

    if not public.permission_grant_is_valid(v_cap, v_reach) then
      raise exception '% cannot be given to somebody %.', v_cap,
        case v_reach when 'team' then 'on their teams' when 'all' then 'everywhere' else coalesce(v_reach, 'at all') end
        using errcode = '22023';
    end if;

    -- A change that does not mention the date leaves a live one alone, as
    -- the rooms' changes do when they say a grant again; an ended one it
    -- lets go, so saying the thing again gives it for good, as the room shows.
    if v_person is not null then
      insert into public.permission_grants (capability, user_id, reach, granted_by, expires_at)
      values (v_cap, v_person, v_reach, auth.uid(), v_until)
      on conflict (capability, user_id) where user_id is not null do update
        set reach = excluded.reach, granted_by = excluded.granted_by, granted_at = now(),
            expires_at = case
              when v_dated then excluded.expires_at
              when permission_grants.expires_at > now() then permission_grants.expires_at
            end;
    else
      insert into public.permission_grants (capability, department_id, reach, leads_only, granted_by, expires_at)
      values (v_cap, v_team, v_reach, v_leads, auth.uid(), v_until)
      on conflict (capability, department_id) where department_id is not null do update
        set reach = excluded.reach, leads_only = excluded.leads_only,
            granted_by = excluded.granted_by, granted_at = now(),
            expires_at = case
              when v_dated then excluded.expires_at
              when permission_grants.expires_at > now() then permission_grants.expires_at
            end;
    end if;
  end loop;
end;
$function$;

CREATE OR REPLACE FUNCTION public.set_permissions(p_changes jsonb)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  change jsonb;
  v_role text;
  v_cap text;
  v_reach text;
  v_dept uuid;
  entry public.permission_catalog%rowtype;
  v_all boolean := public.may(auth.uid(), 'app.permissions');
  -- The Overwatch room's holder sets the five things Overwatch does as
  -- itself (0277) — the room's own cells — and nothing else in the grid.
  v_overwatch boolean := public.may(auth.uid(), 'settings.overwatch');
begin
  if p_changes is null or jsonb_typeof(p_changes) <> 'array' then
    raise exception 'Send the changes as a list.' using errcode = '22023';
  end if;

  for change in select value from jsonb_array_elements(p_changes) loop
    v_role := change ->> 'role';
    v_cap := change ->> 'capability';
    v_reach := change ->> 'reach';
    v_dept := nullif(change ->> 'department', '')::uuid;

    if not v_all and not (
      v_overwatch and v_dept is null and v_role = 'overwatch'
      and v_cap in ('msg.board_post', 'msg.chat', 'msg.polls', 'issue.as_overwatch', 'debrief.as_overwatch')
    ) then
      raise exception 'Changing that permission is not open to you.' using errcode = '42501';
    end if;

    -- The church card is for the Owner to give (0447): an Admin is on the card list, and does not choose who else is.
    if v_cap in ('card.hold', 'card.manage') and not public.is_super_admin(auth.uid()) then
      raise exception 'Only the Owner can change who has the church card.' using errcode = '42501';
    end if;

    select * into entry from public.permission_catalog
    where role_key = v_role and capability = v_cap;
    if not found then
      raise exception 'There is no permission % for %.', v_cap, v_role using errcode = '22023';
    end if;

    if v_dept is not null then
      if not exists (select 1 from public.departments d where d.id = v_dept) then
        raise exception 'There is no such team.' using errcode = '22023';
      end if;
      if v_role not in ('head', 'assistant', 'coordinator', 'member') or not ('team' = any(entry.reaches)) then
        raise exception '% is not a team''s to set for %.', v_cap, v_role using errcode = '42501';
      end if;
      if v_reach is null then
        delete from public.department_permissions
        where department_id = v_dept and role_key = v_role and capability = v_cap;
      else
        if v_reach = 'all' or not (v_reach = any(entry.reaches)) then
          raise exception 'A team cannot give % % for %.', v_cap, v_reach, v_role using errcode = '22023';
        end if;
        insert into public.department_permissions (department_id, role_key, capability, reach, updated_by, updated_at)
        values (v_dept, v_role, v_cap, v_reach, auth.uid(), now())
        on conflict (department_id, role_key, capability) do update
          set reach = excluded.reach, updated_by = excluded.updated_by, updated_at = excluded.updated_at;
      end if;
      continue;
    end if;

    if cardinality(entry.reaches) = 1 then
      raise exception '% is fixed for %.', v_cap, v_role using errcode = '42501';
    end if;
    if v_reach is null or not (v_reach = any(entry.reaches)) then
      raise exception '% cannot be given % for %.', v_cap, coalesce(v_reach, 'nothing'), v_role
        using errcode = '22023';
    end if;

    if v_reach = entry.default_reach then
      delete from public.role_permissions where role_key = v_role and capability = v_cap;
    else
      insert into public.role_permissions (role_key, capability, reach, updated_by, updated_at)
      values (v_role, v_cap, v_reach, auth.uid(), now())
      on conflict (role_key, capability) do update
        set reach = excluded.reach, updated_by = excluded.updated_by, updated_at = excluded.updated_at;
    end if;
  end loop;
end;
$function$;

CREATE OR REPLACE FUNCTION public.restore_permission_defaults()
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  if not public.may(auth.uid(), 'app.permissions') then
    raise exception 'Only the Owner or an Admin can change permissions.' using errcode = '42501';
  end if;
  -- The church card's cells are left as the Owner set them, unless it is the Owner asking (0447).
  delete from public.role_permissions
  where role_key is not null
    and (public.is_super_admin(auth.uid()) or capability not in ('card.hold', 'card.manage'));
  delete from public.department_permissions where role_key is not null;
end;
$function$;

notify pgrst, 'reload schema';
select public.migration_done(447, '0447_the_church_card_is_tracked_from_hand_to_hand', '87b0714ec3d216f699c83a5b48899a39eb5834fa4f3aa3d2f8dcb535db9a90cc');
