/*
 * Expense claims: Pastors and Admins raise claims too, and every claim has a
 * category (the Owner, 2 December 2026: "Pastor and admin and owner can raise
 * claim too", and the Pastor asked for "distinctions … for like gifts,
 * honorarium, remuneration").
 *
 *   1. `claims.raise` starts at Yes for an Admin and a Pastor, as it does for
 *      a Team Head and an Assisting Head. The Owner always passes. A cell a
 *      church has already set keeps its setting; only the starting point moves.
 *   2. `expense_claim_categories`: the church's list, kept by whoever decides
 *      claims (the Pastor), seeded with seven. Each says whether a receipt is
 *      expected: an honorarium or remuneration has none, so approving one
 *      does not wait for a receipt or a reason (0351 asked for one always).
 *      A category is hidden, never deleted, so a claim always keeps its own.
 *   3. `expense_claims.category_id`, set by expense_claim_set_category(): by
 *      whoever raised it while it waits, and by whoever deals with claims
 *      until it is closed — the accounts often put a claim under the right
 *      heading.
 *
 * Compatible with the app already live: nothing it calls changes shape, and
 * a claim it raises has no category until somebody gives it one.
 */

-- 1 -- Pastors and Admins raise claims out of the box ------------------------------------
insert into public.permission_catalog (capability, role_key, reaches, default_reach) values
  ('claims.raise', 'admin', '{none,all}', 'all'),
  ('claims.raise', 'pastor', '{none,all}', 'all')
on conflict (capability, role_key) do update
  set reaches = excluded.reaches, default_reach = excluded.default_reach;

-- 2 -- the categories ----------------------------------------------------------------------
create table if not exists public.expense_claim_categories (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(btrim(name)) between 1 and 40),
  -- Whether a claim under it is expected to come with a receipt.
  receipt_expected boolean not null default true,
  position integer not null default 0,
  -- Taken out of the list for new claims; a claim that has it keeps it.
  hidden boolean not null default false,
  created_at timestamptz not null default now()
);
comment on table public.expense_claim_categories is
  'What an expense claim was for, as the church sorts its spending (0352). Kept by whoever holds claims.decide; hidden, never deleted.';
create unique index if not exists expense_claim_categories_name on public.expense_claim_categories (lower(btrim(name)));

alter table public.expense_claim_categories enable row level security;
-- Category names are not private: anybody signed in may read the list.
drop policy if exists expense_claim_categories_read on public.expense_claim_categories;
create policy expense_claim_categories_read on public.expense_claim_categories
  for select to authenticated using (true);
drop policy if exists expense_claim_categories_add on public.expense_claim_categories;
create policy expense_claim_categories_add on public.expense_claim_categories
  for insert to authenticated with check (public.may(auth.uid(), 'claims.decide'));
drop policy if exists expense_claim_categories_change on public.expense_claim_categories;
create policy expense_claim_categories_change on public.expense_claim_categories
  for update to authenticated using (public.may(auth.uid(), 'claims.decide')) with check (public.may(auth.uid(), 'claims.decide'));
grant select, insert, update on public.expense_claim_categories to authenticated;

-- Live, like the claims: a category's name and its receipt rule show on every claim (0202).
drop trigger if exists expense_claim_categories_live on public.expense_claim_categories;
create trigger expense_claim_categories_live after insert or update or delete on public.expense_claim_categories
  for each statement execute function public.live_table_changed();

insert into public.expense_claim_categories (name, receipt_expected, position) values
  ('Supplies and equipment', true, 1),
  ('Food and hospitality', true, 2),
  ('Travel', true, 3),
  ('Gifts', true, 4),
  ('Honorarium', false, 5),
  ('Remuneration', false, 6),
  ('Other', true, 7)
on conflict do nothing;

-- 3 -- a claim's category ------------------------------------------------------------------
alter table public.expense_claims
  add column if not exists category_id uuid references public.expense_claim_categories(id) on delete set null;
create index if not exists expense_claims_category on public.expense_claims (category_id);

create or replace function public.expense_claim_set_category(p_claim uuid, p_category uuid)
returns void
language plpgsql
security definer
set search_path = public
as $function$
declare
  uid uuid := auth.uid();
  c public.expense_claims%rowtype;
  k public.expense_claim_categories%rowtype;
  v_own boolean;
  v_deals boolean;
begin
  if uid is null or public.account_is_blocked(uid) then
    raise exception 'Sign in first.' using errcode = '42501';
  end if;
  select * into c from public.expense_claims where id = p_claim for update;
  if not found then
    raise exception 'That claim is not there.' using errcode = '22023';
  end if;
  v_own := c.raised_by = uid or c.owed_to = uid;
  v_deals := (public.may(uid, 'claims.handle') or public.may(uid, 'claims.decide'))
             and (not v_own or exists (select 1 from public.app_owner o where o.user_id = uid));
  if not (
       (c.raised_by = uid and c.status in ('raised', 'question'))
    or (v_deals and c.status not in ('closed', 'rejected'))
  ) then
    raise exception 'The category of this claim is not yours to change now.' using errcode = '42501';
  end if;
  if p_category is not distinct from c.category_id then
    return;
  end if;
  if p_category is not null then
    select * into k from public.expense_claim_categories where id = p_category;
    if not found or k.hidden then
      raise exception 'Choose one of the categories in the list.' using errcode = '22023';
    end if;
  end if;
  update public.expense_claims set category_id = p_category, updated_at = now() where id = p_claim;
  insert into public.expense_claim_events (claim_id, kind, by_id, by_name, note)
  values (p_claim, 'edited', uid, public.expense_person_name(uid), coalesce('Category: ' || k.name, 'The category was taken off.'));
end;
$function$;

revoke all on function public.expense_claim_set_category(uuid, uuid) from public, anon;
grant execute on function public.expense_claim_set_category(uuid, uuid) to authenticated;

-- 4 -- approving waits for a receipt only where the category expects one -----------------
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
select public.migration_done(352, '0352_pastors_raise_claims_and_every_claim_has_a_category', 'ed412295a48aec7b06045111f8704947a4a438d6ee9bf823ddb6156544e6e3f5');
