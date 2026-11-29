/*
 * A claim's receipts, attached to its emails (0345).
 *
 * The Owner, 29 November 2026: "For the expense claims, is it possible to
 * send attached as well (if any)?" — the receipts, on the emails that go
 * to the addresses somebody listed.
 *
 * Two things stood in the way.
 *
 * The first email about a claim went before its receipts existed. A claim
 * is raised, and then its files are uploaded; the notification was written
 * with the claim, so the email left with nothing to attach. Now the app
 * raises the claim held (`p_hold`), puts the receipts on it, and then
 * says so (expense_claim_announce), which is when everybody is told. A
 * claim still held five minutes on — a closed tab, a dropped connection —
 * is announced by a timed job, so nobody's claim waits on a phone. The app
 * already in production sends no `p_hold` and is told at once, as before.
 *
 * And the same receipt would have gone out with every step. So what has
 * been emailed is kept (`expense_claim_file_emails`): a receipt is
 * attached once to each person, on the first email after it exists, and
 * one added later rides the next.
 *
 * Whoever raises a claim and has listed addresses is sent a line of their
 * own when it goes — "Your expense claim 3 has been sent" — so their
 * inbox has the claim and its receipts as it left them. The Owner raised
 * the first claim on the live app and nothing came: the raiser was never
 * told of their own claim, and the one other person told had listed no
 * address. Nobody without addresses gets that line; the bell has no use
 * for news of what you have just done.
 *
 * The email itself says what it is about: expense_claim_emails_for() hands
 * push-notify the claim's own details (number, where it stands, amount,
 * who raised it and who is owed, team, date, what for, how many
 * receipts) for a subject and a body set out properly — "can we structure
 * the subject and body with proper details as well?".
 *
 * How much of the bank account an email shows is the church's to say
 * (app_settings.expense_claim_email_bank, in Page by Page under Expense
 * Claims): the name on the account and its last four digits out of the
 * box; nothing; or the full sort code and account number. The Owner chose
 * the middle one, "but should be able to configure it so that i can change
 * it in case i need full bank details". Whatever it says, only somebody
 * who deals with claims is sent any of it — never the raiser's own copy —
 * and a claim whose details have been wiped has only its last four to
 * show. push-notify asks
 * expense_claim_emails_for() which files to attach and, once the email is
 * accepted, says so with expense_claim_files_emailed(). Both are the
 * service role's alone.
 *
 * Only somebody who may read the claim is sent its receipts, and never
 * bank details: those are not in an email at all.
 */

alter table public.app_settings
  add column if not exists expense_claim_email_bank text not null default 'last4'
  check (expense_claim_email_bank in ('none', 'last4', 'full'));
comment on column public.app_settings.expense_claim_email_bank is
  'How much of the account to pay into an expense claim email shows to whoever deals with claims (0347): none, last4 (the name and last four digits) or full.';

alter table public.expense_claims add column if not exists announced_at timestamptz;
comment on column public.expense_claims.announced_at is
  'When everybody was told of this claim (0347). Null while it is held for its receipts; announce_held_expense_claims() tells them after five minutes at the latest.';
-- Every claim so far was told as it was raised.
update public.expense_claims set announced_at = created_at where announced_at is null;
create index if not exists expense_claims_held on public.expense_claims (created_at) where announced_at is null;

