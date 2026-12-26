-- Self sponsored: bought for the church with somebody's own money, and not wanted back.
--
-- The Owner, 26 December 2026: "for the options to choose in expense claim(and in purchase request one if possible), we
-- can have options like SELF SPONSORED as well just like we added CHURCH CARD".
--
-- On a claim it goes the way of the church card (0413): nobody is owed it, no account is asked for, and it is approved, then
-- closed. So `church_card` is true on it as well, and means what everything that reads it uses it for: there is nothing to
-- pay back. `self_sponsored` says which of the two, for the wording and for the sums: it is not the church's spending.
-- On a purchase request it changes no step. It says who is paying, and once bought there is nothing to claim back.

alter table public.expense_claims add column if not exists self_sponsored boolean not null default false;
alter table public.expense_claims drop constraint if exists expense_claims_self_sponsored_owes_nobody;
alter table public.expense_claims add constraint expense_claims_self_sponsored_owes_nobody check (church_card or not self_sponsored);
comment on column public.expense_claims.church_card is 'Nothing to pay back: the church card paid, or it is self sponsored (0434).';
comment on column public.expense_claims.self_sponsored is 'Whoever paid does not want it back. Always with church_card (0434).';
alter table public.purchase_requests add column if not exists self_sponsored boolean not null default false;
comment on column public.purchase_requests.self_sponsored is 'Whoever asked for it is paying for it, and does not want it back (0434).';

-- 1 -- expense claims -------------------------------------------------------------------------------
drop function if exists public.expense_claim_raise_items(uuid, uuid, uuid, jsonb, text, text, text, boolean, text, boolean, uuid);
CREATE OR REPLACE FUNCTION public.expense_claim_raise_items(p_department uuid, p_owed_to uuid, p_owed_guest uuid, p_items jsonb, p_account_name text, p_sort_code text, p_account_number text, p_hold boolean DEFAULT false, p_certification text DEFAULT NULL::text, p_church_card boolean DEFAULT false, p_purchase uuid DEFAULT NULL::uuid, p_self_sponsored boolean DEFAULT false)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  uid uuid := auth.uid();
  -- Who the money goes to: an account (yourself unless said), or nobody's account when it is a guest's.
  -- or nobody at all, when the church's own card paid (0413).
  v_card boolean := coalesce(p_church_card, false) or coalesce(p_self_sponsored, false);
  -- Or when whoever paid does not want it back (0434): the same claim, with its own name.
  v_self boolean := coalesce(p_self_sponsored, false);
  owed uuid := case when p_owed_guest is null and not (coalesce(p_church_card, false) or coalesce(p_self_sponsored, false)) then coalesce(p_owed_to, auth.uid()) end;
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
  -- For something a purchase request asked for (0427): the claim is the request's team's, whoever bought it.
  if p_purchase is not null then
    if not public.purchase_claimable(uid, p_purchase) then
      raise exception 'Only whoever bought it, asked for it or is responsible for it can claim it back, once it is bought.' using errcode = '42501';
    end if;
    p_department := (select r.department_id from public.purchase_requests r where r.id = p_purchase);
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
    if p_purchase is null and not public.expense_on_team(uid, p_department) and not public.expense_claims_sees_all(uid) then
      raise exception 'You can only claim for a team you are on.' using errcode = '42501';
    end if;
  end if;
  if v_card then
    if p_owed_to is not null or p_owed_guest is not null then
      raise exception '%, so nobody is owed it.', case when v_self then 'It is self sponsored' else 'The church card paid' end using errcode = '22023';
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
    amount_pence, spent_on, what_for, account_name, sort_code, account_number, account_last4, church_card, self_sponsored, purchase_id, announced_at
  ) values (
    uid, public.expense_person_name(uid), owed, p_owed_guest, case when v_self then 'Self sponsored' when v_card then 'Church card' else coalesce(guest_name, public.expense_person_name(owed)) end, p_department, team,
    1, public.church_today(), 'Items', case when v_card then '' else btrim(p_account_name) end, case when not v_card then v_sort end,
    case when not v_card then v_account end, case when v_card then '' else right(v_account, 4) end, v_card, v_self, p_purchase, null
  )
  returning id into claim;
  ids := public.expense_claim_put_items(claim, p_items, uid);
  if v_card and exists (select 1 from public.expense_claim_items i where i.claim_id = claim and i.kind = 'journey') then
    raise exception 'A journey is paid back by the mile, so it cannot go on a % claim: send it as a claim of its own.', case when v_self then 'self sponsored' else 'church card' end using errcode = '22023';
  end if;
  -- Its raiser's word that it is true (0404), as they ticked it.
  if v_words is not null then
    update public.expense_claims
       set certification = v_words, certified_at = now(), certified_by_name = public.expense_person_name(uid)
     where id = claim;
  end if;

  insert into public.expense_claim_events (claim_id, kind, by_id, by_name)
  values (claim, 'raised', uid, public.expense_person_name(uid));
  if p_purchase is not null then
    insert into public.purchase_request_events (request_id, kind, by_id, by_name, note)
    select p_purchase, 'claimed', uid, public.expense_person_name(uid), 'Expense claim ' || c.number || ', ' || public.expense_money(c.amount_pence)
    from public.expense_claims c where c.id = claim;
  end if;

  -- Told now, or — when receipts are still to come — once they are on it (expense_claim_announce).
  if not coalesce(p_hold, false) then
    perform public.expense_claim_tell_new(claim);
  end if;
  return jsonb_build_object('claim', claim, 'items', to_jsonb(ids));
