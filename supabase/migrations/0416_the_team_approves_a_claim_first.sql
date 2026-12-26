-- 0416: a claim is raised by anybody on a team, approved first by the team, then by the final approvers.
--
-- The Owner, 25 December 2026: expense claims are for every team member; the Team Head or an Assisting
-- Head approves first; only then does a claim reach the final approvers. If the Head is not available the
-- raiser may say so and suggest somebody, but a suggestion gives nobody any power: the final approvers
-- choose who stands in. Once paid, the claim and its proof of payment are emailed to the final approvers.
--
-- The first approval is the status the app already had for "checked", so an app not updated yet still
-- reads every claim. What is new is who may give it, and that the final approval waits for it.

-- 1 -- who may raise one -------------------------------------------------------------------------
insert into public.permission_catalog (capability, role_key, reaches, default_reach) values
  ('claims.raise', 'member', '{none,all}', 'all')
on conflict (capability, role_key) do update set reaches = excluded.reaches, default_reach = excluded.default_reach;

-- 2 -- what a claim and its files say that is new ------------------------------------------------
alter table public.expense_claims add column if not exists stand_in_status text check (stand_in_status in ('asked', 'set'));
alter table public.expense_claims add column if not exists stand_in_reason text check (char_length(stand_in_reason) <= 500);
alter table public.expense_claims add column if not exists stand_in_suggested uuid references public.profiles(id) on delete set null;
alter table public.expense_claims add column if not exists stand_in uuid references public.profiles(id) on delete set null;
alter table public.expense_claims add column if not exists stand_in_set_by uuid references public.profiles(id) on delete set null;
create index if not exists expense_claims_stand_in_idx on public.expense_claims (stand_in) where stand_in is not null;
create index if not exists expense_claims_stand_in_suggested_idx on public.expense_claims (stand_in_suggested) where stand_in_suggested is not null;
create index if not exists expense_claims_stand_in_set_by_idx on public.expense_claims (stand_in_set_by) where stand_in_set_by is not null;

-- Null, on a file put back from Recently deleted that was removed before this, is a receipt.
alter table public.expense_claim_files add column if not exists kind text default 'receipt' check (kind in ('receipt', 'payment_proof'));

alter table public.expense_claim_events drop constraint if exists expense_claim_events_kind_check;
alter table public.expense_claim_events add constraint expense_claim_events_kind_check
  check (kind in ('raised', 'edited', 'file_added', 'checked', 'asked', 'answered', 'approved', 'rejected', 'paid', 'closed', 'bank_wiped',
                  'first_approved', 'proof_added', 'stand_in_asked', 'stand_in_set', 'stand_in_declined'));

-- 3 -- who a stage goes to -----------------------------------------------------------------------
-- Who gives the first approval: the team's Head and Assisting Heads, and whoever a final approver has chosen
-- to stand in. Never whoever raised it or is owed it. Nobody: the claim goes straight to the final approvers.
create or replace function public.expense_claim_first_people(p_claim uuid)
returns setof uuid
language sql
stable
security definer
set search_path = public
as $function$
  select x.id
  from public.expense_claims c
  cross join lateral (
    select c.stand_in as id where c.stand_in_status = 'set' and c.stand_in is not null
    union
    select r.user_id from public.user_roles r
    where r.department_id = c.department_id and r.role_type in ('department_head', 'assisting_head')
  ) x
  where c.id = p_claim and x.id is distinct from c.raised_by and x.id is distinct from c.owed_to
    and not public.account_is_blocked(x.id)
$function$;

-- Whoever a right is given to by name, by a team or as a Pastor: a list somebody keeps. The Owner and an Admin
-- may do everything, which does not put them on it. With nobody on it, everybody who may.
create or replace function public.named_holders(p_cap text)
returns setof uuid
language sql
stable
security definer
set search_path = public
as $function$
  with holders as materialized (
    select p.id,
      (not exists (select 1 from public.app_owner o where o.user_id = p.id)
       and not exists (select 1 from public.user_roles r where r.user_id = p.id and r.role_type = 'admin'))
      or public.is_pastor(p.id)
      or exists (
        select 1 from public.permission_grants g
        where g.capability = p_cap
          and (g.expires_at is null or g.expires_at > now())
          and (g.user_id = p.id
               or (g.department_id is not null and (
                     exists (select 1 from public.user_roles r where r.user_id = p.id and r.department_id = g.department_id
                             and r.role_type in ('department_head', 'assisting_head'))
                     or (not g.leads_only and exists (select 1 from public.department_members m
                                                      where m.user_id = p.id and m.department_id = g.department_id)))))
      ) as listed
    from public.profiles p
    where public.may(p.id, p_cap)
  )
  select h.id from holders h where h.listed or not exists (select 1 from holders x where x.listed)
$function$;

create or replace function public.expense_claim_names(p_people uuid[])
returns text
language sql
stable
security definer
set search_path = public
as $function$
  select case
    when count(*) = 0 then 'nobody'
    when count(*) = 1 then max(n)
    else array_to_string((array_agg(n order by n))[1:count(*)::integer - 1], ', ') || ' or ' || (array_agg(n order by n desc))[1]
  end
  from (select public.expense_person_name(x) as n from unnest(p_people) x) s
$function$;

