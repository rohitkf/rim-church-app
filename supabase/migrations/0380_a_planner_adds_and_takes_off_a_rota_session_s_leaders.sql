/*
 * 0380 -- whoever plans the service changes a rota session's leaders too
 *
 * 0376 to 0379 had the rota decide who leads a session that follows it: once
 * the rota had somebody, a leader could not be added in the planner, and the
 * way round was to set the whole session by hand and lose the rota for it.
 *
 * The Owner, 5 December 2026: "I should also have option to add from service
 * planner the worship leaders as well (in case there's like a change and the
 * worship leaders are busy to update the rota and al that)".
 *
 * So a session that follows a rota is led by whoever the rota has for it AND
 * whoever a planner adds:
 *
 *   * A leader added in the planner stays until a planner takes them off.
 *     The rota coming to have somebody no longer removes them (0378 did).
 *   * A planner can take one of the rota's leaders off a session. They stay
 *     on the rota; they are kept as not leading that session.
 *   * A planner adding back somebody they took off puts them back as the
 *     rota's.
 *
 * "Not leading that session" is one fact with two hands on it, the worship
 * head's on Team Rota and a planner's in the running order, so it is kept
 * once: rota_assignments.not_sessions (and the guest rota's). It replaces
 * 0379's only_sessions, which listed the sessions somebody DID lead: that
 * needed a rule for what a listed session being renamed or removed meant,
 * could not say "none of them", and left a leader off a session added
 * later. A list of the sessions somebody does not lead needs none of that:
 * every leader leads every session unless said otherwise, which is how the
 * Owner put it. only_sessions is emptied here and left in place, read by
 * nothing, because the app as deployed until this is out still asks for it.
 *
 * No new right. Adding and taking off a session's leaders is svc.sessions,
 * as it always was (the table's own policies); narrowing on the rota is
 * rota.assign. A planner taking a rota's leader off one session changes that
 * one fact on their rota row and nothing else of the rota.
 */

-- 1 -- the sessions somebody on the rota does not lead --------------------------------------------
alter table public.rota_assignments add column if not exists not_sessions uuid[];
alter table public.guest_rota_assignments add column if not exists not_sessions uuid[];

alter table public.rota_assignments drop constraint if exists rota_assignments_not_sessions_check;
alter table public.rota_assignments add constraint rota_assignments_not_sessions_check
  check (not_sessions is null or cardinality(not_sessions) between 1 and 60);
alter table public.guest_rota_assignments drop constraint if exists guest_rota_assignments_not_sessions_check;
alter table public.guest_rota_assignments add constraint guest_rota_assignments_not_sessions_check
  check (not_sessions is null or cardinality(not_sessions) between 1 and 60);

comment on column public.rota_assignments.not_sessions is
  'Sessions of the service that take their leaders from this role and which this person does NOT lead (0380). Null is none: they lead every one. Set on Team Rota (rota.assign), and by a planner taking them off a session in the running order (svc.sessions). An id of a session that has gone, or no longer follows the role, counts for nothing.';
comment on column public.guest_rota_assignments.not_sessions is
  'As rota_assignments.not_sessions (0380).';
comment on column public.rota_assignments.only_sessions is
  'Retired by 0380, which keeps the sessions somebody does not lead instead (not_sessions). Always null; read by nothing; to be dropped once no deployed build asks for it.';
comment on column public.guest_rota_assignments.only_sessions is
  'Retired by 0380. As rota_assignments.only_sessions.';