end;
$function$;
revoke all on function public.expense_claim_raise_items(uuid, uuid, uuid, jsonb, text, text, text, boolean, text, boolean, uuid, boolean) from public, anon;
grant execute on function public.expense_claim_raise_items(uuid, uuid, uuid, jsonb, text, text, text, boolean, text, boolean, uuid, boolean) to authenticated;

drop function if exists public.expense_claim_edit_items(uuid, jsonb, text, text, text, text, boolean);
CREATE OR REPLACE FUNCTION public.expense_claim_edit_items(p_claim uuid, p_items jsonb, p_account_name text, p_sort_code text, p_account_number text, p_certification text DEFAULT NULL::text, p_church_card boolean DEFAULT NULL::boolean, p_self_sponsored boolean DEFAULT NULL::boolean)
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
  -- And whether it is self sponsored (0434), in the same way.
  v_self boolean;
  ids uuid[];
  v_words text := nullif(btrim(coalesce(p_certification, '')), '');
  -- What its items said before, and what the change comes to, for its history (0420).
  v_was text;
  v_now text;
  v_changed text;
  -- Which category's approvers it was with (0421).
  v_cat uuid := public.expense_claim_category_now(p_claim);
begin
  select * into c from public.expense_claims where id = p_claim for update;
  if not found or c.raised_by is distinct from uid or public.account_is_blocked(uid) then
    raise exception 'That claim is not yours to change.' using errcode = '42501';
  end if;
  if c.status not in ('raised', 'question') then
    raise exception 'This claim is being dealt with; ask the Pastor or the accounts to change it.' using errcode = '22023';
  end if;
  v_card := coalesce(p_church_card, c.church_card) or coalesce(p_self_sponsored, false);
  v_self := v_card and coalesce(p_self_sponsored, c.self_sponsored);
  if v_card and c.owed_guest is not null then
    raise exception 'This claim is owed to a guest, so it was not %.', case when v_self then 'self sponsored' else 'paid with the church card' end using errcode = '22023';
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
  v_was := public.expense_claim_items_said(p_claim);
  v_back := c.status = 'question' and c.held_status in ('checked', 'approved');
  update public.expense_claims set
    held_status = case when v_back then 'raised' else held_status end,
    checked_by = case when v_back then null else checked_by end,
    checked_at = case when v_back then null else checked_at end,
    decided_by = case when v_back then null else decided_by end,
    decided_at = case when v_back then null else decided_at end,
    church_card = v_card,
    self_sponsored = v_self,
    -- Nobody is owed what the card paid. Put back to somebody's own money, it is whoever raised it who is owed.
    owed_to = case when v_card then null when c.church_card then c.raised_by else owed_to end,
    owed_to_name = case when v_self then 'Self sponsored' when v_card then 'Church card' when c.church_card then c.raised_by_name else owed_to_name end,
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
    raise exception 'A journey is paid back by the mile, so it cannot go on a % claim: send it as a claim of its own.', case when v_self then 'self sponsored' else 'church card' end using errcode = '22023';
  end if;
  v_now := public.expense_claim_items_said(p_claim);
  -- What was approved for its categories is not what it says now: they are asked again (0421).
  if v_back or v_was is distinct from v_now then
    update public.expense_claims set category_ok = '{}' where id = p_claim;
  end if;
  -- Never the account itself: only that it was changed.
  v_changed := concat_ws(' ',
    (select 'Amount: ' || public.expense_money(c.amount_pence) || ', now ' || public.expense_money(n.amount_pence) || '.'
     from public.expense_claims n where n.id = p_claim and n.amount_pence is distinct from c.amount_pence),
    case when v_was is distinct from v_now then 'Items: ' || left(v_was, 350) || '. Now: ' || left(v_now, 350) || '.' end,
    case when v_self and not c.self_sponsored then 'Now self sponsored.' when v_card and not v_self and (not c.church_card or c.self_sponsored) then 'Now paid with the church card.'
         when c.self_sponsored and not v_card then 'No longer self sponsored.' when c.church_card and not v_card then 'No longer paid with the church card.' end,
    case when not v_card and not c.church_card and (btrim(p_account_name), v_sort, v_account) is distinct from (c.account_name, c.sort_code, c.account_number)
         then 'Where to pay it was changed.' end);
  insert into public.expense_claim_events (claim_id, kind, by_id, by_name, note)
  values (p_claim, 'edited', uid, public.expense_person_name(uid),
          nullif(concat_ws(' ', case when v_back then 'Changed after it was ' || c.held_status || ', so it waits to be approved again.' end, nullif(v_changed, '')), ''));
  perform public.expense_claim_stage_moved(p_claim, v_cat, uid, not v_back);
  if v_back then
    perform public.expense_tell_reviewers('any', uid, p_claim,
      'Claim ' || c.number || ' was changed by ' || c.raised_by_name || ' after it was ' || c.held_status
      || ': it needs approving again once the question is answered.');
  end if;
  return jsonb_build_object('items', to_jsonb(ids));