-- 4 -- who reads what ----------------------------------------------------------------------------
-- A claim's own raiser and whoever deals with every claim, as before; now whoever approves it first as well, while it
-- waits for them, and whoever approved or refused it since. A Head does not read every claim the team has ever made.
create or replace function public.expense_claim_readable(uid uuid, claim uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $function$
  select uid is not null and not public.account_is_blocked(uid) and (
    exists (select 1 from public.expense_claims c where c.id = claim and (c.raised_by = uid or c.checked_by = uid or c.decided_by = uid))
    or public.expense_claims_sees_all(uid)
    or (exists (select 1 from public.expense_claims c where c.id = claim and (c.status = 'raised' or (c.status = 'question' and c.held_status = 'raised')))
        and uid in (select f from public.expense_claim_first_people(claim) f))
  )
$function$;

-- The account a claim is paid into, and a proof of payment, which shows it: not for whoever only approves first.
create or replace function public.expense_claim_reads_bank(uid uuid, claim uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $function$
  select uid is not null and not public.account_is_blocked(uid) and (
    exists (select 1 from public.expense_claims c where c.id = claim and c.raised_by = uid)
    or public.expense_claims_sees_all(uid)
  )
$function$;

drop policy if exists expense_claim_files_read on public.expense_claim_files;
create policy expense_claim_files_read on public.expense_claim_files for select to authenticated
  using (public.expense_claim_readable(auth.uid(), claim_id)
         and (kind is distinct from 'payment_proof' or public.expense_claim_reads_bank(auth.uid(), claim_id)));

-- The file itself, by its path: for whoever only approves first, a receipt that is on the claim and nothing else.
create or replace function public.expense_file_readable(uid uuid, p_name text)
returns boolean
language plpgsql
stable
security definer
set search_path = public
as $function$
declare
  claim uuid;
begin
  if p_name !~ '^[0-9a-f-]{36}/' then return false; end if;
  claim := split_part(p_name, '/', 1)::uuid;
  return public.expense_claim_reads_bank(uid, claim)
      or (public.expense_claim_readable(uid, claim)
          and exists (select 1 from public.expense_claim_files f
                      where f.claim_id = claim and f.path = p_name and f.kind is distinct from 'payment_proof'));
end;
$function$;
revoke all on function public.expense_file_readable(uuid, text) from public, anon;
grant execute on function public.expense_file_readable(uuid, text) to authenticated;

do $storage$
begin
  if to_regclass('storage.objects') is not null then
    execute 'drop policy if exists expense_receipts_select on storage.objects';
    execute $p$create policy expense_receipts_select on storage.objects for select to authenticated
      using (bucket_id = 'expense-receipts' and public.expense_file_readable(auth.uid(), name))$p$;
  end if;
end;
$storage$;

-- The claims this person approves first, or has: without the account, the guest's address and the guest's link.
-- The table's own rule does not let them read the row, so what is left out here cannot be asked for there.
create or replace function public.expense_claims_to_approve()
returns setof public.expense_claims
language sql
stable
security definer
set search_path = public
as $function$
  select (jsonb_populate_record(c, '{"account_name": "", "sort_code": null, "account_number": null, "account_last4": "",
                                     "payee_email": null, "status_token": "", "payee_confirmation": null}'::jsonb)).*
  from public.expense_claims c
  where c.raised_by is distinct from auth.uid()
    and not public.expense_claims_sees_all(auth.uid())
    and public.expense_claim_readable(auth.uid(), c.id)
$function$;

-- Who each stage of a claim goes to, by name, and whether somebody stands in for the Head.
create or replace function public.expense_claim_stages()
returns table (claim_id uuid, first_people text[], first_mine boolean, final_people text[], pay_people text[],
               stand_in_status text, stand_in_reason text, stand_in_suggested uuid, stand_in_suggested_name text, stand_in_name text)
language sql
stable
security definer
set search_path = public
as $function$
  with who as materialized (
    select p.id, public.expense_person_name(p.id) as name, public.may(p.id, 'claims.decide') as decides,
           public.may(p.id, 'claims.handle') as handles
    from public.profiles p
  )
  select c.id,
    coalesce((select array_agg(w.name order by w.name) from who w where w.id in (select f from public.expense_claim_first_people(c.id) f)), '{}'),
    auth.uid() in (select f from public.expense_claim_first_people(c.id) f),
    coalesce((select array_agg(w.name order by w.name) from who w
              where w.decides and w.id is distinct from c.raised_by and w.id is distinct from c.owed_to and w.id is distinct from c.checked_by), '{}'),
    coalesce((select array_agg(w.name order by w.name) from who w
              where (w.decides or w.handles) and w.id is distinct from c.raised_by and w.id is distinct from c.owed_to and w.id is distinct from c.decided_by), '{}'),
    c.stand_in_status, c.stand_in_reason, c.stand_in_suggested,
    public.expense_person_name(c.stand_in_suggested), public.expense_person_name(c.stand_in)
  from public.expense_claims c
  where public.expense_claim_readable(auth.uid(), c.id)
$function$;

-- The same, for a claim not sent yet: the form says where it will go.
create or replace function public.expense_claim_route(p_department uuid, p_owed_to uuid default null)
returns jsonb
language sql
stable
security definer
set search_path = public
as $function$
  select jsonb_build_object(
    'first', coalesce((
      select jsonb_agg(n order by n) from (
        select distinct public.expense_person_name(r.user_id) as n
        from public.user_roles r
        where r.department_id = p_department and r.role_type in ('department_head', 'assisting_head')
          and r.user_id is distinct from auth.uid() and r.user_id is distinct from p_owed_to
          and not public.account_is_blocked(r.user_id)) s), '[]'::jsonb),
    'final', coalesce((
      select jsonb_agg(public.expense_person_name(p.id) order by public.expense_person_name(p.id))
      from public.profiles p
      where p.id is distinct from auth.uid() and p.id is distinct from p_owed_to and public.may(p.id, 'claims.decide')), '[]'::jsonb),
    -- Who somebody they lead may not name as owed it: expense_claim_raise() refuses, so the form does not offer them.
    'not_owed', coalesce((
      select jsonb_agg(distinct r.user_id)
      from public.user_roles r
      where r.department_id = p_department and r.role_type in ('department_head', 'assisting_head')
        and not public.expense_claims_sees_all(auth.uid())
        and not exists (select 1 from public.user_roles me where me.user_id = auth.uid() and me.department_id = p_department and me.role_type in ('department_head', 'assisting_head'))), '[]'::jsonb))
  where auth.uid() is not null and public.may(auth.uid(), 'claims.raise')
    and (public.expense_on_team(auth.uid(), p_department) or public.expense_claims_sees_all(auth.uid()))
$function$;

-- 5 -- when the Head is not available ------------------------------------------------------------
-- The raiser says so, and may suggest somebody. That tells the final approvers and does nothing else: the person
-- suggested cannot see the claim, and the Head may still approve it meanwhile.
create or replace function public.expense_claim_ask_stand_in(p_claim uuid, p_reason text, p_suggested uuid default null)
returns void
language plpgsql
security definer
set search_path = public
as $function$
declare
  uid uuid := auth.uid();
  c public.expense_claims%rowtype;
  why text := nullif(btrim(coalesce(p_reason, '')), '');
begin
  select * into c from public.expense_claims where id = p_claim for update;
  if not found or c.raised_by is distinct from uid or public.account_is_blocked(uid) then
    raise exception 'That claim is not yours.' using errcode = '42501';
  end if;
  if c.status <> 'raised' or not exists (select 1 from public.expense_claim_first_people(p_claim)) then
    raise exception 'This claim is not waiting on a Team Head.' using errcode = '22023';
  end if;
  if c.stand_in_status is not null then
    raise exception 'The final approvers have been told already.' using errcode = '22023';
  end if;
  if why is null or char_length(why) > 500 then
    raise exception 'Say why the Team Head cannot approve it, under 500 characters.' using errcode = '22023';
  end if;
  if p_suggested is not null and not public.expense_claim_may_stand_in(p_claim, p_suggested) then
    raise exception 'That person cannot approve this claim. Suggest somebody else on a team.' using errcode = '22023';
  end if;
  update public.expense_claims
     set stand_in_status = 'asked', stand_in_reason = why, stand_in_suggested = p_suggested, updated_at = now()
   where id = p_claim;
  insert into public.expense_claim_events (claim_id, kind, by_id, by_name, note)
  values (p_claim, 'stand_in_asked', uid, public.expense_person_name(uid),
          why || coalesce(' Suggested: ' || public.expense_person_name(p_suggested) || '.', ''));
  perform public.expense_tell_reviewers('claims.decide', uid, p_claim,
    c.raised_by_name || ' says the Team Head is not available for claim ' || c.number || ' (' || public.expense_money(c.amount_pence)
    || '). Choose who approves it first.');
end;
$function$;

-- Somebody who could approve it first: an account that opens Expense Claims, and not the raiser or whoever is owed.
create or replace function public.expense_claim_may_stand_in(p_claim uuid, p_who uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $function$
  select exists (
    select 1 from public.expense_claims c
    where c.id = p_claim and p_who is not null and p_who is distinct from c.raised_by and p_who is distinct from c.owed_to
      and exists (select 1 from public.profiles p where p.id = p_who)
      and not public.account_is_blocked(p_who)
      and (public.may(p_who, 'claims.raise') or public.expense_claims_sees_all(p_who)))
$function$;

-- A final approver chooses who stands in: the person suggested, somebody else, themselves, or nobody (null), which
-- leaves it with the Head. Choosing themselves means somebody else gives the final approval.
create or replace function public.expense_claim_set_stand_in(p_claim uuid, p_who uuid)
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
  select * into c from public.expense_claims where id = p_claim for update;
  if not found or not public.may(uid, 'claims.decide') then
    raise exception 'Choosing who stands in is for the final approvers.' using errcode = '42501';
  end if;
  if (c.raised_by = uid or c.owed_to = uid) and not exists (select 1 from public.app_owner o where o.user_id = uid) then
    raise exception 'Somebody else has to deal with your own claim.' using errcode = '42501';
  end if;
  if not (c.status = 'raised' or (c.status = 'question' and c.held_status = 'raised')) then
    raise exception 'This claim has had its first approval already.' using errcode = '22023';
  end if;
  if p_who is not null and not public.expense_claim_may_stand_in(p_claim, p_who) then
    raise exception 'That person cannot approve this claim: they raised it, are owed it, or cannot open Expense Claims.' using errcode = '22023';
  end if;
  me := public.expense_person_name(uid);
  update public.expense_claims
     set stand_in_status = case when p_who is not null then 'set' end,
         stand_in = p_who, stand_in_set_by = case when p_who is not null then uid end, updated_at = now()
   where id = p_claim;
  insert into public.expense_claim_events (claim_id, kind, by_id, by_name, note)
  values (p_claim, case when p_who is null then 'stand_in_declined' else 'stand_in_set' end, uid, me,
          case when p_who is not null then public.expense_person_name(p_who) end);
  if p_who is not null then
    perform public.expense_tell(p_who, uid, p_claim, me || ' asked you to give the first approval for claim ' || c.number || ' ('
      || public.expense_money(c.amount_pence) || ') from ' || c.raised_by_name || ', while the Team Head is not available.');
    perform public.expense_tell(c.raised_by, uid, p_claim, public.expense_person_name(p_who) || ' will give the first approval for your claim ' || c.number || '.');
  else
    perform public.expense_tell(c.raised_by, uid, p_claim, 'Your claim ' || c.number || ' stays with your Team Head for its first approval.');
  end if;
end;
$function$;

-- 6 -- emails to people the church names ---------------------------------------------------------
-- One row, one email to one address, with what it says copied in (0416). Written here, sent by push-notify as the
-- guests' emails are (0358). Nobody signed in reads it: it carries addresses.
create table if not exists public.staff_mail (
  id uuid primary key default gen_random_uuid(),
  kind text not null,
  to_user uuid references public.profiles(id) on delete cascade,
  email text not null,
  claim_id uuid,
  purchase_id uuid,
  facts jsonb not null,
  -- What is attached: [{bucket, path, name, bytes}].
  files jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  sent_at timestamptz,
  failed text
);
create index if not exists staff_mail_claim_idx on public.staff_mail (claim_id) where claim_id is not null;
create index if not exists staff_mail_to_user_idx on public.staff_mail (to_user);
alter table public.staff_mail enable row level security;
revoke all on public.staff_mail from anon, authenticated;

create or replace function public.staff_mail_send()
returns trigger
language plpgsql
security definer
set search_path = public
as $function$
declare
  ids uuid[];
  target text;
  key text;
begin
  select array_agg(n.id) into ids from added n;
  if coalesce(cardinality(ids), 0) = 0 then return null; end if;
  if to_regprocedure('net.http_post(text,jsonb,jsonb,jsonb,integer)') is null then return null; end if;
  if to_regclass('vault.decrypted_secrets') is not null then
    execute $q$
      select (select decrypted_secret from vault.decrypted_secrets where name = 'push_notify_url'),
             (select decrypted_secret from vault.decrypted_secrets where name = 'push_notify_key')
    $q$ into target, key;
  end if;
  if coalesce(target, '') = '' or coalesce(key, '') = '' then
    perform public.push_note_failures('An email about a claim or a purchase could not go: Vault has no push_notify_url or push_notify_key.');
    return null;
  end if;
  execute $q$ select net.http_post(url := $1, body := $2, headers := $3, timeout_milliseconds := 30000) $q$
    using target,
          jsonb_build_object('mail', to_jsonb(ids)),
          jsonb_build_object('Content-Type', 'application/json', 'Authorization', 'Bearer ' || key);
  return null;
end;
$function$;

drop trigger if exists staff_mail_send on public.staff_mail;
create trigger staff_mail_send
  after insert on public.staff_mail
  referencing new table as added
  for each statement execute function public.staff_mail_send();

create or replace function public.staff_mail_for(p_ids uuid[])
returns table (id uuid, kind text, to_user uuid, email text, claim_id uuid, facts jsonb, files jsonb)
language sql
stable
security definer
set search_path = public
as $function$
  select m.id, m.kind, m.to_user, m.email, m.claim_id, m.facts, m.files
  from public.staff_mail m
  where m.id = any (p_ids) and m.sent_at is null and m.failed is null
  order by m.created_at
$function$;

create or replace function public.staff_mail_done(p_id uuid, p_ok boolean, p_detail text default null)
returns void
language sql
security definer
set search_path = public
as $function$
  update public.staff_mail
     set sent_at = case when p_ok then now() end,
         failed = case when p_ok then null else left(coalesce(p_detail, 'not sent'), 300) end
   where id = p_id;
  -- Kept a month, for looking into; then gone.
  delete from public.staff_mail where created_at < now() - interval '30 days';
$function$;

-- A paid claim, to everybody on the final approvers' list, whoever paid it as well: what it was, who approved it at
-- each stage, and the proof of payment. push-notify puts the claim's PDF with it, which has the receipts in it.
-- To the addresses they listed on the page (0345), else the one on their account.
create or replace function public.expense_claim_mail_record(p_claim uuid, p_proof boolean)
returns void
language plpgsql
security definer
set search_path = public
as $function$
declare
  c public.expense_claims%rowtype;
  v_facts jsonb;
  v_files jsonb;
begin
  select * into c from public.expense_claims where id = p_claim;
  if not found then return; end if;
  v_facts := jsonb_build_object(
    'subject', case when p_proof then 'Proof of payment for expense claim ' else 'Paid: expense claim ' end || c.number || ', ' || public.expense_money(c.amount_pence) || ' from ' || c.raised_by_name,
    'headline', case when p_proof then 'Proof of payment was added to expense claim ' || c.number || '.' else 'Expense claim ' || c.number || ' has been paid.' end,
    'lines', jsonb_build_array(
      jsonb_build_array('Claim', c.number::text),
      jsonb_build_array('Amount', public.expense_money(c.amount_pence)),
      jsonb_build_array('Raised by', c.raised_by_name),
      jsonb_build_array('Paid to', c.owed_to_name || case when (select s.expense_claim_email_bank from public.app_settings s limit 1) = 'none' then '' else ', account ending ' || c.account_last4 end),
      jsonb_build_array('Team', coalesce(c.team_name, 'None')),
      jsonb_build_array('What for', c.what_for),
      jsonb_build_array('First approval', coalesce(public.expense_person_name(c.checked_by), 'Not needed: no Team Head for this claim')),
      jsonb_build_array('Final approval', coalesce(public.expense_person_name(c.decided_by), 'Unknown')),
      jsonb_build_array('Marked paid by', coalesce(public.expense_person_name(c.paid_by), 'Unknown'))),
    'button', 'Open Expense Claims',
    'path', '/expenses',
    'why', 'You are sent this because you are on the final approvers'' list for expense claims.');
  select coalesce(jsonb_agg(jsonb_build_object('bucket', 'expense-receipts', 'path', f.path, 'name', f.file_name, 'bytes', f.bytes) order by f.created_at), '[]'::jsonb)
    into v_files
  from public.expense_claim_files f where f.claim_id = p_claim and f.kind = 'payment_proof';
  insert into public.staff_mail (kind, to_user, email, claim_id, facts, files)
  select 'claim_paid', h, a.email, p_claim, v_facts, v_files
  from public.named_holders('claims.decide') h
  cross join lateral (
    select t.email from public.expense_claim_email_to t where t.user_id = h
    union
    select p.email from public.profiles p
    where p.id = h and nullif(btrim(p.email), '') is not null
      and not exists (select 1 from public.expense_claim_email_to t where t.user_id = h)) a;
end;
$function$;

-- 7 -- what already was, changed to match --------------------------------------------------------
-- Who is told: 'any' is whoever the claim is with now. The team, until it has approved; everybody who deals with
-- claims, after.
create or replace function public.expense_tell_reviewers(cap text, actor uuid, claim uuid, said text)
returns void
language plpgsql
security definer
set search_path = public
as $function$
declare
  c public.expense_claims%rowtype;
  with_team boolean;
begin
  select * into c from public.expense_claims where id = claim;
  with_team := cap = 'any'
    and (c.status = 'raised' or (c.status = 'question' and c.held_status = 'raised'))
    and exists (select 1 from public.expense_claim_first_people(claim));
  insert into public.notifications (user_id, type, reference_id, body)
  select p.id, 'expense_claim', claim, said
  from public.profiles p
  where p.id is distinct from actor
    and p.id is distinct from c.raised_by
    and p.id is distinct from c.owed_to
    and not exists (select 1 from public.account_blocks k where k.user_id = p.id)
    and case
          when with_team then p.id in (select f from public.expense_claim_first_people(claim) f)
          when cap = 'any' then public.expense_claims_sees_all(p.id)
          else public.may(p.id, cap)
        end;
end;
$function$;

-- A proof of payment is not a receipt.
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
      and not exists (select 1 from public.expense_claim_files f where f.item_id = i.id and f.kind is distinct from 'payment_proof')
      and not (
        (select count(*) from public.expense_claim_items o where o.claim_id = p_claim) = 1
        and exists (select 1 from public.expense_claim_files f where f.claim_id = p_claim and f.item_id is null and f.kind is distinct from 'payment_proof')
      )
  )
$function$;

-- The receipts drawn into a claim's PDF, which a guest is sent too: never the church's proof of payment.
create or replace function public.expense_claim_pdf_files(p_claim uuid)
returns table (name text, path text, mime text, bytes integer)
language sql
stable
security definer
set search_path = public
as $function$
  select f.file_name, f.path, f.mime, f.bytes
  from public.expense_claim_files f
  where f.claim_id = p_claim and f.kind is distinct from 'payment_proof'
  order by f.created_at
$function$;

CREATE OR REPLACE FUNCTION public.expense_claim_raise_items(p_department uuid, p_owed_to uuid, p_owed_guest uuid, p_items jsonb, p_account_name text, p_sort_code text, p_account_number text, p_hold boolean DEFAULT false, p_certification text DEFAULT NULL::text, p_church_card boolean DEFAULT false)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  uid uuid := auth.uid();
  -- Who the money goes to: an account (yourself unless said), or nobody's account when it is a guest's.
  -- or nobody at all, when the church's own card paid (0413).
  v_card boolean := coalesce(p_church_card, false);
  owed uuid := case when p_owed_guest is null and not coalesce(p_church_card, false) then coalesce(p_owed_to, auth.uid()) end;
  guest_name text;
  v_sort text := public.expense_digits(p_sort_code);
  v_account text := public.expense_digits(p_account_number);
  team text;
  claim uuid;
  ids uuid[];
  v_words text := nullif(btrim(coalesce(p_certification, '')), '');
begin
  if uid is null then
    raise exception 'Sign in first.' using errcode = '42501';
  end if;
  if not public.may(uid, 'claims.raise') then
    raise exception 'Raising expense claims is not open to you.' using errcode = '42501';
  end if;
  -- Its team is who approves it first (0416), so somebody on a team cannot leave the team out and go past its Head.
  if p_department is null and not public.expense_claims_sees_all(uid)
     and (exists (select 1 from public.department_members m where m.user_id = uid)
          or exists (select 1 from public.user_roles r where r.user_id = uid and r.department_id is not null)) then
    raise exception 'Choose the team it was for: its Head approves it first.' using errcode = '22023';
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
  if v_card then
    if p_owed_to is not null or p_owed_guest is not null then
      raise exception 'The church card paid, so nobody is owed it.' using errcode = '22023';
    end if;
  elsif p_owed_guest is not null then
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
    -- Named as owed it, a Head no longer approves it: so nobody they lead may name them, and go past them (0416).
    if not public.expense_claims_sees_all(uid)
       and exists (select 1 from public.user_roles r where r.user_id = owed and r.department_id = p_department and r.role_type in ('department_head', 'assisting_head'))
       and not exists (select 1 from public.user_roles r where r.user_id = uid and r.department_id = p_department and r.role_type in ('department_head', 'assisting_head')) then
      raise exception '% leads this team and approves its claims, so they send this one themselves.', public.expense_person_name(owed) using errcode = '22023';
    end if;
  end if;
  -- Where to pay it, asked only when somebody is owed it.
  if not v_card then
    if nullif(btrim(coalesce(p_account_name, '')), '') is null or char_length(btrim(p_account_name)) > 70 then
      raise exception 'Give the name on the account.' using errcode = '22023';
    end if;
    if v_sort !~ '^[0-9]{6}$' then
      raise exception 'A sort code is six digits.' using errcode = '22023';
    end if;
    if v_account !~ '^[0-9]{8}$' then
      raise exception 'An account number is eight digits.' using errcode = '22023';
    end if;
  end if;
  if v_words is not null and char_length(v_words) not between 40 and 1000 then
    raise exception 'That is not the confirmation.' using errcode = '22023';
  end if;

  -- Its amount, date and words come from its items, a moment later.
  insert into public.expense_claims (
    raised_by, raised_by_name, owed_to, owed_guest, owed_to_name, department_id, team_name,
    amount_pence, spent_on, what_for, account_name, sort_code, account_number, account_last4, church_card, announced_at
  ) values (
    uid, public.expense_person_name(uid), owed, p_owed_guest, case when v_card then 'Church card' else coalesce(guest_name, public.expense_person_name(owed)) end, p_department, team,
    1, public.church_today(), 'Items', case when v_card then '' else btrim(p_account_name) end, case when not v_card then v_sort end,
    case when not v_card then v_account end, case when v_card then '' else right(v_account, 4) end, v_card, null
  )
  returning id into claim;
  ids := public.expense_claim_put_items(claim, p_items, uid);
  if v_card and exists (select 1 from public.expense_claim_items i where i.claim_id = claim and i.kind = 'journey') then
    raise exception 'A journey is paid back by the mile, so it cannot go on a church card claim: send it as a claim of its own.' using errcode = '22023';
  end if;
  -- Its raiser's word that it is true (0404), as they ticked it.
  if v_words is not null then
    update public.expense_claims
       set certification = v_words, certified_at = now(), certified_by_name = public.expense_person_name(uid)
     where id = claim;
  end if;

  insert into public.expense_claim_events (claim_id, kind, by_id, by_name)
  values (claim, 'raised', uid, public.expense_person_name(uid));

  -- Told now, or — when receipts are still to come — once they are on it (expense_claim_announce).
  if not coalesce(p_hold, false) then
    perform public.expense_claim_tell_new(claim);
  end if;
  return jsonb_build_object('claim', claim, 'items', to_jsonb(ids));
end;
$function$;

CREATE OR REPLACE FUNCTION public.expense_claim_step(p_claim uuid, p_step text, p_note text DEFAULT NULL::text)
 RETURNS text
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  uid uuid := auth.uid();
  c public.expense_claims%rowtype;
  me text;
  note text := nullif(btrim(coalesce(p_note, '')), '');
  handles boolean;
  decides boolean;
  is_owner boolean := exists (select 1 from public.app_owner o where o.user_id = auth.uid());
  -- Whoever gives the first approval (0416): the team's Head or Assisting Head, or who stands in for them.
  gives_first boolean;
  at_first boolean;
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
  gives_first := uid in (select f from public.expense_claim_first_people(p_claim) f);
  -- Still with the team: raised, or asked about before anybody approved it.
  at_first := (c.status = 'raised' or (c.status = 'question' and c.held_status = 'raised'))
              and exists (select 1 from public.expense_claim_first_people(p_claim));
  if not (handles or decides or (gives_first and at_first)) then
    raise exception 'Dealing with expense claims is not open to you.' using errcode = '42501';
  end if;
  -- Nobody deals with a claim they raised or are owed, bar the Owner.
  if (c.raised_by = uid or c.owed_to = uid) and not is_owner then
    raise exception 'Somebody else has to deal with a claim of your own.' using errcode = '42501';
  end if;
  if note is not null and char_length(note) > 1000 then
    raise exception 'Keep it under 1,000 characters.' using errcode = '22023';
  end if;
  me := public.expense_person_name(uid);
  label := 'Claim ' || c.number || ' (' || public.expense_money(c.amount_pence) || ')';

  case p_step
    -- The first approval (0416): the team's, before anybody final sees it.
    when 'check' then
      if c.status <> 'raised' then
        raise exception 'The first approval is given while the claim is waiting.' using errcode = '22023';
      end if;
      if not at_first then
        raise exception 'This claim has no Team Head to approve it first, so it goes straight to the final approvers.' using errcode = '22023';
      end if;
      if not gives_first and not is_owner then
        raise exception 'The first approval is for %. A final approver can choose somebody to stand in for them.', public.expense_claim_names(array(select f from public.expense_claim_first_people(p_claim) f)) using errcode = '42501';
      end if;
      if public.expense_claim_receipt_missing(p_claim) then
        raise exception 'Something on this claim has no receipt and no reason for it: ask % for one before approving.', c.raised_by_name using errcode = '22023';
      end if;
      update public.expense_claims
         set status = 'checked', checked_by = uid, checked_at = now(), updated_at = now(),
             stand_in_status = nullif(stand_in_status, 'asked')
       where id = p_claim;
      v_next := 'checked';
      perform public.expense_tell(c.raised_by, uid, p_claim, label || ' was approved by ' || me || '. It is now with the final approvers.');
      perform public.expense_tell_reviewers('claims.decide', uid, p_claim, label || ' from ' || c.raised_by_name || ' was approved by ' || me || ' and needs your final approval.');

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
        raise exception 'The final approval is for the final approvers.' using errcode = '42501';
      end if;
      if c.status not in ('raised', 'checked') then
        raise exception 'Only a waiting claim is approved.' using errcode = '22023';
      end if;
      if at_first then
        raise exception 'The team approves this claim first: it is with %.', public.expense_claim_names(array(select f from public.expense_claim_first_people(p_claim) f)) using errcode = '22023';
      end if;
      -- Two people approve every claim (0416): whoever gave the first approval does not give the final one, the Owner aside.
      if c.checked_by = uid and not is_owner then
        raise exception 'You gave the first approval, so somebody else gives the final one.' using errcode = '42501';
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
      perform public.expense_tell_reviewers('claims.handle', uid, p_claim, label || ' from ' || c.raised_by_name
        || case when c.church_card then ' is approved. The church card paid, so there is nothing to pay back.' else ' is approved and ready to pay.' end);

    when 'reject' then
      if not decides and not (gives_first and at_first) then
        raise exception 'Rejecting is for whoever the claim is with.' using errcode = '42501';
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
      if not (handles or decides) then
        raise exception 'Marking a claim paid is for the accounts and the final approvers.' using errcode = '42501';
      end if;
      if c.church_card then
        raise exception 'The church card paid for this, so there is nothing to pay back. Close it once it is approved.' using errcode = '22023';
      end if;
      if c.status <> 'approved' then
        raise exception 'A claim is paid once it is approved.' using errcode = '22023';
      end if;
      -- Two people see every payment: whoever approved it is not who pays it (the Owner aside, as everywhere).
      if c.decided_by = uid and not is_owner then
        raise exception 'You approved this claim, so somebody else marks it paid.' using errcode = '42501';
      end if;
      update public.expense_claims set status = 'paid', paid_by = uid, paid_at = now(), updated_at = now() where id = p_claim;
      v_next := 'paid';
      perform public.expense_tell(c.owed_to, uid, p_claim, public.expense_money(c.amount_pence) || ' has been paid to the account ending ' || c.account_last4 || ' — ' || left(c.what_for, 60) || '.');
      if c.owed_to is distinct from c.raised_by then
        perform public.expense_tell(c.raised_by, uid, p_claim, label || ' for ' || c.owed_to_name || ' has been paid.');
      end if;
      perform public.expense_tell_reviewers('claims.decide', uid, p_claim, label || ' from ' || c.raised_by_name || ' has been paid by ' || me || ' and is ready to close.');
      -- The whole record, by email, to everybody on the final approvers' list: whoever paid it as well.
      perform public.expense_claim_mail_record(p_claim, false);

    when 'close' then
      if not decides then
        raise exception 'Closing is the Pastor''s.' using errcode = '42501';
      end if;
      -- What the church card paid has nothing left to pay: it is closed once approved.
      if c.status <> (case when c.church_card then 'approved' else 'paid' end) then
        raise exception 'A claim is closed once it is %.', case when c.church_card then 'approved' else 'paid' end using errcode = '22023';
      end if;
      update public.expense_claims set status = 'closed', closed_by = uid, closed_at = now(), updated_at = now() where id = p_claim;
      v_next := 'closed';

    else
      raise exception 'There is no step called %.', p_step using errcode = '22023';
  end case;

  insert into public.expense_claim_events (claim_id, kind, by_id, by_name, note)
  values (p_claim, case p_step when 'check' then 'first_approved' when 'ask' then 'asked' when 'approve' then 'approved'
                               when 'reject' then 'rejected' when 'pay' then 'paid' else 'closed' end,
          uid, me, note);
  return v_next;
end;
$function$;

CREATE OR REPLACE FUNCTION public.expense_claim_tell_new(p_claim uuid)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  c public.expense_claims%rowtype;
begin
  update public.expense_claims set announced_at = now()
   where id = p_claim and announced_at is null
  returning * into c;
  if not found then
    return false;
  end if;
  -- Whoever it is with first (0416): the team's Head and Assisting Heads, or the final approvers where it has none.
  perform public.expense_tell_reviewers('any', c.raised_by, p_claim,
    'New expense claim ' || c.number || ': ' || public.expense_money(c.amount_pence) || ' from ' || c.raised_by_name
    || case when c.owed_guest is not null then ' for ' || c.owed_to_name || ' (a guest)' else '' end
    || case when c.church_card then ', paid with the church card' else '' end
    || case when exists (select 1 from public.expense_claim_first_people(p_claim)) then ', for you to approve first' else '' end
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

CREATE OR REPLACE FUNCTION public.expense_claim_emails_for(p_ids uuid[])
 RETURNS TABLE(notification_id uuid, emails text[], body text, reference_id uuid, claim_number integer, user_id uuid, files jsonb, claim jsonb)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select n.id, array_agg(t.email order by t.email), n.body, n.reference_id, c.number, n.user_id,
    -- The claim's receipts this person has not been emailed yet, oldest first; every one for a copy they asked
    -- for (0350). Only for somebody who may read the claim.
    coalesce((
      select jsonb_agg(jsonb_build_object('id', f.id, 'path', f.path, 'name', f.file_name, 'mime', f.mime, 'bytes', f.bytes) order by f.created_at)
      from public.expense_claim_files f
      where f.claim_id = c.id
        and public.expense_claim_readable(n.user_id, c.id)
        -- A proof of payment shows the account it went to, so it is not for whoever only approves first.
        and (f.kind is distinct from 'payment_proof' or public.expense_claim_reads_bank(n.user_id, c.id))
        and (exists (select 1 from public.expense_claim_copies k where k.notification_id = n.id)
             or not exists (select 1 from public.expense_claim_file_emails s where s.file_id = f.id and s.user_id = n.user_id))
    ), '[]'::jsonb),
    -- What the email is about, for whoever may read the claim. Never the sort code or account number.
    case when c.id is not null and public.expense_claim_readable(n.user_id, c.id) then jsonb_build_object(
      'number', c.number, 'status', c.status, 'amount', public.expense_money(c.amount_pence),
      'raised_by', c.raised_by_name, 'owed_to', c.owed_to_name, 'owed_is_guest', c.owed_guest is not null,
      'for_somebody', not c.church_card and c.owed_to is distinct from c.raised_by,
      'church_card', c.church_card,
      'team', c.team_name, 'spent_on', c.spent_on, 'what_for', c.what_for, 'raised_on', (c.created_at at time zone public.church_timezone())::date,
      'receipts', (select count(*) from public.expense_claim_files f where f.claim_id = c.id and f.kind is distinct from 'payment_proof'),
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
        when c.church_card then null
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
    -- Sent the whole record in the same moment (0416): one email, not two.
    and not exists (select 1 from public.staff_mail m
                    where m.to_user = n.user_id and m.claim_id = c.id and m.created_at = n.created_at)
  -- Each is its table's key, so every other column of the two may be read beside them.
  group by n.id, c.id
$function$;

CREATE OR REPLACE FUNCTION public.expense_claim_pdf_facts(p_claim uuid, p_for uuid, p_mode text)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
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
    when c.church_card then null
    when guest then jsonb_build_object('name', c.account_name, 'sort_code', c.sort_code, 'last4', c.account_last4)
    when p_mode = 'download' and (c.raised_by = p_for or public.expense_claims_sees_all(p_for)) then full_bank
    when p_mode = 'email' and public.expense_claims_sees_all(p_for) then
      case coalesce(setting, 'last4') when 'none' then null when 'full' then full_bank
        else jsonb_build_object('name', c.account_name, 'last4', c.account_last4) end
    -- Whoever only gives the first approval sees nothing of the account (0416).
    when c.raised_by = p_for then jsonb_build_object('name', c.account_name, 'last4', c.account_last4)
    else null
  end;
  return jsonb_build_object(
    'number', c.number,
    'status', c.status,
    'held_status', c.held_status,
    'raised_by', c.raised_by_name,
    'raised_on', (c.created_at at time zone public.church_timezone())::date,
    'owed_to', c.owed_to_name,
    'guest', c.owed_guest is not null,
    'for_somebody', not c.church_card and c.owed_to is distinct from c.raised_by,
    'church_card', c.church_card,
    'team', c.team_name,
    'category', (select k.name from public.expense_claim_categories k where k.id = c.category_id),
    'amount', public.expense_money(c.amount_pence),
    'spent_on', c.spent_on,
    'what_for', c.what_for,
    'bank', bank,
    'bank_wiped', c.bank_wiped_at is not null,
    'receipts', coalesce((select jsonb_agg(f.file_name order by f.created_at) from public.expense_claim_files f where f.claim_id = c.id and f.kind is distinct from 'payment_proof'), '[]'::jsonb),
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
    'certification', c.certification,
    'certified_by', c.certified_by_name,
    'certified_at', c.certified_at,
    'declaration', c.tax_declaration,
    'declared_by', c.tax_declared_by_name,
    'declared_at', c.tax_declared_at,
    'confirmed_at', c.payee_confirmed_at,
    -- The guest's confirmation names their account.
    'confirmation', case when guest or public.expense_claim_reads_bank(p_for, c.id) then c.payee_confirmation end,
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
  -- Its raiser's, and whoever deals with every claim's; whoever only approves first reads it and adds nothing (0416).
  -- A claim whose raiser's account is gone has nobody there, which is not the same person as whoever is asking.
  if uid is null or public.account_is_blocked(uid) or (c.raised_by is distinct from uid and not public.expense_claims_sees_all(uid)) then
    return false;
  end if;
  -- A file on a claim is what was approved: nothing else goes up in its place.
  if exists (select 1 from public.expense_claim_files f where f.path = p_name) then
    return false;
  end if;
  return (select count(*) from public.expense_claim_files f where f.claim_id = claim) < 30;
end;
$function$;

-- One more thing a file may be, so the older shape goes: two of one name cannot be told apart.
drop function if exists public.expense_claim_add_file(uuid, text, text, uuid);
create or replace function public.expense_claim_add_file(p_claim uuid, p_path text, p_name text, p_item uuid default null, p_kind text default 'receipt')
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
  c public.expense_claims%rowtype;
begin
  if p_kind is null or p_kind not in ('receipt', 'payment_proof') then
    raise exception 'That is not a kind of file a claim has.' using errcode = '22023';
  end if;
  if p_kind = 'payment_proof' then
    select * into c from public.expense_claims where id = p_claim for update;
    -- Nobody proves their own payment, bar the Owner, as nobody makes it.
    if not found or c.church_card or c.status not in ('approved', 'paid') or not public.expense_claims_sees_all(uid)
       or ((c.raised_by = uid or c.owed_to = uid) and not exists (select 1 from public.app_owner o where o.user_id = uid)) then
      raise exception 'Proof of payment goes on an approved or paid claim, by whoever pays it.' using errcode = '42501';
    end if;
  end if;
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
  insert into public.expense_claim_files (claim_id, path, file_name, mime, bytes, added_by, item_id, kind)
  values (p_claim, p_path, left(coalesce(nullif(btrim(p_name), ''), 'Receipt'), 120), coalesce(kind, 'application/octet-stream'), coalesce(size, 0), uid, p_item, p_kind)
  returning id into file;
  insert into public.expense_claim_events (claim_id, kind, by_id, by_name, note)
  values (p_claim, case when p_kind = 'payment_proof' then 'proof_added' else 'file_added' end, uid, public.expense_person_name(uid), left(coalesce(nullif(btrim(p_name), ''), 'Receipt'), 120));
  update public.expense_claims set updated_at = now() where id = p_claim;
  if p_kind = 'payment_proof' then
    perform public.expense_tell(c.raised_by, uid, p_claim, 'Proof of payment was added to claim ' || c.number || '.');
    -- Added once it was paid: the final approvers' record goes again, with it.
    if c.status = 'paid' then
      perform public.expense_claim_mail_record(p_claim, true);
    end if;
  end if;
  return file;
end;
$function$;

-- Two from before, for what a Head reads and approves now. The guest's address stays off the history, which a Head reads.
create or replace function public.expense_claim_set_payee_email(p_claim uuid, p_email text)
returns void
language plpgsql
security definer
set search_path = public
as $function$
declare
  uid uuid := auth.uid();
  c public.expense_claims%rowtype;
  address text := nullif(lower(btrim(coalesce(p_email, ''))), '');
begin
  if uid is null then
    raise exception 'Sign in first.' using errcode = '42501';
  end if;
  select * into c from public.expense_claims where id = p_claim for update;
  if not found then
    raise exception 'That claim is not there.' using errcode = '22023';
  end if;
  if c.raised_by is distinct from uid and not exists (select 1 from public.app_owner o where o.user_id = uid) then
    raise exception 'Only whoever raised the claim gives the guest''s email.' using errcode = '42501';
  end if;
  if c.owed_guest is null then
    raise exception 'Only a claim for a guest takes their email: anybody in the app is told there.' using errcode = '22023';
  end if;
  if c.status in ('closed', 'rejected') then
    raise exception 'This claim is finished.' using errcode = '22023';
  end if;
  if address is not null and (char_length(address) > 254 or address !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$') then
    raise exception 'That is not an email address.' using errcode = '22023';
  end if;
  if address is not distinct from c.payee_email then
    return;
  end if;
  update public.expense_claims set payee_email = address, updated_at = now() where id = p_claim;
  insert into public.expense_claim_events (claim_id, kind, by_id, by_name, note)
  values (p_claim, 'edited', uid, public.expense_person_name(uid),
          case when address is null then 'The guest''s email was taken off.' else 'The guest''s email was given.' end);
end;
$function$;
update public.expense_claim_events set note = 'The guest''s email was given.' where note like 'The guest''s email: %';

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
  -- What the first approval was given on stays as it was (0416): a question from whoever it is with opens it again.
  if not (c.status = 'raised' or (c.status = 'question' and c.held_status = 'raised')) then
    raise exception 'This claim has been approved as it is. Whoever it is with can ask you about it, and then you can change it.' using errcode = '22023';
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

-- 8 -- who may call what --------------------------------------------------------------------------
revoke all on function public.expense_claim_first_people(uuid) from public, anon, authenticated;
revoke all on function public.named_holders(text) from public, anon, authenticated;
revoke all on function public.expense_claim_names(uuid[]) from public, anon, authenticated;
revoke all on function public.expense_claim_may_stand_in(uuid, uuid) from public, anon, authenticated;
revoke all on function public.expense_claim_mail_record(uuid, boolean) from public, anon, authenticated;
revoke all on function public.staff_mail_send() from public, anon, authenticated;
revoke all on function public.staff_mail_for(uuid[]) from public, anon, authenticated;
revoke all on function public.staff_mail_done(uuid, boolean, text) from public, anon, authenticated;
revoke all on function public.expense_claim_reads_bank(uuid, uuid) from public, anon;
grant execute on function public.expense_claim_reads_bank(uuid, uuid) to authenticated;
revoke all on function public.expense_claims_to_approve() from public, anon;
grant execute on function public.expense_claims_to_approve() to authenticated;
revoke all on function public.expense_claim_stages() from public, anon;
grant execute on function public.expense_claim_stages() to authenticated;
revoke all on function public.expense_claim_route(uuid, uuid) from public, anon;
grant execute on function public.expense_claim_route(uuid, uuid) to authenticated;
revoke all on function public.expense_claim_ask_stand_in(uuid, text, uuid) from public, anon;
grant execute on function public.expense_claim_ask_stand_in(uuid, text, uuid) to authenticated;
revoke all on function public.expense_claim_set_stand_in(uuid, uuid) from public, anon;
grant execute on function public.expense_claim_set_stand_in(uuid, uuid) to authenticated;
revoke all on function public.expense_claim_add_file(uuid, text, text, uuid, text) from public, anon;
grant execute on function public.expense_claim_add_file(uuid, text, text, uuid, text) to authenticated;
do $grant$
begin
  if exists (select 1 from pg_roles where rolname = 'service_role') then
    grant execute on function public.staff_mail_for(uuid[]) to service_role;
    grant execute on function public.staff_mail_done(uuid, boolean, text) to service_role;
  end if;
end;
$grant$;

notify pgrst, 'reload schema';
select public.migration_done(416, '0416_the_team_approves_a_claim_first', '46ad0e5c1471f41216c1bedd057964e3b36dd64ebc7e905b6d373498e324abf2');
