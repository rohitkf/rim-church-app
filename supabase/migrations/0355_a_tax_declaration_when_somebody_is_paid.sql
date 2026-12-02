-- 0355: a tax declaration on a claim that pays somebody.
--
-- The Pastor, 2 December 2026: whoever is paid — a visiting preacher, a
-- guest musician — accepts that they look after their own tax, and a claim
-- is not raised without it. HMRC: a church takes no Income Tax or National
-- Insurance off a payment to somebody it does not employ, and they declare
-- the money themselves (Self Assessment); paying back what was spent is not
-- income. So the declaration goes with a claim **for a guest**, and with a
-- claim in a category that pays for somebody's time — Honorarium and
-- Remuneration out of the box, any other the Pastor marks.
--
-- The raiser accepts it, in their own name or for the guest, who has no
-- account; the words accepted are kept on the claim with who and when, as
-- the church's record. The form will not send a claim without it, and the
-- database will not approve one.

-- 1 -- which categories pay for somebody's time ------------------------------------
alter table public.expense_claim_categories add column if not exists tax_declaration boolean not null default false;
update public.expense_claim_categories set tax_declaration = true where lower(btrim(name)) in ('honorarium', 'remuneration');

-- 2 -- the declaration, as it was accepted -------------------------------------------
alter table public.expense_claims
  add column if not exists tax_declaration text,
  add column if not exists tax_declared_by uuid references public.profiles(id) on delete set null,
  add column if not exists tax_declared_by_name text,
  add column if not exists tax_declared_at timestamptz;
alter table public.expense_claims drop constraint if exists expense_claims_tax_declaration_whole;
alter table public.expense_claims add constraint expense_claims_tax_declaration_whole
  check ((tax_declaration is null) = (tax_declared_at is null));

-- Whether a claim needs it: a guest is paid, or its category pays for somebody's time.
create or replace function public.expense_claim_needs_declaration(p_claim uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $function$
  select c.owed_guest is not null or coalesce(k.tax_declaration, false)
  from public.expense_claims c
  left join public.expense_claim_categories k on k.id = c.category_id
  where c.id = p_claim
$function$;
revoke all on function public.expense_claim_needs_declaration(uuid) from public, anon, authenticated;

-- 3 -- accepting it: whoever raised the claim, before it is approved -----------------
create or replace function public.expense_claim_declare(p_claim uuid, p_wording text)
returns void
language plpgsql
security definer
set search_path = public
as $function$
declare
  uid uuid := auth.uid();
  c public.expense_claims%rowtype;
  words text := btrim(coalesce(p_wording, ''));
begin
  if uid is null then
    raise exception 'Sign in first.' using errcode = '42501';
  end if;
  select * into c from public.expense_claims where id = p_claim for update;
  if not found then
    raise exception 'That claim is not there.' using errcode = '22023';
  end if;
  if c.raised_by is distinct from uid then
    raise exception 'Only whoever raised the claim accepts its tax declaration.' using errcode = '42501';
  end if;
  if c.status not in ('raised', 'checked', 'question') then
    raise exception 'The tax declaration is accepted before the claim is approved.' using errcode = '22023';
  end if;
  if char_length(words) < 80 or char_length(words) > 3000 then
    raise exception 'That is not the declaration.' using errcode = '22023';
  end if;
  update public.expense_claims
     set tax_declaration = words, tax_declared_by = uid, tax_declared_by_name = public.expense_person_name(uid),
         tax_declared_at = now(), updated_at = now()
   where id = p_claim;
  insert into public.expense_claim_events (claim_id, kind, by_id, by_name, note)
  values (p_claim, 'edited', uid, public.expense_person_name(uid), 'Accepted the tax declaration.');
end;
$function$;
revoke all on function public.expense_claim_declare(uuid, text) from public, anon;
grant execute on function public.expense_claim_declare(uuid, text) to authenticated;

-- 4 -- approving waits for it ----------------------------------------------------------
-- Restated whole from 0352, with the one check added.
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
      -- A receipt or a reason, where the claim's category expects a receipt (0352: an honorarium does not).
      if c.no_receipt_reason is null
         and coalesce((select k.receipt_expected from public.expense_claim_categories k where k.id = c.category_id), true)
         and not exists (select 1 from public.expense_claim_files f where f.claim_id = p_claim) then
        raise exception 'This claim has no receipt and no reason for it: ask % for one before approving.', c.raised_by_name using errcode = '22023';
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

notify pgrst, 'reload schema';
select public.migration_done(355, '0355_a_tax_declaration_when_somebody_is_paid', 'f240f4daa4ab4760020485d63fc769c750b7fae1be1f063816ad7176b908b18e');
