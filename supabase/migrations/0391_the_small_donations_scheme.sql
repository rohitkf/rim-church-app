/*
 * 0391 -- the small donations scheme: a collection, and a claim on it
 *
 * The fourth of the gaps found against HMRC's Gift Aid guidance on
 * 10 December 2026 (0390 is the other three); the Owner: "build all four
 * gaps".
 *
 * The Gift Aid Small Donations Scheme (GASDS) lets a charity claim 25% on
 * cash, and on contactless card gifts, of £30 or less, with no
 * declaration: the plate on a Sunday. The app had a line telling whoever
 * keeps the books to ask an accountant. It now keeps what HMRC asks to be
 * kept and works out the figure to claim.
 *
 * Read from gov.uk for it (the small donations page of the Gift Aid guide,
 * "Claiming a top-up payment on small charitable donations", and HMRC's own
 * community buildings spreadsheet):
 *
 *   - a small donation is £30 or less, in cash collected and banked in the
 *     UK, or by contactless card; never one that came with a Gift Aid
 *     declaration, never a £30 part of a larger gift;
 *   - in a tax year a charity may claim on the lower of £8,000 of them and
 *     ten times the Gift Aid donations it claims on for that year (the
 *     matching rule), so the top-up is at most £2,000;
 *   - the claim is by tax year and must be made within two years of the
 *     end of it;
 *   - to be kept: how much was collected, each denomination of coin and
 *     note, the date it was collected, that no single donation was over
 *     £30, and the date it was paid into the bank; for contactless, the
 *     terminal's records; where it was collected, what the event was and
 *     about how many were there, which a community building is judged by.
 *
 * A collection is a total, not anybody's gift: it is kept beside the gifts
 * and not among them, and counts in no giver's giving. A claim is for one
 * tax year. It takes every collection of that year that can be claimed on
 * (cash once it is banked) and works out what may be claimed after the two
 * limits, so nothing is claimed twice; like a Gift Aid claim it is undone
 * until it is marked sent, and HMRC is told the total in Charities Online
 * by whoever submits it.
 *
 * What the app does not decide: a charity with community buildings, or
 * connected to other charities, may have a different limit. The £8,000 is
 * the ordinary one; the page says so, and whoever submits the claim enters
 * the figure HMRC's form asks for.
 *
 * Who: giving.records, as every other part of the records. No new right,
 * no new page.
 */

create table if not exists public.giving_collections (
  id uuid primary key default gen_random_uuid(),
  number integer generated always as identity unique,
  collected_on date not null,
  kind text not null check (kind in ('cash', 'contactless')),
  -- The small donations in it: every one £30 or less, none under a declaration.
  amount_pence integer not null check (amount_pence > 0 and amount_pence <= 5000000),
  -- Cash only: the day it was paid into the bank. HMRC counts cash "collected and banked in the UK".
  banked_on date,
  place text not null default 'At the church' check (char_length(btrim(place)) between 1 and 120),
  event text check (event is null or char_length(btrim(event)) between 1 and 80),
  attendance integer check (attendance is null or (attendance >= 0 and attendance <= 100000)),
  counted_by text check (counted_by is null or char_length(btrim(counted_by)) between 1 and 120),
  -- How many of each note and coin, keyed by its value in pence: {"2000": 3, "100": 14}.
  denominations jsonb check (denominations is null or jsonb_typeof(denominations) = 'object'),
  note text check (note is null or char_length(note) <= 300),
  claim_id uuid,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (banked_on is null or banked_on >= collected_on),
  check (kind = 'cash' or (banked_on is null and denominations is null))
);
comment on table public.giving_collections is
  'A collection of small donations (0391): cash, or contactless card gifts, of £30 or less each, with what HMRC asks to be kept for the Gift Aid Small Donations Scheme. A total, not anybody''s gift. Read and written by whoever holds giving.records, through the functions.';
create index if not exists giving_collections_collected_on on public.giving_collections (collected_on);

create table if not exists public.giving_small_claims (
  id uuid primary key default gen_random_uuid(),
  number integer generated always as identity unique,
  -- The year the tax year starts in: 2026 for 6 April 2026 to 5 April 2027.
  tax_year integer not null check (tax_year between 2016 and 2100),
  collections integer not null check (collections > 0),
  collected_pence bigint not null check (collected_pence > 0),
  -- What may be claimed on after the yearly limit and the matching rule, and the 25% on it.
  total_pence bigint not null check (total_pence > 0 and total_pence <= collected_pence),
  top_up_pence bigint not null check (top_up_pence >= 0),
  limited_by text not null default 'none' check (limited_by in ('none', 'yearly', 'matching')),
  made_by uuid references public.profiles(id) on delete set null,
  made_by_name text,
  made_at timestamptz not null default now(),
  sent_on date,
  hmrc_reference text check (hmrc_reference is null or char_length(btrim(hmrc_reference)) between 1 and 40)
);
comment on table public.giving_small_claims is
  'The small donations of one tax year put together for one claim to HMRC (0391), so none is claimed twice. Undone only before it is marked sent.';

