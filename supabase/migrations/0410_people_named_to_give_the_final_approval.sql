/*
 * 0410 -- people named to give the final approval, each with what they may do
 *
 * The Owner, 21 December 2026: "for the after service checklist, i should
 * also be able to assign who all can mark the final approval (i think we
 * already have this option in teams page. I choose which team can do the
 * final approval. But allow to add people as well and what permissions they
 * have etc)".
 *
 * The final signature on a checklist item has been one team's: whoever is on
 * the team chosen on the Teams page (departments.is_service_flow), and its
 * head (is_service_flow_signer). That stays exactly as it is. Beside it, the
 * church can now name people (checklist_final_approvers), and for each one
 * say what they may do:
 *   signs_pre / signs_during / signs_post -- which part of a checklist they
 *       give the final approval on: before, during or after the service;
 *   may_undo -- whether they may also take a final approval back.
 *
 * **Kept apart from the team's rule on purpose.** is_service_flow_signer()
 * also opens other things to the sign-off team (is_service_coordinator: a
 * team's service metrics, guests' availability, requests to change an
 * answer). Somebody named here gets none of that: only the checklists. So
 * is_service_flow_signer() is not touched, and the places a final approval
 * is decided ask may_sign_off() / may_undo_sign_off() instead, by the item's
 * own part:
 *   - rota_checklist_guard(), which settles every change of stage;
 *   - the row rules on rota_checklist_progress, which let the write reach it;
 *   - checklist_check_all(), which runs past the guard and so asks for itself.
 * And my_readable_assignment_ids() lets a named approver read every team's
 * ticks, as the sign-off team does: there is no approving a list unseen.
 *
 * Who names them: the Owner and Admins, through checklist_final_approver_save
 * and _remove. Each person reads their own row; Admins read them all.
 */

-- 1 -- the people named ----------------------------------------------------------------------
create table if not exists public.checklist_final_approvers (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  signs_pre boolean not null default true,
  signs_during boolean not null default true,
  signs_post boolean not null default true,
  may_undo boolean not null default true,
  added_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  -- Somebody who signs no part is not an approver: take them off instead.
  constraint checklist_final_approvers_signs_something check (signs_pre or signs_during or signs_post)
);
comment on table public.checklist_final_approvers is
  'People named to give the final approval on checklists, beside the sign-off team, and what each may do (0410). Written through checklist_final_approver_save / _remove.';
create index if not exists checklist_final_approvers_added_by on public.checklist_final_approvers (added_by);

alter table public.checklist_final_approvers enable row level security;
drop policy if exists checklist_final_approvers_read on public.checklist_final_approvers;
create policy checklist_final_approvers_read on public.checklist_final_approvers for select to authenticated
  using (user_id = (select auth.uid()) or (select public.is_admin((select auth.uid()))));
drop trigger if exists checklist_final_approvers_live on public.checklist_final_approvers;
create trigger checklist_final_approvers_live after insert or update or delete on public.checklist_final_approvers
  for each statement execute function public.live_table_changed();

-- 2 -- what a named approver may do -------------------------------------------------------------
create or replace function public.final_approver_signs(p_uid uuid, p_phase text)
returns boolean
language sql
stable
security definer
set search_path = public
as $function$
  select exists (
    select 1 from public.checklist_final_approvers f
    where f.user_id = p_uid
      and case p_phase when 'pre' then f.signs_pre when 'during' then f.signs_during when 'post' then f.signs_post else false end
  );
$function$;

