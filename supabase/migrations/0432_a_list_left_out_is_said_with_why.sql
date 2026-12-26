-- A list left out of a claim or a purchase request is said, with why.
--
-- The Owner, 26 December 2026: "it says it goes to pastor for approval but doesn't mention church office anywhere. Can you
-- fix those kinds of things", and "check same in purchase request". Claim 10 said it goes to the Pastors to be paid, with
-- Church Office on the same list: the one person on Church Office had approved it, and whoever approves a claim does not
-- pay it. That was right, and nothing said so. Who each step goes to is as it was; now the list left out is named too.

-- The lists of p_cap that say none of the people left once p_out ([{id, why}], the first reason for each counts) are taken
-- from p_holders. The Owner may take every step, so the Owner is never one of them.
create or replace function public.asked_left_out(p_cap text, p_holders uuid[], p_out jsonb)
returns jsonb
language sql
stable
security definer
set search_path = public
as $function$
  with ruled_out as (
    select distinct on (x.id) x.id, x.why, x.at
    from (select (e.value ->> 'id')::uuid as id, e.value ->> 'why' as why, e.ordinality as at from jsonb_array_elements(p_out) with ordinality e) x
    where x.id = any (p_holders) and not exists (select 1 from public.app_owner o where o.user_id = x.id)
    order by x.id, x.at
  ),
  still as (
    select public.asked_names(p_cap, null, array(select h from unnest(p_holders) h where h not in (select id from ruled_out))) as names
  )
  select coalesce(jsonb_agg(jsonb_build_object('list', n.name, 'name', public.expense_person_name(r.id), 'why', r.why) order by n.name, r.at), '[]'::jsonb)
  from ruled_out r
  cross join still s
  cross join lateral unnest(public.asked_names(p_cap, null, array[r.id])) n(name)
  where n.name <> all (s.names)
$function$;

revoke all on function public.asked_left_out(text, uuid[], jsonb) from public, anon, authenticated;

-- One more column each, so each is made again.
drop function if exists public.expense_claim_stages();
CREATE OR REPLACE FUNCTION public.expense_claim_stages()
 RETURNS TABLE(claim_id uuid, first_people text[], first_mine boolean, final_people text[], pay_people text[], stand_in_status text, stand_in_reason text, stand_in_suggested uuid, stand_in_suggested_name text, stand_in_name text, categories jsonb, own_team boolean, left_out jsonb)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  with who as materialized (
    select p.id, public.expense_person_name(p.id) as name, public.may(p.id, 'claims.decide') as decides,
           public.may(p.id, 'claims.handle') as handles
    from public.profiles p
  ),
  finals as materialized (select h as id from public.named_holders('claims.decide') h),
  payers as materialized (select h as id from public.named_holders('claims.handle') h)
  select c.id,
    -- With whoever approves its category, as the category's list says it; with its own team, by name (0422).
    case when now_.category is not null
      then public.asked_names(null, now_.category, array(select f from public.expense_claim_first_people(c.id) f))
      else coalesce((select array_agg(w.name order by w.name) from who w where w.id in (select f from public.expense_claim_first_people(c.id) f)), '{}')
    end,
    auth.uid() in (select f from public.expense_claim_first_people(c.id) f),
    -- Whoever is on the list; with none of them left to ask, whoever else may (0422).
    public.asked_names('claims.decide', null, coalesce(
      (select array_agg(f.id) from finals f where f.id is distinct from c.raised_by and f.id is distinct from c.owed_to and f.id is distinct from c.checked_by),
      (select array_agg(w.id) from who w
       where w.decides and w.id is distinct from c.raised_by and w.id is distinct from c.owed_to and w.id is distinct from c.checked_by))),
    public.asked_names('claims.handle', null, coalesce(
      (select array_agg(f.id) from payers f where f.id is distinct from c.raised_by and f.id is distinct from c.owed_to and f.id is distinct from c.decided_by),
      (select array_agg(w.id) from who w
       where (w.decides or w.handles) and w.id is distinct from c.raised_by and w.id is distinct from c.owed_to and w.id is distinct from c.decided_by))),
    c.stand_in_status, c.stand_in_reason, c.stand_in_suggested,
    public.expense_person_name(c.stand_in_suggested), public.expense_person_name(c.stand_in),
    coalesce((select jsonb_agg(jsonb_build_object('id', t.category_id, 'name', t.name, 'done', t.done,
      -- Its teams that ask everybody on them, having no Head (0422): a preview works out whose turn it is from these.
      'whole_teams', (select coalesce(jsonb_agg(x), '[]'::jsonb) from public.expense_claim_categories k cross join lateral unnest(k.approver_teams) x
                      where k.id = t.category_id and not public.team_has_head(x))) order by t.sort) from public.expense_claim_category_stages(c.id) t), '[]'::jsonb),
    -- Whether the raiser's own team has somebody to ask, after a category's approvers if there are any (0421).
    not public.is_head_of(c.raised_by, c.department_id) and exists (select 1 from public.user_roles r
            where r.department_id = c.department_id and r.role_type in ('department_head', 'assisting_head')
              and r.user_id is distinct from c.raised_by and r.user_id is distinct from c.owed_to
              and not public.account_is_blocked(r.user_id)),
    -- Whoever is on the list of the step it is at and is ruled out of this one, and why (0432).
    case
      when c.status = 'approved' and not c.church_card then public.asked_left_out('claims.handle', array(select id from payers),
        jsonb_build_array(jsonb_build_object('id', c.decided_by, 'why', 'approved'), jsonb_build_object('id', c.raised_by, 'why', 'raised'), jsonb_build_object('id', c.owed_to, 'why', 'owed')))
      when c.status = 'checked' or (c.status = 'raised' and not exists (select 1 from public.expense_claim_first_people(c.id))) then public.asked_left_out('claims.decide', array(select id from finals),
        jsonb_build_array(jsonb_build_object('id', c.checked_by, 'why', 'first'), jsonb_build_object('id', c.raised_by, 'why', 'raised'), jsonb_build_object('id', c.owed_to, 'why', 'owed')))
      else '[]'::jsonb
    end
  from public.expense_claims c
  cross join lateral (select public.expense_claim_category_now(c.id) as category) now_
  where public.expense_claim_readable(auth.uid(), c.id)
