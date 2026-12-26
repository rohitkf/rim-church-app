-- 0423: what is bought is put in the inventory, or said not to belong there, and the Dashboard asks until one is done.
--
-- The Owner, 26 December 2026, told that nobody was reminded to press "Put it in the inventory": "Remind the Head on the
-- Dashboard. But can have dismiss or remind me later buttons as well."
--
-- Not put in by itself: food and services are bought too. It asks the team's Heads and Assisting Heads who may put it in;
-- with none, the Owner. "Remind me later" is one person's own and lasts a week. "Dismiss" is an answer for the whole team, in
-- the request's history by whoever said it; the button on the request stays, so it can still be put in.

alter table public.purchase_request_events drop constraint if exists purchase_request_events_kind_check;
alter table public.purchase_request_events add constraint purchase_request_events_kind_check
  check (kind in ('sent', 'edited', 'head_approved', 'approved', 'declined', 'bought', 'file_added',
                  'asked', 'answered', 'message', 'in_inventory', 'not_inventory', 'emailed', 'email_failed'));

-- Who has put the reminder off, and until when. Read and written only by the functions below.
create table if not exists public.purchase_inventory_later (
  request_id uuid not null references public.purchase_requests(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  until timestamptz not null,
  primary key (request_id, user_id)
);
create index if not exists purchase_inventory_later_user_idx on public.purchase_inventory_later (user_id);
alter table public.purchase_inventory_later enable row level security;
revoke all on public.purchase_inventory_later from public, anon, authenticated;

create or replace function public.purchase_inventory_people(p_request uuid)
returns setof uuid
language sql
stable
security definer
set search_path to 'public'
as $function$
  with heads as (
    select distinct u.user_id as id
    from public.purchase_requests r
    join public.user_roles u on u.department_id = r.department_id and u.role_type in ('department_head', 'assisting_head')
    where r.id = p_request and not public.account_is_blocked(u.user_id)
      -- What the button on the request needs.
      and public.may(u.user_id, 'inv.items', r.department_id) and public.may(u.user_id, 'inv.purchase_decide', r.department_id)
  )
  select id from heads
  union
  select o.user_id from public.app_owner o where not exists (select 1 from heads)
$function$;

-- The reminder answered without putting it in: later, or not at all.
create or replace function public.purchase_inventory_answer(p_request uuid, p_later boolean)
returns void
language plpgsql
security definer
set search_path to 'public'
as $function$
declare
  uid uuid := auth.uid();
  r public.purchase_requests%rowtype;
begin
  select * into r from public.purchase_requests where id = p_request for update;
  if not found or not public.may(uid, 'inv.items', r.department_id) or not public.may(uid, 'inv.purchase_decide', r.department_id) then
    raise exception 'What goes in this team''s inventory is for its Team Head.' using errcode = '42501';
  end if;
  if r.step is distinct from 'bought' then raise exception 'This has not been bought yet.' using errcode = '22023'; end if;
  -- Somebody else was first: nothing is left to answer.
  if exists (select 1 from public.purchase_request_events e where e.request_id = p_request and e.kind in ('in_inventory', 'not_inventory')) then return; end if;
  if p_later then
    insert into public.purchase_inventory_later (request_id, user_id, until) values (p_request, uid, now() + interval '7 days')
    on conflict (request_id, user_id) do update set until = excluded.until;
  else
    insert into public.purchase_request_events (request_id, kind, by_id, by_name) values (p_request, 'not_inventory', uid, public.expense_person_name(uid));
  end if;
end;
$function$;

-- As 0422 has it, with what was bought (0423).
create or replace function public.requests_waiting_on(uid uuid)
returns table (kind text, ref_id uuid, title text, detail text, created_at timestamptz)
language sql
stable
security definer
set search_path to 'public'
as $function$
  with owner_ as (select exists (select 1 from public.app_owner o where o.user_id = uid) as yes),
  finals as materialized (select h as id from public.named_holders('claims.decide') h),
  payers as materialized (select h as id from public.named_holders('claims.handle') h),
  buyers as materialized (select h as id from public.named_holders('buy.purchase') h),
  open_claims as (
    select c.*, c.raised_by is not distinct from uid as own,
      c.status = 'raised' and exists (select 1 from public.expense_claim_first_people(c.id)) as with_team,
      c.status = 'raised' and public.expense_claim_receipt_missing(c.id) as no_receipt,
      c.status in ('raised', 'checked') and c.tax_declared_at is null and public.expense_claim_needs_declaration(c.id) as no_tax
    from public.expense_claims c
    where c.status in ('raised', 'checked', 'approved', 'question')
  ),
  claims as (
    select c.*,
      case
        when c.status = 'question' then case when c.own then 'claim_question' end
        when c.own then case when c.no_receipt or c.no_tax then 'claim_needs' end
        when c.with_team and uid in (select f from public.expense_claim_first_people(c.id) f) then 'claim_first'
        when c.with_team then case when c.stand_in_status = 'asked' and d.decides then 'claim_stand_in' end
        when c.status in ('raised', 'checked') then case when d.decides and (c.no_receipt or not c.no_tax) then 'claim_approve' end
        when c.church_card then case when d.decides then 'claim_close' end
        when (select yes from owner_)
          or (c.owed_to is distinct from uid and c.decided_by is distinct from uid
              and (uid in (select id from payers)
                   or ((public.may(uid, 'claims.handle') or public.may(uid, 'claims.decide'))
                       and not exists (select 1 from payers p where p.id is distinct from c.raised_by and p.id is distinct from c.owed_to and p.id is distinct from c.decided_by))))
          then 'claim_pay'
      end as waits
    from open_claims c
    cross join lateral (
      -- Whoever is on the final approvers' list; with none of them left to ask, whoever else may, as expense_claim_stages() has it.
      select (select yes from owner_)
        or (c.owed_to is distinct from uid and (c.checked_by is distinct from uid or c.status = 'approved')
            and (uid in (select id from finals)
                 or (public.may(uid, 'claims.decide')
                     and not exists (select 1 from finals f where f.id is distinct from c.raised_by and f.id is distinct from c.owed_to and f.id is distinct from c.checked_by)))) as decides
    ) d
  ),
  buys as (
    select r.*,
      case
        when r.step in ('head', 'second', 'buying') and r.question_at is not null
          then case when uid in (r.submitted_by, r.requested_by, r.responsible_id) then 'purchase_question' end
        when r.step = 'head' then case when (select yes from owner_) or uid in (select h from public.purchase_head_people(r.id) h) then 'purchase_check' end
        when r.step = 'second' then case when (select yes from owner_) or uid in (select h from public.purchase_second_people(r.id) h) then 'purchase_approve' end
        when r.step = 'buying' then case when (select yes from owner_) or uid in (select id from buyers) then 'purchase_buy' end
        -- Sent back to whoever asked: a month to put it right, then it is let go of here. It stays on its page.
        when r.step = 'declined' and r.updated_at > now() - interval '30 days' and uid in (r.submitted_by, r.requested_by) then 'purchase_back'
        -- Bought, and not said yet whether it goes in the inventory (0423).
        when r.step = 'bought' then case when uid in (select h from public.purchase_inventory_people(r.id) h) then 'purchase_inventory' end
      end as waits
    from public.purchase_requests r
    where r.step in ('head', 'second', 'buying', 'declined')
       or (r.step = 'bought'
           -- Put in, or left out, by anybody. An item deleted since was put in, and is not asked about again.
           and not exists (select 1 from public.purchase_request_events e where e.request_id = r.id and e.kind in ('in_inventory', 'not_inventory'))
           and not exists (select 1 from public.purchase_inventory_later l where l.request_id = r.id and l.user_id = uid and l.until > now()))
  )
  select c.waits, c.id, public.expense_money(c.amount_pence) || case when c.own then '' else ' · ' || c.raised_by_name end,
    case c.waits
      when 'claim_question' then (select e.by_name || ' asked: ' || left(e.note, 160) from public.expense_claim_events e
                                  where e.claim_id = c.id and e.kind = 'asked' order by e.at desc limit 1)
      when 'claim_needs' then case when c.no_receipt then 'Add the receipt, or say why there is not one' else 'Accept the tax declaration' end
      else left(c.what_for, 160) || case when c.no_receipt then '. No receipt yet' else '' end
    end, c.updated_at
  from claims c
  where c.waits is not null and not public.account_is_blocked(uid)
  union all
  select r.waits, r.id, public.expense_money(round(coalesce(r.paid_total, r.head_total, r.estimated_cost * r.quantity, 0) * 100)::integer) || ' · ' || left(r.item_name, 120),
    case r.waits
      when 'purchase_question' then (select e.by_name || ' asked: ' || left(e.note, 160) from public.purchase_request_events e
                                     where e.request_id = r.id and e.kind = 'asked' order by e.at desc limit 1)
      when 'purchase_back' then 'Change it and send it again'
      else 'For ' || (select d.name from public.departments d where d.id = r.department_id) || ', asked for by ' || public.expense_person_name(coalesce(r.requested_by, r.submitted_by))
    end, r.updated_at
  from buys r
  where r.waits is not null and not public.account_is_blocked(uid)
$function$;

revoke all on function public.purchase_inventory_people(uuid) from public, anon, authenticated;
revoke all on function public.requests_waiting_on(uuid) from public, anon, authenticated;
revoke all on function public.purchase_inventory_answer(uuid, boolean) from public, anon;
grant execute on function public.purchase_inventory_answer(uuid, boolean) to authenticated;

notify pgrst, 'reload schema';
select public.migration_done(423, '0423_what_is_bought_is_asked_about_for_the_inventory', 'f4234f194b5aecb728eb692a2bdac81ea24cc0de8b4eafd5b76a01660249bcfb');
