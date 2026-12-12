-- 0400: anything in Recently deleted can be deleted for good, not only a guest pastor or a visit.
--
-- 0397 let a removed guest pastor or visit be deleted for good before its days were up, and refused
-- the other three kinds: nobody had asked for them. Told so, and offered them, the Owner, 12 December
-- 2026: "yes add the delete things for all".
--
-- recycle_bin_delete() is restated without the two-kinds rule. What it means is unchanged, and is
-- what the nightly job means: the row leaves the bin now. A claim's receipts become files nothing
-- points at, which expense_receipt_orphans() names and the app clears the next time somebody who
-- decides claims opens the page (0359); a guest pastor's files go the same way (0373).
--
--   * Who: whoever may put the row back (recycle_bin_may). A claim's raiser, whoever decides claims,
--     a request's asker, a diary's keeper and whoever may open others' diaries, whoever deleted it,
--     whoever keeps the guest directory; the Owner always.
--   * One thing is kept back. A claim that was paid or closed is the church's record of money paid
--     out, and only the Owner can delete one at all (expense_claim_may_delete, 0351). So only the
--     Owner can delete one for good: otherwise whoever raised it, or anybody who decides claims,
--     could finish off a record they were never allowed to remove.
--   * Nobody is told. Nothing is sent.
--
-- No new right, page or table.

create or replace function public.recycle_bin_delete(p_id uuid)
returns integer
language plpgsql
security definer
set search_path = public
as $function$
declare
  uid uuid := auth.uid();
  b public.recycle_bin%rowtype;
  more integer := 0;
begin
  if uid is null then
    raise exception 'Sign in first.' using errcode = '42501';
  end if;
  select * into b from public.recycle_bin where id = p_id for update;
  if not found then
    raise exception 'That is no longer in Recently deleted.' using errcode = '22023';
  end if;
  if not public.recycle_bin_may(uid, b) then
    raise exception 'That is not yours to delete.' using errcode = '42501';
  end if;
  -- The church's record of money paid out: the Owner's alone to finish off, as it was to remove.
  if b.kind = 'expense_claim'
     and b.data->'claim'->>'status' in ('paid', 'closed')
     and not exists (select 1 from public.app_owner o where o.user_id = uid) then
    raise exception 'A claim that was paid is the church''s record, and only the Owner can delete it for good.' using errcode = '42501';
  end if;

  delete from public.recycle_bin where id = b.id;

  -- A pastor's separately removed visits could never come back without them.
  if b.kind = 'guest_pastor'
     and not exists (select 1 from public.guest_pastors g where g.id = b.item_id)
     and not exists (select 1 from public.recycle_bin o where o.kind = 'guest_pastor' and o.item_id = b.item_id) then
    delete from public.recycle_bin v
     where v.kind = 'guest_visit' and (v.data->'visits'->0->>'pastor_id')::uuid = b.item_id;
    get diagnostics more = row_count;
  end if;

  return 1 + more;
end;
$function$;
revoke all on function public.recycle_bin_delete(uuid) from public, anon;
grant execute on function public.recycle_bin_delete(uuid) to authenticated;
comment on function public.recycle_bin_delete(uuid) is
  'Take one row out of Recently deleted now (0397, every kind since 0400). For whoever may put it back; a paid or closed claim for the Owner alone. Answers how many rows went: a guest pastor''s separately removed visits go with them.';

select public.migration_done(400, '0400_anything_in_recently_deleted_can_be_deleted_for_good', '1e050671b06ebd5581b75045553ccf9aae63013555bcded68ec1cfa24c8d1d10');
