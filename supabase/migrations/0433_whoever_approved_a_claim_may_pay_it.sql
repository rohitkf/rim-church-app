-- Whoever approved a claim may pay it, and a category passed over is said, with why.
--
-- The Owner, 26 December 2026: "whoever is final apporovers and in accounts (even if they're same person) they xan approve
-- as well. It's fine." From 0351 whoever gave the final approval could not also mark the claim paid; that is taken away
-- here, everywhere it was asked. The rest stays: nobody deals with a claim they raised or are owed, and whoever gave the
-- first approval does not give the final one, the Owner aside.
--
-- And: "Fix the category one too, where Reji raises it." A category whose only approver raised the claim, or is owed it,
-- is passed over, and nothing said so.

drop function if exists public.asked_left_out(text, uuid[], jsonb);
-- As 0432 had it, and for a category's own approvers too, naming the category.
create or replace function public.asked_left_out(p_cap text, p_holders uuid[], p_out jsonb, p_category uuid default null)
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
    select public.asked_names(p_cap, p_category, array(select h from unnest(p_holders) h where h not in (select id from ruled_out))) as names
  )
  select coalesce(jsonb_agg(jsonb_strip_nulls(jsonb_build_object('list', n.name, 'name', public.expense_person_name(r.id), 'why', r.why,
    'for', (select k.name from public.expense_claim_categories k where k.id = p_category))) order by n.name, r.at), '[]'::jsonb)
  from ruled_out r
  cross join still s
  cross join lateral unnest(public.asked_names(p_cap, p_category, array[r.id])) n(name)
  where n.name <> all (s.names)
$function$;

