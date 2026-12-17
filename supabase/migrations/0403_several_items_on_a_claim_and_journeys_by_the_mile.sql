/*
 * Expense claims: several items on one claim, and journeys paid by the
 * mile at HMRC's rates (the Owner, 17 December 2026, from a school's paper
 * form: "go ahead with HMRC rates, everyone can claim mileage").
 *
 * A claim was one amount, one date and one thing it was for: two receipts
 * were two claims. Now a claim holds items (expense_claim_items), each with
 * its own date, what it was for, category, team and amount. A claim's own
 * amount, date, words and category are worked out from its items
 * (expense_claim_sync), so everything that reads a claim — the list, the
 * emails, the PDF, a guest's page, the steps — goes on reading it as
 * before. Every claim already made becomes a claim with one item.
 *
 * **A receipt belongs to an item.** A file may name its item
 * (expense_claim_files.item_id). Before a claim is approved, each item
 * whose category expects a receipt has one, or its own reason there is
 * none. A file that names no item counts for a claim with a single item:
 * that is every claim made before this, and anything the old app adds.
 *
 * **A journey** is an item with where from, where to, the miles one way,
 * whether it was there and back, the vehicle and how many passengers on
 * church business. The database works out what it comes to, at the
 * church's rates (app_settings.mileage_*), out of the box HMRC's approved
 * mileage rates: 45p a mile by car for the first 10,000 miles in a tax
 * year, 25p after; 5p a mile a passenger; 24p by motorcycle, 20p by
 * bicycle. A charity may pay a volunteer up to these without it being
 * income. Which rate applies counts the car miles already claimed by
 * whoever is owed in the same tax year (6 April to 5 April), on claims not
 * rejected. A journey needs no receipt: its reason is its record.
 *
 * Compatible with the app already live: expense_claim_raise and
 * expense_claim_edit keep their arguments and make or change a claim of
 * one item; expense_claim_add_file takes the item as a new last argument
 * with a default; the claim's own columns are kept as they were read.
 */

-- 1 -- the church's mileage rates ---------------------------------------------------------
alter table public.app_settings
  add column if not exists mileage_car_pence integer not null default 45
    check (mileage_car_pence between 1 and 200),
  add column if not exists mileage_car_after_pence integer not null default 25
    check (mileage_car_after_pence between 1 and 200),
  add column if not exists mileage_car_after_miles integer not null default 10000
    check (mileage_car_after_miles between 100 and 100000),
  add column if not exists mileage_passenger_pence integer not null default 5
    check (mileage_passenger_pence between 0 and 50),
  add column if not exists mileage_motorcycle_pence integer not null default 24
    check (mileage_motorcycle_pence between 1 and 200),
  add column if not exists mileage_bicycle_pence integer not null default 20
    check (mileage_bicycle_pence between 1 and 200);
comment on column public.app_settings.mileage_car_pence is
  'Pence a mile for a journey by car or van, up to mileage_car_after_miles in a tax year (0403). HMRC''s approved rate: 45.';
comment on column public.app_settings.mileage_car_after_pence is
  'Pence a mile by car or van once the person has claimed mileage_car_after_miles in the tax year (0403). HMRC: 25.';
comment on column public.app_settings.mileage_car_after_miles is
  'Car miles in a tax year (6 April to 5 April) paid at the full rate, before the lower one (0403). HMRC: 10,000.';
comment on column public.app_settings.mileage_passenger_pence is
  'Pence a mile for each passenger on church business, by car or van (0403). HMRC: 5.';
comment on column public.app_settings.mileage_motorcycle_pence is
  'Pence a mile by motorcycle (0403). HMRC: 24.';
comment on column public.app_settings.mileage_bicycle_pence is
  'Pence a mile by bicycle (0403). HMRC: 20.';

-- 2 -- the items on a claim ---------------------------------------------------------------
create table if not exists public.expense_claim_items (
  id uuid primary key default gen_random_uuid(),
  claim_id uuid not null references public.expense_claims(id) on delete cascade,
  position integer not null,
  kind text not null check (kind in ('spend', 'journey')),
  spent_on date not null,
  -- What it was for; for a journey, why it was made.
  what_for text not null check (char_length(btrim(what_for)) between 1 and 500),
  category_id uuid references public.expense_claim_categories(id) on delete set null,
  department_id uuid references public.departments(id) on delete set null,
  team_name text,
  amount_pence integer not null check (amount_pence between 1 and 10000000),
  no_receipt_reason text check (no_receipt_reason is null or char_length(btrim(no_receipt_reason)) between 1 and 500),
  from_place text check (from_place is null or char_length(btrim(from_place)) between 1 and 120),
  to_place text check (to_place is null or char_length(btrim(to_place)) between 1 and 120),
  -- One way, as typed; doubled when it was there and back.
  miles numeric(6, 1) check (miles is null or (miles > 0 and miles <= 1000)),
  return_trip boolean not null default false,
  vehicle text check (vehicle is null or vehicle in ('car', 'motorcycle', 'bicycle')),
  passengers integer not null default 0 check (passengers between 0 and 8),
  -- How a journey's amount was reached, in words: "32 miles at 45p".
  rate_note text,
  created_at timestamptz not null default now(),
  check ((kind = 'journey') = (from_place is not null and to_place is not null and miles is not null and vehicle is not null))
);
comment on table public.expense_claim_items is
  'What a claim is for, item by item (0403): something bought, or a journey by the mile. The claim''s amount, date and words are worked out from these (expense_claim_sync). Written only through the expense_claim_* functions; read by whoever may read the claim.';
create index if not exists expense_claim_items_claim on public.expense_claim_items (claim_id, position);
create index if not exists expense_claim_items_journeys on public.expense_claim_items (spent_on) where kind = 'journey';

alter table public.expense_claim_items enable row level security;
drop policy if exists expense_claim_items_read on public.expense_claim_items;
create policy expense_claim_items_read on public.expense_claim_items for select to authenticated
  using (public.expense_claim_readable(auth.uid(), claim_id));
drop trigger if exists expense_claim_items_live on public.expense_claim_items;
create trigger expense_claim_items_live after insert or update or delete on public.expense_claim_items
  for each statement execute function public.live_table_changed();

-- Which item a receipt is for. None: the claim's, which counts for a claim of one item.
alter table public.expense_claim_files
  add column if not exists item_id uuid references public.expense_claim_items(id) on delete set null;
create index if not exists expense_claim_files_item on public.expense_claim_files (item_id) where item_id is not null;

