-- 0397: a removed guest pastor or visit can be deleted for good, without waiting out its days.
--
-- The Owner, 11 December 2026, with a picture of "Recently removed pastors" and "Recently removed
-- visits" on Guest Pastors, each row with only "Put back": "Add ability to permanently delete it as
-- well."
--
-- Recently deleted (0359, 0373) keeps what is removed for the church's own number of days and then
-- empty_recycle_bin() takes it. Until then the only thing to do with a row was put it back, so a
-- pastor added by mistake, or a test, sat there for a month.
--
-- recycle_bin_delete(p_id) takes one row out of the bin now. What that means is exactly what the
-- nightly job means by it: the record is gone, and its files become ones nothing points at, which
-- guest_file_orphans() names and the app clears the next time the directory is opened (0373).
--
--   * Who: whoever may see the row and put it back (recycle_bin_may): for these two kinds, whoever
--     keeps the directory (guests.pastors) and the Owner. Nobody else, and nobody signed out.
--   * What: a removed guest pastor or a removed visit, and nothing else. An expense claim, a call
--     request and a diary entry keep their days: nobody asked for those to be cut short, a claim is
--     the church's money, and all three can be put back by people other than whoever deleted them.
--   * A pastor deleted for good takes their separately removed visits with them. A visit comes back
--     only to a pastor who is there (0373), so with the pastor gone for good those rows could never
--     be put back, and would sit in the list offering a button that always refuses. The answer says
--     how many rows went, so the page can say so.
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
  if b.kind not in ('guest_pastor', 'guest_visit') then
    raise exception 'Only a removed guest pastor or visit can be deleted before its days are up.' using errcode = '22023';
  end if;

  delete from public.recycle_bin where id = b.id;

  -- Their separately removed visits could never come back without them.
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
  'Take a removed guest pastor or visit out of Recently deleted now (0397). For whoever keeps the directory, and the Owner. Answers how many rows went: the pastor''s separately removed visits go with them.';

select public.migration_done(397, '0397_a_removed_guest_pastor_or_visit_can_be_deleted_for_good', '9ed6da9c9c65bf440c71a514af804dbf506ab9a3df060cf7b860d88c0c57dc10');
