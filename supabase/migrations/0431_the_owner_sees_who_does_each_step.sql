-- The Owner sees who does each step of an expense claim and a purchase request, and where they have it from.
--
-- The Owner, 26 December 2026: "show the breakdown at the very bottom ... which shows each stage and who all can
-- approve it etc. That way i know which person or team I've opened access to ... Since the people or teams can change
-- let's make this properly dynamic". Nothing is stored: each answer asks what the steps themselves ask
-- (may(), named_holders(), expense_category_people(), who leads each team), so it is right the moment a list changes.
-- For the Owner alone: it puts names beside rights nobody else is shown together.

-- Everybody who may do one thing, by where they have it from. `asked`: the step goes to them and emails them. The rest
-- may do it and are left alone, as named_holders() decides.
create or replace function public.approval_sources(p_cap text)
returns jsonb
language sql
stable
security definer
set search_path = public
as $function$
  with who as materialized (
    select p.id, public.expense_person_name(p.id) as name from public.profiles p where public.may(p.id, p_cap)
  ),
  asked as materialized (select h as id from public.named_holders(p_cap) h),
  given as materialized (
    select g.user_id, g.department_id, g.leads_only from public.permission_grants g
    where g.capability = p_cap and (g.expires_at is null or g.expires_at > now())
  ),
  named as materialized (
    -- A team given it stays in the answer with nobody on it: the step has been opened to it, and reaches nobody yet.
    select 1 as at, case when g.leads_only then 'heads' else 'team' end as kind, d.name as source, w.id
    from given g
    join public.departments d on d.id = g.department_id
    left join who w on exists (select 1 from public.user_roles r where r.user_id = w.id and r.department_id = d.id
                                and r.role_type in ('department_head', 'assisting_head'))
                    or (not g.leads_only and exists (select 1 from public.department_members m where m.user_id = w.id and m.department_id = d.id))
    union all
    select 2, 'person', null, w.id from who w where exists (select 1 from given g where g.user_id = w.id)
    union all
    select 3, 'pastors', null, w.id from who w where public.is_pastor(w.id) and public.permission_reach('pastor', p_cap) <> 'none'
  ),
  every as (
    select * from named
    union all
    select case x.kind when 'role' then 4 when 'owner' then 5 else 6 end, x.kind, null, x.id
    from (
      select w.id, case when exists (select 1 from public.app_owner o where o.user_id = w.id) then 'owner'
                        when exists (select 1 from public.user_roles r where r.user_id = w.id and r.role_type = 'admin') then 'admins'
                        else 'role' end as kind
      from who w where not exists (select 1 from named n where n.id = w.id)
    ) x
  ),
  rows as (
    select e.at, e.kind, e.source, (e.id is null or e.id in (select a.id from asked a)) as asked,
      coalesce(jsonb_agg(w.name order by w.name) filter (where w.id is not null), '[]'::jsonb) as people
    from every e left join who w on w.id = e.id
    group by 1, 2, 3, 4
  )
  select coalesce(jsonb_agg(jsonb_build_object('kind', r.kind, 'source', r.source, 'asked', r.asked, 'people', r.people)
                            order by r.asked desc, r.at, r.source), '[]'::jsonb)
  from rows r
$function$;

revoke all on function public.approval_sources(text) from public, anon, authenticated;

create or replace function public.approval_breakdown(p_page text)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $function$
declare
  v_buys boolean := p_page = 'purchases';
  v_heads jsonb;
begin
  if not exists (select 1 from public.app_owner o where o.user_id = auth.uid()) then
    raise exception 'This is for the Owner.' using errcode = '42501';
  end if;
  if p_page is null or p_page not in ('claims', 'purchases') then
    raise exception 'There is no page called %.', coalesce(p_page, 'nothing') using errcode = '22023';
  end if;

  -- Every team, and who approves first for it. The same people as purchase_head_people() and expense_claim_first_people(),
  -- before the one request in hand rules anybody out: change those and change this.
  select coalesce(jsonb_agg(jsonb_build_object('team', d.name, 'people', h.people) order by d.name), '[]'::jsonb) into v_heads
  from public.departments d
  cross join lateral (
    select coalesce(jsonb_agg(public.expense_person_name(x.user_id) order by x.assists, public.expense_person_name(x.user_id)), '[]'::jsonb) as people
    from (
      select r.user_id, min(case r.role_type when 'department_head' then 0 else 1 end) as assists
      from public.user_roles r
      where r.department_id = d.id and r.role_type in ('department_head', 'assisting_head') and not public.account_is_blocked(r.user_id)
        and (not v_buys or public.may(r.user_id, 'inv.purchase_decide', d.id))
      group by r.user_id
    ) x
  ) h;

  if v_buys then
    return jsonb_build_object(
      'heads', v_heads,
      'approve', public.approval_sources('buy.approve'),
      'buy', public.approval_sources('buy.purchase'),
      'office', public.approval_sources('buy.office'),
      -- Emailed once it is bought, on a list or not (0420).
      'pastors', (select coalesce(jsonb_agg(public.expense_person_name(p.id) order by public.expense_person_name(p.id)), '[]'::jsonb)
                  from public.profiles p where public.is_pastor(p.id) and not public.account_is_blocked(p.id)));
  end if;

  return jsonb_build_object(
    'heads', v_heads,
    'approve', public.approval_sources('claims.decide'),
    'pay', public.approval_sources('claims.handle'),
    -- Each category with approvers of its own (0421), by where they are named. One whose approvers are all gone is
    -- still said, with nobody: its claims go straight to the Team Head.
    'categories', (
      select coalesce(jsonb_agg(jsonb_build_object('category', k.name, 'kind', s.kind, 'source', s.source, 'people', (
          select coalesce(jsonb_agg(public.expense_person_name(p) order by public.expense_person_name(p)), '[]'::jsonb)
          from public.expense_category_people(k.id) p
          where case s.kind
            when 'person' then p = any(k.approver_people)
            when 'pastors' then public.is_pastor(p)
            when 'heads' then exists (select 1 from public.user_roles r where r.user_id = p and r.department_id = s.team and r.role_type in ('department_head', 'assisting_head'))
            else exists (select 1 from public.department_members m where m.user_id = p and m.department_id = s.team) end
        )) order by k.position, k.name, s.at, s.source), '[]'::jsonb)
      from public.expense_claim_categories k
      cross join lateral (
        select 1 as at, case when public.team_has_head(d.id) then 'heads' else 'team' end as kind, d.name as source, d.id as team
        from public.departments d where d.id = any(k.approver_teams)
        union all select 2, 'person', null, null where cardinality(k.approver_people) > 0
        union all select 3, 'pastors', null, null where k.approver_pastors
      ) s
      where not k.hidden),
    -- Whoever listed an address is emailed every claims bell they get (0345). Names only: the addresses are theirs alone.
    'listed', (select coalesce(jsonb_agg(public.expense_person_name(t.user_id) order by public.expense_person_name(t.user_id)), '[]'::jsonb)
               from (select distinct e.user_id from public.expense_claim_email_to e) t));
end;
$function$;

revoke all on function public.approval_breakdown(text) from public, anon;
grant execute on function public.approval_breakdown(text) to authenticated;

notify pgrst, 'reload schema';
select public.migration_done(431, '0431_the_owner_sees_who_does_each_step', 'cab4021ce90c35179b7898f5bfb7b48ffc384e2e6b66072e1838669f36626f5b');