alter table public.giving_collections drop constraint if exists giving_collections_claim_id_fkey;
alter table public.giving_collections
  add constraint giving_collections_claim_id_fkey foreign key (claim_id) references public.giving_small_claims(id) on delete set null;
create index if not exists giving_collections_claim on public.giving_collections (claim_id);

alter table public.giving_collections enable row level security;
alter table public.giving_small_claims enable row level security;
drop policy if exists giving_collections_read on public.giving_collections;
create policy giving_collections_read on public.giving_collections
  for select to authenticated using (public.may(auth.uid(), 'giving.records'));
drop policy if exists giving_small_claims_read on public.giving_small_claims;
create policy giving_small_claims_read on public.giving_small_claims
  for select to authenticated using (public.may(auth.uid(), 'giving.records'));
revoke all on public.giving_collections, public.giving_small_claims from anon, authenticated;
grant select on public.giving_collections, public.giving_small_claims to authenticated;

drop trigger if exists giving_collections_live on public.giving_collections;
create trigger giving_collections_live after insert or update or delete on public.giving_collections
  for each statement execute function public.live_table_changed();
drop trigger if exists giving_small_claims_live on public.giving_small_claims;
create trigger giving_small_claims_live after insert or update or delete on public.giving_small_claims
  for each statement execute function public.live_table_changed();

-- The year a tax year starts in, for a day: 6 April to 5 April.
create or replace function public.giving_tax_year(p_day date)
returns integer
language sql
immutable
set search_path = public
as $function$
  select case
    when extract(month from p_day) > 4 or (extract(month from p_day) = 4 and extract(day from p_day) >= 6)
      then extract(year from p_day)::integer
    else extract(year from p_day)::integer - 1
  end
$function$;
revoke all on function public.giving_tax_year(date) from public, anon, authenticated;

-- The notes and coins a small donation can be made in. No £50 note: one of those is a gift over £30.
create or replace function public.giving_denominations_total(p jsonb)
returns bigint
language plpgsql
immutable
set search_path = public
as $function$
declare
  k text;
  v jsonb;
  total bigint := 0;
begin
  if p is null then
    return null;
  end if;
  if jsonb_typeof(p) <> 'object' then
    raise exception 'The count of notes and coins could not be read.';
  end if;
  for k, v in select * from jsonb_each(p) loop
    if k not in ('2000', '1000', '500', '200', '100', '50', '20', '10', '5', '2', '1') then
      raise exception 'The count has a note or coin that is not one: %.', k;
    end if;
    if jsonb_typeof(v) <> 'number' or (v::text)::numeric <> floor((v::text)::numeric) or (v::text)::numeric < 0 or (v::text)::numeric > 100000 then
      raise exception 'Count each note and coin as a whole number.';
    end if;
    total := total + k::bigint * (v::text)::bigint;
  end loop;
  return total;
end;
$function$;
revoke all on function public.giving_denominations_total(jsonb) from public, anon, authenticated;

create or replace function public.collection_save(
  p_id uuid, p_collected_on date, p_kind text, p_amount_pence integer, p_banked_on date, p_place text, p_event text,
  p_attendance integer, p_counted_by text, p_denominations jsonb, p_small_only boolean, p_note text
)
returns uuid
language plpgsql
security definer
set search_path = public
as $function$
declare
  saved uuid;
  in_claim integer;
  v_denoms jsonb;
  counted bigint;
