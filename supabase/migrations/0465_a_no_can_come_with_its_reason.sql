-- A no can come with its reason (0465).
--
-- The Owner, 31 December 2026: "for team join requests, or any other scenario where we decline it, let's have
-- ability to give reason as well".
--
-- Six kinds of request already took one: a late change of answer, a clock-in, a diary booking, an expense claim, a
-- purchase request and a gift report. Seven did not, and they are the seven here: asking to join a team, asking
-- another team to release somebody from its rota, asking to move a locked block on a stage layout, asking to keep a
-- layout as a template, an offer of ownership, being added to somebody's family, and being handed the church card.
--
-- In each the reason is whoever answers's to give or leave out. Where the request stays as a row it is kept on it;
-- where the row goes once it is answered (a family link, a card offer) it is kept in what is written of it. Either
-- way it reaches whoever asked in their notification, whose words then say what was declined and why, in place of
-- the one fixed sentence for its kind. Nothing changes for a no with no reason, or for a yes.
--
-- Each function gains a last argument with a default, so it is dropped and made again: two functions of one name,
-- one of which has a default, would leave a call with no reason belonging to neither. The app already live calls
-- each by its arguments' names without the new one, and gets the default.

-- A reason as it is kept: on one line, 300 characters at most, or nothing.
create or replace function public.decline_reason(p text)
returns text
language sql
immutable
set search_path to 'public'
as $function$
  select nullif(left(btrim(regexp_replace(coalesce(p, ''), '\s+', ' ', 'g')), 300), '')
$function$;
revoke all on function public.decline_reason(text) from public, anon, authenticated;

alter table public.team_join_requests add column if not exists decline_reason text check (char_length(decline_reason) <= 300);
alter table public.rota_release_requests add column if not exists decision_note text check (char_length(decision_note) <= 300);
alter table public.stage_move_requests add column if not exists decision_note text check (char_length(decision_note) <= 300);
alter table public.stage_template_requests add column if not exists decision_note text check (char_length(decision_note) <= 300);
alter table public.ownership_transfers add column if not exists decline_reason text check (char_length(decline_reason) <= 300);
comment on column public.team_join_requests.decline_reason is 'Why it was declined, if whoever answered said (0465). Whoever asked reads it.';
comment on column public.rota_release_requests.decision_note is 'Why it was denied, if whoever answered said (0465).';
comment on column public.stage_move_requests.decision_note is 'Why it was declined, if whoever answered said (0465).';
comment on column public.stage_template_requests.decision_note is 'Why it was declined, if whoever answered said (0465).';
comment on column public.ownership_transfers.decline_reason is 'Why the offer was declined, if they said (0465).';

