-- 0424: a Team Head gives their own request the Team Head's approval.
--
-- The Owner, 26 December 2026: "if it's a team head raising the request, they themselves can approve the needful that
-- requires team heads approval", having sent a purchase request that went to their Assisting Head. Asked, the same for claims.
--
-- A purchase request a Team Head sends goes to that Head alone to check its price: the link, the proof and why it is the
-- best buy are still needed. A claim a Team Head raises goes past the team's step to the final approvers. Somebody else still
-- approves each after that, as before, and a claim's category approvers still come first. An Assisting Head's own goes to
-- the Team Head, as it did.

create or replace function public.is_head_of(p_user uuid, p_team uuid)
returns boolean
language sql
stable
security definer
set search_path to 'public'
as $function$
  select exists (select 1 from public.user_roles r where r.user_id = p_user and r.department_id = p_team and r.role_type = 'department_head')
$function$;

-- Who checks the price: the team's Heads and Assisting Heads who may decide its requests; only the Head who sent it, when
-- one did. An Assisting Head never checks their own. With none, the Secondary Approvers check it, and another of them
-- approves it; with nobody there either, the Owner.
create or replace function public.purchase_head_people(p_request uuid)
returns setof uuid
language sql
stable
security definer
set search_path = public
as $function$
  with r as (select * from public.purchase_requests where id = p_request),
  heads as (
    select distinct u.user_id as id
    from r join public.user_roles u on u.department_id = r.department_id and u.role_type in ('department_head', 'assisting_head')
    where (u.role_type = 'department_head' or (u.user_id is distinct from r.requested_by and u.user_id is distinct from r.submitted_by))
      and public.may(u.user_id, 'inv.purchase_decide', r.department_id)
  ),
  others as (
    select h as id from public.named_holders('buy.approve') h, r
    where h is distinct from r.requested_by and h is distinct from r.submitted_by
  )
  select h.id from heads h, r where h.id = r.submitted_by or not exists (select 1 from heads s where s.id = r.submitted_by)
  union
  select id from others where not exists (select 1 from heads)
  union
  select o.user_id from public.app_owner o, r where not exists (select 1 from heads) and not exists (select 1 from others)
$function$;

create or replace function public.purchase_send(p_request uuid, p_details jsonb)
returns void
language plpgsql
security definer
set search_path = public
as $function$
declare
  uid uuid := auth.uid();
  r public.purchase_requests%rowtype;
  who uuid[];
  v_responsible uuid := nullif(p_details->>'responsible_id', '')::uuid;
  v_cost numeric := nullif(p_details->>'estimated_cost', '')::numeric;
  v_count integer := nullif(p_details->>'quantity', '')::integer;
  v_url text := nullif(btrim(p_details->>'product_url'), '');
  v_supplier text := nullif(btrim(p_details->>'supplier'), '');
  said text;
begin
  select * into r from public.purchase_requests where id = p_request for update;
  if not found or not public.may(uid, 'inv.purchase_ask', r.department_id) then
    raise exception 'Only somebody on the team may send its purchase requests.' using errcode = '42501';
  end if;
  if not ((r.step is null and r.status in ('requested', 'declined')) or r.step = 'declined') then
    raise exception 'This has been sent already.' using errcode = '22023';
  end if;
  if nullif(btrim(p_details->>'item_name'), '') is null then raise exception 'Say what is needed.' using errcode = '22023'; end if;
  if char_length(btrim(p_details->>'item_name')) > 160 then raise exception 'Keep what is needed under 160 characters; the detail goes below it.' using errcode = '22023'; end if;
  if v_count is null or v_count not between 1 and 999 then raise exception 'Say how many, up to 999.' using errcode = '22023'; end if;
  if v_cost is null or v_cost <= 0 or v_cost * v_count > 1000000 then raise exception 'Say roughly what one costs.' using errcode = '22023'; end if;
  if nullif(btrim(p_details->>'specs'), '') is null then raise exception 'Describe exactly what is needed: size, model, colour, what it must do.' using errcode = '22023'; end if;
  if nullif(btrim(p_details->>'reason'), '') is null then raise exception 'Say why it is needed.' using errcode = '22023'; end if;
  if char_length(btrim(p_details->>'reason')) > 1000 then raise exception 'Keep why it is needed under 1,000 characters.' using errcode = '22023'; end if;
  if nullif(btrim(p_details->>'location'), '') is null then raise exception 'Say where it will be kept.' using errcode = '22023'; end if;
  if nullif(btrim(p_details->>'insurance'), '') is null then raise exception 'Say what insurance or protection it needs, or that it needs none.' using errcode = '22023'; end if;
  if v_url is null and v_supplier is null then raise exception 'Give a link to it, or the name of the shop.' using errcode = '22023'; end if;
  if v_url is not null and v_url !~* '^https?://' then raise exception 'A link starts with https://' using errcode = '22023'; end if;
  if v_responsible is null or not exists (select 1 from public.profiles p where p.id = v_responsible) or public.account_is_blocked(v_responsible) then
    raise exception 'Choose who will be responsible for it.' using errcode = '22023';
  end if;
  update public.purchase_requests set
    item_name = btrim(p_details->>'item_name'), quantity = v_count, estimated_cost = v_cost, product_url = v_url, supplier = v_supplier,
    specs = btrim(p_details->>'specs'), reason = btrim(p_details->>'reason'), location = btrim(p_details->>'location'), insurance = btrim(p_details->>'insurance'),
    responsible_id = v_responsible,
    step = 'head', status = 'requested', number = coalesce(number, nextval('public.purchase_request_number')::integer),
    submitted_by = uid, submitted_at = now(),
    decided_by = null, decided_at = null, decision_note = null,
    head_by = null, head_at = null, head_total = null, head_url = null, head_note = null,
    second_by = null, second_at = null, second_note = null
  where id = p_request
  returning * into r;
  insert into public.purchase_request_events (request_id, kind, by_id, by_name) values (p_request, 'sent', uid, public.expense_person_name(uid));
  who := array(select h from public.purchase_head_people(p_request) h);
  if cardinality(who) = 0 then
    raise exception 'There is nobody to check this request yet. Ask the Owner to add Secondary Approvers.' using errcode = '22023';
  end if;
  said := public.expense_person_name(uid) || ' sent purchase request ' || r.number || ' for ' || r.item_name || '. Check its price and link.';
  perform public.purchase_tell(who, uid, p_request, said);
  perform public.purchase_tell(array[r.responsible_id], uid, p_request, public.expense_person_name(uid) || ' named you as responsible for ' || r.item_name || ', on purchase request ' || r.number || '.');
  -- Not to a Head who has just sent it themselves (0424).
  perform public.purchase_mail(array_remove(who, uid), p_request, 'To check', said, 'You are sent this because you check this team''s purchase requests.');