end;
$function$;
revoke all on function public.expense_claim_edit_items(uuid, jsonb, text, text, text, text, boolean, boolean) from public, anon;
grant execute on function public.expense_claim_edit_items(uuid, jsonb, text, text, text, text, boolean, boolean) to authenticated;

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
  -- The category whose approvers it is with, if it is (0421).
  v_cat uuid;
  v_cat_name text;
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
      -- With a category's approvers first (0421): one approval sends it on to the next, and whoever is asked for both gives both at once.
      v_cat := public.expense_claim_category_now(p_claim);
      if v_cat is not null then
        while v_cat is not null loop
          update public.expense_claims
             set category_ok = category_ok || v_cat, stand_in_status = null, stand_in = null, stand_in_set_by = null,
                 stand_in_reason = null, stand_in_suggested = null, updated_at = now()
           where id = p_claim;
          v_cat_name := (select k.name from public.expense_claim_categories k where k.id = v_cat);
          insert into public.expense_claim_events (claim_id, kind, by_id, by_name, note)
          values (p_claim, 'category_approved', uid, me, concat_ws(': ', v_cat_name, note));
          v_cat := public.expense_claim_category_now(p_claim);
          exit when uid not in (select f from public.expense_claim_first_people(p_claim) f);
        end loop;
        if exists (select 1 from public.expense_claim_first_people(p_claim))
           and (v_cat is not null or uid not in (select f from public.expense_claim_first_people(p_claim) f)) then
          perform public.expense_tell(c.raised_by, uid, p_claim, label || ' was approved for ' || v_cat_name || ' by ' || me || '. It is now with '
            || public.expense_claim_names(array(select f from public.expense_claim_first_people(p_claim) f)) || '.');
          perform public.expense_tell_reviewers('any', uid, p_claim, label || ' from ' || c.raised_by_name || ' was approved for ' || v_cat_name || ' by ' || me || ' and is now for you to approve.');
          return 'raised';
        end if;
        -- No Team Head to ask after them: theirs is the first approval, so somebody else gives the final one.
        if not exists (select 1 from public.expense_claim_first_people(p_claim)) then
          update public.expense_claims set status = 'checked', checked_by = uid, checked_at = now(), updated_at = now() where id = p_claim;
          perform public.expense_tell(c.raised_by, uid, p_claim, label || ' was approved for ' || v_cat_name || ' by ' || me || '. It is now with the final approvers.');
          perform public.expense_tell_reviewers('claims.decide', uid, p_claim, label || ' from ' || c.raised_by_name || ' was approved for ' || v_cat_name || ' by ' || me || ' and needs your final approval.');
          return 'checked';
        end if;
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
        || case when c.self_sponsored then ' is approved. It is self sponsored, so there is nothing to pay back.' when c.church_card then ' is approved. The church card paid, so there is nothing to pay back.' else ' is approved and ready to pay.' end);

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
        raise exception '%, so there is nothing to pay back. Close it once it is approved.', case when c.self_sponsored then 'This is self sponsored' else 'The church card paid for this' end using errcode = '22023';
      end if;
      if c.status <> 'approved' then
        raise exception 'A claim is paid once it is approved.' using errcode = '22023';
      end if;
      -- Whoever approved it may be who pays it (0433).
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
    || case when c.self_sponsored then ', self sponsored' when c.church_card then ', paid with the church card' else '' end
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

create or replace function public.expense_claim_card_closed()
returns trigger
language plpgsql
security definer
set search_path = public
as $function$
begin
  perform public.expense_tell(new.raised_by, new.closed_by, new.id,
    'Claim ' || new.number || ' (' || public.expense_money(new.amount_pence) || ') is closed. ' || case when new.self_sponsored then 'It is self sponsored, so nothing is paid back.' else 'The church card paid for it.' end);
  perform public.expense_claim_mail_record(new.id, false);
  return null;
end;
$function$;

CREATE OR REPLACE FUNCTION public.expense_claim_mail_record(p_claim uuid, p_proof boolean)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  c public.expense_claims%rowtype;
  v_subject text;
  v_headline text;
  v_account text;
  v_files jsonb;
  v_team boolean;
  v_sent uuid[];