create table if not exists public.expense_claim_file_emails (
  file_id uuid not null references public.expense_claim_files(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  sent_at timestamptz not null default now(),
  primary key (file_id, user_id)
);
comment on table public.expense_claim_file_emails is
  'Which receipt has been emailed to whom (0347), so each goes once. Written and read by push-notify through its two functions; nobody reads it directly.';
create index if not exists expense_claim_file_emails_user on public.expense_claim_file_emails (user_id);
alter table public.expense_claim_file_emails enable row level security;
revoke all on public.expense_claim_file_emails from anon, authenticated;

-- 1 -- telling everybody of a new claim, once ---------------------------------------------
create or replace function public.expense_claim_tell_new(p_claim uuid)
returns boolean
language plpgsql
security definer
set search_path = public
as $function$
declare
  c public.expense_claims%rowtype;
begin
  update public.expense_claims set announced_at = now()
   where id = p_claim and announced_at is null
  returning * into c;
  if not found then
    return false;
  end if;
  perform public.expense_tell_reviewers('any', c.raised_by, p_claim,
    'New expense claim ' || c.number || ': ' || public.expense_money(c.amount_pence) || ' from ' || c.raised_by_name
    || case when c.owed_guest is not null then ' for ' || c.owed_to_name || ' (a guest)' else '' end
    || ' — ' || left(c.what_for, 80));
  if c.owed_to is not null and c.owed_to is distinct from c.raised_by then
    perform public.expense_tell(c.owed_to, c.raised_by, p_claim,
      c.raised_by_name || ' claimed ' || public.expense_money(c.amount_pence) || ' back for you — ' || left(c.what_for, 80));
  end if;
  -- For whoever raised it and wants claims by email: their own copy, with the receipts, as it went.
  if c.raised_by is not null and exists (select 1 from public.expense_claim_email_to t where t.user_id = c.raised_by) then
    insert into public.notifications (user_id, type, reference_id, body)
    values (c.raised_by, 'expense_claim', p_claim,
      'Your expense claim ' || c.number || ' (' || public.expense_money(c.amount_pence) || ') has been sent. You will be told at each step.');
  end if;
  return true;
end;
$function$;

-- From the app, once the receipts are on the claim. Its raiser's to say, and safe to say twice.
create or replace function public.expense_claim_announce(p_claim uuid)
returns boolean
language plpgsql
security definer
set search_path = public
as $function$
declare
  uid uuid := auth.uid();
begin
  if uid is null or not exists (select 1 from public.expense_claims c where c.id = p_claim and c.raised_by = uid) then
    raise exception 'That claim is not yours.' using errcode = '42501';
  end if;
  return public.expense_claim_tell_new(p_claim);
end;
$function$;

-- Every five minutes: a claim nobody announced is announced.
create or replace function public.announce_held_expense_claims()
returns integer
language plpgsql
security definer
set search_path = public
as $function$
declare
  held uuid;
  n integer := 0;
begin
  for held in
    select c.id from public.expense_claims c
     where c.announced_at is null and c.created_at < now() - interval '5 minutes'
     order by c.created_at
  loop
    if public.expense_claim_tell_new(held) then n := n + 1; end if;
  end loop;
  return n;
end;
$function$;

-- 2 -- raising, held or not ----------------------------------------------------------------
drop function if exists public.expense_claim_raise(uuid, uuid, integer, date, text, text, text, text, uuid);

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
declare
  uid uuid := auth.uid();
  -- Who the money goes to: an account (yourself unless said), or nobody's account when it is a guest's.
  owed uuid := case when p_owed_guest is null then coalesce(p_owed_to, auth.uid()) end;
  guest_name text;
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
  if p_owed_guest is not null then
    if p_owed_to is not null then
      raise exception 'A claim is owed to one person: somebody with an account, or a guest.' using errcode = '22023';
    end if;
    -- Somebody on the guest list who has not since joined: once they have an account, the claim is the account's.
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
    raised_by, raised_by_name, owed_to, owed_guest, owed_to_name, department_id, team_name,
    amount_pence, spent_on, what_for, account_name, sort_code, account_number, account_last4, announced_at
  ) values (
    uid, public.expense_person_name(uid), owed, p_owed_guest, coalesce(guest_name, public.expense_person_name(owed)), p_department, team,
    p_amount_pence, p_spent_on, btrim(p_what_for), btrim(p_account_name), v_sort, v_account, right(v_account, 4), null
  )
  returning id, number into claim, n;

  insert into public.expense_claim_events (claim_id, kind, by_id, by_name)
  values (claim, 'raised', uid, public.expense_person_name(uid));

  -- Told now, or — when receipts are still to come — once they are on it (expense_claim_announce).
  if not coalesce(p_hold, false) then
    perform public.expense_claim_tell_new(claim);
  end if;
  return claim;
