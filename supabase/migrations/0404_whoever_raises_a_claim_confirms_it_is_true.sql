/*
 * Expense claims: whoever raises a claim confirms it is true (the Owner,
 * 17 December 2026: "add the 'I confirm' tick to the claim form", after a
 * school's paper form whose claimant signs "I certify that the above costs
 * were incurred by me for the school or on the school's business").
 *
 * The words its raiser ticked are kept on the claim with who and when
 * (certification, certified_at, certified_by_name), as the church's record,
 * so a later change of wording never rewrites an old claim; changing a
 * claim confirms it again. expense_claim_raise_items() and _edit_items()
 * take them as a new last argument. The app will not send a claim
 * unticked; the database keeps what it is given and does not refuse a
 * claim without, so the app already in people's browsers goes on working
 * until it is updated. The PDF carries the confirmation.
 */

alter table public.expense_claims
  add column if not exists certification text check (certification is null or char_length(certification) between 40 and 1000),
  add column if not exists certified_at timestamptz,
  add column if not exists certified_by_name text;
alter table public.expense_claims drop constraint if exists expense_claims_certification_whole;
alter table public.expense_claims add constraint expense_claims_certification_whole
  check ((certification is null) = (certified_at is null));
comment on column public.expense_claims.certification is
  'Its raiser''s confirmation that the claim is true, in the words they ticked (0404); with certified_at and certified_by_name.';

-- Restated whole from 0403, with the confirmation added as a last argument.
drop function if exists public.expense_claim_raise_items(uuid, uuid, uuid, jsonb, text, text, text, boolean);
create or replace function public.expense_claim_raise_items(
  p_department uuid,
  p_owed_to uuid,
  p_owed_guest uuid,
  p_items jsonb,
  p_account_name text,
  p_sort_code text,
  p_account_number text,
  p_hold boolean default false,
  p_certification text default null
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
  if v_words is not null and char_length(v_words) not between 40 and 1000 then
    raise exception 'That is not the confirmation.' using errcode = '22023';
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


drop function if exists public.expense_claim_edit_items(uuid, jsonb, text, text, text);
create or replace function public.expense_claim_edit_items(
  p_claim uuid,
  p_items jsonb,
  p_account_name text,
  p_sort_code text,
  p_account_number text,
  p_certification text default null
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
  v_words text := nullif(btrim(coalesce(p_certification, '')), '');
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
    account_name = btrim(p_account_name),
    sort_code = v_sort,
    account_number = v_account,
    account_last4 = right(v_account, 4),
    -- Confirmed again as changed (0404); a change from the app before that keeps the first.
    certification = coalesce(v_words, certification),
    certified_at = case when v_words is not null then now() else certified_at end,
    certified_by_name = case when v_words is not null then public.expense_person_name(uid) else certified_by_name end,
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


-- Restated whole from 0403, with the confirmation added.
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


revoke all on function public.expense_claim_raise_items(uuid, uuid, uuid, jsonb, text, text, text, boolean, text) from public, anon;
grant execute on function public.expense_claim_raise_items(uuid, uuid, uuid, jsonb, text, text, text, boolean, text) to authenticated;
revoke all on function public.expense_claim_edit_items(uuid, jsonb, text, text, text, text) from public, anon;
grant execute on function public.expense_claim_edit_items(uuid, jsonb, text, text, text, text) to authenticated;

notify pgrst, 'reload schema';
select public.migration_done(404, '0404_whoever_raises_a_claim_confirms_it_is_true', '6062e13b5b3c68897b900a8d3bf2f4fb436ee48030dd64cee8dd2ad673376a3d');