begin
  select * into c from public.expense_claims where id = p_claim;
  if not found then return; end if;
  v_subject := case when p_proof then 'Proof of payment for expense claim ' when c.church_card then 'Closed: expense claim ' else 'Paid: expense claim ' end
    || c.number || ', ' || public.expense_money(c.amount_pence) || ' from ' || c.raised_by_name;
  v_headline := case when p_proof then 'Proof of payment was added to expense claim ' || c.number || '.'
                     when c.church_card then 'Expense claim ' || c.number || ' is closed. ' || case when c.self_sponsored then 'It is self sponsored, so nothing is paid back.' else 'The church card paid for it.' end
                     else 'Expense claim ' || c.number || ' has been paid.' end;
  v_account := case when c.church_card or (select s.expense_claim_email_bank from public.app_settings s limit 1) = 'none' then ''
                    else ', account ending ' || c.account_last4 end;
  -- A claim from before the team approved first (0416) was never shown to its Heads, and is not now.
  v_team := not p_proof and exists (select 1 from public.expense_claim_events e where e.claim_id = p_claim and e.kind in ('first_approved', 'category_approved'));
  select coalesce(jsonb_agg(jsonb_build_object('bucket', 'expense-receipts', 'path', f.path, 'name', f.file_name, 'bytes', f.bytes) order by f.created_at), '[]'::jsonb)
    into v_files
  from public.expense_claim_files f where f.claim_id = p_claim and f.kind = 'payment_proof';

  with people as (
    select x.id, min(x.part) as part
    from (
      select h as id, 1 as part from public.named_holders('claims.decide') h
      union all select c.raised_by, 2
      union all select f, 3 from public.expense_claim_first_people(p_claim) f where v_team
      union all select c.checked_by, 3 where v_team
      -- Whoever gave the final approval, on the list or not (0428).
      union all select c.decided_by, 3 where not p_proof
      -- Whoever approved it for its categories (0421), and whoever else was asked to.
      union all select e.by_id, 3 from public.expense_claim_events e where v_team and e.claim_id = p_claim and e.kind = 'category_approved'
      union all select p, 3 from unnest(c.category_ok) k cross join lateral public.expense_category_people(k) p where v_team
    ) x
    where x.id is not null and not public.account_is_blocked(x.id)
    group by x.id
  ),
  put as (
    insert into public.staff_mail (kind, to_user, email, claim_id, facts, files)
    select 'claim_paid', p.id, a.email, p_claim,
      jsonb_build_object(
        'subject', v_subject, 'headline', v_headline,
        'lines', (
          select jsonb_agg(jsonb_build_array(k, v) order by n)
          from (values
            (10, 'Claim', c.number::text),
            (20, 'Amount', public.expense_money(c.amount_pence)),
            (30, 'Raised by', c.raised_by_name),
            (40, case when c.church_card then 'Paid with' else 'Paid to' end,
                case when c.self_sponsored then 'Self sponsored by ' || c.raised_by_name when c.church_card then 'The church card' else c.owed_to_name || case when p.part < 3 then v_account else '' end end),
            (50, 'Team', coalesce(c.team_name, 'None')),
            (60, 'What for', c.what_for),
            (61, 'Approved for', (select string_agg(distinct e.note || ', by ' || e.by_name, '; ') from public.expense_claim_events e
                                where v_team and e.claim_id = p_claim and e.kind = 'category_approved')),
            (70, 'First approval', coalesce(public.expense_person_name(c.checked_by), 'Not needed: no Team Head for this claim')),
            (80, 'Final approval', coalesce(public.expense_person_name(c.decided_by), 'Unknown')),
            (90, case when c.church_card then 'Closed by' else 'Marked paid by' end,
                coalesce(public.expense_person_name(case when c.church_card then c.closed_by else c.paid_by end), 'Unknown'))
          ) l(n, k, v) where v is not null),
        'button', 'Open the claim',
        'path', '/expenses?claim=' || p_claim,
        'why', case p.part when 1 then 'You are sent this because you are on the final approvers'' list for expense claims.'
                           when 2 then 'You are sent this because you raised this claim.'
                           else 'You are sent this because this claim came to you or your team to approve.' end),
      case when p.part < 3 then v_files else '[]'::jsonb end
    from people p
    cross join lateral (
      -- To the addresses they listed on the page (0345), else the one on their account.
      select t.email from public.expense_claim_email_to t where t.user_id = p.id
      union
      select q.email from public.profiles q
      where q.id = p.id and nullif(btrim(q.email), '') is not null
        and not exists (select 1 from public.expense_claim_email_to t where t.user_id = p.id)) a
    returning to_user
  )
  select array_agg(to_user) into v_sent from put;
  if v_sent is not null then
    -- A moment on: the step that sends this writes its own line just after.
    insert into public.expense_claim_events (claim_id, kind, note, at)
    values (p_claim, 'emailed', left(public.names_listed(v_sent), 1000), clock_timestamp() + interval '20 milliseconds');
  end if;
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
      'church_card', c.church_card, 'self_sponsored', c.self_sponsored,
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
  left join public.expense_claims c on c.id = n.reference_id
  cross join lateral (
    -- To the addresses they listed on the page (0345), which get everything.
    select l.email from public.expense_claim_email_to l where l.user_id = n.user_id
    union
    -- Else, when the claim is with them now, to the one on their account (0429). A change to a claim they have been
    -- told of already is the bell's alone, as on a purchase request.
    select p.email from public.profiles p
    where p.id = n.user_id and nullif(btrim(p.email), '') is not null
      and not exists (select 1 from public.expense_claim_email_to l where l.user_id = n.user_id)
      and not (c.update_told_at is not distinct from n.created_at and n.body like 'Claim % was updated: %')
      and (n.user_id in (select w from public.expense_claim_with(c.id) w)
           -- Or it is the answer to a claim they raised, approved or not (0430): told in the moment it was decided.
           or (n.user_id = c.raised_by and c.decided_at = n.created_at))) t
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
    'church_card', c.church_card, 'self_sponsored', c.self_sponsored,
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
               -- Said as the team's approval, which its note names the category of: the PDF knows the one word for both (0421).
               'at', e.at, 'kind', case when e.kind = 'category_approved' then 'first_approved' else e.kind end,
               'by', case when guest then null else e.by_name end,
               'note', case when guest then null else e.note end) order by e.at)
      from public.expense_claim_events e
      where e.claim_id = c.id
        -- Who was emailed is the app's own note, not the claim's record (0420).
        and e.kind not in ('emailed', 'email_failed')
        and (not guest or e.kind in ('raised', 'approved', 'paid', 'rejected'))
    ), '[]'::jsonb)
  );