-- ---- asking to join a team
drop function if exists public.respond_team_join(uuid, boolean, public.member_type);
CREATE OR REPLACE FUNCTION public.respond_team_join(request_id uuid, accept boolean, as_type member_type DEFAULT 'core'::member_type, p_reason text DEFAULT NULL::text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  request public.team_join_requests;
  v_why text := case when accept then null else public.decline_reason(p_reason) end;
begin
  select * into request from public.team_join_requests where id = request_id;
  if request is null or request.status <> 'pending' then
    raise exception 'That request is no longer open';
  end if;
  if not (
    public.may(auth.uid(), 'team.join', request.department_id)
  ) then
    raise exception 'Answering requests to join that team is not open to you.';
  end if;

  update public.team_join_requests
  set status = (case when accept then 'approved' else 'declined' end)::join_request_status,
      responded_at = now(),
      responded_by = auth.uid(),
      granted_type = case when accept then as_type end,
      decline_reason = v_why
  where id = request_id;

  if accept then
    insert into public.department_members (user_id, department_id, member_type)
    values (request.user_id, request.department_id, as_type)
    on conflict do nothing;
  end if;

  insert into public.notifications (user_id, type, reference_id, body)
  values (
    request.user_id,
    case when accept then 'team_join_approved' else 'team_join_declined' end,
    -- An accepted one opens the team (notificationLink.ts, push-notify's deepLink).
    case when accept then request.department_id else request_id end,
    -- With a reason, the words say which team and why, in place of the one sentence for its kind.
    case when v_why is not null then
      format('Your request to join %s was declined: “%s”', coalesce((select d.name from public.departments d where d.id = request.department_id), 'a team'), v_why)
    end
  );
end;
$function$;
revoke all on function public.respond_team_join(uuid, boolean, public.member_type, text) from public, anon;
grant execute on function public.respond_team_join(uuid, boolean, public.member_type, text) to authenticated;

-- ---- asking another team to release somebody
drop function if exists public.answer_release_request(uuid, boolean);
CREATE OR REPLACE FUNCTION public.answer_release_request(p_request uuid, p_approve boolean, p_reason text DEFAULT NULL::text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  req public.rota_release_requests%rowtype;
  holding uuid;
  svc uuid;
begin
  select * into req from public.rota_release_requests where id = p_request for update;
  if not found then
    raise exception 'That request is no longer there.' using errcode = 'P0002';
  end if;

  select a.department_id, a.service_id into holding, svc
  from public.rota_assignments a where a.id = req.assignment_id;

  if public.service_has_finished(svc) then
    raise exception 'That service is over, so its rota is a record now.' using errcode = '42501';
  end if;
  if not public.may(auth.uid(), 'rota.release_decide', holding, svc) then
    raise exception 'Only somebody who answers for that team can decide this.' using errcode = '42501';
  end if;
  if req.status <> 'pending' then
    raise exception 'That request has already been answered.' using errcode = '22023';
  end if;

  update public.rota_release_requests
  set status = case when p_approve then 'approved' else 'denied' end::public.rota_request_status,
      decided_by = auth.uid(),
      decided_at = now(),
      decision_note = case when p_approve then null else public.decline_reason(p_reason) end
  where id = p_request;

  if p_approve then
    delete from public.rota_assignments where id = req.assignment_id;
  end if;
end;
$function$;
revoke all on function public.answer_release_request(uuid, boolean, text) from public, anon;
grant execute on function public.answer_release_request(uuid, boolean, text) to authenticated;

-- Whoever asked is told by this, when the row's status changes: it says why where there is a why.
CREATE OR REPLACE FUNCTION public.notify_on_rota_release_decision()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  if new.status is distinct from old.status and new.status <> 'pending' then
    insert into public.notifications (user_id, type, reference_id, body)
    values (new.requested_by, 'rota_release_' || new.status::text, new.id,
            case when new.status = 'denied' and new.decision_note is not null then
              format('Your rota release request was denied: “%s”', new.decision_note)
            end);
  end if;
  return new;
end;
$function$;

-- ---- asking to move a locked block on a stage layout
drop function if exists public.decide_stage_move(uuid, boolean);
CREATE OR REPLACE FUNCTION public.decide_stage_move(p_request uuid, p_approve boolean, p_reason text DEFAULT NULL::text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  r public.stage_move_requests%rowtype;
  b public.stage_blocks%rowtype;
  v_why text := case when p_approve then null else public.decline_reason(p_reason) end;
begin
  if not public.is_admin(auth.uid()) then
    raise exception 'Only an Admin can answer a move request.' using errcode = '42501';
  end if;
  select * into r from public.stage_move_requests where id = p_request for update;
  if not found or r.status <> 'pending' then
    raise exception 'That request has already been answered.' using errcode = '22023';
  end if;
  select * into b from public.stage_blocks where id = r.block_id;
  if not found then
    raise exception 'That block is gone.' using errcode = '22023';
  end if;

  if p_approve then
    update public.stage_blocks set area_id = coalesce(r.area_id, area_id), x = r.x, y = r.y, w = r.w, h = r.h where id = r.block_id;
  end if;
  update public.stage_move_requests
  set status = case when p_approve then 'approved' else 'declined' end,
      decided_by = auth.uid(), decided_at = now(), decision_note = v_why
  where id = p_request;

  insert into public.stage_layout_log (layout_id, block_id, block_label, kind, detail, by)
  values (b.layout_id, b.id, b.label, case when p_approve then 'move_approved' else 'move_declined' end,
          jsonb_strip_nulls(jsonb_build_object('request', p_request, 'asked_by', r.requested_by, 'reason', v_why)), auth.uid());

  if r.requested_by is not null and r.requested_by <> auth.uid() then
    insert into public.notifications (user_id, type, reference_id, body)
    values (r.requested_by, 'stage_move_decided', p_request,
            case when v_why is not null then format('Your request to move %s was declined: “%s”', coalesce(nullif(btrim(b.label), ''), 'a block'), v_why) end);
  end if;
end;
$function$;
revoke all on function public.decide_stage_move(uuid, boolean, text) from public, anon;
grant execute on function public.decide_stage_move(uuid, boolean, text) to authenticated;

-- ---- asking to keep a stage layout as a template
drop function if exists public.decide_stage_template_request(uuid, boolean);
CREATE OR REPLACE FUNCTION public.decide_stage_template_request(p_request uuid, p_approve boolean, p_reason text DEFAULT NULL::text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  r public.stage_template_requests%rowtype;
  final_name text;
  v_why text := case when p_approve then null else public.decline_reason(p_reason) end;
begin
  -- Whoever runs the Stage Layout room (0277) — Admins out of the box, as
  -- before — and any Admin, by standing, as before.
  if not (public.is_admin(auth.uid()) or public.may(auth.uid(), 'settings.stage')) then
    raise exception 'Answering a template request is not open to you.' using errcode = '42501';
  end if;
  select * into r from public.stage_template_requests where id = p_request for update;
  if not found or r.status <> 'pending' then
    raise exception 'That request has already been answered.' using errcode = '22023';
  end if;

  if p_approve then
    final_name := r.name;
    if exists (select 1 from public.stage_templates t where t.name = final_name) then
      final_name := left(r.name, 54) || ' (' || to_char(now(), 'DD Mon') || ')';
    end if;
    insert into public.stage_templates (name, blocks, created_by)
    values (final_name, r.blocks, r.requested_by)
    on conflict (name) do update set blocks = excluded.blocks, updated_at = now();
  end if;

  update public.stage_template_requests
  set status = case when p_approve then 'approved' else 'declined' end,
      decided_by = auth.uid(), decided_at = now(), decision_note = v_why
  where id = p_request;

  if r.requested_by is not null and r.requested_by <> auth.uid() then
    insert into public.notifications (user_id, type, reference_id, body)
    values (r.requested_by, 'stage_template_decided', p_request,
            case when v_why is not null then format('Your stage template “%s” was declined: “%s”', r.name, v_why) end);
  end if;
end;
$function$;
revoke all on function public.decide_stage_template_request(uuid, boolean, text) from public, anon;
grant execute on function public.decide_stage_template_request(uuid, boolean, text) to authenticated;

-- ---- an offer of ownership
drop function if exists public.respond_ownership_transfer(uuid, boolean);
CREATE OR REPLACE FUNCTION public.respond_ownership_transfer(transfer_id uuid, accept boolean, p_reason text DEFAULT NULL::text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  transfer public.ownership_transfers;
  v_why text := case when accept then null else public.decline_reason(p_reason) end;
begin
  select * into transfer from public.ownership_transfers where id = transfer_id;
  if transfer is null or transfer.status <> 'pending' then
    raise exception 'That offer is no longer open';
  end if;
  if auth.uid() <> transfer.to_user then
    raise exception 'Only the person it was offered to can answer it';
  end if;

  update public.ownership_transfers
  set status = case when accept then 'accepted' else 'declined' end,
      responded_at = now(),
      decline_reason = v_why
  where id = transfer_id;

  if not accept then
    insert into public.notifications (user_id, type, reference_id, body)
    values (transfer.from_user, 'ownership_declined', transfer_id,
            case when v_why is not null then format('Your offer of ownership was declined: “%s”', v_why) end);
    return;
  end if;

  update public.app_owner
  set user_id = transfer.to_user, since = now()
  where user_id is not null;

  -- Both ends hold Admin afterwards: the new owner needs it, and the old
  -- one keeps the access their work depends on.
  insert into public.user_roles (user_id, role_type)
  values (transfer.to_user, 'admin')
  on conflict do nothing;

  insert into public.user_roles (user_id, role_type)
  values (transfer.from_user, 'admin')
  on conflict do nothing;

  insert into public.notifications (user_id, type, reference_id)
  values (transfer.from_user, 'ownership_accepted', transfer_id);
end;
$function$;
revoke all on function public.respond_ownership_transfer(uuid, boolean, text) from public, anon;
grant execute on function public.respond_ownership_transfer(uuid, boolean, text) to authenticated;

-- ---- being added to somebody's family. The request goes once it is answered, so the reason is in what they are told.
drop function if exists public.answer_family_link(uuid, boolean);
CREATE OR REPLACE FUNCTION public.answer_family_link(p_request uuid, p_accept boolean, p_reason text DEFAULT NULL::text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  me uuid := auth.uid();
  r public.family_link_requests;
  dst uuid;
  src uuid;
begin
  select * into r from public.family_link_requests where id = p_request and to_user = me for update;
  if r.id is null then
    raise exception 'That request is no longer waiting on you.';
  end if;

  if not p_accept then
    delete from public.family_link_requests where id = r.id;
    perform public.notify_people(
      array[r.from_user], 'family_link_answered', r.id,
      format('The person you added as your %s did not confirm it.', r.relation)
        -- format() makes nothing of a null into an empty pair of quotes, so the reason is asked for first.
        || case when public.decline_reason(p_reason) is not null then format(' They said: “%s”', public.decline_reason(p_reason)) else '' end
    );
    return;
  end if;

  if r.relation = 'spouse' then
    dst := public.ensure_home(r.from_user);
    delete from public.household_members where id = r.replaces_member and household_id = dst and user_id is null;
    src := public.home_of(me);
    perform public.merge_households(src, dst, true);
    if not exists (select 1 from public.household_members where household_id = dst and user_id = me) then
      insert into public.household_members (household_id, kind, user_id, added_by) values (dst, 'adult', me, r.from_user);
    end if;
  elsif r.relation = 'child' then
    dst := public.ensure_home(r.from_user);
    if public.home_of(me) = dst then
      raise exception 'You are already an adult in that household.';
    end if;
    delete from public.household_members where id = r.replaces_member and household_id = dst and user_id is null;
    src := public.parents_home_of(me);
    perform public.merge_households(src, dst, false);
    if not exists (select 1 from public.household_members where household_id = dst and user_id = me) then
      insert into public.household_members (household_id, kind, user_id, added_by) values (dst, 'child', me, r.from_user);
    end if;
  else
    -- They asked you to be their parent: they join your home as a child.
    dst := public.ensure_home(me);
    src := public.parents_home_of(r.from_user);
    if src is not null then
      delete from public.household_members where id = r.replaces_member and household_id = src and user_id is null;
    end if;
    perform public.merge_households(src, dst, false);
    if not exists (select 1 from public.household_members where household_id = dst and user_id = r.from_user) then
      insert into public.household_members (household_id, kind, user_id, added_by) values (dst, 'child', r.from_user, me);
    end if;
  end if;

  delete from public.family_link_requests where id = r.id;
  perform public.notify_people(
    array[r.from_user], 'family_link_answered', r.id,
    format('The person you added as your %s confirmed it. You are linked.', r.relation)
  );
end;
$function$;
revoke all on function public.answer_family_link(uuid, boolean, text) from public, anon;
grant execute on function public.answer_family_link(uuid, boolean, text) to authenticated;

-- ---- being handed the church card, or asked to agree it has moved on
drop function if exists public.church_card_answer(uuid, boolean);
CREATE OR REPLACE FUNCTION public.church_card_answer(p_offer uuid, p_yes boolean, p_reason text DEFAULT NULL::text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  uid uuid := auth.uid();
  c public.church_cards%rowtype;
  o public.church_card_offers%rowtype;
  v_why text := case when p_yes then null else public.decline_reason(p_reason) end;
  v_said text := case when v_why is not null then format(' They said: “%s”', v_why) else '' end;
begin
  select * into o from public.church_card_offers where id = p_offer;
  if found then
    c := public.church_card_usable(o.card_id);
    -- Read again now the card is held: it may have been answered or cancelled while this waited.
    select * into o from public.church_card_offers where id = p_offer;
  end if;
  if o.id is null then
    raise exception 'That has already been answered or cancelled.' using errcode = '22023';
  end if;
  if uid is distinct from (case when o.kind = 'claim' then o.from_id else o.to_id end) then
    raise exception 'That is not yours to answer.' using errcode = '42501';
  end if;

  if p_yes then
    if not public.may(o.to_id, 'card.hold') then
      raise exception '% is no longer on the card list.', o.to_name using errcode = '22023';
    end if;
    perform public.church_card_move(c, o.kind, o.to_id, false, o.reason);
    if o.kind = 'claim' then
      perform public.church_card_tell(array[o.to_id], uid, c.id, o.from_name || ' agreed: ' || public.church_card_said(c) || ' is in your name now.');
    elsif o.kind = 'name' then
      perform public.church_card_tell(array[o.from_id], uid, c.id, o.to_name || ' has ' || public.church_card_said(c) || ' now.');
    end if;
    return;
  end if;

  delete from public.church_card_offers where id = o.id;
  insert into public.church_card_events (card_id, kind, person_id, person_name, from_id, from_name, by_id, by_name, note)
  values (c.id, case when o.kind = 'claim' then 'disputed' else 'declined' end, o.to_id, o.to_name, o.from_id, o.from_name, uid, public.expense_person_name(uid),
          -- The card's history keeps both: why it was to be handed over, and why that was refused.
          left(concat_ws(' · ', nullif(btrim(o.reason), ''), 'Said no because: ' || v_why), 500));
  if o.kind = 'claim' then
    perform public.church_card_tell(array[o.to_id], uid, c.id, o.from_name || ' says they still have ' || public.church_card_said(c) || '. Whoever keeps the tracker has been told.' || v_said);
    perform public.church_card_tell(array(select k from unnest(public.church_card_keepers()) k where k <> o.to_id), uid, c.id,
      o.to_name || ' and ' || o.from_name || ' both say they have ' || public.church_card_said(c) || '.' || case when v_why is not null then format(' %s said: “%s”', o.from_name, v_why) else '' end);
  else
    perform public.church_card_tell(array[o.from_id], uid, c.id, o.to_name || ' does not have ' || public.church_card_said(c) || '. It is still in your name.' || v_said);
  end if;
end;
$function$;
revoke all on function public.church_card_answer(uuid, boolean, text) from public, anon;
grant execute on function public.church_card_answer(uuid, boolean, text) to authenticated;
select public.migration_done(465, '0465_a_no_can_come_with_its_reason', '19cf1daa0bfbcefcc229075e35a10665ff187c63040468c71503fd97f51c8ceb');
