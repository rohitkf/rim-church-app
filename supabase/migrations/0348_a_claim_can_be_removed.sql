/*
 * A claim can be removed, with its receipts (0343).
 *
 * The Owner, 29 November 2026: "do we have option to remove a claim
 * entirely such that the claim and whatever receipts etc are deleted as
 * well?" There was none: a claim raised by mistake, or twice, stayed for
 * good.
 *
 * Who may: whoever raised it, until it is approved (withdrawing your own
 * claim); and whoever decides on claims (`claims.decide` — a Pastor and an
 * Admin out of the box) for any claim not their own, at any stage. The
 * Owner always. It is asked on the page before it is done, because it
 * cannot be undone: the claim, its history and its receipts all go.
 *
 * The receipts are files, and a file is removed through storage, not by
 * deleting its row. So the app removes the files first — the bucket's
 * delete rule asks the same question as here — and then asks for the
 * claim; expense_claim_delete() refuses while a file is still there, so
 * nothing is left in the bucket with no claim to belong to.
 *
 * Whoever raised it is told when somebody else removes it; whoever deals
 * with claims is told when it is withdrawn.
 */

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
  -- Anybody else's, for whoever decides; never one you are owed.
  return c.owed_to is distinct from uid and public.may(uid, 'claims.decide');
end;
$function$;

create or replace function public.expense_claim_delete(p_claim uuid)
returns void
language plpgsql
security definer
set search_path = public
as $function$
declare
  uid uuid := auth.uid();
  c public.expense_claims%rowtype;
  left_files integer := 0;
  me text;
begin
  if uid is null then
    raise exception 'Sign in first.' using errcode = '42501';
  end if;
  select * into c from public.expense_claims where id = p_claim for update;
  if not found then
    raise exception 'That claim is not there.' using errcode = '22023';
  end if;
  if not public.expense_claim_may_delete(uid, p_claim) then
    raise exception 'This claim is not yours to remove.' using errcode = '42501';
  end if;
  if to_regclass('storage.objects') is not null then
    execute 'select count(*) from storage.objects where bucket_id = ''expense-receipts'' and name like $1'
      into left_files using p_claim::text || '/%';
  end if;
  if left_files > 0 then
    raise exception 'Its receipts are still there: remove them first, then the claim.' using errcode = '22023';
  end if;

  me := public.expense_person_name(uid);
  if c.raised_by = uid then
    perform public.expense_tell_reviewers('any', uid, p_claim,
      me || ' withdrew expense claim ' || c.number || ' (' || public.expense_money(c.amount_pence) || ').');
  else
    perform public.expense_tell(c.raised_by, uid, p_claim,
      'Your expense claim ' || c.number || ' (' || public.expense_money(c.amount_pence) || ') was removed by ' || me || '.');
  end if;

  delete from public.expense_claims where id = p_claim;
end;
$function$;

do $buckets$
begin
  if to_regclass('storage.buckets') is not null then
    drop policy if exists expense_receipts_delete on storage.objects;
    create policy expense_receipts_delete on storage.objects
      for delete to authenticated using (
        bucket_id = 'expense-receipts'
        and name ~ '^[0-9a-f-]{36}/'
        and public.expense_claim_may_delete(auth.uid(), split_part(name, '/', 1)::uuid)
      );
  end if;
end $buckets$;

revoke all on function public.expense_claim_may_delete(uuid, uuid) from public, anon;
grant execute on function public.expense_claim_may_delete(uuid, uuid) to authenticated;
revoke all on function public.expense_claim_delete(uuid) from public, anon;
grant execute on function public.expense_claim_delete(uuid) to authenticated;

notify pgrst, 'reload schema';
select public.migration_done(348, '0348_a_claim_can_be_removed', 'e84e9ade615b655440b50b1b657f6dc872e1844600d4c2c1e1f95b03e9e0cb13');