begin
  perform public.giving_keeper();
  if p_collected_on is null or p_collected_on > current_date then
    raise exception 'A collection is taken on a day that has come.';
  end if;
  if p_kind is null or p_kind not in ('cash', 'contactless') then
    raise exception 'Say whether it was cash or contactless.';
  end if;
  if p_amount_pence is null or p_amount_pence <= 0 then
    raise exception 'A collection is more than nothing.';
  end if;
  -- HMRC: no single donation over £30, and none that came with a Gift Aid declaration.
  if not coalesce(p_small_only, false) then
    raise exception 'Only gifts of £30 or less, with no Gift Aid declaration, count as small donations. Say that this is all of those.';
  end if;
  if p_kind = 'contactless' and p_banked_on is not null then
    raise exception 'A contactless collection is not paid in: leave the banked day empty.';
  end if;
  if p_banked_on is not null and (p_banked_on < p_collected_on or p_banked_on > current_date) then
    raise exception 'Cash is paid in on or after the day it was collected, and not in days to come.';
  end if;
  -- An empty count is no count; nobody counts coins on a card reader.
  v_denoms := case when p_kind = 'cash' and p_denominations is not null and p_denominations <> '{}'::jsonb then p_denominations end;
  counted := public.giving_denominations_total(v_denoms);
  if counted is not null and counted <> p_amount_pence then
    raise exception 'The notes and coins counted come to %, not the total given.', to_char(counted / 100.0, 'FM£999,990.00');
  end if;
  if p_id is not null then
    select c.number into in_claim from public.giving_collections g join public.giving_small_claims c on c.id = g.claim_id where g.id = p_id;
    if in_claim is not null then
      raise exception 'This collection is in small donations claim %. Undo the claim first.', in_claim;
    end if;
  end if;
  if p_id is null then
    insert into public.giving_collections (collected_on, kind, amount_pence, banked_on, place, event, attendance, counted_by, denominations, note, created_by)
    values (
      p_collected_on, p_kind, p_amount_pence, p_banked_on, coalesce(nullif(btrim(coalesce(p_place, '')), ''), 'At the church'),
      nullif(btrim(coalesce(p_event, '')), ''), p_attendance, nullif(btrim(coalesce(p_counted_by, '')), ''), v_denoms,
      nullif(btrim(coalesce(p_note, '')), ''), auth.uid()
    )
    returning id into saved;
  else
    update public.giving_collections set
      collected_on = p_collected_on,
      kind = p_kind,
      amount_pence = p_amount_pence,
      banked_on = p_banked_on,
      place = coalesce(nullif(btrim(coalesce(p_place, '')), ''), 'At the church'),
      event = nullif(btrim(coalesce(p_event, '')), ''),
      attendance = p_attendance,
      counted_by = nullif(btrim(coalesce(p_counted_by, '')), ''),
      denominations = v_denoms,
      note = nullif(btrim(coalesce(p_note, '')), ''),
      updated_at = now()
    where id = p_id
    returning id into saved;
    if saved is null then
      raise exception 'That collection is no longer on the records.';
    end if;
  end if;
  return saved;
end;
$function$;