revoke all on function public.asked_left_out(text, uuid[], jsonb, uuid) from public, anon, authenticated;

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
      (select array_agg(f.id) from payers f where f.id is distinct from c.raised_by and f.id is distinct from c.owed_to),
      (select array_agg(w.id) from who w
       where (w.decides or w.handles) and w.id is distinct from c.raised_by and w.id is distinct from c.owed_to))),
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
    -- Whoever is on the list of the step it is at and is ruled out of this one, and why (0432): first the category it is
    -- with, and any category passed over because nobody else approves for it (0433).
    (select coalesce(jsonb_agg(o.said order by k.position, k.name), '[]'::jsonb)
     from public.expense_claim_categories k
     cross join lateral jsonb_array_elements(public.asked_left_out(null, array(select x from public.expense_category_people(k.id) x),
       jsonb_build_array(jsonb_build_object('id', c.raised_by, 'why', 'raised'), jsonb_build_object('id', c.owed_to, 'why', 'owed')), k.id)) o(said)
     where c.status = 'raised' and k.id in (select i.category_id from public.expense_claim_items i where i.claim_id = c.id) and k.id <> all(c.category_ok)
       and (k.id is not distinct from now_.category or k.id not in (select t.category_id from public.expense_claim_category_stages(c.id) t)))
    || case
      when c.status = 'approved' and not c.church_card then public.asked_left_out('claims.handle', array(select id from payers),
        jsonb_build_array(jsonb_build_object('id', c.raised_by, 'why', 'raised'), jsonb_build_object('id', c.owed_to, 'why', 'owed')))
      when c.status = 'checked' or (c.status = 'raised' and not exists (select 1 from public.expense_claim_first_people(c.id))) then public.asked_left_out('claims.decide', array(select id from finals),
        jsonb_build_array(jsonb_build_object('id', c.checked_by, 'why', 'first'), jsonb_build_object('id', c.raised_by, 'why', 'raised'), jsonb_build_object('id', c.owed_to, 'why', 'owed')))
      else '[]'::jsonb
    end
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
    -- Whoever is on a category's list or that one and is ruled out of this one, and why (0432, 0433).
    'left_out', (select coalesce(jsonb_agg(o.said order by k.position, k.name), '[]'::jsonb)
      from public.expense_claim_categories k
      cross join lateral jsonb_array_elements(public.asked_left_out(null, array(select x from public.expense_category_people(k.id) x),
        jsonb_build_array(jsonb_build_object('id', auth.uid(), 'why', 'raised'), jsonb_build_object('id', p_owed_to, 'why', 'owed')), k.id)) o(said)
      where k.id = any(p_categories)) || public.asked_left_out('claims.decide', array(select h from public.named_holders('claims.decide') h),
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

CREATE OR REPLACE FUNCTION public.expense_claim_step(p_claim uuid, p_step text, p_note text DEFAULT NULL::text)
 RETURNS text
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  uid uuid := auth.uid();
  c public.expense_claims%rowtype;
  me text;
  note text := nullif(btrim(coalesce(p_note, '')), '');
  handles boolean;
  decides boolean;
  is_owner boolean := exists (select 1 from public.app_owner o where o.user_id = auth.uid());
  -- Whoever gives the first approval (0416): the team's Head or Assisting Head, or who stands in for them.
  gives_first boolean;
  at_first boolean;
  label text;
  -- The category whose approvers it is with, if it is (0421).
  v_cat uuid;
  v_cat_name text;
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
  gives_first := uid in (select f from public.expense_claim_first_people(p_claim) f);
  -- Still with the team: raised, or asked about before anybody approved it.
  at_first := (c.status = 'raised' or (c.status = 'question' and c.held_status = 'raised'))
              and exists (select 1 from public.expense_claim_first_people(p_claim));
  if not (handles or decides or (gives_first and at_first)) then
    raise exception 'Dealing with expense claims is not open to you.' using errcode = '42501';
  end if;
  -- Nobody deals with a claim they raised or are owed, bar the Owner.
  if (c.raised_by = uid or c.owed_to = uid) and not is_owner then
    raise exception 'Somebody else has to deal with a claim of your own.' using errcode = '42501';
  end if;
  if note is not null and char_length(note) > 1000 then
    raise exception 'Keep it under 1,000 characters.' using errcode = '22023';
  end if;
  me := public.expense_person_name(uid);
  label := 'Claim ' || c.number || ' (' || public.expense_money(c.amount_pence) || ')';

  case p_step
    -- The first approval (0416): the team's, before anybody final sees it.
    when 'check' then
      if c.status <> 'raised' then
        raise exception 'The first approval is given while the claim is waiting.' using errcode = '22023';
      end if;
      if not at_first then
        raise exception 'This claim has no Team Head to approve it first, so it goes straight to the final approvers.' using errcode = '22023';
      end if;
      if not gives_first and not is_owner then
        raise exception 'The first approval is for %. A final approver can choose somebody to stand in for them.', public.expense_claim_names(array(select f from public.expense_claim_first_people(p_claim) f)) using errcode = '42501';
      end if;
      if public.expense_claim_receipt_missing(p_claim) then
        raise exception 'Something on this claim has no receipt and no reason for it: ask % for one before approving.', c.raised_by_name using errcode = '22023';
      end if;
      -- With a category's approvers first (0421): one approval sends it on to the next, and whoever is asked for both gives both at once.
      v_cat := public.expense_claim_category_now(p_claim);
      if v_cat is not null then
        while v_cat is not null loop
          update public.expense_claims
             set category_ok = category_ok || v_cat, stand_in_status = null, stand_in = null, stand_in_set_by = null,
                 stand_in_reason = null, stand_in_suggested = null, updated_at = now()
           where id = p_claim;
          v_cat_name := (select k.name from public.expense_claim_categories k where k.id = v_cat);
          insert into public.expense_claim_events (claim_id, kind, by_id, by_name, note)
          values (p_claim, 'category_approved', uid, me, concat_ws(': ', v_cat_name, note));
          v_cat := public.expense_claim_category_now(p_claim);
          exit when uid not in (select f from public.expense_claim_first_people(p_claim) f);
        end loop;
        if exists (select 1 from public.expense_claim_first_people(p_claim))
           and (v_cat is not null or uid not in (select f from public.expense_claim_first_people(p_claim) f)) then
          perform public.expense_tell(c.raised_by, uid, p_claim, label || ' was approved for ' || v_cat_name || ' by ' || me || '. It is now with '
            || public.expense_claim_names(array(select f from public.expense_claim_first_people(p_claim) f)) || '.');
          perform public.expense_tell_reviewers('any', uid, p_claim, label || ' from ' || c.raised_by_name || ' was approved for ' || v_cat_name || ' by ' || me || ' and is now for you to approve.');
          return 'raised';
        end if;
        -- No Team Head to ask after them: theirs is the first approval, so somebody else gives the final one.
        if not exists (select 1 from public.expense_claim_first_people(p_claim)) then
          update public.expense_claims set status = 'checked', checked_by = uid, checked_at = now(), updated_at = now() where id = p_claim;
          perform public.expense_tell(c.raised_by, uid, p_claim, label || ' was approved for ' || v_cat_name || ' by ' || me || '. It is now with the final approvers.');
          perform public.expense_tell_reviewers('claims.decide', uid, p_claim, label || ' from ' || c.raised_by_name || ' was approved for ' || v_cat_name || ' by ' || me || ' and needs your final approval.');
          return 'checked';
        end if;
      end if;
      update public.expense_claims
         set status = 'checked', checked_by = uid, checked_at = now(), updated_at = now(),
             stand_in_status = nullif(stand_in_status, 'asked')
       where id = p_claim;
      v_next := 'checked';
      perform public.expense_tell(c.raised_by, uid, p_claim, label || ' was approved by ' || me || '. It is now with the final approvers.');
      perform public.expense_tell_reviewers('claims.decide', uid, p_claim, label || ' from ' || c.raised_by_name || ' was approved by ' || me || ' and needs your final approval.');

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
        raise exception 'The final approval is for the final approvers.' using errcode = '42501';
      end if;
      if c.status not in ('raised', 'checked') then
        raise exception 'Only a waiting claim is approved.' using errcode = '22023';
      end if;
      if at_first then
        raise exception 'The team approves this claim first: it is with %.', public.expense_claim_names(array(select f from public.expense_claim_first_people(p_claim) f)) using errcode = '22023';
      end if;
      -- Two people approve every claim (0416): whoever gave the first approval does not give the final one, the Owner aside.
      if c.checked_by = uid and not is_owner then
        raise exception 'You gave the first approval, so somebody else gives the final one.' using errcode = '42501';
      end if;
      -- A receipt or a reason for each item whose category expects one (0352: an honorarium does not; 0403: item by item).
      if public.expense_claim_receipt_missing(p_claim) then
        raise exception 'Something on this claim has no receipt and no reason for it: ask % for one before approving.', c.raised_by_name using errcode = '22023';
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
      perform public.expense_tell_reviewers('claims.handle', uid, p_claim, label || ' from ' || c.raised_by_name
        || case when c.church_card then ' is approved. The church card paid, so there is nothing to pay back.' else ' is approved and ready to pay.' end);

    when 'reject' then
      if not decides and not (gives_first and at_first) then
        raise exception 'Rejecting is for whoever the claim is with.' using errcode = '42501';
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
      if not (handles or decides) then
        raise exception 'Marking a claim paid is for the accounts and the final approvers.' using errcode = '42501';
      end if;
      if c.church_card then
        raise exception 'The church card paid for this, so there is nothing to pay back. Close it once it is approved.' using errcode = '22023';
      end if;
      if c.status <> 'approved' then
        raise exception 'A claim is paid once it is approved.' using errcode = '22023';
      end if;
      -- Whoever approved it may be who pays it (0433).
      update public.expense_claims set status = 'paid', paid_by = uid, paid_at = now(), updated_at = now() where id = p_claim;
      v_next := 'paid';
      perform public.expense_tell(c.owed_to, uid, p_claim, public.expense_money(c.amount_pence) || ' has been paid to the account ending ' || c.account_last4 || ' — ' || left(c.what_for, 60) || '.');
      if c.owed_to is distinct from c.raised_by then
        perform public.expense_tell(c.raised_by, uid, p_claim, label || ' for ' || c.owed_to_name || ' has been paid.');
      end if;
      perform public.expense_tell_reviewers('claims.decide', uid, p_claim, label || ' from ' || c.raised_by_name || ' has been paid by ' || me || ' and is ready to close.');
      -- The whole record, by email, to everybody on the final approvers' list: whoever paid it as well.
      perform public.expense_claim_mail_record(p_claim, false);

    when 'close' then
      if not decides then
        raise exception 'Closing is the Pastor''s.' using errcode = '42501';
      end if;
      -- What the church card paid has nothing left to pay: it is closed once approved.
      if c.status <> (case when c.church_card then 'approved' else 'paid' end) then
        raise exception 'A claim is closed once it is %.', case when c.church_card then 'approved' else 'paid' end using errcode = '22023';
      end if;
      update public.expense_claims set status = 'closed', closed_by = uid, closed_at = now(), updated_at = now() where id = p_claim;
      v_next := 'closed';

    else
      raise exception 'There is no step called %.', p_step using errcode = '22023';
  end case;

  insert into public.expense_claim_events (claim_id, kind, by_id, by_name, note)
  values (p_claim, case p_step when 'check' then 'first_approved' when 'ask' then 'asked' when 'approve' then 'approved'
                               when 'reject' then 'rejected' when 'pay' then 'paid' else 'closed' end,
          uid, me, note);
  return v_next;
end;
$function$;

create or replace function public.expense_claim_with(p_claim uuid)
returns setof uuid
language sql
stable
security definer
set search_path = public
as $function$
  with c as (
    select x.*, x.status = 'raised' and exists (select 1 from public.expense_claim_first_people(x.id)) as with_team
    from public.expense_claims x where x.id = p_claim
  ),
  finals as materialized (
    select h as id from c cross join lateral public.named_holders('claims.decide') h
    where h is distinct from c.raised_by and h is distinct from c.owed_to and h is distinct from c.checked_by
  ),
  payers as materialized (
    select h as id from c cross join lateral public.named_holders('claims.handle') h
    where h is distinct from c.raised_by and h is distinct from c.owed_to
  )
  -- A question, with whoever raised it.
  select c.raised_by from c where c.status = 'question' and c.raised_by is not null
  union
  select f from c cross join lateral public.expense_claim_first_people(c.id) f where c.with_team
  union
  -- The final approvers; also while a Team Head has asked them to choose a stand-in.
  select p.id from c cross join public.profiles p
  where ((c.status in ('raised', 'checked') and not c.with_team) or (c.with_team and c.stand_in_status = 'asked'))
    and (p.id in (select id from finals)
         -- With nobody on the list left to ask, whoever else may.
         or (not exists (select 1 from finals) and public.may(p.id, 'claims.decide')
             and p.id is distinct from c.raised_by and p.id is distinct from c.owed_to and p.id is distinct from c.checked_by))
  union
  select p.id from c cross join public.profiles p
  where c.status = 'approved' and not c.church_card
    and (p.id in (select id from payers)
         or (not exists (select 1 from payers) and (public.may(p.id, 'claims.handle') or public.may(p.id, 'claims.decide'))
             and p.id is distinct from c.raised_by and p.id is distinct from c.owed_to))
$function$;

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
          or (c.owed_to is distinct from uid
              and (uid in (select id from payers)
                   or ((public.may(uid, 'claims.handle') or public.may(uid, 'claims.decide'))
                       and not exists (select 1 from payers p where p.id is distinct from c.raised_by and p.id is distinct from c.owed_to))))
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
          then case when uid = any (coalesce(r.question_to, array[r.submitted_by, r.requested_by, r.responsible_id])) then 'purchase_question' end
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

notify pgrst, 'reload schema';
select public.migration_done(433, '0433_whoever_approved_a_claim_may_pay_it', '1fc9488cb6152d186c8ba45d03643cc1fa7e9a35507db01be601730d47ed312d');