-- Every claim made so far is a claim of one item.
create or replace function public.expense_claim_items_backfill(p_claim uuid)
returns void
language sql
security definer
set search_path = public
as $function$
  insert into public.expense_claim_items (claim_id, position, kind, spent_on, what_for, category_id, department_id, team_name, amount_pence, no_receipt_reason)
  select c.id, 1, 'spend', c.spent_on, c.what_for, c.category_id, c.department_id, c.team_name, c.amount_pence, c.no_receipt_reason
  from public.expense_claims c
  where c.id = p_claim
    and not exists (select 1 from public.expense_claim_items i where i.claim_id = c.id)
$function$;

select public.expense_claim_items_backfill(c.id) from public.expense_claims c
where not exists (select 1 from public.expense_claim_items i where i.claim_id = c.id);

-- 3 -- what a journey comes to ------------------------------------------------------------
-- The tax year a day is in starts on 6 April.
create or replace function public.expense_tax_year_start(d date)
returns date
language sql
immutable
as $function$
  select case when d >= make_date(extract(year from d)::integer, 4, 6)
              then make_date(extract(year from d)::integer, 4, 6)
              else make_date(extract(year from d)::integer - 1, 4, 6) end
$function$;

-- The car miles already claimed in a day's tax year by whoever is owed — an account or a guest —
-- on any other claim that was not turned down.
create or replace function public.expense_car_miles_before(p_owed uuid, p_guest uuid, p_on date, p_except uuid)
returns numeric
language sql
stable
security definer
set search_path = public
as $function$
  select coalesce(sum(i.miles * case when i.return_trip then 2 else 1 end), 0)
  from public.expense_claim_items i
  join public.expense_claims c on c.id = i.claim_id
  where i.kind = 'journey'
    and i.vehicle = 'car'
    and c.id is distinct from p_except
    and c.status <> 'rejected'
    and case when p_guest is not null then c.owed_guest = p_guest else c.owed_to = p_owed and c.owed_guest is null end
    and i.spent_on >= public.expense_tax_year_start(p_on)
    and i.spent_on < (public.expense_tax_year_start(p_on) + interval '1 year')::date
$function$;

-- Miles as words: 32, 12.5, 10,000.
create or replace function public.expense_miles_words(m numeric)
returns text
language sql
immutable
as $function$
  select case when trim_scale(m) = trunc(m) then to_char(trunc(m), 'FM999,999,990') else to_char(m, 'FM999,999,990.0') end
$function$;

-- A journey's amount at the church's rates, and how it was reached.
create or replace function public.expense_journey_price(
  p_vehicle text,
  p_miles numeric,
  p_passengers integer,
  p_before numeric,
  out pence integer,
  out note text
)
language plpgsql
stable
security definer
set search_path = public
as $function$
declare
  s public.app_settings%rowtype;
  v_full numeric;
  v_low numeric;
  v_rate integer;
  v_after integer;
  v_raw numeric;
  v_pass integer := greatest(coalesce(p_passengers, 0), 0);
begin
  select * into s from public.app_settings limit 1;
  if p_vehicle = 'car' then
    v_rate := coalesce(s.mileage_car_pence, 45);
    v_after := coalesce(s.mileage_car_after_pence, 25);
    v_full := greatest(0, least(p_miles, coalesce(s.mileage_car_after_miles, 10000) - coalesce(p_before, 0)));
    v_low := p_miles - v_full;
    v_raw := v_full * v_rate + v_low * v_after + v_pass * p_miles * coalesce(s.mileage_passenger_pence, 5);
    note := case
      when v_low = 0 then public.expense_miles_words(p_miles) || ' miles at ' || v_rate || 'p'
      when v_full = 0 then public.expense_miles_words(p_miles) || ' miles at ' || v_after || 'p, past '
        || public.expense_miles_words(coalesce(s.mileage_car_after_miles, 10000)) || ' this tax year'
      else public.expense_miles_words(v_full) || ' miles at ' || v_rate || 'p and ' || public.expense_miles_words(v_low)
        || ' at ' || v_after || 'p, past ' || public.expense_miles_words(coalesce(s.mileage_car_after_miles, 10000)) || ' this tax year'
    end
    || case when v_pass > 0 and coalesce(s.mileage_passenger_pence, 5) > 0
            then ', and ' || v_pass || case when v_pass = 1 then ' passenger' else ' passengers' end
                 || ' at ' || coalesce(s.mileage_passenger_pence, 5) || 'p a mile'
            else '' end;
  else
    v_rate := case when p_vehicle = 'motorcycle' then coalesce(s.mileage_motorcycle_pence, 24) else coalesce(s.mileage_bicycle_pence, 20) end;
    v_raw := p_miles * v_rate;
    note := public.expense_miles_words(p_miles) || ' miles by ' || p_vehicle || ' at ' || v_rate || 'p';
  end if;
  pence := greatest(1, round(v_raw)::integer);
end;
$function$;

-- 4 -- a claim, worked out from its items --------------------------------------------------
-- How an item is named in a claim's words: what was bought, or where the journey went.
create or replace function public.expense_item_label(i public.expense_claim_items)
returns text
language sql
immutable
as $function$
  select case when i.kind = 'journey'
              then 'Mileage, ' || i.from_place || ' to ' || i.to_place || case when i.return_trip then ' and back' else '' end
              else i.what_for end
$function$;

create or replace function public.expense_claim_sync(p_claim uuid)
returns void
language plpgsql
security definer
set search_path = public
as $function$
declare
  n integer;
  v_total bigint;
  v_first public.expense_claim_items%rowtype;
  v_words text;
  v_on date;
begin
  select count(*), sum(i.amount_pence), min(i.spent_on) into n, v_total, v_on
  from public.expense_claim_items i where i.claim_id = p_claim;
  if n = 0 then
    return;
  end if;
  if v_total > 10000000 then
    raise exception 'A claim comes to £100,000 at most: send the rest as another claim.' using errcode = '22023';
  end if;
  select * into v_first from public.expense_claim_items i where i.claim_id = p_claim order by i.position, i.created_at limit 1;
  if n = 1 then
    v_words := case when v_first.kind = 'journey'
                    then public.expense_item_label(v_first) || ': ' || v_first.what_for
                    else v_first.what_for end;
  else
    select string_agg(public.expense_item_label(i), '; ' order by i.position, i.created_at) into v_words
    from public.expense_claim_items i where i.claim_id = p_claim;
  end if;
  if char_length(v_words) > 500 then
    v_words := left(v_words, 499) || '…';
  end if;
  update public.expense_claims c set
    amount_pence = v_total,
    spent_on = v_on,
    what_for = v_words,
    category_id = v_first.category_id,
    -- The claim's own reason is its one item's: an item of several says its own.
    no_receipt_reason = case when n = 1 then v_first.no_receipt_reason end,
    updated_at = now()
  where c.id = p_claim
    and (c.amount_pence, c.spent_on, c.what_for, c.category_id, c.no_receipt_reason)
        is distinct from (v_total::integer, v_on, v_words, v_first.category_id, case when n = 1 then v_first.no_receipt_reason end);