-- The same, asked of one item: by the part of the list the item is in.
create or replace function public.final_approver_signs_item(p_uid uuid, p_item uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $function$
  select public.final_approver_signs(p_uid, (select i.phase::text from public.department_role_checklist_items i where i.id = p_item));
$function$;

create or replace function public.is_final_approver(p_uid uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $function$
  select exists (select 1 from public.checklist_final_approvers f where f.user_id = p_uid);
$function$;

-- Whoever may give the final approval on this part of a service's checklists: the sign-off team, as ever, or somebody named for the part.
create or replace function public.may_sign_off(p_uid uuid, p_service uuid, p_phase text)
returns boolean
language sql
stable
security definer
set search_path = public
as $function$
  select public.is_service_flow_signer(p_uid, p_service) or public.final_approver_signs(p_uid, p_phase);
$function$;

-- And whoever may take one back: the sign-off team, or somebody named for the part who may undo.
create or replace function public.may_undo_sign_off(p_uid uuid, p_service uuid, p_phase text)
returns boolean
language sql
stable
security definer
set search_path = public
as $function$
  select public.is_service_flow_signer(p_uid, p_service)
      or exists (
        select 1 from public.checklist_final_approvers f
        where f.user_id = p_uid and f.may_undo and public.final_approver_signs(p_uid, p_phase)
      );
$function$;

revoke all on function public.final_approver_signs(uuid, text) from public, anon, authenticated;
revoke all on function public.final_approver_signs_item(uuid, uuid) from public, anon, authenticated;
revoke all on function public.is_final_approver(uuid) from public, anon, authenticated;
revoke all on function public.may_sign_off(uuid, uuid, text) from public, anon, authenticated;
revoke all on function public.may_undo_sign_off(uuid, uuid, text) from public, anon, authenticated;
-- The row rules below run as whoever is signed in, and call this one.
grant execute on function public.final_approver_signs_item(uuid, uuid) to authenticated;

-- 3 -- every change of stage: the final approval asks the new rule --------------------------------
-- rota_checklist_guard() as it stood, with the last two stages asking may_sign_off() and
-- may_undo_sign_off() by the item's part instead of is_service_flow_signer().
create or replace function public.rota_checklist_guard()
returns trigger
language plpgsql
security definer
set search_path = public
as $function$
declare
  dept uuid;
  svc uuid;
  assignee uuid;
  previous public.checklist_item_status;
  part text;
begin
  if public.is_admin(auth.uid()) then
    return new;
  end if;

  -- Check all (0232): checklist_check_all has already asked may() for
  -- day.check_all, and sets this flag only for its own writes.
  if coalesce(current_setting('rim.check_all', true), '') = '1' then
    return new;
  end if;

  dept := public.rota_assignment_department(new.assignment_id);
  svc := public.rota_assignment_service(new.assignment_id);
  assignee := public.rota_assignment_user(new.assignment_id);

  -- An upsert fires this as an INSERT before the conflict is detected, so
  -- OLD is null even when the row exists; read the real previous stage.
  previous := coalesce(
    old.status,
    (
      select p.status
      from public.rota_checklist_progress p
      where p.assignment_id = new.assignment_id and p.item_id = new.item_id
    ),
    'pending'
  );

  if new.status = previous then
    return new;
  end if;

  -- The volunteer's own tick, and taking it back.
  if previous = 'pending' and new.status = 'member_complete' then
    if auth.uid() is distinct from assignee then
      raise exception 'Only the person holding this role can mark it complete';
    end if;

  elsif previous = 'member_complete' and new.status = 'pending' then
    if auth.uid() is distinct from assignee and not public.may(auth.uid(), 'day.verify', dept, svc) then
      raise exception 'Only the person holding this role, or whoever may verify for their team, can undo this';
    end if;

  -- The head's verification, and taking it back.
  elsif previous = 'member_complete' and new.status = 'head_verified' then
    if not public.may(auth.uid(), 'day.verify', dept, svc) then
      raise exception 'Only whoever may verify for this team can verify this item';
    end if;

  elsif previous = 'head_verified' and new.status = 'member_complete' then
    if not public.may(auth.uid(), 'day.verify', dept, svc) then
      raise exception 'Only whoever may verify for this team can undo the verification';
    end if;

  -- The final approval, and taking it back: the sign-off team, or somebody
  -- named for this part of the list (0410).
  elsif previous = 'head_verified' and new.status = 'coordinator_verified' then
    select i.phase::text into part from public.department_role_checklist_items i where i.id = new.item_id;
    if not public.may_sign_off(auth.uid(), svc, part) then
      raise exception 'Only Service Flow, or somebody named for this part of the checklist, can give final sign-off';
    end if;

  elsif previous = 'coordinator_verified' and new.status = 'head_verified' then
    select i.phase::text into part from public.department_role_checklist_items i where i.id = new.item_id;
    if not public.may_undo_sign_off(auth.uid(), svc, part) then
      raise exception 'Only Service Flow, or somebody named who may undo it, can undo the final sign-off';
    end if;

  else
    -- Anything else skips a stage or reaches past one that is already set:
    -- a volunteer changing a verified item, a head undoing a signed-off
    -- one, a jump straight from pending to signed off.
    raise exception 'Undo the later stage first — % cannot become % directly', previous, new.status;
  end if;

  return new;
end;
$function$;

-- 4 -- the row rules: a named approver's write reaches the guard --------------------------------
-- As 0200 wrote them, with "or named for the item's part" beside the sign-off team.
drop policy if exists rota_checklist_progress_write_insert on public.rota_checklist_progress;
create policy rota_checklist_progress_write_insert on public.rota_checklist_progress for insert to public
  with check ((checklist_item_writable(assignment_id, item_id) AND ((is_admin(auth.uid()) AND may(auth.uid(), 'day.verify'::text, rota_assignment_department(assignment_id), rota_assignment_service(assignment_id))) OR (assignment_checklist_is_open(assignment_id) AND ((auth.uid() = rota_assignment_user(assignment_id)) OR may(auth.uid(), 'day.verify'::text, rota_assignment_department(assignment_id), rota_assignment_service(assignment_id)) OR is_service_flow_signer(auth.uid(), rota_assignment_service(assignment_id)) OR final_approver_signs_item(auth.uid(), item_id))))));
drop policy if exists rota_checklist_progress_write_update on public.rota_checklist_progress;
create policy rota_checklist_progress_write_update on public.rota_checklist_progress for update to public
  using ((checklist_item_writable(assignment_id, item_id) AND ((is_admin(auth.uid()) AND may(auth.uid(), 'day.verify'::text, rota_assignment_department(assignment_id), rota_assignment_service(assignment_id))) OR (assignment_checklist_is_open(assignment_id) AND ((auth.uid() = rota_assignment_user(assignment_id)) OR may(auth.uid(), 'day.verify'::text, rota_assignment_department(assignment_id), rota_assignment_service(assignment_id)) OR is_service_flow_signer(auth.uid(), rota_assignment_service(assignment_id)) OR final_approver_signs_item(auth.uid(), item_id))))))
  with check ((checklist_item_writable(assignment_id, item_id) AND ((is_admin(auth.uid()) AND may(auth.uid(), 'day.verify'::text, rota_assignment_department(assignment_id), rota_assignment_service(assignment_id))) OR (assignment_checklist_is_open(assignment_id) AND ((auth.uid() = rota_assignment_user(assignment_id)) OR may(auth.uid(), 'day.verify'::text, rota_assignment_department(assignment_id), rota_assignment_service(assignment_id)) OR is_service_flow_signer(auth.uid(), rota_assignment_service(assignment_id)) OR final_approver_signs_item(auth.uid(), item_id))))));
drop policy if exists rota_checklist_progress_write_delete on public.rota_checklist_progress;
create policy rota_checklist_progress_write_delete on public.rota_checklist_progress for delete to public
  using ((checklist_item_writable(assignment_id, item_id) AND ((is_admin(auth.uid()) AND may(auth.uid(), 'day.verify'::text, rota_assignment_department(assignment_id), rota_assignment_service(assignment_id))) OR (assignment_checklist_is_open(assignment_id) AND ((auth.uid() = rota_assignment_user(assignment_id)) OR may(auth.uid(), 'day.verify'::text, rota_assignment_department(assignment_id), rota_assignment_service(assignment_id)) OR is_service_flow_signer(auth.uid(), rota_assignment_service(assignment_id)) OR final_approver_signs_item(auth.uid(), item_id))))));

-- 5 -- a named approver reads every team's ticks, as the sign-off team does ----------------------
create or replace function public.my_readable_assignment_ids()
returns setof uuid
language sql
stable
security definer
set search_path = ''
as $function$
  select a.id from public.rota_assignments a
  where a.user_id = auth.uid()
     or a.department_id in (select public.my_viewable_department_ids())
     or a.service_id in (select public.my_signer_service_ids())
     or (select public.is_any_coordinator(auth.uid()))
     -- Named to give the final approval (0410): there is no approving a list unseen.
     or (select public.is_final_approver(auth.uid()))
     or (a.service_id, a.department_id) in (
          select m.service_id, m.department_id from public.rota_assignments m
          where m.user_id = auth.uid()
            and lower(btrim(m.role_label)) in ('coordinator', 'team coordinator')
        );
$function$;

-- 6 -- Check all: as far as a named approver may sign this part ----------------------------------
-- checklist_check_all() as it stood, with the one line that picks the furthest box changed.
create or replace function public.checklist_check_all(p_assignment uuid, p_phase text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $function$
declare
  me uuid := auth.uid();
  a record;
  target public.checklist_item_status;
  target_rank int;
  item record;
  current_status public.checklist_item_status;
  ticked int := 0;
  skipped int := 0;
  stamp timestamptz := now();
begin
  if me is null then raise exception 'Sign in first'; end if;
  if p_phase not in ('pre', 'during', 'post') then raise exception 'Not a part of the checklist: %', p_phase; end if;

  select ra.id, ra.role_id, ra.department_id, ra.service_id, ra.include_pre, ra.include_during, ra.include_post
    into a from public.rota_assignments ra where ra.id = p_assignment;
  if not found then raise exception 'That role is not on the rota any more.'; end if;

  if not public.may(me, 'day.check_all', a.department_id, a.service_id) then
    raise exception 'Checking a whole list at once is not open to you.' using errcode = '42501';
  end if;
  if not public.assignment_carries_part(a.include_pre, a.include_during, a.include_post, p_phase) then
    return jsonb_build_object('ticked', 0, 'skipped', 0, 'target', null);
  end if;

  target := case
    -- The Owner and Admins sign off any team's list, as the page lets them.
    -- And whoever is named to give the final approval for this part of the list (0410).
    when public.is_admin(me) or public.may_sign_off(me, a.service_id, p_phase) then 'coordinator_verified'
    when public.may(me, 'day.verify', a.department_id, a.service_id) then 'head_verified'
    else 'member_complete'
  end;
  target_rank := case target when 'coordinator_verified' then 3 when 'head_verified' then 2 else 1 end;

  perform set_config('rim.check_all', '1', true);
  for item in
    select i.id, i.optional from public.department_role_checklist_items i
    where i.role_id = a.role_id and i.phase = p_phase
    order by i.sort_order
  loop
    current_status := null;
    select p.status into current_status from public.rota_checklist_progress p
    where p.assignment_id = a.id and p.item_id = item.id;
    -- An optional line nobody has taken on is the assignee's to take (0259).
    if item.optional and coalesce(current_status, 'pending') = 'pending' then
      continue;
    end if;
    -- Not open by the clock: the part's own window, and the call time for
    -- anybody but an Admin — what the row rules ask (0136, 0200). Running as
    -- the owner, this function is not held to them, so it asks for itself;
    -- before 0260 it ticked a part that had not opened yet.
    if not public.checklist_item_writable(a.id, item.id)
       or (not public.is_admin(me) and not public.assignment_checklist_is_open(a.id)) then
      skipped := skipped + 1;
      continue;
    end if;
    if (case coalesce(current_status, 'pending') when 'coordinator_verified' then 3 when 'head_verified' then 2 when 'member_complete' then 1 else 0 end) >= target_rank then
      continue;
    end if;
    begin
      insert into public.rota_checklist_progress as p (
        assignment_id, item_id, status, completed_by, completed_at,
        verified_by_head, verified_by_head_at, verified_by_coordinator, verified_by_coordinator_at
      ) values (
        a.id, item.id, target, me, stamp,
        case when target_rank >= 2 then me end, case when target_rank >= 2 then stamp end,
        case when target_rank >= 3 then me end, case when target_rank >= 3 then stamp end
      )
      on conflict (assignment_id, item_id) do update set
        status = excluded.status,
        completed_by = coalesce(p.completed_by, excluded.completed_by),
        completed_at = coalesce(p.completed_at, excluded.completed_at),
        verified_by_head = coalesce(p.verified_by_head, excluded.verified_by_head),
        verified_by_head_at = coalesce(p.verified_by_head_at, excluded.verified_by_head_at),
        verified_by_coordinator = coalesce(p.verified_by_coordinator, excluded.verified_by_coordinator),
        verified_by_coordinator_at = coalesce(p.verified_by_coordinator_at, excluded.verified_by_coordinator_at);
      ticked := ticked + 1;
    exception when others then
      -- Its part is not open yet, or the service is past: leave it.
      skipped := skipped + 1;
    end;
  end loop;
  perform set_config('rim.check_all', '', true);

  return jsonb_build_object('ticked', ticked, 'skipped', skipped, 'target', target);
end;
$function$;

-- 7 -- naming them ------------------------------------------------------------------------------
create or replace function public.checklist_final_approver_save(
  p_user uuid, p_pre boolean, p_during boolean, p_post boolean, p_undo boolean)
returns void
language plpgsql
security definer
set search_path = public
as $function$
begin
  if not public.is_admin(auth.uid()) then
    raise exception 'Naming who gives the final approval is for the Owner and Admins.' using errcode = '42501';
  end if;
  if not exists (select 1 from public.profiles p where p.id = p_user) then
    raise exception 'There is no such person.' using errcode = '22023';
  end if;
  if not (coalesce(p_pre, false) or coalesce(p_during, false) or coalesce(p_post, false)) then
    raise exception 'Tick at least one part of the checklist, or take them off the list.' using errcode = '22023';
  end if;
  insert into public.checklist_final_approvers (user_id, signs_pre, signs_during, signs_post, may_undo, added_by)
  values (p_user, coalesce(p_pre, false), coalesce(p_during, false), coalesce(p_post, false), coalesce(p_undo, false), auth.uid())
  on conflict (user_id) do update
    set signs_pre = excluded.signs_pre, signs_during = excluded.signs_during, signs_post = excluded.signs_post,
        may_undo = excluded.may_undo, updated_at = now();
end;
$function$;

create or replace function public.checklist_final_approver_remove(p_user uuid)
returns void
language plpgsql
security definer
set search_path = public
as $function$
begin
  if not public.is_admin(auth.uid()) then
    raise exception 'Naming who gives the final approval is for the Owner and Admins.' using errcode = '42501';
  end if;
  delete from public.checklist_final_approvers where user_id = p_user;
end;
$function$;

revoke all on function public.checklist_final_approver_save(uuid, boolean, boolean, boolean, boolean) from public, anon;
grant execute on function public.checklist_final_approver_save(uuid, boolean, boolean, boolean, boolean) to authenticated;
revoke all on function public.checklist_final_approver_remove(uuid) from public, anon;
grant execute on function public.checklist_final_approver_remove(uuid) to authenticated;

notify pgrst, 'reload schema';
select public.migration_done(410, '0410_people_named_to_give_the_final_approval', '5968d885fa947c64deb8e7d3c101a40ae5ffd090a3675b9360e3d798af82c5ea');
