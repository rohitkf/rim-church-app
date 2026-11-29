/*
 * Expense claims: money a team's Head spent for the church, asked back.
 *
 * The Owner, 28 and 29 November 2026: "a new page where people can raise
 * expense claims and it goes to pastor to review and then approve or
 * reject or mark as completed", "pretty simple for Pastor to use", with
 * receipts or screenshots attached, and visible only to the Heads and
 * Assisting Heads who raise them and to the Pastors, Admins and the Owner.
 * Their answers, settled one by one:
 *
 *   - Who raises: Team Heads and Assisting Heads. A Head may raise one for
 *     somebody on their team who spent the money (`owed_to`), who is told
 *     at each step but does not open the page.
 *   - Two rights besides raising, both rows in the grid and so a grant to
 *     a person or a team as well: `claims.handle` — the accounts: see
 *     every claim, check it, ask a question, mark it paid — and
 *     `claims.decide` — the Pastor: all of that, and approve, reject and
 *     close. "Pastor can check and approve as well. Accounts can view and
 *     mark the needful as well."
 *   - The steps: raised → checked (optional) → approved → paid → closed,
 *     or rejected with a reason. "Ask a question" sends a claim back to
 *     whoever raised it, and their answer returns it to where it was.
 *   - Kept: everything, receipts included — the Pastor's word. Nothing is
 *     deleted by a clock. Only the bank details go: the sort code and
 *     account number are wiped 30 days after a claim is paid, leaving the
 *     account's name and last four digits on the record.
 *
 * Nobody decides on a claim they raised or are owed (the Owner aside, who
 * always passes may()): a Pastor's own claim is an Admin's to approve.
 *
 * Tables are read under row security and written only through the
 * functions below — no insert, update or delete policy, so those are the
 * only way in (AGENTS §6). A claim keeps the names of the people on it, so
 * an account removed later does not take the church's record with it.
 *
 * Receipts are files in a private bucket, `expense-receipts`, under the
 * claim's id; whoever may read the claim may read its files.
 *
 * File storage is the free plan's 1 GB: storage_overview() says how full
 * it is in Settings › App Health, and storage_watch() tells whoever reads
 * that room once it passes 80%, at most once a week.
 */

-- 1 -- the rights -----------------------------------------------------------------
insert into public.permission_catalog (capability, role_key, reaches, default_reach) values
  ('claims.raise', 'admin', '{none,all}', 'none'),
  ('claims.raise', 'head', '{none,all}', 'all'),
  ('claims.raise', 'assistant', '{none,all}', 'all'),
  ('claims.raise', 'coordinator', '{none,all}', 'none'),
  ('claims.raise', 'member', '{none,all}', 'none'),
  ('claims.raise', 'newcomer', '{none,all}', 'none'),
  ('claims.raise', 'pastor', '{none,all}', 'none'),
  ('claims.raise', 'overwatch', '{none,all}', 'none'),
  ('claims.handle', 'admin', '{none,all}', 'all'),
  ('claims.handle', 'head', '{none,all}', 'none'),
  ('claims.handle', 'assistant', '{none,all}', 'none'),
  ('claims.handle', 'coordinator', '{none,all}', 'none'),
  ('claims.handle', 'member', '{none,all}', 'none'),
  ('claims.handle', 'newcomer', '{none,all}', 'none'),
  ('claims.handle', 'pastor', '{none,all}', 'none'),
  ('claims.handle', 'overwatch', '{none,all}', 'none'),
  ('claims.decide', 'admin', '{none,all}', 'all'),
  ('claims.decide', 'head', '{none,all}', 'none'),
  ('claims.decide', 'assistant', '{none,all}', 'none'),
  ('claims.decide', 'coordinator', '{none,all}', 'none'),
  ('claims.decide', 'member', '{none,all}', 'none'),
  ('claims.decide', 'newcomer', '{none,all}', 'none'),
  ('claims.decide', 'pastor', '{none,all}', 'all'),
  ('claims.decide', 'overwatch', '{none,all}', 'none')