end;
$function$;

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
        -- Deleted before the church card (0413) or self sponsored (0434) was a choice, it says nothing of it: somebody's own money, then.
        c := jsonb_populate_record(null::public.expense_claims, '{"church_card": false, "self_sponsored": false}'::jsonb || (b.data->'claim'));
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

-- 2 -- purchase requests ----------------------------------------------------------------------------
create or replace function public.guard_purchase_request()
returns trigger
language plpgsql
set search_path = public
as $function$
declare
  by_hand boolean := current_user in ('authenticated', 'anon');
  -- What may be corrected; everything else on the row is the flow's.
  details text[] := array['item_name', 'quantity', 'estimated_cost', 'product_url', 'reason', 'unit', 'kind', 'brand', 'model', 'serial_number',
                          'location', 'category', 'category_id', 'reorder_level', 'specs', 'supplier', 'insurance', 'responsible_id',
                          'responsible_name', 'self_sponsored', 'updated_at'];
begin
  if tg_op = 'INSERT' then
    if by_hand then
      new.step := null; new.number := null; new.submitted_by := null; new.submitted_at := null;
      new.head_by := null; new.head_at := null; new.head_total := null; new.head_url := null; new.head_note := null;
      new.second_by := null; new.second_at := null; new.second_note := null;
      new.bought_by := null; new.bought_at := null; new.paid_total := null; new.bought_note := null;
    end if;
    new.responsible_name := public.expense_person_name(new.responsible_id);
    return new;
  end if;

  new.updated_at := now();
  -- Who asked, and when, are not the sort of thing an edit changes.
  new.department_id := old.department_id;
  new.created_at := old.created_at;
  -- An account that goes takes its name off (the foreign key's own update), never puts another on.
  if new.requested_by is not null then new.requested_by := old.requested_by; end if;
  if new.responsible_id is distinct from old.responsible_id and new.responsible_id is not null then
    new.responsible_name := public.expense_person_name(new.responsible_id);
  else
    new.responsible_name := old.responsible_name;
  end if;
  if not by_hand then return new; end if;
  -- An app from before this offers Approve, Decline and Bought on any row: it is told, rather than nothing happening.
  if old.step is not null and new.status is distinct from old.status then
    raise exception 'This has been sent as a purchase request, and is approved in steps now. Reload the app to see them.' using errcode = '22023';
  end if;
  -- Corrected while the Head has it, it still says everything it had to say to be sent.
  if old.step = 'head' and (nullif(btrim(new.item_name), '') is null or nullif(btrim(new.specs), '') is null or nullif(btrim(new.reason), '') is null
     or nullif(btrim(new.location), '') is null or nullif(btrim(new.insurance), '') is null or new.responsible_id is null
     or (nullif(btrim(new.product_url), '') is null and nullif(btrim(new.supplier), '') is null)
     or coalesce(new.estimated_cost, 0) <= 0 or new.estimated_cost * new.quantity > 1000000) then
    raise exception 'It has to keep what it needed to be sent: what, why, where, who is responsible, the price and where to buy it.' using errcode = '22023';
  end if;

  if old.step is null and new.status is distinct from old.status then
    if not public.may(auth.uid(), 'inv.purchase_decide', old.department_id) then
      raise exception 'Deciding this team''s purchase requests is not yours to do';
    end if;
    if new.status in ('approved', 'purchased') then
      raise exception 'A wish is turned into a purchase request first, so its price is checked and two people approve it. Reload the app to see how.' using errcode = '22023';
    end if;
    -- The decision is stamped here rather than trusted to the form.
    new.decided_by := auth.uid();
    new.decided_at := now();
  else
    new.status := old.status;
    new.decided_by := old.decided_by;
    new.decided_at := old.decided_at;
  end if;

  if (to_jsonb(new) - details - array['status', 'decided_by', 'decided_at', 'decision_note', 'inventory_item_id'])
     is distinct from (to_jsonb(old) - details - array['status', 'decided_by', 'decided_at', 'decision_note', 'inventory_item_id']) then
    raise exception 'That part of a purchase request is not changed by hand.' using errcode = '42501';
  end if;
  if old.step is not null and new.decision_note is distinct from old.decision_note then
    raise exception 'That part of a purchase request is not changed by hand.' using errcode = '42501';
  end if;
  if new.inventory_item_id is distinct from old.inventory_item_id and old.step is distinct from 'bought' then
    raise exception 'It goes in the inventory once it is bought.' using errcode = '22023';
  end if;
  if old.step in ('second', 'buying', 'bought')
     and (to_jsonb(new) - array['updated_at', 'inventory_item_id']) is distinct from (to_jsonb(old) - array['updated_at', 'inventory_item_id']) then
    raise exception 'It has been approved as it is. Ask for it to be sent back to change it.' using errcode = '22023';
  end if;
  return new;
end;
$function$;

create or replace function public.purchase_send(p_request uuid, p_details jsonb)
returns void
language plpgsql
security definer
set search_path = public
as $function$
declare
  uid uuid := auth.uid();
  r public.purchase_requests%rowtype;
  who uuid[];
  v_responsible uuid := nullif(p_details->>'responsible_id', '')::uuid;
  v_cost numeric := nullif(p_details->>'estimated_cost', '')::numeric;
  v_count integer := nullif(p_details->>'quantity', '')::integer;
  v_url text := nullif(btrim(p_details->>'product_url'), '');
  v_supplier text := nullif(btrim(p_details->>'supplier'), '');
  said text;
begin
  select * into r from public.purchase_requests where id = p_request for update;
  if not found or not public.may(uid, 'inv.purchase_ask', r.department_id) then
    raise exception 'Only somebody on the team may send its purchase requests.' using errcode = '42501';
  end if;
  if not ((r.step is null and r.status in ('requested', 'declined')) or r.step = 'declined') then
    raise exception 'This has been sent already.' using errcode = '22023';
  end if;
  if nullif(btrim(p_details->>'item_name'), '') is null then raise exception 'Say what is needed.' using errcode = '22023'; end if;
  if char_length(btrim(p_details->>'item_name')) > 160 then raise exception 'Keep what is needed under 160 characters; the detail goes below it.' using errcode = '22023'; end if;
  if v_count is null or v_count not between 1 and 999 then raise exception 'Say how many, up to 999.' using errcode = '22023'; end if;
  if v_cost is null or v_cost <= 0 or v_cost * v_count > 1000000 then raise exception 'Say roughly what one costs.' using errcode = '22023'; end if;
  if nullif(btrim(p_details->>'specs'), '') is null then raise exception 'Describe exactly what is needed: size, model, colour, what it must do.' using errcode = '22023'; end if;
  if nullif(btrim(p_details->>'reason'), '') is null then raise exception 'Say why it is needed.' using errcode = '22023'; end if;
  if char_length(btrim(p_details->>'reason')) > 1000 then raise exception 'Keep why it is needed under 1,000 characters.' using errcode = '22023'; end if;
  if nullif(btrim(p_details->>'location'), '') is null then raise exception 'Say where it will be kept.' using errcode = '22023'; end if;
  if nullif(btrim(p_details->>'insurance'), '') is null then raise exception 'Say what insurance or protection it needs, or that it needs none.' using errcode = '22023'; end if;
  if v_url is null and v_supplier is null then raise exception 'Give a link to it, or the name of the shop.' using errcode = '22023'; end if;
  if v_url is not null and v_url !~* '^https?://' then raise exception 'A link starts with https://' using errcode = '22023'; end if;
  if v_responsible is null or not exists (select 1 from public.profiles p where p.id = v_responsible) or public.account_is_blocked(v_responsible) then
    raise exception 'Choose who will be responsible for it.' using errcode = '22023';
  end if;
  update public.purchase_requests set
    item_name = btrim(p_details->>'item_name'), quantity = v_count, estimated_cost = v_cost, product_url = v_url, supplier = v_supplier,
    specs = btrim(p_details->>'specs'), reason = btrim(p_details->>'reason'), location = btrim(p_details->>'location'), insurance = btrim(p_details->>'insurance'),
    responsible_id = v_responsible,
    -- Not said, by an app from before 0434: as it was.
    self_sponsored = coalesce((p_details->>'self_sponsored')::boolean, self_sponsored),
    step = 'head', status = 'requested', number = coalesce(number, nextval('public.purchase_request_number')::integer),
    submitted_by = uid, submitted_at = now(),
    decided_by = null, decided_at = null, decision_note = null,
    head_by = null, head_at = null, head_total = null, head_url = null, head_note = null,
    second_by = null, second_at = null, second_note = null
  where id = p_request
  returning * into r;
  insert into public.purchase_request_events (request_id, kind, by_id, by_name) values (p_request, 'sent', uid, public.expense_person_name(uid));
  who := array(select h from public.purchase_head_people(p_request) h);
  if cardinality(who) = 0 then
    raise exception 'There is nobody to check this request yet. Ask the Owner to add Secondary Approvers.' using errcode = '22023';
  end if;
  said := public.expense_person_name(uid) || ' sent purchase request ' || r.number || ' for ' || r.item_name || '. Check its price and link.';
  perform public.purchase_tell(who, uid, p_request, said);
  perform public.purchase_tell(array[r.responsible_id], uid, p_request, public.expense_person_name(uid) || ' named you as responsible for ' || r.item_name || ', on purchase request ' || r.number || '.');
  -- Not to a Head who has just sent it themselves (0424).
  perform public.purchase_mail(array_remove(who, uid), p_request, 'To check', said, 'You are sent this because you check this team''s purchase requests.');
end;
$function$;

create or replace function public.purchase_approve(p_request uuid, p_note text default null)
returns void
language plpgsql
security definer
set search_path = public
as $function$
declare
  uid uuid := auth.uid();
  r public.purchase_requests%rowtype;
  who uuid[];
  v_note text := nullif(btrim(coalesce(p_note, '')), '');
  said text;
begin
  select * into r from public.purchase_requests where id = p_request for update;
  if not found or not public.may(uid, 'buy.approve') then
    raise exception 'Approving this is for the Secondary Approvers.' using errcode = '42501';
  end if;
  if r.step is distinct from 'second' then
    raise exception 'This is not waiting for that approval.' using errcode = '22023';
  end if;
  if (uid = r.head_by or uid = r.requested_by or uid = r.submitted_by) and not exists (select 1 from public.app_owner o where o.user_id = uid) then
    raise exception 'You asked for this or checked its price, so somebody else approves it.' using errcode = '42501';
  end if;
  if char_length(v_note) > 1000 then raise exception 'Keep the note under 1,000 characters.' using errcode = '22023'; end if;
  -- `status` stays 'requested' until it is bought: an app from before this puts anything 'approved' in the inventory itself.
  update public.purchase_requests set step = 'buying', second_by = uid, second_at = now(), second_note = v_note, decided_by = uid, decided_at = now() where id = p_request;
  insert into public.purchase_request_events (request_id, kind, by_id, by_name, note) values (p_request, 'approved', uid, public.expense_person_name(uid), v_note);
  who := array(select h from public.named_holders('buy.purchase') h);
  -- With nobody on that list it waits on the Owner, who is told, as at every other step.
  if cardinality(who) = 0 then who := array(select o.user_id from public.app_owner o); end if;
  said := 'Purchase request ' || r.number || ' is approved and ready to buy: ' || r.item_name || case when r.quantity > 1 then ' × ' || r.quantity else '' end || ', ' || public.expense_money((r.head_total * 100)::integer) || '.'
    || case when r.self_sponsored then ' It is self sponsored by ' || public.expense_person_name(coalesce(r.submitted_by, r.requested_by)) || ', so the church does not pay for it.' else '' end;
  perform public.purchase_tell(who, uid, p_request, said);
  perform public.purchase_mail(who, p_request, 'To buy', said, 'You are sent this because you are on the Purchasing Team''s list.');
  perform public.purchase_tell(array[r.submitted_by, r.requested_by, r.head_by], uid, p_request, 'Purchase request ' || r.number || ' for ' || r.item_name || ' was approved by ' || public.expense_person_name(uid) || '. The Purchasing Team will buy it.');
end;
$function$;

create or replace function public.purchase_mail(p_people uuid[], p_request uuid, p_subject text, p_headline text, p_why text, p_said_as text default null, p_said text default null)
returns void
language plpgsql
security definer
set search_path = public
as $function$
declare
  r public.purchase_requests%rowtype;
  label text;
  v_lines jsonb;
  v_files jsonb;
  v_sent uuid[];
begin
  select * into r from public.purchase_requests where id = p_request;
  if not found then return; end if;
  label := 'purchase request ' || r.number || ', ' || r.item_name;
  -- Whatever has not been said yet is left out.
  select jsonb_agg(jsonb_build_array(k, v) order by n) into v_lines
  from (values
    -- A question or an answer, first and in full (0420).
    (0, p_said_as, p_said),
    (1, 'Request', r.number || ', from ' || coalesce((select d.name from public.departments d where d.id = r.department_id), 'a team')),
    (2, 'What', r.item_name || case when r.quantity > 1 then ' × ' || r.quantity else '' end),
    (3, 'Specification', r.specs),
    (4, 'Why', r.reason),
    (5, 'Asked for by', public.expense_person_name(coalesce(r.submitted_by, r.requested_by))),
    (6, 'Responsible for it', r.responsible_name),
    (7, 'Where it will be kept', r.location),
    (8, 'Insurance or protection', r.insurance),
    (9, 'Expected price', case when r.estimated_cost is not null then public.expense_money((r.estimated_cost * 100)::integer) || ' each, '
                               || public.expense_money((r.estimated_cost * r.quantity * 100)::integer) || ' in all' end),
    (9.5, 'Who is paying', case when r.self_sponsored then 'Self sponsored by ' || public.expense_person_name(coalesce(r.submitted_by, r.requested_by)) || ': nothing for the church to pay' end),
    (10, 'Where to buy', r.supplier),
    (11, 'Link', r.product_url),
    (12, 'Price checked by', public.expense_person_name(r.head_by) || ', ' || public.expense_money((r.head_total * 100)::integer) || ' in all'),
    (13, 'Best place to buy', r.head_url),
    (14, 'Why there', r.head_note),
    (15, 'Approved by', public.expense_person_name(r.second_by) || coalesce(': ' || r.second_note, '')),
    (16, 'Bought by', public.expense_person_name(r.bought_by) || ' on ' || to_char(r.bought_at at time zone public.church_timezone(), 'FMDD FMMonth YYYY')),
    (17, 'Paid', public.expense_money((r.paid_total * 100)::integer)
                 || case when r.paid_total > r.head_total then ', ' || public.expense_money(((r.paid_total - r.head_total) * 100)::integer) || ' more than was approved' else '' end),
    (18, 'Note', r.bought_note)
  ) x(n, k, v)
  where nullif(btrim(v), '') is not null;
  select coalesce(jsonb_agg(jsonb_build_object('bucket', 'purchase-files', 'path', f.path, 'name', f.file_name, 'bytes', f.bytes)
                  -- The receipt first: what does not fit an email is left in the app.
                  order by (f.kind = 'receipt') desc, (f.kind = 'price_check') desc, f.created_at desc), '[]'::jsonb)
    into v_files
  from public.purchase_request_files f where f.request_id = p_request and p_said is null
    -- Proof of the price from before it was sent again is not what is being approved.
    and (f.kind <> 'price_check' or r.submitted_at is null or f.created_at >= r.submitted_at);
  with put as (
  insert into public.staff_mail (kind, to_user, email, purchase_id, facts, files)
  select distinct on (p.id) 'purchase', p.id, p.email, p_request,
    jsonb_build_object('subject', p_subject || ': ' || label, 'headline', p_headline, 'lines', v_lines,
                       'button', 'Open the request', 'path', '/purchases?request=' || r.id, 'why', p_why),
    v_files
  from public.profiles p
  where p.id = any (p_people) and nullif(btrim(p.email), '') is not null and not public.account_is_blocked(p.id)
  returning to_user)
  select array_agg(to_user) into v_sent from put;
  if v_sent is not null then
    insert into public.purchase_request_events (request_id, kind, note) values (p_request, 'emailed', left(public.names_listed(v_sent), 1000));
  end if;
end;
$function$;

create or replace function public.purchase_request_note_edit()
returns trigger
language plpgsql
security definer
set search_path = public
as $function$
declare
  v_changed text;
begin
  -- The database's own changes, like an account that goes, are nobody's.
  if not exists (select 1 from public.profiles p where p.id = auth.uid()) then return null; end if;
  if new.step = 'head' and old.step in ('head', 'declined') then
    select string_agg(k || ': ' || coalesce(left(nullif(btrim(was), ''), 150), 'nothing') || ', now ' || coalesce(left(nullif(btrim(is_now), ''), 150), 'nothing') || '.', E'\n' order by n)
      into v_changed
    from (values
      (1, 'What', old.item_name, new.item_name),
      (2, 'How many', old.quantity::text, new.quantity::text),
      (3, 'Price of one', public.expense_money((old.estimated_cost * 100)::integer), public.expense_money((new.estimated_cost * 100)::integer)),
      (4, 'Specification', old.specs, new.specs),
      (5, 'Why', old.reason, new.reason),
      (6, 'Responsible', old.responsible_name, new.responsible_name),
      (7, 'Where it will be kept', old.location, new.location),
      (8, 'Insurance or protection', old.insurance, new.insurance),
      (9, 'Link', old.product_url, new.product_url),
      (10, 'Where to buy', old.supplier, new.supplier),
      (11, 'Who is paying', case when old.self_sponsored then 'self sponsored' else 'the church' end, case when new.self_sponsored then 'self sponsored' else 'the church' end)
    ) x(n, k, was, is_now)
    where coalesce(btrim(was), '') is distinct from coalesce(btrim(is_now), '');
    if v_changed is not null then
      insert into public.purchase_request_events (request_id, kind, by_id, by_name, note)
      values (new.id, 'edited', auth.uid(), public.expense_person_name(auth.uid()), v_changed);
    end if;
  end if;
  if new.step = 'bought' and new.inventory_item_id is not null and old.inventory_item_id is null then
    insert into public.purchase_request_events (request_id, kind, by_id, by_name)
    values (new.id, 'in_inventory', auth.uid(), public.expense_person_name(auth.uid()));
  end if;
  return null;
end;
$function$;

create or replace function public.purchase_claimable(uid uuid, p_request uuid)
returns boolean
language sql
stable
security definer
set search_path to 'public'
as $function$
  select uid is not null and not public.account_is_blocked(uid) and public.may(uid, 'claims.raise') and exists (
    select 1 from public.purchase_requests r
    where r.id = p_request and r.step = 'bought'
      -- Self sponsored (0434): whoever paid has said they do not want it back.
      and not r.self_sponsored
      and (uid in (r.bought_by, r.requested_by, r.submitted_by, r.responsible_id)
           or exists (select 1 from public.app_owner o where o.user_id = uid)))
$function$;

notify pgrst, 'reload schema';
select public.migration_done(434, '0434_self_sponsored', '6dae86a8849bd4898d6e611d99873f0a1cf650ededf443794d91051af8512bbf');
