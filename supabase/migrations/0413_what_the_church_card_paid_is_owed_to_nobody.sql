/*
 * 0413 -- what the church card paid is owed to nobody
 *
 * The Owner, 22 December 2026: "For expense claim, if church card wasn't
 * used, only then should they be asked for account details to be PAID INTO",
 * and "add church card option as well to WHO IS OWED".
 *
 * Every claim had to say where to pay it, so a receipt for something the
 * church's own card bought could only be sent with somebody's bank details
 * on it, and looked like money owed to them. Now a claim can say
 * church_card: nobody is owed it, there is no account on it, and there is no
 * payment to make.
 *   - Raising: p_church_card. Then no owed_to, no guest, no bank details, and
 *     no journeys (a journey is paid back by the mile).
 *   - Changing: its raiser may turn it into one, or back; back, they are owed.
 *     A guest's claim stays a guest's.
 *   - Steps: checked and approved as any other, then closed. "Pay" is refused.
 *     It is a record of money gone out from its approval, so from then on it
 *     is deleted only by the Owner, as a paid claim is.
 *   - The new claim's notice, the emails and the PDF say the card paid.
 *
 * account_name and account_last4 stay NOT NULL and are '' on such a claim, not
 * null: the app in somebody's hand from before this reads them as text, and a
 * null would stop it reading the whole list.
 *
 * The functions are restated whole from the live ones, with those lines.
 */

-- 1 -- the claim --------------------------------------------------------------------------
alter table public.expense_claims add column if not exists church_card boolean not null default false;
comment on column public.expense_claims.church_card is
  'The church''s own card paid (0413): nobody is owed it, no account is on it, and it is closed once approved.';

alter table public.expense_claims drop constraint if exists expense_claims_account_name_check;
alter table public.expense_claims add constraint expense_claims_account_name_check
  check (case when church_card then account_name = '' else char_length(btrim(account_name)) between 1 and 70 end);
alter table public.expense_claims drop constraint if exists expense_claims_account_last4_check;
alter table public.expense_claims add constraint expense_claims_account_last4_check
  check (case when church_card then account_last4 = '' else account_last4 ~ '^[0-9]{4}$' end);
alter table public.expense_claims drop constraint if exists expense_claims_church_card_owes_nobody;
alter table public.expense_claims add constraint expense_claims_church_card_owes_nobody
  check (not church_card or (owed_to is null and owed_guest is null and sort_code is null and account_number is null and paid_at is null));

-- 2 -- raising and changing one --------------------------------------------------------------
-- One more argument each, so the old ones go: a call without it still works.
drop function if exists public.expense_claim_raise_items(uuid, uuid, uuid, jsonb, text, text, text, boolean, text);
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

drop function if exists public.expense_claim_edit_items(uuid, jsonb, text, text, text, text);
CREATE OR REPLACE FUNCTION public.expense_claim_edit_items(p_claim uuid, p_items jsonb, p_account_name text, p_sort_code text, p_account_number text, p_certification text DEFAULT NULL::text, p_church_card boolean DEFAULT NULL::boolean)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  uid uuid := auth.uid();
  c public.expense_claims%rowtype;
  -- Changed while a question is open on a checked or approved claim: it is no longer what was checked or approved.
  v_back boolean;
  v_sort text := public.expense_digits(p_sort_code);
  v_account text := public.expense_digits(p_account_number);
  -- Whether the church's card paid (0413): not said, it is as it was.
  v_card boolean;
  ids uuid[];
  v_words text := nullif(btrim(coalesce(p_certification, '')), '');
