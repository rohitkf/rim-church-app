/*
 * Giving records and Gift Aid (the Owner, 3 December 2026, for the Pastor:
 * "get the data of how much people paid and all that … add option for GIFT
 * AID which they can later use for some tax declaration thing").
 *
 * The app takes no money: gifts reach the church's bank or its card
 * provider, as before (0108). What is new is a record of them, kept by whoever
 * keeps the books, and what HMRC needs before the church may claim Gift Aid
 * on them: 25p for every £1 given by a UK taxpayer who has said so.
 *
 *   - One new right, `giving.records`, "Keep the giving records": a Pastor and
 *     an Admin out of the box (an Admin starts with everything, the Owner
 *     2 December 2026), anybody else as the church gives it — a treasurer.
 *   - A giver: somebody the church records gifts from. A member's own record
 *     is made the first time they ask for their giving reference or make a
 *     Gift Aid declaration; whoever keeps the records adds anybody else (a
 *     visitor, somebody not on the app). Each has a reference, GIVE0042, to
 *     put on a bank transfer, which is how a line on a bank statement finds
 *     its giver when the statement is brought in.
 *   - A Gift Aid declaration: HMRC's wording, kept as it was said, with the
 *     day it was made, how (in the app, on paper, out loud) and whether it
 *     covers the four years before. Cancelled from a day; gifts before that
 *     day stay claimable. One open declaration per giver.
 *   - A gift: an amount, a day, how it came (bank, card, cash, cheque, standing
 *     order, other), what it was for (Tithe, Offering, …) and whether Gift Aid
 *     may be claimed on it (not on a ticket, a raffle, or a company's money).
 *     Typed in, or brought in from a bank statement: a line seen before is
 *     never brought in twice.
 *   - A claim: the gifts of a period that may be claimed, put together once, so
 *     nothing is claimed twice. The page turns it into the rows of HMRC's
 *     Charities Online schedule; whoever submits it marks it sent, with HMRC's
 *     reference. Until then it can be undone.
 *
 * HMRC asks for these records to be kept for six years after the period they
 * cover, so they do not go with an account: a member who leaves stays a giver,
 * unlinked. A member reads their own (my giving, their declaration); nobody
 * else bar the record keepers reads any of it. Written only through the
 * functions below.
 */

-- 1 -- the right ---------------------------------------------------------------------------
insert into public.permission_catalog (capability, role_key, reaches, default_reach) values
  ('giving.records', 'admin', '{none,all}', 'all'),
  ('giving.records', 'head', '{none,all}', 'none'),
  ('giving.records', 'assistant', '{none,all}', 'none'),
  ('giving.records', 'coordinator', '{none,all}', 'none'),
  ('giving.records', 'member', '{none,all}', 'none'),
  ('giving.records', 'newcomer', '{none,all}', 'none'),
  ('giving.records', 'pastor', '{none,all}', 'all'),
  ('giving.records', 'overwatch', '{none,all}', 'none')
on conflict (capability, role_key) do update
  set reaches = excluded.reaches, default_reach = excluded.default_reach;

-- The church's name as a charity, for the declaration's wording ("to <name>").
alter table public.giving_page
  add column if not exists charity_name text check (charity_name is null or char_length(btrim(charity_name)) between 1 and 120);