on conflict (capability, role_key) do update
  set reaches = excluded.reaches, default_reach = excluded.default_reach;

-- 2 -- the claims -----------------------------------------------------------------
create table if not exists public.expense_claims (
  id uuid primary key default gen_random_uuid(),
  -- "Claim 12": what the Pastor and the accounts call it to each other.
  number integer generated always as identity unique,
  raised_by uuid references public.profiles(id) on delete set null,
  raised_by_name text not null,
  owed_to uuid references public.profiles(id) on delete set null,
  owed_to_name text not null,
  department_id uuid references public.departments(id) on delete set null,
  team_name text,
  amount_pence integer not null check (amount_pence between 1 and 10000000),
  spent_on date not null,
  what_for text not null check (char_length(btrim(what_for)) between 1 and 500),
  account_name text not null check (char_length(btrim(account_name)) between 1 and 70),
  sort_code text check (sort_code ~ '^[0-9]{6}$'),
  account_number text check (account_number ~ '^[0-9]{8}$'),
  account_last4 text not null check (account_last4 ~ '^[0-9]{4}$'),
  bank_wiped_at timestamptz,
  status text not null default 'raised'
    check (status in ('raised', 'checked', 'question', 'approved', 'rejected', 'paid', 'closed')),
  -- While a question is open: where the claim was, so the answer takes it back there.
  held_status text check (held_status in ('raised', 'checked', 'approved')),
  checked_by uuid references public.profiles(id) on delete set null,
  checked_at timestamptz,
  decided_by uuid references public.profiles(id) on delete set null,
  decided_at timestamptz,
  reject_reason text,
  paid_by uuid references public.profiles(id) on delete set null,
  paid_at timestamptz,
  closed_by uuid references public.profiles(id) on delete set null,
  closed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check ((status = 'question') = (held_status is not null)),
  check ((sort_code is null) = (account_number is null))
);
comment on table public.expense_claims is
  'Money spent for the church, asked back (0343). Read by whoever raised it and whoever holds claims.handle or claims.decide; written only through the expense_claim_* functions. Kept for good; the sort code and account number are wiped 30 days after it is paid.';
create index if not exists expense_claims_raised_by on public.expense_claims (raised_by);
create index if not exists expense_claims_owed_to on public.expense_claims (owed_to);
create index if not exists expense_claims_department on public.expense_claims (department_id);
create index if not exists expense_claims_status on public.expense_claims (status, created_at desc);

create table if not exists public.expense_claim_files (
  id uuid primary key default gen_random_uuid(),
  claim_id uuid not null references public.expense_claims(id) on delete cascade,
  path text not null unique,
  file_name text not null,
  mime text not null,
  bytes integer not null,
  added_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);
comment on table public.expense_claim_files is
  'A receipt or screenshot on an expense claim (0343): a file in the expense-receipts bucket, under the claim''s id. Kept with the claim.';
create index if not exists expense_claim_files_claim on public.expense_claim_files (claim_id);

create table if not exists public.expense_claim_events (
  id uuid primary key default gen_random_uuid(),
  claim_id uuid not null references public.expense_claims(id) on delete cascade,
  kind text not null check (kind in ('raised', 'edited', 'file_added', 'checked', 'asked', 'answered', 'approved', 'rejected', 'paid', 'closed', 'bank_wiped')),
  by_id uuid references public.profiles(id) on delete set null,
  by_name text,
  note text check (note is null or char_length(note) <= 1000),
  -- The clock, not the transaction's start: two steps in one call keep their order.
  at timestamptz not null default clock_timestamp()
);
comment on table public.expense_claim_events is
  'What happened to an expense claim, and who did it (0343): its history, and the questions and answers about it.';
create index if not exists expense_claim_events_claim on public.expense_claim_events (claim_id, at);