end;
$function$;

create or replace function public.expense_claim_first_people(p_claim uuid)
returns setof uuid language sql stable security definer set search_path to 'public' as $function$
  select x.id
  from public.expense_claims c
  cross join lateral (select public.expense_claim_category_now(c.id) as category) w
  cross join lateral (
    select c.stand_in as id where c.stand_in_status = 'set' and c.stand_in is not null
    union
    -- Whoever its category goes to, while it is with them (0421); then the raiser's own team.
    select p from public.expense_category_people(w.category) p
    union
    select r.user_id from public.user_roles r
    where w.category is null and not public.is_head_of(c.raised_by, c.department_id) and r.department_id = c.department_id and r.role_type in ('department_head', 'assisting_head')
  ) x
  where c.id = p_claim and x.id is distinct from c.raised_by and x.id is distinct from c.owed_to
    and not public.account_is_blocked(x.id)
$function$;

CREATE OR REPLACE FUNCTION public.expense_claim_stages()
 RETURNS TABLE(claim_id uuid, first_people text[], first_mine boolean, final_people text[], pay_people text[], stand_in_status text, stand_in_reason text, stand_in_suggested uuid, stand_in_suggested_name text, stand_in_name text, categories jsonb, own_team boolean)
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
              and not public.account_is_blocked(r.user_id))
  from public.expense_claims c
  cross join lateral (select public.expense_claim_category_now(c.id) as category) now_
  where public.expense_claim_readable(auth.uid(), c.id)
$function$;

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
    -- Who somebody they lead may not name as owed it: expense_claim_raise() refuses, so the form does not offer them.
    'not_owed', coalesce((
      select jsonb_agg(distinct r.user_id)
      from public.user_roles r
      where r.department_id = p_department and r.role_type in ('department_head', 'assisting_head')
        and not public.expense_claims_sees_all(auth.uid())
        and not exists (select 1 from public.user_roles me where me.user_id = auth.uid() and me.department_id = p_department and me.role_type in ('department_head', 'assisting_head'))), '[]'::jsonb))
  where auth.uid() is not null and public.may(auth.uid(), 'claims.raise')
    and (public.expense_on_team(auth.uid(), p_department) or public.expense_claims_sees_all(auth.uid()))
$function$;

revoke all on function public.is_head_of(uuid, uuid) from public, anon, authenticated;
revoke all on function public.purchase_head_people(uuid) from public, anon, authenticated;
revoke all on function public.expense_claim_first_people(uuid) from public, anon, authenticated;
revoke all on function public.purchase_send(uuid, jsonb) from public, anon;
grant execute on function public.purchase_send(uuid, jsonb) to authenticated;
revoke all on function public.expense_claim_stages() from public, anon;
grant execute on function public.expense_claim_stages() to authenticated;
revoke all on function public.expense_claim_route(uuid, uuid, uuid[]) from public, anon;
grant execute on function public.expense_claim_route(uuid, uuid, uuid[]) to authenticated;

notify pgrst, 'reload schema';
select public.migration_done(424, '0424_a_team_head_approves_their_own_for_the_team', '23a0985817197e8f1d3cb45f436551a4498c88e5e246a4c991717222e96d7d15');