$function$;

drop function if exists public.purchase_stages();
CREATE OR REPLACE FUNCTION public.purchase_stages()
 RETURNS TABLE(request_id uuid, head_people text[], second_people text[], buy_people text[], mine boolean, claim jsonb, left_out jsonb)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  with owner_ as (select exists (select 1 from public.app_owner o where o.user_id = auth.uid()) as is_owner),
  buyers as materialized (select h as id from public.named_holders('buy.purchase') h),
  approvers as materialized (select h as id from public.named_holders('buy.approve') h)
  select r.id,
    -- Its team's Heads by name; with none to ask it goes to the approvers, as their list says them (0422).
    case when exists (select 1 from public.purchase_head_people(r.id) h join public.user_roles u on u.user_id = h
                      where u.department_id = r.department_id and u.role_type in ('department_head', 'assisting_head'))
      then (select array_agg(public.expense_person_name(h) order by public.expense_person_name(h)) from public.purchase_head_people(r.id) h)
      else public.asked_names('buy.approve', null, array(select h from public.purchase_head_people(r.id) h))
    end,
    public.asked_names('buy.approve', null, array(select a.id from approvers a
      where a.id is distinct from r.requested_by and a.id is distinct from r.submitted_by and a.id is distinct from r.head_by)),
    public.asked_names('buy.purchase', null, array(select b.id from buyers b)),
    case r.step
      when 'head' then auth.uid() in (select h from public.purchase_head_people(r.id) h) or (select is_owner from owner_)
      when 'second' then (select is_owner from owner_)
        or (public.may(auth.uid(), 'buy.approve') and auth.uid() is distinct from r.requested_by and auth.uid() is distinct from r.submitted_by
            and auth.uid() is distinct from r.head_by)
      when 'buying' then public.may(auth.uid(), 'buy.purchase')
      else false
    end,
    -- The claim that asks for it back (0427): one not approved, or withdrawn, leaves it free to be claimed again.
    (select jsonb_build_object('id', c.id, 'number', c.number, 'by', c.raised_by_name, 'status', c.status, 'opens', public.expense_claim_readable(auth.uid(), c.id))
     from public.expense_claims c where c.purchase_id = r.id and c.status <> 'rejected' limit 1),
    -- Whoever is on the approvers' list and is ruled out of this one, and why (0432): at their own step, or at the
    -- team's check when the team has nobody to ask and it goes to them.
    case
      when r.step = 'second' or (r.step = 'head' and not exists (select 1 from public.purchase_head_people(r.id) h join public.user_roles u on u.user_id = h
                                                                 where u.department_id = r.department_id and u.role_type in ('department_head', 'assisting_head')))
      then public.asked_left_out('buy.approve', array(select id from approvers), jsonb_build_array(
        jsonb_build_object('id', case when r.step = 'second' then r.head_by end, 'why', 'checked'),
        jsonb_build_object('id', r.requested_by, 'why', 'asked'), jsonb_build_object('id', r.submitted_by, 'why', 'sent')))
      else '[]'::jsonb
    end
  from public.purchase_requests r
  where r.step is not null and public.purchase_readable(auth.uid(), r.id)