alter table public.expense_claims enable row level security;
alter table public.expense_claim_files enable row level security;
alter table public.expense_claim_events enable row level security;
revoke all on public.expense_claims from anon, authenticated;
revoke all on public.expense_claim_files from anon, authenticated;
revoke all on public.expense_claim_events from anon, authenticated;
grant select on public.expense_claims to authenticated;
grant select on public.expense_claim_files to authenticated;
grant select on public.expense_claim_events to authenticated;

-- 3 -- who may read what ---------------------------------------------------------
-- Every claim, for the accounts and the Pastor.
create or replace function public.expense_claims_sees_all(uid uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select public.may(uid, 'claims.handle') or public.may(uid, 'claims.decide')
$$;

-- One claim: its own raiser's, and everything for whoever sees every claim.
create or replace function public.expense_claim_readable(uid uuid, claim uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select uid is not null and not public.account_is_blocked(uid) and (
    exists (select 1 from public.expense_claims c where c.id = claim and c.raised_by = uid)
    or public.expense_claims_sees_all(uid)
  )
$$;

drop policy if exists expense_claims_read on public.expense_claims;
create policy expense_claims_read on public.expense_claims for select to authenticated
  using (raised_by = auth.uid() or public.expense_claims_sees_all(auth.uid()));
drop policy if exists expense_claim_files_read on public.expense_claim_files;
create policy expense_claim_files_read on public.expense_claim_files for select to authenticated
  using (public.expense_claim_readable(auth.uid(), claim_id));
drop policy if exists expense_claim_events_read on public.expense_claim_events;
create policy expense_claim_events_read on public.expense_claim_events for select to authenticated
  using (public.expense_claim_readable(auth.uid(), claim_id));

drop trigger if exists expense_claims_live on public.expense_claims;
create trigger expense_claims_live after insert or update or delete on public.expense_claims
  for each statement execute function public.live_table_changed();
drop trigger if exists expense_claim_files_live on public.expense_claim_files;
create trigger expense_claim_files_live after insert or update or delete on public.expense_claim_files
  for each statement execute function public.live_table_changed();
drop trigger if exists expense_claim_events_live on public.expense_claim_events;
create trigger expense_claim_events_live after insert or update or delete on public.expense_claim_events
  for each statement execute function public.live_table_changed();

-- 4 -- small helpers ---------------------------------------------------------------
create or replace function public.expense_person_name(uid uuid)
returns text
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(nullif(btrim(coalesce(p.first_name, '') || ' ' || coalesce(p.last_name, '')), ''), 'Somebody')
  from public.profiles p where p.id = uid
$$;

create or replace function public.expense_money(pence integer)
returns text
language sql
immutable
as $$
  select '£' || to_char(pence / 100.0, 'FM999,999,990.00')
$$;

-- Whether somebody is on a team: its roster, its Head or an Assisting Head.
create or replace function public.expense_on_team(uid uuid, dept uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from public.department_members m where m.department_id = dept and m.user_id = uid)
      or exists (select 1 from public.user_roles r where r.department_id = dept and r.user_id = uid
                 and r.role_type in ('department_head', 'assisting_head'))
$$;

-- Tell somebody about a claim, never the person who did the thing.
create or replace function public.expense_tell(who uuid, actor uuid, claim uuid, said text)
returns void
language sql
security definer
set search_path = public
as $$
  insert into public.notifications (user_id, type, reference_id, body)
  select who, 'expense_claim', claim, said
  where who is not null and who is distinct from actor
$$;

-- Tell everybody who holds one of the claims rights (`cap`), but the actor and anybody on the claim.
create or replace function public.expense_tell_reviewers(cap text, actor uuid, claim uuid, said text)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  c public.expense_claims%rowtype;
begin
  select * into c from public.expense_claims where id = claim;
  insert into public.notifications (user_id, type, reference_id, body)
  select p.id, 'expense_claim', claim, said
  from public.profiles p
  where p.id is distinct from actor
    and p.id is distinct from c.raised_by
    and p.id is distinct from c.owed_to
    and not exists (select 1 from public.account_blocks k where k.user_id = p.id)
    and case cap
          when 'any' then public.expense_claims_sees_all(p.id)
          else public.may(p.id, cap)
        end;
end;
$$;

-- Bank details as typed: spaces and dashes dropped, then held to their shape.
create or replace function public.expense_digits(v text)
returns text
language sql
immutable
as $$
  select regexp_replace(coalesce(v, ''), '[\s-]', '', 'g')
$$;

-- 5 -- raising a claim ----------------------------------------------------------------
create or replace function public.expense_claim_raise(
  p_department uuid,
  p_owed_to uuid,
  p_amount_pence integer,
  p_spent_on date,
  p_what_for text,
  p_account_name text,
  p_sort_code text,
  p_account_number text
)
returns uuid
language plpgsql
security definer
set search_path = public
as $function$
declare
  uid uuid := auth.uid();
  owed uuid := coalesce(p_owed_to, auth.uid());
  v_sort text := public.expense_digits(p_sort_code);
  v_account text := public.expense_digits(p_account_number);
  team text;
  claim uuid;
  n integer;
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
  if owed <> uid then
    if p_department is null then
      raise exception 'Say which team it was for, to claim for somebody else.' using errcode = '22023';
    end if;
    if not public.expense_on_team(owed, p_department) then
      raise exception 'They are not on that team.' using errcode = '22023';
    end if;
  end if;
  if p_amount_pence is null or p_amount_pence < 1 or p_amount_pence > 10000000 then
    raise exception 'Give the amount, between 1p and £100,000.' using errcode = '22023';
  end if;
  if nullif(btrim(coalesce(p_what_for, '')), '') is null or char_length(btrim(p_what_for)) > 500 then
    raise exception 'Say what it was for, in under 500 characters.' using errcode = '22023';
  end if;
  if nullif(btrim(coalesce(p_account_name, '')), '') is null or char_length(btrim(p_account_name)) > 70 then
    raise exception 'Give the name on the account.' using errcode = '22023';
  end if;
  if p_spent_on is null or p_spent_on > public.church_today() then
    raise exception 'The date it was spent cannot be in the future.' using errcode = '22023';
  end if;
  if v_sort !~ '^[0-9]{6}$' then
    raise exception 'A sort code is six digits.' using errcode = '22023';
  end if;
  if v_account !~ '^[0-9]{8}$' then
    raise exception 'An account number is eight digits.' using errcode = '22023';
  end if;

  insert into public.expense_claims (
    raised_by, raised_by_name, owed_to, owed_to_name, department_id, team_name,
    amount_pence, spent_on, what_for, account_name, sort_code, account_number, account_last4
  ) values (
    uid, public.expense_person_name(uid), owed, public.expense_person_name(owed), p_department, team,
    p_amount_pence, p_spent_on, btrim(p_what_for), btrim(p_account_name), v_sort, v_account, right(v_account, 4)
  )
  returning id, number into claim, n;

  insert into public.expense_claim_events (claim_id, kind, by_id, by_name)
  values (claim, 'raised', uid, public.expense_person_name(uid));

  perform public.expense_tell_reviewers('any', uid, claim,
    'New expense claim ' || n || ': ' || public.expense_money(p_amount_pence) || ' from ' || public.expense_person_name(uid)
    || ' — ' || left(btrim(p_what_for), 80));
  if owed <> uid then
    perform public.expense_tell(owed, uid, claim,
      public.expense_person_name(uid) || ' claimed ' || public.expense_money(p_amount_pence) || ' back for you — ' || left(btrim(p_what_for), 80));
  end if;
  return claim;
end;
$function$;

-- Changing what a claim says, by whoever raised it, until somebody has acted on it or while a question is open.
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
  uid uuid := auth.uid();
  c public.expense_claims%rowtype;
  v_sort text := public.expense_digits(p_sort_code);
  v_account text := public.expense_digits(p_account_number);
begin
  select * into c from public.expense_claims where id = p_claim for update;
  if not found or c.raised_by is distinct from uid or public.account_is_blocked(uid) then
    raise exception 'That claim is not yours to change.' using errcode = '42501';
  end if;
  if c.status not in ('raised', 'question') then
    raise exception 'This claim is being dealt with; ask the Pastor or the accounts to change it.' using errcode = '22023';
  end if;
  if p_amount_pence is null or p_amount_pence < 1 or p_amount_pence > 10000000 then
    raise exception 'Give the amount, between 1p and £100,000.' using errcode = '22023';
  end if;
  if nullif(btrim(coalesce(p_what_for, '')), '') is null or char_length(btrim(p_what_for)) > 500 then
    raise exception 'Say what it was for, in under 500 characters.' using errcode = '22023';
  end if;
  if nullif(btrim(coalesce(p_account_name, '')), '') is null or char_length(btrim(p_account_name)) > 70 then
    raise exception 'Give the name on the account.' using errcode = '22023';
  end if;
  if p_spent_on is null or p_spent_on > public.church_today() then
    raise exception 'The date it was spent cannot be in the future.' using errcode = '22023';
  end if;
  if v_sort !~ '^[0-9]{6}$' then
    raise exception 'A sort code is six digits.' using errcode = '22023';
  end if;
  if v_account !~ '^[0-9]{8}$' then
    raise exception 'An account number is eight digits.' using errcode = '22023';
  end if;
  update public.expense_claims set
    amount_pence = p_amount_pence,
    spent_on = p_spent_on,
    what_for = btrim(p_what_for),
    account_name = btrim(p_account_name),
    sort_code = v_sort,
    account_number = v_account,
    account_last4 = right(v_account, 4),
    updated_at = now()
  where id = p_claim;
  insert into public.expense_claim_events (claim_id, kind, by_id, by_name)
  values (p_claim, 'edited', uid, public.expense_person_name(uid));
end;
$function$;

-- 6 -- a receipt ---------------------------------------------------------------------
-- Whether a file may go in the bucket under this name: the claim is readable to whoever
-- is adding it, still open, and has room. `<claim id>/<uuid>.<ext>`.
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
  return (select count(*) from public.expense_claim_files f where f.claim_id = claim) < 8;
end;
$function$;

-- Once the file is in the bucket: put it on the claim.
create or replace function public.expense_claim_add_file(p_claim uuid, p_path text, p_name text)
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
  if to_regclass('storage.objects') is not null then
    execute $q$
      select (o.metadata->>'size')::integer, o.metadata->>'mimetype', o.owner
      from storage.objects o where o.bucket_id = 'expense-receipts' and o.name = $1
    $q$ into size, kind, owner_ using p_path;
    if size is null or owner_ is distinct from uid then
      raise exception 'That receipt has not been uploaded.' using errcode = '22023';
    end if;
  end if;
  insert into public.expense_claim_files (claim_id, path, file_name, mime, bytes, added_by)
  values (p_claim, p_path, left(coalesce(nullif(btrim(p_name), ''), 'Receipt'), 120), coalesce(kind, 'application/octet-stream'), coalesce(size, 0), uid)
  returning id into file;
  insert into public.expense_claim_events (claim_id, kind, by_id, by_name, note)
  values (p_claim, 'file_added', uid, public.expense_person_name(uid), left(coalesce(nullif(btrim(p_name), ''), 'Receipt'), 120));
  update public.expense_claims set updated_at = now() where id = p_claim;
  return file;
end;
$function$;

-- 7 -- the steps ----------------------------------------------------------------------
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

-- The answer to a question, from whoever raised the claim: it goes back where it was.
create or replace function public.expense_claim_answer(p_claim uuid, p_note text)
returns text
language plpgsql
security definer
set search_path = public
as $function$
declare
  uid uuid := auth.uid();
  c public.expense_claims%rowtype;
  note text := nullif(btrim(coalesce(p_note, '')), '');
  asker uuid;
begin
  select * into c from public.expense_claims where id = p_claim for update;
  if not found or c.raised_by is distinct from uid or public.account_is_blocked(uid) then
    raise exception 'That claim is not yours to answer.' using errcode = '42501';
  end if;
  if c.status <> 'question' then
    raise exception 'There is no question waiting on this claim.' using errcode = '22023';
  end if;
  if note is null or char_length(note) > 1000 then
    raise exception 'Write the answer, under 1,000 characters.' using errcode = '22023';
  end if;
  update public.expense_claims set status = c.held_status, held_status = null, updated_at = now() where id = p_claim;
  insert into public.expense_claim_events (claim_id, kind, by_id, by_name, note)
  values (p_claim, 'answered', uid, public.expense_person_name(uid), note);
  select e.by_id into asker from public.expense_claim_events e
  where e.claim_id = p_claim and e.kind = 'asked' order by e.at desc limit 1;
  perform public.expense_tell(asker, uid, p_claim,
    c.raised_by_name || ' answered your question on claim ' || c.number || ': ' || left(note, 120));
  return c.held_status;
end;
$function$;

-- 8 -- the bank details go 30 days after payment ------------------------------------------
create or replace function public.wipe_paid_claim_bank_details()
returns integer
language plpgsql
security definer
set search_path = public
as $function$
declare
  n integer;
begin
  with wiped as (
    update public.expense_claims
       set sort_code = null, account_number = null, bank_wiped_at = now()
     where paid_at < now() - interval '30 days'
       and sort_code is not null
    returning id
  ), said as (
    insert into public.expense_claim_events (claim_id, kind, by_name)
    select id, 'bank_wiped', 'The app' from wiped
    returning 1
  )
  select count(*) into n from said;
  return n;
end;
$function$;

-- 9 -- the receipts bucket --------------------------------------------------------------
do $buckets$
begin
  if to_regclass('storage.buckets') is not null then
    insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
    values ('expense-receipts', 'expense-receipts', false, 5242880, array['image/png', 'image/jpeg', 'image/webp', 'application/pdf'])
    on conflict (id) do update
      set public = excluded.public, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

    drop policy if exists expense_receipts_insert on storage.objects;
    drop policy if exists expense_receipts_select on storage.objects;
    create policy expense_receipts_insert on storage.objects
      for insert to authenticated with check (bucket_id = 'expense-receipts' and public.expense_receipt_may_add(name));
    create policy expense_receipts_select on storage.objects
      for select to authenticated using (
        bucket_id = 'expense-receipts'
        and name ~ '^[0-9a-f-]{36}/'
        and public.expense_claim_readable(auth.uid(), split_part(name, '/', 1)::uuid)
      );
  end if;
end $buckets$;

-- 10 -- how full file storage is ---------------------------------------------------------
-- The free plan's file storage, in bytes: what the meter is measured against.
create or replace function public.storage_limit_bytes()
returns bigint
language sql
immutable
as $$ select 1073741824::bigint $$;

create or replace function public.storage_overview()
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $function$
declare
  buckets jsonb := '[]'::jsonb;
  total bigint := 0;
begin
  if not public.may(auth.uid(), 'settings.health') then
    raise exception 'You may not see the app''s health.' using errcode = '42501';
  end if;
  if to_regclass('storage.objects') is not null then
    execute $q$
      select coalesce(jsonb_agg(jsonb_build_object('bucket', b.bucket_id, 'files', b.files, 'bytes', b.bytes) order by b.bytes desc), '[]'::jsonb),
             coalesce(sum(b.bytes), 0)
      from (
        select o.bucket_id, count(*)::int as files, coalesce(sum((o.metadata->>'size')::bigint), 0) as bytes
        from storage.objects o group by o.bucket_id
      ) b
    $q$ into buckets, total;
  end if;
  return jsonb_build_object('bytes', total, 'limit', public.storage_limit_bytes(), 'buckets', buckets);
end;
$function$;

-- Once a day: past 80% full, tell whoever reads App Health — at most once a week.
create or replace function public.storage_watch()
returns integer
language plpgsql
security definer
set search_path = public
as $function$
declare
  total bigint := 0;
  told integer := 0;
  who uuid;
  said text;
begin
  if to_regclass('storage.objects') is null then
    return 0;
  end if;
  execute 'select coalesce(sum((metadata->>''size'')::bigint), 0) from storage.objects' into total;
  if total < public.storage_limit_bytes() * 0.8 then
    return 0;
  end if;
  if exists (select 1 from public.notifications n where n.type = 'health_note' and n.body like 'File storage is%' and n.created_at > now() - interval '7 days') then
    return 0;
  end if;
  said := 'File storage is ' || round(100.0 * total / public.storage_limit_bytes()) || '% full ('
    || round(total / 1048576.0) || ' MB of 1 GB). Settings › App Health shows what is using it; uploads stop working once it is full.';
  for who in select public.health_watchers() loop
    insert into public.notifications (user_id, type, body) values (who, 'health_note', said);
    told := told + 1;
  end loop;
  return told;
end;
$function$;

do $cron$
begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.unschedule(jobid) from cron.job where jobname in ('wipe-paid-claim-bank-details', 'storage-watch');
    perform cron.schedule('wipe-paid-claim-bank-details', '15 3 * * *', 'select public.wipe_paid_claim_bank_details()');
    perform cron.schedule('storage-watch', '35 7 * * *', 'select public.storage_watch()');
  end if;
end
$cron$;

-- 11 -- who may call what -----------------------------------------------------------------
-- Asked by the read policy, so a signed-in caller runs it.
revoke all on function public.expense_claims_sees_all(uuid) from public, anon;
grant execute on function public.expense_claims_sees_all(uuid) to authenticated;
revoke all on function public.expense_claim_readable(uuid, uuid) from public, anon;
grant execute on function public.expense_claim_readable(uuid, uuid) to authenticated;
revoke all on function public.expense_person_name(uuid) from public, anon, authenticated;
revoke all on function public.expense_on_team(uuid, uuid) from public, anon, authenticated;
revoke all on function public.expense_tell(uuid, uuid, uuid, text) from public, anon, authenticated;
revoke all on function public.expense_tell_reviewers(text, uuid, uuid, text) from public, anon, authenticated;
revoke all on function public.wipe_paid_claim_bank_details() from public, anon, authenticated;
revoke all on function public.storage_watch() from public, anon, authenticated;
revoke all on function public.expense_receipt_may_add(text) from public, anon;
grant execute on function public.expense_receipt_may_add(text) to authenticated;
revoke all on function public.expense_claim_raise(uuid, uuid, integer, date, text, text, text, text) from public, anon;
grant execute on function public.expense_claim_raise(uuid, uuid, integer, date, text, text, text, text) to authenticated;
revoke all on function public.expense_claim_edit(uuid, integer, date, text, text, text, text) from public, anon;
grant execute on function public.expense_claim_edit(uuid, integer, date, text, text, text, text) to authenticated;
revoke all on function public.expense_claim_add_file(uuid, text, text) from public, anon;
grant execute on function public.expense_claim_add_file(uuid, text, text) to authenticated;
revoke all on function public.expense_claim_step(uuid, text, text) from public, anon;
grant execute on function public.expense_claim_step(uuid, text, text) to authenticated;
revoke all on function public.expense_claim_answer(uuid, text) from public, anon;
grant execute on function public.expense_claim_answer(uuid, text) to authenticated;
revoke all on function public.storage_overview() from public, anon;
grant execute on function public.storage_overview() to authenticated;

notify pgrst, 'reload schema';
select public.migration_done(343, '0343_a_claim_for_what_was_spent', '86981c0fe2b0cf21a411a623878a4c38300a68e095f7d8d425d60599bd7330d6');
