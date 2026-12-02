-- 0360: a claim tells of its changes, carries a PDF, and its guest confirms.
--
-- The Owner, 2 December 2026:
--   * "Do the people in the email list get the updated status when the one
--     who raised the claim responds, changes something or uploads
--     receipts?" They did not, bar a change that sent an approved claim
--     back. Now whatever its raiser changes after it was sent — a receipt
--     added, the details, the reason for no receipt, the category, the
--     declaration, the guest's email — tells whoever deals with claims,
--     once in ten minutes at most a claim (expense_claims.update_told_at),
--     so a run of changes is one email. The email (0345) carries any new
--     receipt, as every claims email does.
--   * "A fully professional looking PDF": expense_claim_pdf_facts() is what
--     one says, for one reader — the claim, the account as far as that
--     reader may see it, the receipts, the tax declaration as accepted, the
--     guest's own confirmation, and its history — and push-notify draws it
--     (payee.ts / claimPdf.ts): on every claims email, on a guest's emails
--     (their copy, and once paid their payment confirmation), and on
--     Download PDF in the app. A guest's copy shows the last four digits
--     of the account and none of the church's names or notes.
--   * "A confirmation from them as well, so they can check their details
--     and bank details are correct — not a mandatory one." The status page
--     (0358) shows a guest what to check — who, how much, what for, the
--     name on the account, the sort code and the account's last four
--     digits — with the declaration in their own words, and Confirm.
--     expense_claim_payee_confirm() keeps the words they confirmed and when;
--     expense_claim_payee_flag() lets them say something is wrong. Either
--     tells whoever raised it and whoever deals with claims. Nothing waits
--     on it: the raiser's declaration (0355) is still what approval needs.

alter table public.expense_claims
  add column if not exists update_told_at timestamptz,
  add column if not exists payee_confirmed_at timestamptz,
  add column if not exists payee_confirmation text,
  add column if not exists payee_flags integer not null default 0;

-- 1 -- a change its raiser makes, told -------------------------------------------------------------
create or replace function public.expense_claim_tell_change()
returns trigger
language plpgsql
security definer
set search_path = public
as $function$
declare
  c public.expense_claims%rowtype;
  what text;
begin
  if new.kind not in ('edited', 'file_added') or new.by_id is null then
    return null;
  end if;
  select * into c from public.expense_claims where id = new.claim_id;
  -- Its raiser's own change, to a claim already sent, still being dealt with.
  if not found or c.raised_by is distinct from new.by_id or c.announced_at is null
     or c.status in ('paid', 'closed', 'rejected') then
    return null;
  end if;
  -- Once in ten minutes a claim: a run of changes is one email. Not in the ten minutes after it was sent either.
  if coalesce(c.update_told_at, c.announced_at) > now() - interval '10 minutes' then
    return null;
  end if;
  what := case
    when new.kind = 'file_added' then 'a receipt was added (' || coalesce(new.note, 'receipt') || ')'
    when new.note is null then 'its details were changed'
    when new.note like 'Changed after it was %' then null      -- already told: it needs approving again (0351)
    else lower(left(new.note, 1)) || substr(new.note, 2, 140)
  end;
  if what is null then
    return null;
  end if;
  update public.expense_claims set update_told_at = now() where id = c.id;
  perform public.expense_tell_reviewers('any', new.by_id, c.id,
    'Claim ' || c.number || ' (' || public.expense_money(c.amount_pence) || ') from ' || c.raised_by_name
    || ' was updated: ' || rtrim(what, '.') || '.');
  return null;
end;
$function$;
revoke all on function public.expense_claim_tell_change() from public, anon, authenticated;

drop trigger if exists expense_claim_events_tell_change on public.expense_claim_events;
create trigger expense_claim_events_tell_change
  after insert on public.expense_claim_events
  for each row execute function public.expense_claim_tell_change();

