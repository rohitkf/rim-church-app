/*
 * Expense claims: four holes closed (the Owner, 2 December 2026: "fix the
 * bugs and the needful").
 *
 *   1. A claim changed after it was approved stayed approved. A question
 *      asked on an approved claim let its raiser change the amount and the
 *      bank details, and their answer put it straight back to approved at
 *      the new figures. Now a change while a question is open on a checked
 *      or approved claim sends it back to waiting: the check and the
 *      approval are undone, the history says why, and whoever deals with
 *      claims is told it needs approving again.
 *   2. Whoever approved a claim could also mark it paid. Now somebody else
 *      pays it, so two people see every payment (the Owner aside, who
 *      always passes, as everywhere else).
 *   3. A claim could be approved with no receipt and nothing said about
 *      why. It now needs a receipt or a reason (`no_receipt_reason`, set by
 *      its raiser through expense_claim_no_receipt()) before it can be
 *      approved.
 *   4. A paid or closed claim could be deleted, history and all, by
 *      whoever decides. That is the church's record of money paid out and
 *      is kept: only the Owner can remove one now. Until it is paid,
 *      nothing changes.
 *
 * Each function is restated whole from 0343 / 0348 with only these
 * changes. Compatible with the app already live: it reads no new column
 * and calls nothing new; the new column is null until the new app sets it.
 */

-- 1 -- the reason there is no receipt -------------------------------------------------------
alter table public.expense_claims
  add column if not exists no_receipt_reason text
    check (no_receipt_reason is null or char_length(btrim(no_receipt_reason)) between 1 and 500);
comment on column public.expense_claims.no_receipt_reason is
  'Why there is no receipt, in the raiser''s words (0351). A claim with no receipt needs this before it is approved.';

create or replace function public.expense_claim_no_receipt(p_claim uuid, p_reason text)
returns void
language plpgsql
security definer
set search_path = public
as $function$
declare
  uid uuid := auth.uid();
  c public.expense_claims%rowtype;
  v_reason text := nullif(btrim(coalesce(p_reason, '')), '');
begin
  select * into c from public.expense_claims where id = p_claim for update;
  if not found or c.raised_by is distinct from uid or public.account_is_blocked(uid) then
    raise exception 'That claim is not yours to change.' using errcode = '42501';
  end if;
  if c.status not in ('raised', 'checked', 'question') then
    raise exception 'This claim has been decided; ask the Pastor or the accounts to change it.' using errcode = '22023';
  end if;
  if v_reason is not null and char_length(v_reason) > 500 then
    raise exception 'Say why in under 500 characters.' using errcode = '22023';
  end if;
  if v_reason is not distinct from c.no_receipt_reason then
    return;
  end if;
  update public.expense_claims set no_receipt_reason = v_reason, updated_at = now() where id = p_claim;
  insert into public.expense_claim_events (claim_id, kind, by_id, by_name, note)
  values (p_claim, 'edited', uid, public.expense_person_name(uid),
          coalesce('No receipt: ' || v_reason, 'The reason for no receipt was taken off.'));
end;
$function$;

revoke all on function public.expense_claim_no_receipt(uuid, text) from public, anon;
grant execute on function public.expense_claim_no_receipt(uuid, text) to authenticated;

-- 2 -- a change after a check or an approval sends it back ----------------------------------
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
  -- Changed while a question is open on a checked or approved claim: it is no longer what was checked or approved.
  v_back boolean;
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
  v_back := c.status = 'question' and c.held_status in ('checked', 'approved');
  update public.expense_claims set
    held_status = case when v_back then 'raised' else held_status end,
    checked_by = case when v_back then null else checked_by end,
    checked_at = case when v_back then null else checked_at end,
    decided_by = case when v_back then null else decided_by end,
    decided_at = case when v_back then null else decided_at end,
    amount_pence = p_amount_pence,
    spent_on = p_spent_on,
    what_for = btrim(p_what_for),
    account_name = btrim(p_account_name),
    sort_code = v_sort,
    account_number = v_account,
    account_last4 = right(v_account, 4),
    updated_at = now()
  where id = p_claim;
  insert into public.expense_claim_events (claim_id, kind, by_id, by_name, note)
  values (p_claim, 'edited', uid, public.expense_person_name(uid),
          case when v_back then 'Changed after it was ' || c.held_status || ', so it waits to be approved again.' end);
  if v_back then
    perform public.expense_tell_reviewers('any', uid, p_claim,
      'Claim ' || c.number || ' was changed by ' || c.raised_by_name || ' after it was ' || c.held_status
      || ': it needs approving again once the question is answered.');
  end if;
end;
$function$;

-- 3 -- a receipt or a reason before approving; whoever approved does not pay -------------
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
      if c.no_receipt_reason is null and not exists (select 1 from public.expense_claim_files f where f.claim_id = p_claim) then
        raise exception 'This claim has no receipt and no reason for it: ask % for one before approving.', c.raised_by_name using errcode = '22023';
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

-- 4 -- a paid or closed claim is kept ------------------------------------------------------
create or replace function public.expense_claim_may_delete(uid uuid, p_claim uuid)
returns boolean
language plpgsql
stable
security definer
set search_path = public
as $function$
declare
  c public.expense_claims%rowtype;
begin
  if uid is null then return false; end if;
  select * into c from public.expense_claims where id = p_claim;
  if not found then return false; end if;
  if exists (select 1 from public.app_owner o where o.user_id = uid) then return true; end if;
  if public.account_is_blocked(uid) then return false; end if;
  -- Your own, until it is approved.
  if c.raised_by = uid then
    return c.status in ('raised', 'checked', 'question');
  end if;
  -- Anybody else's, for whoever decides, until it is paid; never one you are owed.
  -- A paid or closed claim is the church's record of money paid out, and is kept.
  return c.status not in ('paid', 'closed')
     and c.owed_to is distinct from uid
     and public.may(uid, 'claims.decide');
end;
$function$;

notify pgrst, 'reload schema';
select public.migration_done(351, '0351_a_claim_stays_as_it_was_approved', 'c32d5d7bcdbd329653935ee76614b697c9a18175ddbd564d2735821ff004410f');