$function$;

-- The form says it before the claim is sent.
CREATE OR REPLACE FUNCTION public.expense_claim_route(p_department uuid, p_owed_to uuid DEFAULT NULL::uuid, p_categories uuid[] DEFAULT NULL::uuid[])
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select jsonb_build_object(
    -- Who its categories go to before the raiser's own team (0421).
    'category', coalesce((
      select jsonb_agg(jsonb_build_object('name', t.name, 'people', t.people) order by t.position, t.name) from (
        select k.name, k.position, public.asked_names(null, k.id, array_agg(x.id)) as people
        from public.expense_claim_categories k
        cross join lateral public.expense_category_people(k.id) x(id)
        where k.id = any(p_categories) and x.id is distinct from auth.uid() and x.id is distinct from p_owed_to
        group by k.id, k.name, k.position) t), '[]'::jsonb),
    'first', coalesce((
      select jsonb_agg(n order by n) from (
        select distinct public.expense_person_name(r.user_id) as n
        from public.user_roles r
        where not public.is_head_of(auth.uid(), p_department) and r.department_id = p_department and r.role_type in ('department_head', 'assisting_head')
          and r.user_id is distinct from auth.uid() and r.user_id is distinct from p_owed_to
          and not public.account_is_blocked(r.user_id)) s), '[]'::jsonb),
    'final', to_jsonb(public.asked_names('claims.decide', null, coalesce(
      (select array_agg(h) from public.named_holders('claims.decide') h where h is distinct from auth.uid() and h is distinct from p_owed_to),
      (select array_agg(p.id) from public.profiles p
       where p.id is distinct from auth.uid() and p.id is distinct from p_owed_to and public.may(p.id, 'claims.decide'))))),
    -- Whoever is on that list and is ruled out of this one, and why (0432).
    'left_out', public.asked_left_out('claims.decide', array(select h from public.named_holders('claims.decide') h),
      jsonb_build_array(jsonb_build_object('id', auth.uid(), 'why', 'raised'), jsonb_build_object('id', p_owed_to, 'why', 'owed'))),
    -- Who somebody they lead may not name as owed it: expense_claim_raise() refuses, so the form does not offer them.
    'not_owed', coalesce((
      select jsonb_agg(distinct r.user_id)
      from public.user_roles r
      where r.department_id = p_department and r.role_type in ('department_head', 'assisting_head')
        and not public.expense_claims_sees_all(auth.uid())
        and not exists (select 1 from public.user_roles me where me.user_id = auth.uid() and me.department_id = p_department and me.role_type in ('department_head', 'assisting_head'))), '[]'::jsonb))
  where auth.uid() is not null and public.may(auth.uid(), 'claims.raise')
    and (public.expense_on_team(auth.uid(), p_department) or public.expense_claims_sees_all(auth.uid())
         -- Claiming back what they bought for a team they are not on (0427).
         or exists (select 1 from public.purchase_requests r where r.department_id = p_department and r.step = 'bought' and public.purchase_claimable(auth.uid(), r.id)))
$function$;

revoke all on function public.expense_claim_stages() from public, anon;
grant execute on function public.expense_claim_stages() to authenticated;
revoke all on function public.purchase_stages() from public, anon;
grant execute on function public.purchase_stages() to authenticated;
revoke all on function public.expense_claim_route(uuid, uuid, uuid[]) from public, anon;
grant execute on function public.expense_claim_route(uuid, uuid, uuid[]) to authenticated;

notify pgrst, 'reload schema';
select public.migration_done(432, '0432_a_list_left_out_is_said_with_why', 'abced00ca4ef205c2ff8df71e3d381725ef03cff9b28c5e5a466ca1be68c19ae');
