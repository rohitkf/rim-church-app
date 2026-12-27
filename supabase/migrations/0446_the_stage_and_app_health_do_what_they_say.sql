-- What the stage, App Health and feedback say they did is what was done (0446).
--
--   * a move of a locked block that is asked for keeps the area it was dropped in, and a yes puts the block there. Before, the
--     block stayed in its old area at the other one's coordinates;
--   * a note pinned to a block is kept when the block comes off the stage. The page puts a removed block back under the same id,
--     so its notes are on it again; until then they stand under Comments. They still go with the layout;
--   * asking to keep a layout as a template tells everybody who can answer it, not only the Admins;
--   * a failure put away in App Health is marked and hidden. It used to be deleted, and the next hourly copy brought it back as
--     a new one. Marked rows go after thirty days with the rest;
--   * answering feedback a second time replaces the first notice while it is unread, so the bell says the latest.

alter table public.stage_move_requests
  add column area_id uuid references public.stage_areas(id) on delete cascade;
create index stage_move_requests_area_id_idx on public.stage_move_requests (area_id);

comment on column public.stage_move_requests.area_id is
  'The area the block was dropped in, which x and y are measured in (0446). Null on asks made before it: the block''s own area.';

-- One more argument is another function, so the old one goes first: the same name twice could not be told apart.
drop function public.request_stage_move(uuid, numeric, numeric, numeric, numeric, text);

CREATE OR REPLACE FUNCTION public.request_stage_move(p_block uuid, p_x numeric, p_y numeric, p_w numeric, p_h numeric, p_note text DEFAULT NULL::text, p_area uuid DEFAULT NULL::uuid)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  b public.stage_blocks%rowtype;
  req uuid;
  already_asked boolean;
begin
  if auth.uid() is null then
    raise exception 'Sign in first.' using errcode = '42501';
  end if;
  select * into b from public.stage_blocks where id = p_block;
  if not found then
    raise exception 'That block is gone.' using errcode = '22023';
  end if;
  if b.locked_at is null then
    raise exception 'That block is not locked; move it.' using errcode = '22023';
  end if;
  if public.service_has_finished(public.stage_layout_service(b.layout_id)) then
    raise exception 'That service has finished.' using errcode = '42501';
  end if;
  if not public.stage_may(auth.uid(), 'edit') then
    raise exception 'Only somebody who may edit the layout can ask to move a block.' using errcode = '42501';
  end if;
  -- One open ask per person per block; a second replaces it, quietly.
  delete from public.stage_move_requests
  where block_id = p_block and requested_by = auth.uid() and status = 'pending';
  get diagnostics already_asked = row_count;

  insert into public.stage_move_requests (block_id, layout_id, area_id, x, y, w, h, note, requested_by)
  values (p_block, b.layout_id, coalesce(p_area, b.area_id), greatest(0, p_x), greatest(0, p_y),
          least(4000, greatest(40, p_w)), least(4000, greatest(40, p_h)),
          nullif(btrim(coalesce(p_note, '')), ''), auth.uid())
  returning id into req;

  insert into public.stage_layout_log (layout_id, block_id, block_label, kind, detail, by)
  values (b.layout_id, b.id, b.label, 'move_requested',
          jsonb_build_object('to', jsonb_build_array(p_x, p_y), 'note', nullif(btrim(coalesce(p_note, '')), '')), auth.uid());

  if not already_asked then
    insert into public.notifications (user_id, type, reference_id)
    select distinct u.user_id, 'stage_move_request', req
    from (
      select r.user_id from public.user_roles r where r.role_type = 'admin'
      union select o.user_id from public.app_owner o
    ) u
    where u.user_id <> auth.uid();
  end if;
  return req;
end;
$function$;

revoke all on function public.request_stage_move(uuid, numeric, numeric, numeric, numeric, text, uuid) from public, anon;
grant execute on function public.request_stage_move(uuid, numeric, numeric, numeric, numeric, text, uuid) to authenticated, service_role;

CREATE OR REPLACE FUNCTION public.decide_stage_move(p_request uuid, p_approve boolean)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  r public.stage_move_requests%rowtype;
  b public.stage_blocks%rowtype;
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
      decided_by = auth.uid(), decided_at = now()
  where id = p_request;

  insert into public.stage_layout_log (layout_id, block_id, block_label, kind, detail, by)
  values (b.layout_id, b.id, b.label, case when p_approve then 'move_approved' else 'move_declined' end,
          jsonb_build_object('request', p_request, 'asked_by', r.requested_by), auth.uid());

  if r.requested_by is not null and r.requested_by <> auth.uid() then
    insert into public.notifications (user_id, type, reference_id)
    values (r.requested_by, 'stage_move_decided', p_request);
  end if;
end;
$function$;