end;
$function$;

-- 3 -- what push-notify asks, and is told ---------------------------------------------------
drop function if exists public.expense_claim_emails_for(uuid[]);
create or replace function public.expense_claim_emails_for(p_ids uuid[])
returns table (notification_id uuid, emails text[], body text, reference_id uuid, claim_number integer, user_id uuid, files jsonb, claim jsonb)
language sql
stable
security definer
set search_path = public
as $function$
  select n.id, array_agg(t.email order by t.email), n.body, n.reference_id, c.number, n.user_id,
    -- The claim's receipts this person has not been emailed yet, oldest first; only for somebody who may read the claim.
    coalesce((
      select jsonb_agg(jsonb_build_object('id', f.id, 'path', f.path, 'name', f.file_name, 'mime', f.mime, 'bytes', f.bytes) order by f.created_at)
      from public.expense_claim_files f
      where f.claim_id = c.id
        and public.expense_claim_readable(n.user_id, c.id)
        and not exists (select 1 from public.expense_claim_file_emails s where s.file_id = f.id and s.user_id = n.user_id)
    ), '[]'::jsonb),
    -- What the email is about, for whoever may read the claim. Never the sort code or account number.
    case when c.id is not null and public.expense_claim_readable(n.user_id, c.id) then jsonb_build_object(
      'number', c.number, 'status', c.status, 'amount', public.expense_money(c.amount_pence),
      'raised_by', c.raised_by_name, 'owed_to', c.owed_to_name, 'owed_is_guest', c.owed_guest is not null,
      'for_somebody', c.owed_to is distinct from c.raised_by,
      'team', c.team_name, 'spent_on', c.spent_on, 'what_for', c.what_for, 'raised_on', (c.created_at at time zone public.church_timezone())::date,
      'receipts', (select count(*) from public.expense_claim_files f where f.claim_id = c.id),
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

create or replace function public.expense_claim_files_emailed(p_user uuid, p_files uuid[])
returns integer
language plpgsql
security definer
set search_path = public
as $function$
declare
  n integer;
begin
  insert into public.expense_claim_file_emails (file_id, user_id)
  select f.id, p_user from public.expense_claim_files f
  where f.id = any (coalesce(p_files, '{}')) and exists (select 1 from public.profiles p where p.id = p_user)
  on conflict do nothing;
  get diagnostics n = row_count;
  return n;
end;
$function$;

do $cron$
begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.unschedule(jobid) from cron.job where jobname = 'announce-held-expense-claims';
    perform cron.schedule('announce-held-expense-claims', '*/5 * * * *', 'select public.announce_held_expense_claims()');
  end if;
end
$cron$;

revoke all on function public.expense_claim_tell_new(uuid) from public, anon, authenticated;
revoke all on function public.announce_held_expense_claims() from public, anon, authenticated;
revoke all on function public.expense_claim_announce(uuid) from public, anon;
grant execute on function public.expense_claim_announce(uuid) to authenticated;
revoke all on function public.expense_claim_raise(uuid, uuid, integer, date, text, text, text, text, uuid, boolean) from public, anon;
grant execute on function public.expense_claim_raise(uuid, uuid, integer, date, text, text, text, text, uuid, boolean) to authenticated;
revoke all on function public.expense_claim_emails_for(uuid[]) from public, anon, authenticated;
revoke all on function public.expense_claim_files_emailed(uuid, uuid[]) from public, anon, authenticated;
do $grant$
begin
  if exists (select 1 from pg_roles where rolname = 'service_role') then
    grant execute on function public.expense_claim_emails_for(uuid[]) to service_role;
    grant execute on function public.expense_claim_files_emailed(uuid, uuid[]) to service_role;
  end if;
end
$grant$;

notify pgrst, 'reload schema';
select public.migration_done(347, '0347_a_claims_receipts_go_with_its_email', '69ce05d6c97bf38719d9e6f4bd268ba993e0fbbca95849c624555be890586b49');