end;
$function$;

-- An item that still wants a receipt: something bought, in a category that expects one, with no file
-- of its own and no reason. A file that names no item counts for a claim of one item.
create or replace function public.expense_claim_receipt_missing(p_claim uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $function$
  select exists (
    select 1
    from public.expense_claim_items i
    left join public.expense_claim_categories k on k.id = i.category_id
    where i.claim_id = p_claim
      and i.kind = 'spend'
      and coalesce(k.receipt_expected, true)
      and i.no_receipt_reason is null
      and not exists (select 1 from public.expense_claim_files f where f.item_id = i.id)
      and not (
        (select count(*) from public.expense_claim_items o where o.claim_id = p_claim) = 1
        and exists (select 1 from public.expense_claim_files f where f.claim_id = p_claim and f.item_id is null)
      )
  )
$function$;

-- Whether a claim needs the tax declaration (0355): a guest is paid, or any of its items is in a
-- category that pays for somebody's time.
create or replace function public.expense_claim_needs_declaration(p_claim uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $function$
  select c.owed_guest is not null
      or coalesce((select k.tax_declaration from public.expense_claim_categories k where k.id = c.category_id), false)
      or exists (select 1 from public.expense_claim_items i
                 join public.expense_claim_categories k on k.id = i.category_id
                 where i.claim_id = c.id and k.tax_declaration)
  from public.expense_claims c
  where c.id = p_claim
$function$;

-- 5 -- writing the items -------------------------------------------------------------------
-- The claim's items as given, in order: those named by id are changed, new ones added, the rest
-- taken off. Each is checked; each journey priced. Answers the items' ids in the order given.
-- Called only from the functions below, which have already said who may.
create or replace function public.expense_claim_put_items(p_claim uuid, p_items jsonb, p_uid uuid)
returns uuid[]
language plpgsql
security definer
set search_path = public
as $function$
declare
  c public.expense_claims%rowtype;
  it jsonb;
  n integer := 0;
  ids uuid[] := '{}';
  seen jsonb := '[]'::jsonb;
  v_id uuid;
  v_old public.expense_claim_items%rowtype;
  v_kind text;
  v_on date;
  v_what text;
  v_cat uuid;
  v_hidden boolean;
  v_dept uuid;
  v_team text;
  v_amount integer;
  v_reason text;
  v_from text;
  v_to text;
  v_miles numeric;
  v_return boolean;
  v_vehicle text;
  v_pass integer;
  v_note text;
  v_total numeric;
  v_before numeric;
  label text;
begin
  select * into c from public.expense_claims where id = p_claim;
  if not found then
    raise exception 'That claim is not there.' using errcode = '22023';
  end if;
  if p_items is null or jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then
    raise exception 'Put at least one item on the claim.' using errcode = '22023';
  end if;
  if jsonb_array_length(p_items) > 20 then
    raise exception 'A claim holds 20 items at most: send the rest as another claim.' using errcode = '22023';
  end if;

  for it in select value from jsonb_array_elements(p_items) loop
    n := n + 1;
    label := 'Item ' || n || ': ';
    if jsonb_typeof(it) <> 'object' then
      raise exception '%that is not an item.', label using errcode = '22023';
    end if;
    v_id := nullif(it->>'id', '')::uuid;
    v_old := null;
    if v_id is not null then
      select * into v_old from public.expense_claim_items i where i.id = v_id and i.claim_id = p_claim;
      if not found then
        raise exception '%it is not on this claim.', label using errcode = '22023';
      end if;
      if v_id = any (ids) then
        raise exception '%it is on the claim twice.', label using errcode = '22023';
      end if;
    end if;

    v_kind := coalesce(nullif(it->>'kind', ''), 'spend');
    if v_kind not in ('spend', 'journey') then
      raise exception '%an item is something bought or a journey.', label using errcode = '22023';
    end if;
    v_on := nullif(it->>'spent_on', '')::date;
    if v_on is null then
      raise exception '%the date is missing.', label using errcode = '22023';
    end if;
    if v_on > public.church_today() then
      raise exception '%the date cannot be in the future.', label using errcode = '22023';
    end if;
    v_what := btrim(coalesce(it->>'what_for', ''));
    if v_what = '' or char_length(v_what) > 500 then
      raise exception '%say what it was for, in under 500 characters.', label using errcode = '22023';
    end if;

    v_cat := nullif(it->>'category_id', '')::uuid;
    if v_cat is not null and v_cat is distinct from v_old.category_id then
      select k.hidden into v_hidden from public.expense_claim_categories k where k.id = v_cat;
      if not found or v_hidden then
        raise exception '%choose one of the categories in the list.', label using errcode = '22023';
      end if;
    end if;

    -- The claim's team unless it says another: one the raiser is on, or any for whoever deals with claims.
    v_dept := coalesce(nullif(it->>'department_id', '')::uuid, c.department_id);
    v_team := null;
    if v_dept is not null then
      select d.name into v_team from public.departments d where d.id = v_dept;
      if v_team is null then
        raise exception '%that team is not there any more.', label using errcode = '22023';
      end if;
      if v_dept is distinct from c.department_id and v_dept is distinct from v_old.department_id
         and not public.expense_on_team(p_uid, v_dept) and not public.expense_claims_sees_all(p_uid) then
        raise exception '%you can only claim for a team you are on.', label using errcode = '42501';
      end if;
    end if;

    v_reason := nullif(btrim(coalesce(it->>'no_receipt_reason', '')), '');
    if v_reason is not null and char_length(v_reason) > 500 then
      raise exception '%say why there is no receipt in under 500 characters.', label using errcode = '22023';
    end if;

    v_from := null; v_to := null; v_miles := null; v_return := false; v_vehicle := null; v_pass := 0; v_note := null;
    if v_kind = 'spend' then
      v_amount := nullif(it->>'amount_pence', '')::integer;
      if v_amount is null or v_amount < 1 or v_amount > 10000000 then
        raise exception '%give the amount, between 1p and £100,000.', label using errcode = '22023';
      end if;
    else
      v_from := btrim(coalesce(it->>'from_place', ''));
      v_to := btrim(coalesce(it->>'to_place', ''));
      if v_from = '' or v_to = '' or char_length(v_from) > 120 or char_length(v_to) > 120 then
        raise exception '%say where the journey started and where it went.', label using errcode = '22023';
      end if;
      v_miles := round(nullif(it->>'miles', '')::numeric, 1);
      if v_miles is null or v_miles <= 0 or v_miles > 1000 then
        raise exception '%give the miles one way, up to 1,000.', label using errcode = '22023';
      end if;
      v_return := coalesce((it->>'return_trip')::boolean, false);
      v_vehicle := coalesce(nullif(it->>'vehicle', ''), 'car');
      if v_vehicle not in ('car', 'motorcycle', 'bicycle') then
        raise exception '%the journey was by car, motorcycle or bicycle.', label using errcode = '22023';
      end if;
      v_pass := case when v_vehicle = 'car' then coalesce(nullif(it->>'passengers', '')::integer, 0) else 0 end;
      if v_pass < 0 or v_pass > 8 then
        raise exception '%up to 8 passengers.', label using errcode = '22023';
      end if;
      v_total := v_miles * case when v_return then 2 else 1 end;
      v_before := 0;
      if v_vehicle = 'car' then
        -- Earlier claims this tax year, and the car journeys before this one on the same claim.
        v_before := public.expense_car_miles_before(c.owed_to, c.owed_guest, v_on, p_claim)
          + coalesce((select sum((e->>'miles')::numeric) from jsonb_array_elements(seen) e
                      where public.expense_tax_year_start((e->>'on')::date) = public.expense_tax_year_start(v_on)), 0);
        seen := seen || jsonb_build_array(jsonb_build_object('on', v_on, 'miles', v_total));
      end if;
      select p.pence, p.note into v_amount, v_note from public.expense_journey_price(v_vehicle, v_total, v_pass, v_before) p;
      -- A journey's reason is its record: it needs no receipt.
      v_reason := null;
    end if;

    if v_id is null then
      insert into public.expense_claim_items (
        claim_id, position, kind, spent_on, what_for, category_id, department_id, team_name, amount_pence, no_receipt_reason,
        from_place, to_place, miles, return_trip, vehicle, passengers, rate_note
      ) values (
        p_claim, n, v_kind, v_on, v_what, v_cat, v_dept, v_team, v_amount, v_reason,
        v_from, v_to, v_miles, v_return, v_vehicle, v_pass, v_note
      ) returning id into v_id;
    else
      update public.expense_claim_items set
        position = n, kind = v_kind, spent_on = v_on, what_for = v_what, category_id = v_cat,
        department_id = v_dept, team_name = v_team, amount_pence = v_amount, no_receipt_reason = v_reason,
        from_place = v_from, to_place = v_to, miles = v_miles, return_trip = v_return, vehicle = v_vehicle,
        passengers = v_pass, rate_note = v_note
      where id = v_id;
    end if;
    ids := ids || v_id;
  end loop;

  -- What is no longer on the claim goes; a receipt that was for it stays on the claim.
  delete from public.expense_claim_items i where i.claim_id = p_claim and not (i.id = any (ids));
  perform public.expense_claim_sync(p_claim);
  return ids;
end;
$function$;

-- 6 -- raising a claim of items ----------------------------------------------------------------
create or replace function public.expense_claim_raise_items(
  p_department uuid,
  p_owed_to uuid,
  p_owed_guest uuid,
  p_items jsonb,
  p_account_name text,
  p_sort_code text,
  p_account_number text,
  p_hold boolean default false
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $function$
declare
  uid uuid := auth.uid();
  -- Who the money goes to: an account (yourself unless said), or nobody's account when it is a guest's.
  owed uuid := case when p_owed_guest is null then coalesce(p_owed_to, auth.uid()) end;
  guest_name text;
  v_sort text := public.expense_digits(p_sort_code);
  v_account text := public.expense_digits(p_account_number);
  team text;
  claim uuid;
  ids uuid[];
begin
  if uid is null then
    raise exception 'Sign in first.' using errcode = '42501';
  end if;
  if not public.may(uid, 'claims.raise') then
    raise exception 'Raising expense claims is not open to you.' using errcode = '42501';
  end if;
  if p_department is not null then
    select d.name into team from public.departments d where d.id = p_department;
    if team is null then
      raise exception 'That team is not there any more.' using errcode = '22023';
    end if;
    if not public.expense_on_team(uid, p_department) and not public.expense_claims_sees_all(uid) then
      raise exception 'You can only claim for a team you are on.' using errcode = '42501';
    end if;
  end if;
  if p_owed_guest is not null then
    if p_owed_to is not null then
      raise exception 'A claim is owed to one person: somebody with an account, or a guest.' using errcode = '22023';
    end if;
    select btrim(coalesce(g.title || ' ', '') || g.name) into guest_name
    from public.guests g where g.id = p_owed_guest and g.became_member is null;
    if guest_name is null then
      raise exception 'That guest is not on the guest list, or has an account now: choose them by name instead.' using errcode = '22023';
    end if;
  elsif owed <> uid then
    if p_department is null then
      raise exception 'Say which team it was for, to claim for somebody else.' using errcode = '22023';
    end if;
    if not public.expense_on_team(owed, p_department) then
      raise exception 'They are not on that team.' using errcode = '22023';
    end if;
  end if;
  if nullif(btrim(coalesce(p_account_name, '')), '') is null or char_length(btrim(p_account_name)) > 70 then
    raise exception 'Give the name on the account.' using errcode = '22023';
  end if;
  if v_sort !~ '^[0-9]{6}$' then
    raise exception 'A sort code is six digits.' using errcode = '22023';
  end if;
  if v_account !~ '^[0-9]{8}$' then
    raise exception 'An account number is eight digits.' using errcode = '22023';
  end if;

  -- Its amount, date and words come from its items, a moment later.
  insert into public.expense_claims (
    raised_by, raised_by_name, owed_to, owed_guest, owed_to_name, department_id, team_name,
    amount_pence, spent_on, what_for, account_name, sort_code, account_number, account_last4, announced_at
  ) values (
    uid, public.expense_person_name(uid), owed, p_owed_guest, coalesce(guest_name, public.expense_person_name(owed)), p_department, team,
    1, public.church_today(), 'Items', btrim(p_account_name), v_sort, v_account, right(v_account, 4), null
  )
  returning id into claim;
  ids := public.expense_claim_put_items(claim, p_items, uid);

  insert into public.expense_claim_events (claim_id, kind, by_id, by_name)
  values (claim, 'raised', uid, public.expense_person_name(uid));

  -- Told now, or — when receipts are still to come — once they are on it (expense_claim_announce).
  if not coalesce(p_hold, false) then
    perform public.expense_claim_tell_new(claim);
  end if;
  return jsonb_build_object('claim', claim, 'items', to_jsonb(ids));
end;
$function$;

-- 7 -- changing one while it waits ---------------------------------------------------------------
create or replace function public.expense_claim_edit_items(
  p_claim uuid,
  p_items jsonb,
  p_account_name text,
  p_sort_code text,
  p_account_number text
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $function$
declare
  uid uuid := auth.uid();
  c public.expense_claims%rowtype;
  -- Changed while a question is open on a checked or approved claim: it is no longer what was checked or approved.
  v_back boolean;
  v_sort text := public.expense_digits(p_sort_code);
  v_account text := public.expense_digits(p_account_number);
  ids uuid[];
begin
  select * into c from public.expense_claims where id = p_claim for update;
  if not found or c.raised_by is distinct from uid or public.account_is_blocked(uid) then
    raise exception 'That claim is not yours to change.' using errcode = '42501';
  end if;
  if c.status not in ('raised', 'question') then
    raise exception 'This claim is being dealt with; ask the Pastor or the accounts to change it.' using errcode = '22023';
  end if;
  if nullif(btrim(coalesce(p_account_name, '')), '') is null or char_length(btrim(p_account_name)) > 70 then
    raise exception 'Give the name on the account.' using errcode = '22023';
  end if;
  if v_sort !~ '^[0-9]{6}$' then
    raise exception 'A sort code is six digits.' using errcode = '22023';
  end if;
  if v_account !~ '^[0-9]{8}$' then
    raise exception 'An account number is eight digits.' using errcode = '22023';
  end if;
  v_back := c.status = 'question' and c.held_status in ('checked', 'approved');
  update public.expense_claims set
    held_status = case when v_back then 'raised' else held_status end,
    checked_by = case when v_back then null else checked_by end,
    checked_at = case when v_back then null else checked_at end,
    decided_by = case when v_back then null else decided_by end,
    decided_at = case when v_back then null else decided_at end,
    account_name = btrim(p_account_name),
    sort_code = v_sort,
    account_number = v_account,
    account_last4 = right(v_account, 4),
    updated_at = now()
  where id = p_claim;
  ids := public.expense_claim_put_items(p_claim, p_items, uid);
  insert into public.expense_claim_events (claim_id, kind, by_id, by_name, note)
  values (p_claim, 'edited', uid, public.expense_person_name(uid),
          case when v_back then 'Changed after it was ' || c.held_status || ', so it waits to be approved again.' end);
  if v_back then
    perform public.expense_tell_reviewers('any', uid, p_claim,
      'Claim ' || c.number || ' was changed by ' || c.raised_by_name || ' after it was ' || c.held_status
      || ': it needs approving again once the question is answered.');
  end if;
  return jsonb_build_object('items', to_jsonb(ids));
end;
$function$;

-- 8 -- the app already live: a claim of one item -------------------------------------------------
create or replace function public.expense_claim_raise(
  p_department uuid,
  p_owed_to uuid,
  p_amount_pence integer,
  p_spent_on date,
  p_what_for text,
  p_account_name text,
  p_sort_code text,
  p_account_number text,
  p_owed_guest uuid default null,
  p_hold boolean default false
)
returns uuid
language plpgsql
security definer
set search_path = public
as $function$
begin
  return (public.expense_claim_raise_items(
    p_department, p_owed_to, p_owed_guest,
    jsonb_build_array(jsonb_build_object('kind', 'spend', 'spent_on', p_spent_on, 'what_for', p_what_for, 'amount_pence', p_amount_pence)),
    p_account_name, p_sort_code, p_account_number, p_hold
  )->>'claim')::uuid;
end;
$function$;

create or replace function public.expense_claim_edit(
  p_claim uuid,
  p_amount_pence integer,
  p_spent_on date,
  p_what_for text,
  p_account_name text,
  p_sort_code text,
  p_account_number text
)
returns void
language plpgsql
security definer
set search_path = public
as $function$
declare
  i public.expense_claim_items%rowtype;
  n integer;
begin
  select count(*) into n from public.expense_claim_items where claim_id = p_claim;
  if n > 1 then
    raise exception 'This claim has several items: open the page again to change it.' using errcode = '22023';
  end if;
  select * into i from public.expense_claim_items where claim_id = p_claim;
  perform public.expense_claim_edit_items(
    p_claim,
    jsonb_build_array(jsonb_build_object(
      'id', i.id, 'kind', 'spend', 'spent_on', p_spent_on, 'what_for', p_what_for, 'amount_pence', p_amount_pence,
      'category_id', i.category_id, 'department_id', i.department_id, 'no_receipt_reason', i.no_receipt_reason)),
    p_account_name, p_sort_code, p_account_number);
end;
$function$;

-- Why a claim of one item has no receipt: that item's reason.
create or replace function public.expense_claim_no_receipt(p_claim uuid, p_reason text)
returns void
language plpgsql
security definer
set search_path = public
as $function$
declare
  i public.expense_claim_items%rowtype;
  n integer;
begin
  select count(*) into n from public.expense_claim_items where claim_id = p_claim;
  if n > 1 then
    raise exception 'This claim has several items: say why on the item with no receipt.' using errcode = '22023';
  end if;
  select * into i from public.expense_claim_items where claim_id = p_claim;
  if not found then
    raise exception 'That claim is not yours to change.' using errcode = '42501';
  end if;
  perform public.expense_claim_item_no_receipt(i.id, p_reason);
end;
$function$;

-- A claim's category: its one item's. A claim of several is filed item by item.
create or replace function public.expense_claim_set_category(p_claim uuid, p_category uuid)
returns void
language plpgsql
security definer
set search_path = public
as $function$
declare
  i public.expense_claim_items%rowtype;
  n integer;
begin
  select count(*) into n from public.expense_claim_items where claim_id = p_claim;
  if n > 1 then
    raise exception 'This claim has several items: change the category on each item.' using errcode = '22023';
  end if;
  select * into i from public.expense_claim_items where claim_id = p_claim;
  if not found then
    raise exception 'That claim is not there.' using errcode = '22023';
  end if;
  perform public.expense_claim_item_set_category(i.id, p_category);
end;
$function$;

-- 9 -- one item at a time: its category, and why it has no receipt -------------------------------
create or replace function public.expense_claim_item_set_category(p_item uuid, p_category uuid)
returns void
language plpgsql
security definer
set search_path = public
as $function$
declare
  uid uuid := auth.uid();
  i public.expense_claim_items%rowtype;
  c public.expense_claims%rowtype;
  k public.expense_claim_categories%rowtype;
  v_own boolean;
  v_deals boolean;
  many boolean;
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
  update public.expense_claim_items set category_id = p_category where id = p_item;
  perform public.expense_claim_sync(c.id);
  many := (select count(*) from public.expense_claim_items where claim_id = c.id) > 1;
  insert into public.expense_claim_events (claim_id, kind, by_id, by_name, note)
  values (c.id, 'edited', uid, public.expense_person_name(uid),
          case when many then 'Item ' || i.position || ', ' else '' end
          || coalesce('Category: ' || k.name, case when many then 'its category was taken off.' else 'The category was taken off.' end));
end;
$function$;

create or replace function public.expense_claim_item_no_receipt(p_item uuid, p_reason text)
returns void
language plpgsql
security definer
set search_path = public
as $function$
declare
  uid uuid := auth.uid();
  i public.expense_claim_items%rowtype;
  c public.expense_claims%rowtype;
  v_reason text := nullif(btrim(coalesce(p_reason, '')), '');
  many boolean;
begin
  select * into i from public.expense_claim_items where id = p_item;
  if found then
    select * into c from public.expense_claims where id = i.claim_id for update;
  end if;
  if i.id is null or c.raised_by is distinct from uid or public.account_is_blocked(uid) then
    raise exception 'That claim is not yours to change.' using errcode = '42501';
  end if;
  if c.status not in ('raised', 'checked', 'question') then
    raise exception 'This claim has been decided; ask the Pastor or the accounts to change it.' using errcode = '22023';
  end if;
  if i.kind = 'journey' then
    raise exception 'A journey needs no receipt.' using errcode = '22023';
  end if;
  if v_reason is not null and char_length(v_reason) > 500 then
    raise exception 'Say why in under 500 characters.' using errcode = '22023';
  end if;
  if v_reason is not distinct from i.no_receipt_reason then
    return;
  end if;
  update public.expense_claim_items set no_receipt_reason = v_reason where id = p_item;
  perform public.expense_claim_sync(c.id);
  many := (select count(*) from public.expense_claim_items where claim_id = c.id) > 1;
  insert into public.expense_claim_events (claim_id, kind, by_id, by_name, note)
  values (c.id, 'edited', uid, public.expense_person_name(uid),
          case when many then 'Item ' || i.position || ', ' else '' end
          || coalesce('No receipt: ' || v_reason, case when many then 'its reason for no receipt was taken off.' else 'The reason for no receipt was taken off.' end));
end;
$function$;

-- 10 -- a receipt, for the claim or one of its items -----------------------------------------------
drop function if exists public.expense_claim_add_file(uuid, text, text);
create or replace function public.expense_claim_add_file(p_claim uuid, p_path text, p_name text, p_item uuid default null)
returns uuid
language plpgsql
security definer
set search_path = public
as $function$
declare
  uid uuid := auth.uid();
  size integer;
  kind text;
  owner_ uuid;
  file uuid;
begin
  if split_part(p_path, '/', 1) <> p_claim::text or not public.expense_receipt_may_add(p_path) then
    raise exception 'That receipt cannot go on this claim.' using errcode = '42501';
  end if;
  if p_item is not null and not exists (select 1 from public.expense_claim_items i where i.id = p_item and i.claim_id = p_claim) then
    raise exception 'That item is not on this claim.' using errcode = '22023';
  end if;
  if to_regclass('storage.objects') is not null then
    execute $q$
      select (o.metadata->>'size')::integer, o.metadata->>'mimetype', o.owner
      from storage.objects o where o.bucket_id = 'expense-receipts' and o.name = $1
    $q$ into size, kind, owner_ using p_path;
    if size is null or owner_ is distinct from uid then
      raise exception 'That receipt has not been uploaded.' using errcode = '22023';
    end if;
  end if;
  insert into public.expense_claim_files (claim_id, path, file_name, mime, bytes, added_by, item_id)
  values (p_claim, p_path, left(coalesce(nullif(btrim(p_name), ''), 'Receipt'), 120), coalesce(kind, 'application/octet-stream'), coalesce(size, 0), uid, p_item)
  returning id into file;
  insert into public.expense_claim_events (claim_id, kind, by_id, by_name, note)
  values (p_claim, 'file_added', uid, public.expense_person_name(uid), left(coalesce(nullif(btrim(p_name), ''), 'Receipt'), 120));
  update public.expense_claims set updated_at = now() where id = p_claim;
  return file;
end;
$function$;

-- A claim of several items has room for their receipts: thirty in all, where one claim had eight.
-- Restated whole from 0343 with that number.
create or replace function public.expense_receipt_may_add(p_name text)
returns boolean
language plpgsql
stable
security definer
set search_path = public
as $function$
declare
  uid uuid := auth.uid();
  claim uuid;
  c public.expense_claims%rowtype;
begin
  if p_name !~ '^[0-9a-f-]{36}/[0-9a-f-]{36}\.(png|jpg|jpeg|webp|pdf)$' then
    return false;
  end if;
  claim := split_part(p_name, '/', 1)::uuid;
  select * into c from public.expense_claims where id = claim;
  if not found or c.status in ('rejected', 'closed') then
    return false;
  end if;
  if not public.expense_claim_readable(uid, claim) then
    return false;
  end if;
  return (select count(*) from public.expense_claim_files f where f.claim_id = claim) < 30;
end;
$function$;

-- 11 -- approving: every item has its receipt or its reason --------------------------------------
-- Restated whole from 0355, with the receipt check made item by item.
create or replace function public.expense_claim_step(p_claim uuid, p_step text, p_note text default null)
returns text
language plpgsql
security definer
set search_path = public
as $function$
declare
  uid uuid := auth.uid();
  c public.expense_claims%rowtype;
  me text;
  note text := nullif(btrim(coalesce(p_note, '')), '');
  handles boolean;
  decides boolean;
  label text;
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
  if not (handles or decides) then
    raise exception 'Dealing with expense claims is not open to you.' using errcode = '42501';
  end if;
  -- Nobody deals with a claim they raised or are owed, bar the Owner.
  if (c.raised_by = uid or c.owed_to = uid) and not exists (select 1 from public.app_owner o where o.user_id = uid) then
    raise exception 'Somebody else has to deal with a claim of your own.' using errcode = '42501';
  end if;
  if note is not null and char_length(note) > 1000 then
    raise exception 'Keep it under 1,000 characters.' using errcode = '22023';
  end if;
  me := public.expense_person_name(uid);
  label := 'Claim ' || c.number || ' (' || public.expense_money(c.amount_pence) || ')';

  case p_step
    when 'check' then
      if c.status <> 'raised' then
        raise exception 'Only a claim that has just been raised is checked.' using errcode = '22023';
      end if;
      update public.expense_claims set status = 'checked', checked_by = uid, checked_at = now(), updated_at = now() where id = p_claim;
      v_next := 'checked';
      perform public.expense_tell_reviewers('claims.decide', uid, p_claim, label || ' from ' || c.raised_by_name || ' has been checked by ' || me || ' and is ready to approve.');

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
        raise exception 'Approving is the Pastor''s.' using errcode = '42501';
      end if;
      if c.status not in ('raised', 'checked') then
        raise exception 'Only a waiting or checked claim is approved.' using errcode = '22023';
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
      perform public.expense_tell_reviewers('claims.handle', uid, p_claim, label || ' from ' || c.raised_by_name || ' is approved and ready to pay.');

    when 'reject' then
      if not decides then
        raise exception 'Rejecting is the Pastor''s.' using errcode = '42501';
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
      if c.status <> 'approved' then
        raise exception 'A claim is paid once it is approved.' using errcode = '22023';
      end if;
      -- Two people see every payment: whoever approved it is not who pays it (the Owner aside, as everywhere).
      if c.decided_by = uid and not exists (select 1 from public.app_owner o where o.user_id = uid) then
        raise exception 'You approved this claim, so somebody else marks it paid.' using errcode = '42501';
      end if;
      update public.expense_claims set status = 'paid', paid_by = uid, paid_at = now(), updated_at = now() where id = p_claim;
      v_next := 'paid';
      perform public.expense_tell(c.owed_to, uid, p_claim, public.expense_money(c.amount_pence) || ' has been paid to the account ending ' || c.account_last4 || ' — ' || left(c.what_for, 60) || '.');
      if c.owed_to is distinct from c.raised_by then
        perform public.expense_tell(c.raised_by, uid, p_claim, label || ' for ' || c.owed_to_name || ' has been paid.');
      end if;
      perform public.expense_tell_reviewers('claims.decide', uid, p_claim, label || ' from ' || c.raised_by_name || ' has been paid by ' || me || ' and is ready to close.');

    when 'close' then
      if not decides then
        raise exception 'Closing is the Pastor''s.' using errcode = '42501';
      end if;
      if c.status <> 'paid' then
        raise exception 'A claim is closed once it is paid.' using errcode = '22023';
      end if;
      update public.expense_claims set status = 'closed', closed_by = uid, closed_at = now(), updated_at = now() where id = p_claim;
      v_next := 'closed';

    else
      raise exception 'There is no step called %.', p_step using errcode = '22023';
  end case;

  insert into public.expense_claim_events (claim_id, kind, by_id, by_name, note)
  values (p_claim, case p_step when 'check' then 'checked' when 'ask' then 'asked' when 'approve' then 'approved'
                               when 'reject' then 'rejected' when 'pay' then 'paid' else 'closed' end,
          uid, me, note);
  return v_next;
end;
$function$;


-- 12 -- what a PDF of a claim says, item by item -------------------------------------------------
-- Restated whole from 0360, with the items added.
create or replace function public.expense_claim_pdf_facts(p_claim uuid, p_for uuid, p_mode text)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $function$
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
    when guest then jsonb_build_object('name', c.account_name, 'sort_code', c.sort_code, 'last4', c.account_last4)
    when p_mode = 'download' and (c.raised_by = p_for or public.expense_claims_sees_all(p_for)) then full_bank
    when p_mode = 'email' and public.expense_claims_sees_all(p_for) then
      case coalesce(setting, 'last4') when 'none' then null when 'full' then full_bank
        else jsonb_build_object('name', c.account_name, 'last4', c.account_last4) end
    else jsonb_build_object('name', c.account_name, 'last4', c.account_last4)
  end;
  return jsonb_build_object(
    'number', c.number,
    'status', c.status,
    'held_status', c.held_status,
    'raised_by', c.raised_by_name,
    'raised_on', (c.created_at at time zone public.church_timezone())::date,
    'owed_to', c.owed_to_name,
    'guest', c.owed_guest is not null,
    'for_somebody', c.owed_to is distinct from c.raised_by,
    'team', c.team_name,
    'category', (select k.name from public.expense_claim_categories k where k.id = c.category_id),
    'amount', public.expense_money(c.amount_pence),
    'spent_on', c.spent_on,
    'what_for', c.what_for,
    'bank', bank,
    'bank_wiped', c.bank_wiped_at is not null,
    'receipts', coalesce((select jsonb_agg(f.file_name order by f.created_at) from public.expense_claim_files f where f.claim_id = c.id), '[]'::jsonb),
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
    'declaration', c.tax_declaration,
    'declared_by', c.tax_declared_by_name,
    'declared_at', c.tax_declared_at,
    'confirmed_at', c.payee_confirmed_at,
    'confirmation', c.payee_confirmation,
    'paid_at', c.paid_at,
    'link', case when c.owed_guest is not null then c.status_token end,
    'history', coalesce((
      select jsonb_agg(jsonb_build_object(
               'at', e.at, 'kind', e.kind,
               'by', case when guest then null else e.by_name end,
               'note', case when guest then null else e.note end) order by e.at)
      from public.expense_claim_events e
      where e.claim_id = c.id
        and (not guest or e.kind in ('raised', 'approved', 'paid', 'rejected'))
    ), '[]'::jsonb)
  );
end;
$function$;


-- 13 -- what a claim's email says, item by item --------------------------------------------------
-- Restated whole from 0350, with the items added.
create or replace function public.expense_claim_emails_for(p_ids uuid[])
returns table (notification_id uuid, emails text[], body text, reference_id uuid, claim_number integer, user_id uuid, files jsonb, claim jsonb)
language sql
stable
security definer
set search_path = public
as $function$
  select n.id, array_agg(t.email order by t.email), n.body, n.reference_id, c.number, n.user_id,
    -- The claim's receipts this person has not been emailed yet, oldest first; every one for a copy they asked
    -- for (0350). Only for somebody who may read the claim.
    coalesce((
      select jsonb_agg(jsonb_build_object('id', f.id, 'path', f.path, 'name', f.file_name, 'mime', f.mime, 'bytes', f.bytes) order by f.created_at)
      from public.expense_claim_files f
      where f.claim_id = c.id
        and public.expense_claim_readable(n.user_id, c.id)
        and (exists (select 1 from public.expense_claim_copies k where k.notification_id = n.id)
             or not exists (select 1 from public.expense_claim_file_emails s where s.file_id = f.id and s.user_id = n.user_id))
    ), '[]'::jsonb),
    -- What the email is about, for whoever may read the claim. Never the sort code or account number.
    case when c.id is not null and public.expense_claim_readable(n.user_id, c.id) then jsonb_build_object(
      'number', c.number, 'status', c.status, 'amount', public.expense_money(c.amount_pence),
      'raised_by', c.raised_by_name, 'owed_to', c.owed_to_name, 'owed_is_guest', c.owed_guest is not null,
      'for_somebody', c.owed_to is distinct from c.raised_by,
      'team', c.team_name, 'spent_on', c.spent_on, 'what_for', c.what_for, 'raised_on', (c.created_at at time zone public.church_timezone())::date,
      'receipts', (select count(*) from public.expense_claim_files f where f.claim_id = c.id),
      -- Item by item (0403), when there is more than one or it is a journey.
      'items', coalesce((
        select jsonb_agg(jsonb_build_object('kind', i.kind, 'label', public.expense_item_label(i), 'spent_on', i.spent_on,
                                            'amount', public.expense_money(i.amount_pence), 'rate_note', i.rate_note)
               order by i.position, i.created_at)
        from public.expense_claim_items i where i.claim_id = c.id
      ), '[]'::jsonb),
      'reject_reason', c.reject_reason,
      -- The account to pay into, as much as the church has said an email may show, and only to whoever deals with claims.
      'bank', case
        when not public.expense_claims_sees_all(n.user_id) then null
        else (select case s.expense_claim_email_bank
                when 'none' then null
                when 'full' then jsonb_build_object('name', c.account_name, 'last4', c.account_last4, 'sort_code', c.sort_code, 'account_number', c.account_number)
                else jsonb_build_object('name', c.account_name, 'last4', c.account_last4)
              end
              from public.app_settings s limit 1)
      end
    ) end
  from public.notifications n
  join public.expense_claim_email_to t on t.user_id = n.user_id
  left join public.expense_claims c on c.id = n.reference_id
  where n.id = any (p_ids)
    and n.type = 'expense_claim'
    and not exists (select 1 from public.account_blocks k where k.user_id = n.user_id)
  -- Each is its table's key, so every other column of the two may be read beside them.
  group by n.id, c.id
$function$;


-- 14 -- Recently deleted keeps a claim's items, and puts them back -------------------------------
-- Both restated whole (0359, 0373), with the items added.
create or replace function public.expense_claim_delete(p_claim uuid)
returns void
language plpgsql
security definer
set search_path = public
as $function$
declare
  uid uuid := auth.uid();
  c public.expense_claims%rowtype;
  me text;
begin
  if uid is null then
    raise exception 'Sign in first.' using errcode = '42501';
  end if;
  select * into c from public.expense_claims where id = p_claim for update;
  if not found then
    raise exception 'That claim is not there.' using errcode = '22023';
  end if;
  if not public.expense_claim_may_delete(uid, p_claim) then
    raise exception 'This claim is not yours to remove.' using errcode = '42501';
  end if;

  me := public.expense_person_name(uid);
  if c.raised_by = uid then
    perform public.expense_tell_reviewers('any', uid, p_claim,
      me || ' withdrew expense claim ' || c.number || ' (' || public.expense_money(c.amount_pence) || ').');
  else
    perform public.expense_tell(c.raised_by, uid, p_claim,
      'Your expense claim ' || c.number || ' (' || public.expense_money(c.amount_pence) || ') was removed by ' || me || '.');
  end if;

  insert into public.recycle_bin (kind, item_id, label, about, data, deleted_by, deleted_by_name)
  values (
    'expense_claim', c.id,
    'Claim ' || c.number || ' · ' || public.expense_money(c.amount_pence) || ' · ' || left(c.what_for, 80)
      || case when c.owed_to_name is distinct from c.raised_by_name then ' · for ' || c.owed_to_name else '' end,
    array_remove(array[c.raised_by], null),
    jsonb_build_object(
      'claim', to_jsonb(c),
      'items', coalesce((select jsonb_agg(to_jsonb(i)) from public.expense_claim_items i where i.claim_id = c.id), '[]'::jsonb),
      'files', coalesce((select jsonb_agg(to_jsonb(f)) from public.expense_claim_files f where f.claim_id = c.id), '[]'::jsonb),
      'events', coalesce((select jsonb_agg(to_jsonb(e)) from public.expense_claim_events e where e.claim_id = c.id), '[]'::jsonb),
      'file_emails', coalesce((select jsonb_agg(to_jsonb(m)) from public.expense_claim_file_emails m
                               join public.expense_claim_files f on f.id = m.file_id where f.claim_id = c.id), '[]'::jsonb)),
    uid, me);

  delete from public.expense_claims where id = p_claim;
end;
$function$;

create or replace function public.recycle_bin_restore(p_id uuid)
returns text
language plpgsql
security definer
set search_path = public
as $function$
declare
  uid uuid := auth.uid();
  b public.recycle_bin%rowtype;
  c public.expense_claims%rowtype;
  r public.call_requests%rowtype;
  g public.guest_pastors%rowtype;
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
        c := jsonb_populate_record(null::public.expense_claims, b.data->'claim');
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


-- 15 -- who may call what ------------------------------------------------------------------------
revoke all on function public.expense_claim_items_backfill(uuid) from public, anon, authenticated;
revoke all on function public.expense_car_miles_before(uuid, uuid, date, uuid) from public, anon, authenticated;
revoke all on function public.expense_journey_price(text, numeric, integer, numeric) from public, anon, authenticated;
revoke all on function public.expense_claim_sync(uuid) from public, anon, authenticated;
revoke all on function public.expense_claim_receipt_missing(uuid) from public, anon, authenticated;
revoke all on function public.expense_claim_needs_declaration(uuid) from public, anon, authenticated;
revoke all on function public.expense_claim_put_items(uuid, jsonb, uuid) from public, anon, authenticated;
revoke all on function public.expense_claim_raise_items(uuid, uuid, uuid, jsonb, text, text, text, boolean) from public, anon;
grant execute on function public.expense_claim_raise_items(uuid, uuid, uuid, jsonb, text, text, text, boolean) to authenticated;
revoke all on function public.expense_claim_edit_items(uuid, jsonb, text, text, text) from public, anon;
grant execute on function public.expense_claim_edit_items(uuid, jsonb, text, text, text) to authenticated;
revoke all on function public.expense_claim_item_set_category(uuid, uuid) from public, anon;
grant execute on function public.expense_claim_item_set_category(uuid, uuid) to authenticated;
revoke all on function public.expense_claim_item_no_receipt(uuid, text) from public, anon;
grant execute on function public.expense_claim_item_no_receipt(uuid, text) to authenticated;
revoke all on function public.expense_claim_add_file(uuid, text, text, uuid) from public, anon;
grant execute on function public.expense_claim_add_file(uuid, text, text, uuid) to authenticated;
revoke all on function public.expense_claim_raise(uuid, uuid, integer, date, text, text, text, text, uuid, boolean) from public, anon;
grant execute on function public.expense_claim_raise(uuid, uuid, integer, date, text, text, text, text, uuid, boolean) to authenticated;
revoke all on function public.expense_claim_edit(uuid, integer, date, text, text, text, text) from public, anon;
grant execute on function public.expense_claim_edit(uuid, integer, date, text, text, text, text) to authenticated;

notify pgrst, 'reload schema';
select public.migration_done(403, '0403_several_items_on_a_claim_and_journeys_by_the_mile', '93156f5a7649d4331747bf60062aa38dcb58994f7d3c6abc70bec0b555f4386a');