-- Not a foreign key any more, as in the log: the note outlives the block it was pinned to. Its index stays.
alter table public.stage_comments drop constraint stage_comments_block_id_fkey;

comment on column public.stage_comments.block_id is
  'The block this note is pinned to, or null for the thread under the stage. The block may be gone (0446).';

CREATE OR REPLACE FUNCTION public.save_stage_template(p_service uuid, p_name text)
 RETURNS text
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  lay public.stage_layouts%rowtype;
  v_name text := btrim(coalesce(p_name, ''));
  req uuid;
  already_asked boolean;
begin
  if auth.uid() is null then
    raise exception 'Sign in first.' using errcode = '42501';
  end if;
  if char_length(v_name) between 1 and 60 is not true then
    raise exception 'Give the template a name of up to 60 characters.' using errcode = '22023';
  end if;
  select * into lay from public.stage_layouts where service_id = p_service;
  if not found then
    raise exception 'There is no layout for that service yet.' using errcode = '22023';
  end if;
  if not public.can_open_page(auth.uid(), 'stage') then
    raise exception 'You cannot open stage layouts.' using errcode = '42501';
  end if;

  if public.stage_may(auth.uid(), 'templates') then
    insert into public.stage_templates (name, blocks, created_by)
    values (v_name, public.stage_layout_shape(lay.id), auth.uid())
    on conflict (name) do update set blocks = excluded.blocks, updated_at = now();
    return 'saved';
  end if;

  if not public.stage_may(auth.uid(), 'edit') then
    raise exception 'Only somebody who can edit the layout can ask to keep it.' using errcode = '42501';
  end if;
  -- One open ask per person per name; a second replaces it, quietly.
  delete from public.stage_template_requests
  where requested_by = auth.uid() and status = 'pending' and lower(name) = lower(v_name);
  get diagnostics already_asked = row_count;

  insert into public.stage_template_requests (name, blocks, requested_by)
  values (v_name, public.stage_layout_shape(lay.id), auth.uid())
  returning id into req;

  if not already_asked then
    insert into public.notifications (user_id, type, reference_id)
    select distinct u.user_id, 'stage_template_request', req
    from (
      select r.user_id from public.user_roles r where r.role_type = 'admin'
      union select o.user_id from public.app_owner o
      union select p.id from public.profiles p where public.may(p.id, 'settings.stage')
    ) u
    where u.user_id <> auth.uid();
  end if;
  return 'requested';
end;
$function$;

alter table public.health_events add column put_away_at timestamptz;

comment on column public.health_events.put_away_at is
  'When somebody dealt with it and put it away (0446). Kept, so the hourly copy does not write it again.';

create function public.put_away_health_events(p_ids bigint[])
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  n integer;
begin
  if not public.may(auth.uid(), 'settings.health') then
    raise exception 'App Health is not open to you.' using errcode = '42501';
  end if;
  -- Dealt with is also noted: the daily note says only what is new.
  update public.health_events
  set put_away_at = now(), noted_at = coalesce(noted_at, now())
  where id = any (p_ids) and put_away_at is null;
  get diagnostics n = row_count;
  return n;
end;
$$;

revoke all on function public.put_away_health_events(bigint[]) from public, anon;
grant execute on function public.put_away_health_events(bigint[]) to authenticated, service_role;

CREATE OR REPLACE FUNCTION public.mark_feedback(p_id uuid, p_status text, p_reply text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  was public.app_feedback%rowtype;
  next_reply text := nullif(btrim(coalesce(p_reply, '')), '');
begin
  if not public.may(auth.uid(), 'feedback.manage') then
    raise exception 'Answering feedback is not open to you.' using errcode = '42501';
  end if;

  select * into was from public.app_feedback where id = p_id for update;
  if not found then
    raise exception 'That feedback is no longer there.' using errcode = 'P0002';
  end if;

  update public.app_feedback
  set status = p_status,
      reply = next_reply,
      replied_by = case when next_reply is distinct from was.reply then auth.uid() else replied_by end,
      status_changed_at = case when p_status <> was.status then now() else status_changed_at end
  where id = p_id;

  if p_status <> was.status or next_reply is distinct from was.reply then
    -- The last notice about this one, still unread, says what is no longer so.
    delete from public.notifications
    where user_id = was.created_by and type = 'feedback_answered' and reference_id = p_id and read_boolean = false;
    perform public.notify_people(
      array[was.created_by],
      'feedback_answered',
      p_id,
      case p_status
        when 'looking' then 'Your feedback is being looked into.'
        when 'done' then 'Your feedback has been dealt with.'
        when 'wont_do' then 'Your feedback has been answered.'
        else 'Your feedback has a reply.'
      end
    );
  end if;
end;
$function$;

select public.migration_done(446, '0446_the_stage_and_app_health_do_what_they_say', '74f47e2c281f8bc61c545fff62cafa438406c5f9bee736ad2c501977294bc4ba');