-- 2 -- who the rota says leads a session ----------------------------------------------------------
-- As 0376: whoever the rota has in the role, or in any role of the group, the session follows,
-- less its shadows; and now less anybody kept as not leading this session.
create or replace function public.session_follow_leads(p_session uuid)
returns table(user_id uuid, guest_id uuid, ord int)
language sql
stable
security definer
set search_path = public
as $function$
  with s as (
    select x.service_id, x.follows_role_id, x.follows_group_id
    from public.service_sessions x where x.id = p_session
  ),
  roles as (
    select r.id, r.department_id, r.sort_order, r.name
    from public.department_roles r, s
    where r.id = s.follows_role_id
       or (s.follows_group_id is not null and r.group_id = s.follows_group_id)
  ),
  people as (
    select ra.user_id, null::uuid as guest_id, r.sort_order, r.name, ra.created_at
    from s
    join public.rota_assignments ra on ra.service_id = s.service_id
    join roles r on r.id = ra.role_id and r.department_id = ra.department_id
    where not ra.is_shadow
      and (ra.not_sessions is null or not (p_session = any (ra.not_sessions)))
    union all
    select null::uuid, ga.guest_id, r.sort_order, r.name, ga.created_at
    from s
    join public.guest_rota_assignments ga on ga.service_id = s.service_id
    join roles r on r.id = ga.role_id and r.department_id = ga.department_id
    where ga.not_sessions is null or not (p_session = any (ga.not_sessions))
  ),
  once as (
    select distinct on (coalesce(p.user_id, p.guest_id)) p.*
    from people p
    order by coalesce(p.user_id, p.guest_id), p.sort_order, p.name, p.created_at
  )
  select o.user_id, o.guest_id, (row_number() over (order by o.sort_order, o.name, o.created_at))::int - 1
  from once o
$function$;
revoke all on function public.session_follow_leads(uuid) from public, anon, authenticated;

drop trigger if exists rota_assignments_reach_sessions on public.rota_assignments;
create trigger rota_assignments_reach_sessions
  after insert or delete or update of user_id, role_id, department_id, service_id, is_shadow, not_sessions on public.rota_assignments
  for each row execute function public.rota_change_reaches_sessions();

drop trigger if exists guest_rota_assignments_reach_sessions on public.guest_rota_assignments;
create trigger guest_rota_assignments_reach_sessions
  after insert or delete or update of guest_id, role_id, department_id, service_id, not_sessions on public.guest_rota_assignments
  for each row execute function public.rota_change_reaches_sessions();

-- 3 -- keeping a following session in step with the rota ------------------------------------------
-- The rota's people come and go with the rota. Somebody a planner added is not the rota's and is
-- left where they were put (0378 took them off once the rota had anybody). The rota naming the
-- very person a planner added makes them the rota's from then on.
create or replace function public.session_follow_sync(p_session uuid)
returns void
language plpgsql
security definer
set search_path = public
as $function$
declare
  s public.service_sessions%rowtype;
begin
  select * into s from public.service_sessions where id = p_session;
  if not found or (s.follows_role_id is null and s.follows_group_id is null) then
    return;
  end if;
  if public.service_has_finished(s.service_id) then
    return;
  end if;

  -- Off: the rota's people it no longer has for this session.
  delete from public.service_session_assignees a
  where a.session_id = s.id
    and not a.is_substitute and not a.is_translator
    and a.from_rota
    and not exists (
      select 1 from public.session_follow_leads(s.id) w
      where w.user_id is not distinct from a.user_id and w.guest_id is not distinct from a.guest_id
    );

  -- Somebody already on it another way (added by a planner, standing in, translating) whom the rota has leading: leads, as the rota's.
  update public.service_session_assignees a
  set is_substitute = false, is_translator = false, from_rota = true
  from public.session_follow_leads(s.id) w
  where a.session_id = s.id
    and w.user_id is not distinct from a.user_id and w.guest_id is not distinct from a.guest_id
    and (a.is_substitute or a.is_translator or not a.from_rota);

  -- On: whoever the rota has and the session does not, after whoever is on it already.
  insert into public.service_session_assignees (session_id, user_id, guest_id, order_index, from_rota)
  select s.id, w.user_id, w.guest_id,
         coalesce((select max(a.order_index) + 1 from public.service_session_assignees a
                   where a.session_id = s.id and not a.is_substitute and not a.is_translator), 0) + w.ord,
         true
  from public.session_follow_leads(s.id) w
  where not exists (
    select 1 from public.service_session_assignees a
    where a.session_id = s.id
      and w.user_id is not distinct from a.user_id and w.guest_id is not distinct from a.guest_id
  )
  on conflict do nothing;
