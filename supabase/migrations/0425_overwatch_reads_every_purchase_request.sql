-- 0425: Overwatch reads every purchase request.
--
-- The Owner, 26 December 2026: "i hope that overwatch has access to these page like purchase requests". It had half:
-- 0187 let it read the rows, by the Inventory page's switch, from when they were a team's wishes; 0417 made them purchase
-- requests with files, a history and people to go to, and gave Overwatch none of those. It reads all of it now, by the
-- switch of the page they are on (Settings › Overwatch). It still changes nothing: every step asks may().

create or replace function public.purchase_readable(uid uuid, p_request uuid)
returns boolean
language sql
stable
security definer
set search_path to 'public'
as $function$
  select uid is not null and not public.account_is_blocked(uid) and exists (
    select 1 from public.purchase_requests r
    where r.id = p_request
      and (uid in (r.requested_by, r.submitted_by, r.responsible_id)
           or public.may(uid, 'inv.purchase_ask', r.department_id)
           or public.may(uid, 'inv.purchase_decide', r.department_id)
           or (r.step is not null and public.may(uid, 'buy.approve'))
           or (r.step in ('buying', 'bought') and public.may(uid, 'buy.purchase'))
           or (r.step = 'bought' and public.may(uid, 'buy.office'))
           or (r.step is not null and public.overwatch_sees(uid, 'purchases'))))
$function$;
revoke all on function public.purchase_readable(uuid, uuid) from public, anon;
grant execute on function public.purchase_readable(uuid, uuid) to authenticated;

-- A wish not sent yet is on the team's Inventory page, and still goes by that page's switch.
drop policy if exists purchase_requests_overwatch_read on public.purchase_requests;
create policy purchase_requests_overwatch_read on public.purchase_requests for select to authenticated
  using (step is null and (select public.overwatch_sees((select auth.uid()), 'inventory')));

select public.migration_done(425, '0425_overwatch_reads_every_purchase_request', 'b7de80299a58971719dbe7b0015e674f9e2dae81279a76cd7b21efb7646fa0eb');