-- 2 -- what a claim's PDF says, for one reader ----------------------------------------------------
-- p_mode: 'download' (in the app: as the reader sees it there), 'email' (the church's setting for
-- what an email may show, 0347), 'guest' (the guest's copy: last four digits, no names, no notes).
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
revoke all on function public.expense_claim_pdf_facts(uuid, uuid, text) from public, anon, authenticated;
do $grant$
begin
  if exists (select 1 from pg_roles where rolname = 'service_role') then
    grant execute on function public.expense_claim_pdf_facts(uuid, uuid, text) to service_role;
  end if;
end
$grant$;

-- 3 -- the status page shows what to check -------------------------------------------------------
-- Restated from 0358, with the account (name, sort code, last four), the declaration's need, and the
-- guest's own confirmation.
create or replace function public.expense_claim_status_view(p_token text)
returns jsonb
language sql
stable
security definer
set search_path = public
as $function$
  select jsonb_build_object(
    'number', c.number,
    'payee', c.owed_to_name,
    'raised_by', c.raised_by_name,
    'amount_pence', c.amount_pence,
    'what_for', c.what_for,
    'category', k.name,
    'spent_on', c.spent_on,
    'raised_on', (c.created_at at time zone 'Europe/London')::date,
    'stage', case
      when c.status in ('paid', 'closed') then 'paid'
      when c.status = 'approved' then 'approved'
      when c.status = 'rejected' then 'not_approved'
      when c.status = 'question' then 'question'
      else 'waiting' end,
    'paid_on', (c.paid_at at time zone 'Europe/London')::date,
    'account_last4', case when c.status in ('paid', 'closed') then c.account_last4 end,
    'check', case when c.bank_wiped_at is null then jsonb_build_object(
      'account_name', c.account_name, 'sort_code', c.sort_code, 'account_last4', c.account_last4) end,
    'confirmed_at', c.payee_confirmed_at,
    'may_confirm', c.status not in ('rejected', 'closed') and c.payee_confirmed_at is null)
  from public.expense_claims c
  left join public.expense_claim_categories k on k.id = c.category_id
  where p_token ~ '^[0-9a-f]{32}$'
    and c.status_token = p_token
    and c.owed_guest is not null
    and c.announced_at is not null
$function$;

-- 4 -- the guest confirms, or says something is wrong ----------------------------------------------
create or replace function public.expense_claim_payee_confirm(p_token text, p_words text)
returns boolean
language plpgsql
security definer
set search_path = public
as $function$
declare
  c public.expense_claims%rowtype;
  words text := btrim(coalesce(p_words, ''));
begin
  select * into c from public.expense_claims
   where p_token ~ '^[0-9a-f]{32}$' and status_token = p_token and owed_guest is not null and announced_at is not null
   for update;
  if not found then
    raise exception 'This link doesn’t lead to an expense claim.' using errcode = '22023';
  end if;
  if c.payee_confirmed_at is not null then
    return false;
  end if;
  if c.status in ('rejected', 'closed') then
    raise exception 'This claim is finished.' using errcode = '22023';
  end if;
  if char_length(words) < 40 or char_length(words) > 3000 then
    raise exception 'That is not the confirmation.' using errcode = '22023';
  end if;
  update public.expense_claims set payee_confirmed_at = now(), payee_confirmation = words, updated_at = now() where id = c.id;
  insert into public.expense_claim_events (claim_id, kind, by_id, by_name, note)
  values (c.id, 'edited', null, c.owed_to_name, 'Confirmed their details and the declaration, from their link.');
  perform public.expense_tell(c.raised_by, null, c.id,
    c.owed_to_name || ' confirmed their details for claim ' || c.number || ' (' || public.expense_money(c.amount_pence) || ').');
  perform public.expense_tell_reviewers('any', null, c.id,
    c.owed_to_name || ' confirmed their details for claim ' || c.number || ' (' || public.expense_money(c.amount_pence) || ').');
  return true;
end;
$function$;

create or replace function public.expense_claim_payee_flag(p_token text, p_note text)
returns void
language plpgsql
security definer
set search_path = public
as $function$
declare
  c public.expense_claims%rowtype;
  note text := btrim(coalesce(p_note, ''));
  said text;
begin
  select * into c from public.expense_claims
   where p_token ~ '^[0-9a-f]{32}$' and status_token = p_token and owed_guest is not null and announced_at is not null
   for update;
  if not found then
    raise exception 'This link doesn’t lead to an expense claim.' using errcode = '22023';
  end if;
  if note = '' or char_length(note) > 500 then
    raise exception 'Say what is not right, in 500 characters or fewer.' using errcode = '22023';
  end if;
  if c.payee_flags >= 5 then
    raise exception 'That has been said already: whoever raised it will be in touch.' using errcode = '22023';
  end if;
  update public.expense_claims set payee_flags = payee_flags + 1, updated_at = now() where id = c.id;
  insert into public.expense_claim_events (claim_id, kind, by_id, by_name, note)
  values (c.id, 'edited', null, c.owed_to_name, 'Said something is not right: ' || note);
  said := c.owed_to_name || ' says something is not right with claim ' || c.number || ': ' || left(note, 120);
  perform public.expense_tell(c.raised_by, null, c.id, said);
  perform public.expense_tell_reviewers('any', null, c.id, said);
end;
$function$;

-- 5 -- a guest's email carries their claim, for its PDF --------------------------------------------
-- Restated from 0358 with the claim's id: push-notify draws the guest's copy (and, once paid, their
-- payment confirmation) from expense_claim_pdf_facts(claim, null, 'guest').
drop function if exists public.expense_claim_payee_news_for(uuid[]);
create function public.expense_claim_payee_news_for(p_ids uuid[])
returns table (id uuid, claim_id uuid, kind text, email text, facts jsonb)
language sql
stable
security definer
set search_path = public
as $function$
  select n.id, n.claim_id, n.kind, n.email, n.facts
  from public.expense_claim_payee_news n
  where n.id = any (p_ids) and n.sent_at is null and n.failed is null
  order by n.created_at
$function$;
revoke all on function public.expense_claim_payee_news_for(uuid[]) from public, anon, authenticated;
do $grant$
begin
  if exists (select 1 from pg_roles where rolname = 'service_role') then
    grant execute on function public.expense_claim_payee_news_for(uuid[]) to service_role;
  end if;
end
$grant$;

revoke all on function public.expense_claim_payee_confirm(text, text) from public;
grant execute on function public.expense_claim_payee_confirm(text, text) to anon, authenticated;
revoke all on function public.expense_claim_payee_flag(text, text) from public;
grant execute on function public.expense_claim_payee_flag(text, text) to anon, authenticated;

notify pgrst, 'reload schema';
select public.migration_done(360, '0360_claims_tell_of_changes_carry_a_pdf_and_the_guest_confirms', '170859451fbe836262193f0a7d716a5577fbece38ce57faa8cae660e1d6f732e');