end;
$function$;
revoke all on function public.session_follow_sync(uuid) from public, anon, authenticated;

-- 0379 read a service's other sessions again whenever one stopped following or was removed, because
-- a list of the sessions somebody DID lead meant something different once one of them had gone. A
-- list of those they do not lead does not: so that goes, and this is as 0378 had it.
create or replace function public.service_session_follow_changed()
returns trigger
language plpgsql
security definer
set search_path = public
as $function$
begin
  if new.follows_role_id is null and new.follows_group_id is null then
    if tg_op = 'UPDATE' then
      if new.follow_chosen then
        update public.service_session_assignees set from_rota = false where session_id = new.id and from_rota;
      else
        delete from public.service_session_assignees where session_id = new.id and from_rota;
      end if;
    end if;
  else
    perform public.session_follow_sync(new.id);
  end if;
  return null;
end;
$function$;

drop trigger if exists service_sessions_follow_removed on public.service_sessions;
drop function if exists public.service_follow_resync(uuid, uuid);

-- 4 -- a planner's hand on a following session ----------------------------------------------------
-- Before: nothing is refused any more. What stays is that nobody says for themselves that a row is
-- the rota's: only the rota's own writes (from inside a trigger) set from_rota.
create or replace function public.session_leads_follow_the_rota()
returns trigger
language plpgsql
security definer
set search_path = public
as $function$
begin
  -- Written by the rota, a cascade, or a guest's rows moving to their account (0293): not somebody's hand.
  if pg_trigger_depth() > 1 or current_setting('rim.same_person_moving', true) = 'on' then
    return coalesce(new, old);
  end if;
  if tg_op = 'INSERT' then
    new.from_rota := false;
  elsif tg_op = 'UPDATE' then
    new.from_rota := old.from_rota;
  end if;
  return coalesce(new, old);
end;
$function$;

-- After: what a planner did to one of the rota's people is kept on the rota, where the worship head
-- sees it and can undo it.
--   * One of the rota's leaders taken off the session: they do not lead this session.
--   * Somebody put on it who is on the rota as one of its leaders and was kept off it: they lead it
--     again, and the rota's change makes the row the rota's.
-- Only for a statement that is itself somebody's (depth 1): a session deleted with its people, the
-- rota's own tidying and a guest's rows moving are none of this.
create or replace function public.session_lead_hand_reaches_rota()
returns trigger
language plpgsql
security definer
set search_path = public
as $function$
declare
  row_now record := coalesce(new, old);
  s record;