create or replace function public.collection_remove(p_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $function$
declare
  in_claim integer;
begin
  perform public.giving_keeper();
  select c.number into in_claim from public.giving_collections g join public.giving_small_claims c on c.id = g.claim_id where g.id = p_id;
  if in_claim is not null then
    raise exception 'This collection is in small donations claim %. Undo the claim first.', in_claim;
  end if;
  delete from public.giving_collections where id = p_id;
end;
$function$;

/*
 * What of a tax year's small donations may be claimed on now, and why not
 * more. One answer for the page and for the claim, so they cannot differ.
 *
 *   collected     every collection of the year
 *   waiting       cash not yet paid into the bank: not claimable until it is
 *   claimed       already in a claim (what those claims took, after the limits)
 *   ready         unclaimed and claimable, before the limits
 *   gift_aided    the Gift Aid donations of the year that are in a Gift Aid claim
 *   claimable     the lower of ready, what is left of £8,000, and what is left of ten times gift_aided
 *   limited_by    none, yearly or matching: which of them cut it
 */
create or replace function public.small_donations_year(p_tax_year integer)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $function$
declare
  v_from date := make_date(p_tax_year, 4, 6);
  v_to date := make_date(p_tax_year + 1, 4, 5);
  yearly constant bigint := 800000;
  collected bigint;
  waiting bigint;
  ready bigint;
  ready_n integer;
  claimed bigint;
  gift_aided bigint;
  left_yearly bigint;
  left_matching bigint;
  claimable bigint;
begin
  perform public.giving_keeper();
  select coalesce(sum(amount_pence), 0),
         coalesce(sum(amount_pence) filter (where claim_id is null and kind = 'cash' and banked_on is null), 0),
         coalesce(sum(amount_pence) filter (where claim_id is null and (kind = 'contactless' or banked_on is not null)), 0),
         count(*) filter (where claim_id is null and (kind = 'contactless' or banked_on is not null))
    into collected, waiting, ready, ready_n
    from public.giving_collections
   where collected_on between v_from and v_to;
  select coalesce(sum(total_pence), 0) into claimed from public.giving_small_claims where tax_year = p_tax_year;
  select coalesce(sum(g.amount_pence), 0) into gift_aided
    from public.gifts g where g.claim_id is not null and g.given_on between v_from and v_to;
  left_yearly := greatest(yearly - claimed, 0);
  left_matching := greatest(gift_aided * 10 - claimed, 0);
  claimable := least(ready, left_yearly, left_matching);
  return jsonb_build_object(
    'tax_year', p_tax_year, 'collected', collected, 'waiting', waiting, 'ready', ready, 'ready_collections', ready_n,
    'claimed', claimed, 'gift_aided', gift_aided, 'yearly_limit', yearly, 'claimable', claimable,
    'limited_by', case when claimable = ready then 'none' when left_matching < left_yearly then 'matching' else 'yearly' end,
    -- HMRC: within two years of the end of the tax year.
    'claim_by', make_date(p_tax_year + 3, 4, 5)
  );
end;
$function$;

create or replace function public.small_claim_make(p_tax_year integer)
returns uuid
language plpgsql
security definer
set search_path = public
as $function$
declare
  y jsonb;
  made uuid;
  v_from date := make_date(p_tax_year, 4, 6);
  v_to date := make_date(p_tax_year + 1, 4, 5);
begin
  perform public.giving_keeper();
  -- One claim at a time, so two people pressing at once cannot share a collection.
  perform pg_advisory_xact_lock(hashtext('small_claim_make'));
  y := public.small_donations_year(p_tax_year);
  if current_date > (y ->> 'claim_by')::date then
    raise exception 'It is too late to claim on that tax year: HMRC takes a small donations claim for two years after it ends.';
  end if;
  if (y ->> 'ready')::bigint = 0 then
    raise exception 'No collection of that tax year can be claimed on yet. Cash counts once it is paid into the bank.';
  end if;
  if (y ->> 'gift_aided')::bigint = 0 then
    raise exception 'Claim Gift Aid on that tax year''s gifts first: a small donations claim can be no more than ten times it.';
  end if;
  if (y ->> 'claimable')::bigint = 0 then
    raise exception 'Nothing more can be claimed for that tax year: the limit is reached.';
  end if;
  insert into public.giving_small_claims (tax_year, collections, collected_pence, total_pence, top_up_pence, limited_by, made_by, made_by_name)
  select p_tax_year, (y ->> 'ready_collections')::integer, (y ->> 'ready')::bigint, (y ->> 'claimable')::bigint,
         (y ->> 'claimable')::bigint / 4, y ->> 'limited_by', auth.uid(),
         (select btrim(coalesce(p.first_name, '') || ' ' || coalesce(p.last_name, '')) from public.profiles p where p.id = auth.uid())
  returning id into made;
  update public.giving_collections set claim_id = made, updated_at = now()
   where collected_on between v_from and v_to and claim_id is null and (kind = 'contactless' or banked_on is not null);
  return made;
end;
$function$;

create or replace function public.small_claim_undo(p_claim uuid)
returns void
language plpgsql
security definer
set search_path = public
as $function$
declare
  c public.giving_small_claims;
begin
  perform public.giving_keeper();
  select * into c from public.giving_small_claims where id = p_claim for update;
  if c.id is null then
    raise exception 'That claim is no longer on the records.';
  end if;
  if c.sent_on is not null then
    raise exception 'Small donations claim % was sent to HMRC on %, so it stays.', c.number, to_char(c.sent_on, 'FMDD Mon YYYY');
  end if;
  update public.giving_collections set claim_id = null, updated_at = now() where claim_id = p_claim;
  delete from public.giving_small_claims where id = p_claim;
end;
$function$;

create or replace function public.small_claim_sent(p_claim uuid, p_on date, p_reference text)
returns void
language plpgsql
security definer
set search_path = public
as $function$
begin
  perform public.giving_keeper();
  if p_on is not null and p_on > current_date then
    raise exception 'A claim is sent on a day that has come.';
  end if;
  update public.giving_small_claims
     set sent_on = coalesce(p_on, current_date), hmrc_reference = nullif(btrim(coalesce(p_reference, '')), '')
   where id = p_claim;
  if not found then
    raise exception 'That claim is no longer on the records.';
  end if;
end;
$function$;

do $grants$
declare
  f text;
begin
  foreach f in array array[
    'public.collection_save(uuid, date, text, integer, date, text, text, integer, text, jsonb, boolean, text)',
    'public.collection_remove(uuid)',
    'public.small_donations_year(integer)',
    'public.small_claim_make(integer)',
    'public.small_claim_undo(uuid)',
    'public.small_claim_sent(uuid, date, text)'
  ] loop
    execute format('revoke all on function %s from public, anon', f);
    execute format('grant execute on function %s to authenticated', f);
  end loop;
end
$grants$;

notify pgrst, 'reload schema';
select public.migration_done(391, '0391_the_small_donations_scheme', 'dc4bffc8a6646c464da51ab01f76a10ac44c3962be8e0c557680f058e928edfb');