begin
  select * into c from public.expense_claims where id = p_claim for update;
  if not found or c.raised_by is distinct from uid or public.account_is_blocked(uid) then
    raise exception 'That claim is not yours to change.' using errcode = '42501';
  end if;
  if c.status not in ('raised', 'question') then
    raise exception 'This claim is being dealt with; ask the Pastor or the accounts to change it.' using errcode = '22023';
  end if;
  v_card := coalesce(p_church_card, c.church_card);
  if v_card and c.owed_guest is not null then
    raise exception 'This claim is owed to a guest, so it was not paid with the church card.' using errcode = '22023';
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
  v_back := c.status = 'question' and c.held_status in ('checked', 'approved');
  update public.expense_claims set
    held_status = case when v_back then 'raised' else held_status end,
    checked_by = case when v_back then null else checked_by end,
    checked_at = case when v_back then null else checked_at end,
    decided_by = case when v_back then null else decided_by end,
    decided_at = case when v_back then null else decided_at end,
    church_card = v_card,
    -- Nobody is owed what the card paid. Put back to somebody's own money, it is whoever raised it who is owed.
    owed_to = case when v_card then null when c.church_card then c.raised_by else owed_to end,
    owed_to_name = case when v_card then 'Church card' when c.church_card then c.raised_by_name else owed_to_name end,
    account_name = case when v_card then '' else btrim(p_account_name) end,
    sort_code = case when not v_card then v_sort end,
    account_number = case when not v_card then v_account end,
    account_last4 = case when v_card then '' else right(v_account, 4) end,
    -- Confirmed again as changed (0404); a change from the app before that keeps the first.
    certification = coalesce(v_words, certification),
    certified_at = case when v_words is not null then now() else certified_at end,
    certified_by_name = case when v_words is not null then public.expense_person_name(uid) else certified_by_name end,
    updated_at = now()
  where id = p_claim;
  ids := public.expense_claim_put_items(p_claim, p_items, uid);
  if v_card and exists (select 1 from public.expense_claim_items i where i.claim_id = p_claim and i.kind = 'journey') then
    raise exception 'A journey is paid back by the mile, so it cannot go on a church card claim: send it as a claim of its own.' using errcode = '22023';
  end if;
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

revoke all on function public.expense_claim_raise_items(uuid, uuid, uuid, jsonb, text, text, text, boolean, text, boolean) from public, anon;
grant execute on function public.expense_claim_raise_items(uuid, uuid, uuid, jsonb, text, text, text, boolean, text, boolean) to authenticated;
revoke all on function public.expense_claim_edit_items(uuid, jsonb, text, text, text, text, boolean) from public, anon;
grant execute on function public.expense_claim_edit_items(uuid, jsonb, text, text, text, text, boolean) to authenticated;

-- 3 -- its steps, and who may delete it -------------------------------------------------------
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
      perform public.expense_tell_reviewers('claims.handle', uid, p_claim, label || ' from ' || c.raised_by_name
        || case when c.church_card then ' is approved. The church card paid, so there is nothing to pay back.' else ' is approved and ready to pay.' end);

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
      if c.church_card then
        raise exception 'The church card paid for this, so there is nothing to pay back. Close it once it is approved.' using errcode = '22023';
      end if;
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
  values (p_claim, case p_step when 'check' then 'checked' when 'ask' then 'asked' when 'approve' then 'approved'
                               when 'reject' then 'rejected' when 'pay' then 'paid' else 'closed' end,
          uid, me, note);
  return v_next;
end;
$function$;

CREATE OR REPLACE FUNCTION public.expense_claim_may_delete(uid uuid, p_claim uuid)
 RETURNS boolean
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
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
  -- What the church card paid is money already gone out, so it is kept from its approval.
  return c.status not in ('paid', 'closed')
     and not (c.church_card and c.status = 'approved')
     and c.owed_to is distinct from uid
     and public.may(uid, 'claims.decide');
end;
$function$;

-- 4 -- what is said of it ---------------------------------------------------------------------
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
  perform public.expense_tell_reviewers('any', c.raised_by, p_claim,
    'New expense claim ' || c.number || ': ' || public.expense_money(c.amount_pence) || ' from ' || c.raised_by_name
    || case when c.owed_guest is not null then ' for ' || c.owed_to_name || ' (a guest)' else '' end
    || case when c.church_card then ', paid with the church card' else '' end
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
    'for_somebody', not c.church_card and c.owed_to is distinct from c.raised_by,
    'church_card', c.church_card,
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
    'certification', c.certification,
    'certified_by', c.certified_by_name,
    'certified_at', c.certified_at,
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

-- 5 -- put back from Recently deleted ----------------------------------------------------------
CREATE OR REPLACE FUNCTION public.recycle_bin_restore(p_id uuid)
 RETURNS text
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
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
        -- Deleted before the church card was a choice (0413), it says nothing of it: somebody's own money, then.
        c := jsonb_populate_record(null::public.expense_claims, '{"church_card": false}'::jsonb || (b.data->'claim'));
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

notify pgrst, 'reload schema';
select public.migration_done(413, '0413_what_the_church_card_paid_is_owed_to_nobody', 'a5ea40b9b5225eb4ee2fabdbbabe11e4b35939501cb687b6ec3b1fb6c60301e7');