begin
  if pg_trigger_depth() > 1 or current_setting('rim.same_person_moving', true) = 'on' then
    return null;
  end if;
  if row_now.is_substitute or row_now.is_translator then
    return null;
  end if;
  if tg_op = 'DELETE' and not old.from_rota then
    return null;
  end if;
  select x.id, x.service_id, x.follows_role_id, x.follows_group_id into s
  from public.service_sessions x
  where x.id = row_now.session_id and (x.follows_role_id is not null or x.follows_group_id is not null);
  if not found then
    return null;
  end if;

  if tg_op = 'DELETE' then
    update public.rota_assignments ra
    set not_sessions = array_append(coalesce(ra.not_sessions, '{}'), s.id)
    from public.department_roles r
    where r.id = ra.role_id and r.department_id = ra.department_id
      and (r.id = s.follows_role_id or (s.follows_group_id is not null and r.group_id = s.follows_group_id))
      and ra.service_id = s.service_id and ra.user_id = old.user_id and not ra.is_shadow
      and not (s.id = any (coalesce(ra.not_sessions, '{}')))
      and cardinality(coalesce(ra.not_sessions, '{}')) < 60;
    update public.guest_rota_assignments ga
    set not_sessions = array_append(coalesce(ga.not_sessions, '{}'), s.id)
    from public.department_roles r
    where r.id = ga.role_id and r.department_id = ga.department_id
      and (r.id = s.follows_role_id or (s.follows_group_id is not null and r.group_id = s.follows_group_id))
      and ga.service_id = s.service_id and ga.guest_id = old.guest_id
      and not (s.id = any (coalesce(ga.not_sessions, '{}')))
      and cardinality(coalesce(ga.not_sessions, '{}')) < 60;
  else
    update public.rota_assignments ra
    set not_sessions = nullif(array_remove(ra.not_sessions, s.id), '{}')
    from public.department_roles r
    where r.id = ra.role_id and r.department_id = ra.department_id
      and (r.id = s.follows_role_id or (s.follows_group_id is not null and r.group_id = s.follows_group_id))
      and ra.service_id = s.service_id and ra.user_id = new.user_id and not ra.is_shadow
      and s.id = any (ra.not_sessions);
    update public.guest_rota_assignments ga
    set not_sessions = nullif(array_remove(ga.not_sessions, s.id), '{}')
    from public.department_roles r
    where r.id = ga.role_id and r.department_id = ga.department_id
      and (r.id = s.follows_role_id or (s.follows_group_id is not null and r.group_id = s.follows_group_id))
      and ga.service_id = s.service_id and ga.guest_id = new.guest_id
      and s.id = any (ga.not_sessions);
  end if;
  return null;
end;
$function$;
revoke all on function public.session_lead_hand_reaches_rota() from public, anon, authenticated;

drop trigger if exists service_session_assignees_hand_reaches_rota on public.service_session_assignees;
create trigger service_session_assignees_hand_reaches_rota
  after insert or delete on public.service_session_assignees
  for each row execute function public.session_lead_hand_reaches_rota();

-- 5 -- what 0379 kept, turned round ---------------------------------------------------------------
-- Somebody narrowed to some sessions does not lead the rest of those that follow their role. Read
-- as 0379 read it: a narrowing none of whose sessions still followed meant every one.
do $now$
begin
  perform set_config('rim.session_follow_quiet', 'on', true);

  with following as (
    select ra.id, array_agg(s.id order by s.order_index) as sessions
    from public.rota_assignments ra
    join public.department_roles r on r.id = ra.role_id
    join public.service_sessions s
      on s.service_id = ra.service_id
     and (s.follows_role_id = r.id or (r.group_id is not null and s.follows_group_id = r.group_id))
    where ra.only_sessions is not null
    group by ra.id
  )
  update public.rota_assignments ra
  set not_sessions = case
        when f.sessions && ra.only_sessions
          then nullif(array(select x from unnest(f.sessions) x where not (x = any (ra.only_sessions))), '{}')
        else null
      end
  from following f
  where f.id = ra.id;

  with following as (
    select ga.id, array_agg(s.id order by s.order_index) as sessions
    from public.guest_rota_assignments ga
    join public.department_roles r on r.id = ga.role_id
    join public.service_sessions s
      on s.service_id = ga.service_id
     and (s.follows_role_id = r.id or (r.group_id is not null and s.follows_group_id = r.group_id))
    where ga.only_sessions is not null
    group by ga.id
  )
  update public.guest_rota_assignments ga
  set not_sessions = case
        when f.sessions && ga.only_sessions
          then nullif(array(select x from unnest(f.sessions) x where not (x = any (ga.only_sessions))), '{}')
        else null
      end
  from following f
  where f.id = ga.id;

  update public.rota_assignments set only_sessions = null where only_sessions is not null;
  update public.guest_rota_assignments set only_sessions = null where only_sessions is not null;

  perform set_config('rim.session_follow_quiet', 'off', true);
end
$now$;

notify pgrst, 'reload schema';
select public.migration_done(380, '0380_a_planner_adds_and_takes_off_a_rota_session_s_leaders', '2e730efe13d675ffb715b37fe81b05f0198f839f06d46190fc1578fc26590d04');