-- 2 -- the tables --------------------------------------------------------------------------
create table if not exists public.givers (
  id uuid primary key default gen_random_uuid(),
  number integer generated always as identity unique,
  reference text generated always as ('GIVE' || lpad(number::text, 4, '0')) stored check (number < 10000),
  -- A member's own record. Not theirs to take with them: HMRC wants it kept.
  user_id uuid unique references public.profiles(id) on delete set null,
  title text check (title is null or char_length(btrim(title)) between 1 and 20),
  first_name text not null check (char_length(btrim(first_name)) between 1 and 60),
  last_name text not null check (char_length(btrim(last_name)) between 1 and 60),
  -- What HMRC's schedule asks for: the house name or number, and the postcode.
  house text check (house is null or char_length(btrim(house)) between 1 and 60),
  postcode text check (postcode is null or char_length(btrim(postcode)) between 2 and 10),
  address text check (address is null or char_length(address) <= 300),
  email text check (email is null or char_length(email) <= 254),
  phone text check (phone is null or char_length(phone) <= 30),
  notes text check (notes is null or char_length(notes) <= 1000),
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
comment on table public.givers is
  'Somebody the church records gifts from (0364), with the reference for their bank transfers. Read by the giver and whoever holds giving.records; written only through the giving functions; kept when an account goes (HMRC: six years).';

create table if not exists public.gift_aid_declarations (
  id uuid primary key default gen_random_uuid(),
  giver_id uuid not null references public.givers(id) on delete cascade,
  made_on date not null,
  -- Four years back when the declaration says so, else the day it was made.
  covers_from date not null,
  how text not null check (how in ('app', 'paper', 'spoken')),
  wording text not null check (char_length(wording) between 20 and 2000),
  cancelled_on date,
  cancelled_by uuid references public.profiles(id) on delete set null,
  made_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  check (covers_from <= made_on),
  check (cancelled_on is null or cancelled_on >= made_on)
);
comment on table public.gift_aid_declarations is
  'A giver''s Gift Aid declaration, in the words it was made in (0364). Gifts from covers_from, and before cancelled_on, may be claimed on.';
create unique index if not exists gift_aid_declarations_one_open on public.gift_aid_declarations (giver_id) where cancelled_on is null;
create index if not exists gift_aid_declarations_giver on public.gift_aid_declarations (giver_id);

create table if not exists public.gift_aid_claims (
  id uuid primary key default gen_random_uuid(),
  number integer generated always as identity unique,
  period_from date not null,
  period_to date not null,
  gifts integer not null check (gifts > 0),
  total_pence bigint not null check (total_pence > 0),
  aid_pence bigint not null check (aid_pence >= 0),
  made_by uuid references public.profiles(id) on delete set null,
  made_by_name text,
  made_at timestamptz not null default now(),
  sent_on date,
  hmrc_reference text check (hmrc_reference is null or char_length(btrim(hmrc_reference)) between 1 and 40),
  check (period_from <= period_to)
);
comment on table public.gift_aid_claims is
  'Gifts put together for one Gift Aid claim to HMRC, so none is claimed twice (0364). Undone only before it is marked sent.';

create table if not exists public.gifts (
  id uuid primary key default gen_random_uuid(),
  -- Null: a line from a statement nobody has been matched to yet.
  giver_id uuid references public.givers(id) on delete restrict,
  amount_pence integer not null check (amount_pence > 0 and amount_pence <= 10000000),
  given_on date not null,
  method text not null check (method in ('bank', 'standing_order', 'card', 'cash', 'cheque', 'other')),
  fund text not null default 'General' check (char_length(btrim(fund)) between 1 and 40),
  -- No Gift Aid on a ticket, a raffle, a company's money or somebody else's.
  aidable boolean not null default true,
  note text check (note is null or char_length(note) <= 300),
  -- The statement's own words for the line, and what makes it the same line twice.
  bank_text text check (bank_text is null or char_length(bank_text) <= 200),
  import_key text unique,
  claim_id uuid references public.gift_aid_claims(id) on delete set null,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
comment on table public.gifts is
  'A gift the church received (0364): typed in, or brought in from a bank statement. Read by its giver and whoever holds giving.records.';
create index if not exists gifts_giver on public.gifts (giver_id, given_on);
create index if not exists gifts_given_on on public.gifts (given_on);
create index if not exists gifts_claim on public.gifts (claim_id);

alter table public.givers enable row level security;
alter table public.gift_aid_declarations enable row level security;
alter table public.gift_aid_claims enable row level security;
alter table public.gifts enable row level security;

drop policy if exists givers_read on public.givers;
create policy givers_read on public.givers
  for select to authenticated using (user_id = auth.uid() or public.may(auth.uid(), 'giving.records'));
drop policy if exists gift_aid_declarations_read on public.gift_aid_declarations;
create policy gift_aid_declarations_read on public.gift_aid_declarations
  for select to authenticated using (
    public.may(auth.uid(), 'giving.records')
    or exists (select 1 from public.givers g where g.id = giver_id and g.user_id = auth.uid())
  );
drop policy if exists gift_aid_claims_read on public.gift_aid_claims;
create policy gift_aid_claims_read on public.gift_aid_claims
  for select to authenticated using (public.may(auth.uid(), 'giving.records'));
drop policy if exists gifts_read on public.gifts;
create policy gifts_read on public.gifts
  for select to authenticated using (
    public.may(auth.uid(), 'giving.records')
    or exists (select 1 from public.givers g where g.id = giver_id and g.user_id = auth.uid())
  );
grant select on public.givers, public.gift_aid_declarations, public.gift_aid_claims, public.gifts to authenticated;

drop trigger if exists givers_live on public.givers;
create trigger givers_live after insert or update or delete on public.givers
  for each statement execute function public.live_table_changed();
drop trigger if exists gift_aid_declarations_live on public.gift_aid_declarations;
create trigger gift_aid_declarations_live after insert or update or delete on public.gift_aid_declarations
  for each statement execute function public.live_table_changed();
drop trigger if exists gift_aid_claims_live on public.gift_aid_claims;
create trigger gift_aid_claims_live after insert or update or delete on public.gift_aid_claims
  for each statement execute function public.live_table_changed();
drop trigger if exists gifts_live on public.gifts;
create trigger gifts_live after insert or update or delete on public.gifts
  for each statement execute function public.live_table_changed();

-- 3 -- small helpers -----------------------------------------------------------------------
create or replace function public.giving_keeper()
returns void
language plpgsql
stable
security definer
set search_path = public
as $function$
begin
  if auth.uid() is null or not public.may(auth.uid(), 'giving.records') then
    raise exception 'Only whoever keeps the giving records can do that.' using errcode = '42501';
  end if;
end;
$function$;
revoke all on function public.giving_keeper() from public, anon, authenticated;

-- A UK postcode, tidied: capitals, one space before the last three.
create or replace function public.giving_postcode(p text)
returns text
language plpgsql
immutable
set search_path = public
as $function$
declare
  bare text := upper(regexp_replace(coalesce(p, ''), '\s', '', 'g'));
begin
  if bare = '' then
    return null;
  end if;
  if bare !~ '^[A-Z]{1,2}[0-9][A-Z0-9]?[0-9][A-Z]{2}$' then
    raise exception 'That postcode does not look like a UK one: %.', btrim(p);
  end if;
  return left(bare, length(bare) - 3) || ' ' || right(bare, 3);
end;
$function$;

-- HMRC's wording for a declaration, with the church's name.
create or replace function public.gift_aid_wording(p_past boolean)
returns text
language sql
stable
security definer
set search_path = public
as $function$
  select format(
    'I want to Gift Aid my donation and any donations I make in the future%s to %s. '
    'I am a UK taxpayer and understand that if I pay less Income Tax and/or Capital Gains Tax '
    'than the amount of Gift Aid claimed on all my donations in that tax year it is my '
    'responsibility to pay any difference.',
    case when p_past then ' or have made in the past 4 years' else '' end,
    coalesce((select nullif(btrim(charity_name), '') from public.giving_page limit 1), 'the church')
  )
$function$;
grant execute on function public.gift_aid_wording(boolean) to authenticated;

-- May Gift Aid be claimed on this gift, and if not, why not.
create or replace function public.gift_aid_standing(g public.gifts)
returns text
language sql
stable
security definer
set search_path = public
as $function$
  select case
    when g.claim_id is not null then 'claimed'
    when not g.aidable then 'not_aidable'
    when g.giver_id is null then 'no_giver'
    when not exists (
      select 1 from public.gift_aid_declarations d
       where d.giver_id = g.giver_id
         and d.covers_from <= g.given_on
         and (d.cancelled_on is null or g.given_on < d.cancelled_on)
    ) then 'no_declaration'
    when exists (
      select 1 from public.givers v
       where v.id = g.giver_id and (v.house is null or v.postcode is null)
    ) then 'no_address'
    else 'claimable'
  end
$function$;
revoke all on function public.gift_aid_standing(public.gifts) from public, anon, authenticated;

-- 4 -- a member's own ----------------------------------------------------------------------
-- Their giver record, made from their profile the first time it is asked for.
create or replace function public.giving_me()
returns uuid
language plpgsql
security definer
set search_path = public
as $function$
declare
  me uuid := auth.uid();
  found uuid;
begin
  if me is null then
    raise exception 'Sign in first.' using errcode = '42501';
  end if;
  select id into found from public.givers where user_id = me;
  if found is not null then
    return found;
  end if;
  insert into public.givers (user_id, first_name, last_name, email, phone, created_by)
  select me,
         coalesce(nullif(btrim(p.first_name), ''), 'Member'),
         coalesce(nullif(btrim(p.last_name), ''), '-'),
         p.email, p.phone, me
    from public.profiles p where p.id = me
  on conflict (user_id) do nothing
  returning id into found;
  if found is null then
    select id into found from public.givers where user_id = me;
  end if;
  return found;
end;
$function$;
revoke all on function public.giving_me() from public, anon;
grant execute on function public.giving_me() to authenticated;

-- Make (or bring up to date) your own declaration: your name and address as HMRC wants them.
create or replace function public.gift_aid_declare_mine(
  p_title text, p_first text, p_last text, p_house text, p_postcode text, p_past boolean
)
returns uuid
language plpgsql
security definer
set search_path = public
as $function$
declare
  mine uuid := public.giving_me();
  open_one uuid;
begin
  if char_length(btrim(coalesce(p_first, ''))) = 0 or char_length(btrim(coalesce(p_last, ''))) = 0 then
    raise exception 'Gift Aid needs your first and last name.';
  end if;
  if char_length(btrim(coalesce(p_house, ''))) = 0 or char_length(btrim(coalesce(p_postcode, ''))) = 0 then
    raise exception 'Gift Aid needs your house name or number and your postcode.';
  end if;
  update public.givers
     set title = nullif(btrim(coalesce(p_title, '')), ''),
         first_name = btrim(p_first),
         last_name = btrim(p_last),
         house = btrim(p_house),
         postcode = public.giving_postcode(p_postcode),
         updated_at = now()
   where id = mine;
  select id into open_one from public.gift_aid_declarations where giver_id = mine and cancelled_on is null;
  if open_one is not null then
    return open_one;
  end if;
  insert into public.gift_aid_declarations (giver_id, made_on, covers_from, how, wording, made_by)
  values (
    mine,
    current_date,
    case when coalesce(p_past, false) then (current_date - interval '4 years')::date else current_date end,
    'app',
    public.gift_aid_wording(coalesce(p_past, false)),
    auth.uid()
  )
  returning id into open_one;
  return open_one;
end;
$function$;
revoke all on function public.gift_aid_declare_mine(text, text, text, text, text, boolean) from public, anon;
grant execute on function public.gift_aid_declare_mine(text, text, text, text, text, boolean) to authenticated;

create or replace function public.gift_aid_cancel_mine()
returns void
language plpgsql
security definer
set search_path = public
as $function$
begin
  update public.gift_aid_declarations d
     set cancelled_on = greatest(current_date, d.made_on), cancelled_by = auth.uid()
    from public.givers g
   where g.id = d.giver_id and g.user_id = auth.uid() and d.cancelled_on is null;
  if not found then
    raise exception 'You have no Gift Aid declaration to cancel.';
  end if;
end;
$function$;
revoke all on function public.gift_aid_cancel_mine() from public, anon;
grant execute on function public.gift_aid_cancel_mine() to authenticated;

-- 5 -- the records, for whoever keeps them -------------------------------------------------
create or replace function public.giver_save(
  p_id uuid, p_user uuid, p_title text, p_first text, p_last text, p_house text, p_postcode text,
  p_address text, p_email text, p_phone text, p_notes text
)
returns uuid
language plpgsql
security definer
set search_path = public
as $function$
declare
  saved uuid;
begin
  perform public.giving_keeper();
  if char_length(btrim(coalesce(p_first, ''))) = 0 or char_length(btrim(coalesce(p_last, ''))) = 0 then
    raise exception 'A giver needs a first and a last name.';
  end if;
  if p_user is not null and exists (select 1 from public.givers where user_id = p_user and id is distinct from p_id) then
    raise exception 'That member already has a giver record.';
  end if;
  if p_id is null then
    insert into public.givers (user_id, title, first_name, last_name, house, postcode, address, email, phone, notes, created_by)
    values (
      p_user, nullif(btrim(coalesce(p_title, '')), ''), btrim(p_first), btrim(p_last),
      nullif(btrim(coalesce(p_house, '')), ''), public.giving_postcode(p_postcode),
      nullif(btrim(coalesce(p_address, '')), ''), nullif(btrim(coalesce(p_email, '')), ''),
      nullif(btrim(coalesce(p_phone, '')), ''), nullif(btrim(coalesce(p_notes, '')), ''), auth.uid()
    )
    returning id into saved;
  else
    update public.givers set
      user_id = p_user,
      title = nullif(btrim(coalesce(p_title, '')), ''),
      first_name = btrim(p_first),
      last_name = btrim(p_last),
      house = nullif(btrim(coalesce(p_house, '')), ''),
      postcode = public.giving_postcode(p_postcode),
      address = nullif(btrim(coalesce(p_address, '')), ''),
      email = nullif(btrim(coalesce(p_email, '')), ''),
      phone = nullif(btrim(coalesce(p_phone, '')), ''),
      notes = nullif(btrim(coalesce(p_notes, '')), ''),
      updated_at = now()
    where id = p_id
    returning id into saved;
    if saved is null then
      raise exception 'That giver is no longer on the records.';
    end if;
  end if;
  return saved;
end;
$function$;

create or replace function public.giver_remove(p_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $function$
begin
  perform public.giving_keeper();
  if exists (select 1 from public.gifts where giver_id = p_id) then
    raise exception 'This giver has gifts on the records, which HMRC wants kept. Move or remove the gifts first.';
  end if;
  delete from public.givers where id = p_id;
end;
$function$;

create or replace function public.gift_aid_declare_for(p_giver uuid, p_made_on date, p_how text, p_past boolean)
returns uuid
language plpgsql
security definer
set search_path = public
as $function$
declare
  made uuid;
  v public.givers;
begin
  perform public.giving_keeper();
  select * into v from public.givers where id = p_giver;
  if v.id is null then
    raise exception 'That giver is no longer on the records.';
  end if;
  if v.house is null or v.postcode is null then
    raise exception 'Add % %''s house name or number and postcode first: HMRC needs them.', v.first_name, v.last_name;
  end if;
  if p_how not in ('paper', 'spoken', 'app') then
    raise exception 'Say how the declaration was made.';
  end if;
  if p_made_on is null or p_made_on > current_date then
    raise exception 'A declaration is made on a day that has come.';
  end if;
  if exists (select 1 from public.gift_aid_declarations where giver_id = p_giver and cancelled_on is null) then
    raise exception '% % already has a Gift Aid declaration.', v.first_name, v.last_name;
  end if;
  insert into public.gift_aid_declarations (giver_id, made_on, covers_from, how, wording, made_by)
  values (
    p_giver, p_made_on,
    case when coalesce(p_past, false) then (p_made_on - interval '4 years')::date else p_made_on end,
    p_how, public.gift_aid_wording(coalesce(p_past, false)), auth.uid()
  )
  returning id into made;
  return made;
end;
$function$;

create or replace function public.gift_aid_cancel(p_declaration uuid, p_on date)
returns void
language plpgsql
security definer
set search_path = public
as $function$
begin
  perform public.giving_keeper();
  update public.gift_aid_declarations
     set cancelled_on = greatest(coalesce(p_on, current_date), made_on), cancelled_by = auth.uid()
   where id = p_declaration and cancelled_on is null;
  if not found then
    raise exception 'That declaration is already cancelled.';
  end if;
end;
$function$;

create or replace function public.gift_save(
  p_id uuid, p_giver uuid, p_amount_pence integer, p_given_on date, p_method text, p_fund text, p_aidable boolean, p_note text
)
returns uuid
language plpgsql
security definer
set search_path = public
as $function$
declare
  saved uuid;
  in_claim integer;
begin
  perform public.giving_keeper();
  if p_amount_pence is null or p_amount_pence <= 0 then
    raise exception 'A gift is more than nothing.';
  end if;
  if p_given_on is null or p_given_on > current_date then
    raise exception 'A gift is given on a day that has come.';
  end if;
  if p_id is not null then
    select c.number into in_claim from public.gifts g join public.gift_aid_claims c on c.id = g.claim_id where g.id = p_id;
    if in_claim is not null then
      raise exception 'This gift is in Gift Aid claim %. Undo the claim first.', in_claim;
    end if;
  end if;
  if p_id is null then
    insert into public.gifts (giver_id, amount_pence, given_on, method, fund, aidable, note, created_by)
    values (p_giver, p_amount_pence, p_given_on, p_method, coalesce(nullif(btrim(p_fund), ''), 'General'),
            coalesce(p_aidable, true), nullif(btrim(coalesce(p_note, '')), ''), auth.uid())
    returning id into saved;
  else
    update public.gifts set
      giver_id = p_giver,
      amount_pence = p_amount_pence,
      given_on = p_given_on,
      method = p_method,
      fund = coalesce(nullif(btrim(p_fund), ''), 'General'),
      aidable = coalesce(p_aidable, true),
      note = nullif(btrim(coalesce(p_note, '')), ''),
      updated_at = now()
    where id = p_id
    returning id into saved;
    if saved is null then
      raise exception 'That gift is no longer on the records.';
    end if;
  end if;
  return saved;
end;
$function$;

create or replace function public.gift_remove(p_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $function$
declare
  in_claim integer;
begin
  perform public.giving_keeper();
  select c.number into in_claim from public.gifts g join public.gift_aid_claims c on c.id = g.claim_id where g.id = p_id;
  if in_claim is not null then
    raise exception 'This gift is in Gift Aid claim %. Undo the claim first.', in_claim;
  end if;
  delete from public.gifts where id = p_id;
end;
$function$;

/*
 * Lines from a bank statement: [{on, pence, text}], money in only. A line
 * whose words hold a giver's reference (GIVE0042, however the bank spaced
 * it) is theirs; any other is kept without a giver, to be matched by hand.
 * The same line brought in again — the same day, amount and words, the
 * n-th of its kind in its file — is left out, so statements that overlap
 * can be brought in whole.
 */
create or replace function public.gifts_import(p_rows jsonb, p_method text, p_fund text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $function$
declare
  added integer;
  matched integer;
  total integer;
begin
  perform public.giving_keeper();
  if jsonb_typeof(p_rows) <> 'array' or jsonb_array_length(p_rows) = 0 then
    raise exception 'There are no lines to bring in.';
  end if;
  if jsonb_array_length(p_rows) > 5000 then
    raise exception 'Bring in at most 5,000 lines at a time.';
  end if;
  if p_method not in ('bank', 'standing_order', 'card', 'cash', 'cheque', 'other') then
    raise exception 'Say how these gifts came.';
  end if;

  with lines as (
    select (r ->> 'on')::date as on_day,
           (r ->> 'pence')::integer as pence,
           left(btrim(coalesce(r ->> 'text', '')), 200) as words
      from jsonb_array_elements(p_rows) r
  ),
  keyed as (
    select l.*,
           md5(l.on_day::text || '|' || l.pence || '|' || upper(regexp_replace(l.words, '\s+', ' ', 'g')) || '|' ||
               row_number() over (partition by l.on_day, l.pence, upper(regexp_replace(l.words, '\s+', ' ', 'g')))) as k,
           (regexp_match(upper(regexp_replace(l.words, '[^A-Za-z0-9]', '', 'g')), 'GIVE([0-9]{4})'))[1] as num
      from lines l
     where l.pence > 0 and l.pence <= 10000000 and l.on_day <= current_date
  ),
  ins as (
    insert into public.gifts (giver_id, amount_pence, given_on, method, fund, bank_text, import_key, created_by)
    select (select v.id from public.givers v where v.number = k.num::integer),
           k.pence, k.on_day, p_method, coalesce(nullif(btrim(p_fund), ''), 'General'), nullif(k.words, ''), k.k, auth.uid()
      from keyed k
    on conflict (import_key) do nothing
    returning giver_id
  )
  select count(*), count(giver_id) into added, matched from ins;

  total := jsonb_array_length(p_rows);
  return jsonb_build_object('lines', total, 'added', added, 'matched', matched, 'skipped', total - added);
end;
$function$;

-- Where each gift of a period stands for Gift Aid.
create or replace function public.gift_aid_standings(p_from date, p_to date)
returns table (gift_id uuid, standing text)
language plpgsql
stable
security definer
set search_path = public
as $function$
begin
  perform public.giving_keeper();
  return query
    select g.id, public.gift_aid_standing(g) from public.gifts g where g.given_on between p_from and p_to;
end;
$function$;

create or replace function public.gift_aid_claim_make(p_from date, p_to date)
returns uuid
language plpgsql
security definer
set search_path = public
as $function$
declare
  made uuid;
  n integer;
  total bigint;
begin
  perform public.giving_keeper();
  if p_from is null or p_to is null or p_from > p_to then
    raise exception 'Choose the first and last day the claim covers.';
  end if;
  -- One claim at a time, so two people pressing at once cannot share a gift.
  perform pg_advisory_xact_lock(hashtext('gift_aid_claim_make'));
  select count(*), sum(g.amount_pence) into n, total
    from public.gifts g
   where g.given_on between p_from and p_to and public.gift_aid_standing(g) = 'claimable';
  if n = 0 then
    raise exception 'No gift between those days can be claimed on yet.';
  end if;
  insert into public.gift_aid_claims (period_from, period_to, gifts, total_pence, aid_pence, made_by, made_by_name)
  select p_from, p_to, n, total, total / 4, auth.uid(),
         (select btrim(coalesce(p.first_name, '') || ' ' || coalesce(p.last_name, '')) from public.profiles p where p.id = auth.uid())
  returning id into made;
  update public.gifts g set claim_id = made, updated_at = now()
   where g.given_on between p_from and p_to and public.gift_aid_standing(g) = 'claimable';
  return made;
end;
$function$;

create or replace function public.gift_aid_claim_sent(p_claim uuid, p_on date, p_reference text)
returns void
language plpgsql
security definer
set search_path = public
as $function$
begin
  perform public.giving_keeper();
  update public.gift_aid_claims
     set sent_on = coalesce(p_on, current_date), hmrc_reference = nullif(btrim(coalesce(p_reference, '')), '')
   where id = p_claim;
  if not found then
    raise exception 'That claim is no longer on the records.';
  end if;
end;
$function$;

create or replace function public.gift_aid_claim_undo(p_claim uuid)
returns void
language plpgsql
security definer
set search_path = public
as $function$
declare
  c public.gift_aid_claims;
begin
  perform public.giving_keeper();
  select * into c from public.gift_aid_claims where id = p_claim for update;
  if c.id is null then
    raise exception 'That claim is no longer on the records.';
  end if;
  if c.sent_on is not null then
    raise exception 'Claim % was sent to HMRC on %, so it stays.', c.number, to_char(c.sent_on, 'FMDD Mon YYYY');
  end if;
  update public.gifts set claim_id = null, updated_at = now() where claim_id = p_claim;
  delete from public.gift_aid_claims where id = p_claim;
end;
$function$;

do $grants$
declare
  f text;
begin
  foreach f in array array[
    'public.giver_save(uuid, uuid, text, text, text, text, text, text, text, text, text)',
    'public.giver_remove(uuid)',
    'public.gift_aid_declare_for(uuid, date, text, boolean)',
    'public.gift_aid_cancel(uuid, date)',
    'public.gift_save(uuid, uuid, integer, date, text, text, boolean, text)',
    'public.gift_remove(uuid)',
    'public.gifts_import(jsonb, text, text)',
    'public.gift_aid_standings(date, date)',
    'public.gift_aid_claim_make(date, date)',
    'public.gift_aid_claim_sent(uuid, date, text)',
    'public.gift_aid_claim_undo(uuid)'
  ] loop
    execute format('revoke all on function %s from public, anon', f);
    execute format('grant execute on function %s to authenticated', f);
  end loop;
end
$grants$;

notify pgrst, 'reload schema';
select public.migration_done(364, '0364_giving_records_and_gift_aid', '5a5bcb93f7a3ec73b5355e6b4d7d6146f6d1a8d5d3cd59f2f4d2e1b2f8495e55');
