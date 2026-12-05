/*
 * 0376 -- a session can take whoever leads it from a team's rota
 *
 * The Owner, 5 December 2026: "You know how we have worship or worship 1
 * or worship 2 etc fileds in sessions in a church service planner ? And for
 * the worship team, they assign the worship leaders for each service as
 * well. Wouldn't it be easier if the service planner auto populates based
 * on the workship leader they assign ? And would be great if the rest of
 * the band or people in worship team that supports the worship team is also
 * shown in that worship card in the service planner."
 *
 * Read from production before a line was written: in every service that
 * had both, "Worship 1" was led by whoever the rota had as Worship Leader 1
 * and "Worship 2" by Worship Leader 2, typed a second time by the planner.
 * Of twenty "Worship 1" sessions, four had anybody on them; the Sunday
 * after this had its leaders on the rota and its sessions empty.
 *
 * What the Owner chose, asked:
 *
 *   * The rota decides. A session that follows a role cannot have its
 *     leaders typed; they are changed on Team Rota.
 *   * "in case we are asked to add a session in between a service while
 *     it's running, then we'll have to be able to add who'll be worship
 *     leaders etc without having to rely on the rota purely". So a session
 *     follows the rota or is set by hand, one at a time, and a session
 *     added in the planner starts by hand.
 *   * One session called "Worship" with several leaders on the rota is led
 *     by all of them.
 *   * The band and the singers see the session on their own Dashboard too.
 *
 * How it is kept:
 *
 *   * service_sessions.follows_role_id / follows_group_id: the one role, or
 *     every role in one of a team's groups, whose people lead the session.
 *     Neither is "set by hand", which is every session there was.
 *   * service_session_assignees.from_rota marks a leader the rota put
 *     there. They are ordinary assignee rows, so Your sessions, the running
 *     order, the notice to the person and a note written for them all work
 *     as they did.
 *   * service_template_follows says, for a template, which of its sessions
 *     follow what: by the session's name, as its descriptions are (0341),
 *     because a template's session rows are deleted and written again on
 *     every save. A session made with such a name follows from the start.
 *     One renamed to it by hand does not: it was put there by somebody,
 *     and stays theirs until they say otherwise.
 *   * The rest of the team on the card is not kept at all. The page reads
 *     the rota, which whoever opens the planner could already read.
 *
 * Nothing here gives anybody a right. Who may change a session
 * (svc.sessions), a template (svc.templates) or a rota (rota.assign) is as
 * it was.
 */

-- 1 -- what a session follows --------------------------------------------------------------------
alter table public.service_sessions
  add column if not exists follows_role_id uuid references public.department_roles(id) on delete set null,
  add column if not exists follows_group_id uuid references public.department_role_groups(id) on delete set null;

alter table public.service_sessions drop constraint if exists service_sessions_follows_one_thing;
alter table public.service_sessions add constraint service_sessions_follows_one_thing
  check (follows_role_id is null or follows_group_id is null);

create index if not exists service_sessions_follows_role_idx on public.service_sessions (follows_role_id) where follows_role_id is not null;
create index if not exists service_sessions_follows_group_idx on public.service_sessions (follows_group_id) where follows_group_id is not null;

comment on column public.service_sessions.follows_role_id is
  'The rota role whose people lead this session (0376). Null with follows_group_id null: its leaders are set by hand.';
comment on column public.service_sessions.follows_group_id is
  'The group of rota roles whose people all lead this session (0376): "Worship" led by every Worship Leader.';

alter table public.service_session_assignees
  add column if not exists from_rota boolean not null default false;
comment on column public.service_session_assignees.from_rota is
  'A leader the rota put on the session (0376), kept in step by session_follow_sync(). Never set from the app.';

-- 2 -- what a template says its sessions follow --------------------------------------------------
create table if not exists public.service_template_follows (
  template_id uuid not null references public.service_templates(id) on delete cascade,
  /* The session's name, lower case and trimmed, as service_template_descriptions keys it (0341). */
  session_key text not null check (session_key = lower(btrim(session_key)) and session_key <> ''),
  role_id uuid references public.department_roles(id) on delete cascade,
  group_id uuid references public.department_role_groups(id) on delete cascade,
  updated_at timestamptz not null default now(),
  primary key (template_id, session_key),
  constraint service_template_follows_one_thing check ((role_id is null) <> (group_id is null))
);
comment on table public.service_template_follows is
  'Which of a template''s sessions take their leaders from a rota role or group (0376), by session name. Read by anybody signed in; written through set_service_template_follows().';

create index if not exists service_template_follows_role_idx on public.service_template_follows (role_id) where role_id is not null;
create index if not exists service_template_follows_group_idx on public.service_template_follows (group_id) where group_id is not null;

alter table public.service_template_follows enable row level security;
revoke all on public.service_template_follows from anon, authenticated;
grant select on public.service_template_follows to authenticated;

drop policy if exists "Anybody signed in" on public.service_template_follows;
create policy "Anybody signed in" on public.service_template_follows
  for select to authenticated
  using ((select auth.uid()) is not null);

drop trigger if exists service_template_follows_live on public.service_template_follows;
create trigger service_template_follows_live
  after insert or update or delete on public.service_template_follows
  for each statement execute function public.live_table_changed();

-- 3 -- who the rota says leads a session ---------------------------------------------------------
-- Everybody on the rota for the session's service in the role it follows, or in any role of the
-- group it follows, in the roles' own order. Somebody shadowing a role is learning it, not leading.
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
    union all
    select null::uuid, ga.guest_id, r.sort_order, r.name, ga.created_at
    from s
    join public.guest_rota_assignments ga on ga.service_id = s.service_id
    join roles r on r.id = ga.role_id and r.department_id = ga.department_id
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

-- 4 -- keeping a following session in step -------------------------------------------------------
-- Does nothing to a session set by hand, or to a service that has finished: that is a record.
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

  -- Off: anybody leading whom the rota does not have. A following session has no other leaders.
  delete from public.service_session_assignees a
  where a.session_id = s.id
    and not a.is_substitute and not a.is_translator
    and not exists (
      select 1 from public.session_follow_leads(s.id) w
      where w.user_id is not distinct from a.user_id and w.guest_id is not distinct from a.guest_id
    );

  -- Somebody already on it another way (standing in, translating) whom the rota has leading: leads.
  update public.service_session_assignees a
  set is_substitute = false, is_translator = false, from_rota = true, order_index = w.ord
  from public.session_follow_leads(s.id) w
  where a.session_id = s.id
    and w.user_id is not distinct from a.user_id and w.guest_id is not distinct from a.guest_id
    and (a.is_substitute or a.is_translator or not a.from_rota or a.order_index <> w.ord);

  -- On: whoever the rota has and the session does not.
  insert into public.service_session_assignees (session_id, user_id, guest_id, order_index, from_rota)
  select s.id, w.user_id, w.guest_id, w.ord, true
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

-- Every session of a service that follows something of one team.
create or replace function public.sessions_following_sync(p_service uuid, p_department uuid)
returns void
language plpgsql
security definer
set search_path = public
as $function$
declare
  one uuid;
begin
  for one in
    select s.id from public.service_sessions s
    where s.service_id = p_service
      and (exists (select 1 from public.department_roles r where r.id = s.follows_role_id and r.department_id = p_department)
        or exists (select 1 from public.department_role_groups g where g.id = s.follows_group_id and g.department_id = p_department))
  loop
    perform public.session_follow_sync(one);
  end loop;
end;
$function$;
revoke all on function public.sessions_following_sync(uuid, uuid) from public, anon, authenticated;

-- 5 -- a session made with a name its template knows follows from the start ----------------------
-- On insert only. A session added in the planner is "New Session" until somebody names it, and a
-- name typed by hand links nothing: the Owner wanted a session added mid-service to be theirs.
create or replace function public.service_session_follows_its_template()
returns trigger
language plpgsql
security definer
set search_path = public
as $function$
begin
  if new.follows_role_id is null and new.follows_group_id is null then
    select f.role_id, f.group_id into new.follows_role_id, new.follows_group_id
    from public.service_template_follows f
    where f.template_id = public.service_template_of(new.service_id)
      and f.session_key = lower(btrim(new.session_name));
  end if;
  return new;
end;
$function$;

drop trigger if exists service_sessions_follow_template on public.service_sessions;
create trigger service_sessions_follow_template
  before insert on public.service_sessions
  for each row execute function public.service_session_follows_its_template();

-- What it follows was set or changed: in step at once. Set by hand: the names stay, as theirs now.
create or replace function public.service_session_follow_changed()
returns trigger
language plpgsql
security definer
set search_path = public
as $function$
begin
  if new.follows_role_id is null and new.follows_group_id is null then
    if tg_op = 'UPDATE' then
      update public.service_session_assignees set from_rota = false where session_id = new.id and from_rota;
    end if;
  else
    perform public.session_follow_sync(new.id);
  end if;
  return null;
end;
$function$;

drop trigger if exists service_sessions_follow_set on public.service_sessions;
create trigger service_sessions_follow_set
  after insert on public.service_sessions
  for each row when (new.follows_role_id is not null or new.follows_group_id is not null)
  execute function public.service_session_follow_changed();

drop trigger if exists service_sessions_follow_changed on public.service_sessions;
create trigger service_sessions_follow_changed
  after update of follows_role_id, follows_group_id on public.service_sessions
  for each row when (old.follows_role_id is distinct from new.follows_role_id or old.follows_group_id is distinct from new.follows_group_id)
  execute function public.service_session_follow_changed();

-- 6 -- the rota changed --------------------------------------------------------------------------
create or replace function public.rota_change_reaches_sessions()
returns trigger
language plpgsql
security definer
set search_path = public
as $function$
begin
  if tg_op <> 'INSERT' then
    perform public.sessions_following_sync(old.service_id, old.department_id);
  end if;
  if tg_op <> 'DELETE' and (tg_op = 'INSERT' or new.service_id <> old.service_id or new.department_id <> old.department_id) then
    perform public.sessions_following_sync(new.service_id, new.department_id);
  end if;
  return null;
end;
$function$;

drop trigger if exists rota_assignments_reach_sessions on public.rota_assignments;
create trigger rota_assignments_reach_sessions
  after insert or delete or update of user_id, role_id, department_id, service_id, is_shadow on public.rota_assignments
  for each row execute function public.rota_change_reaches_sessions();

drop trigger if exists guest_rota_assignments_reach_sessions on public.guest_rota_assignments;
create trigger guest_rota_assignments_reach_sessions
  after insert or delete or update of guest_id, role_id, department_id, service_id on public.guest_rota_assignments
  for each row execute function public.rota_change_reaches_sessions();

-- A role moved into or out of a group: the sessions that follow either group, in services to come.
create or replace function public.role_group_change_reaches_sessions()
returns trigger
language plpgsql
security definer
set search_path = public
as $function$
declare
  one uuid;
begin
  for one in
    select s.id from public.service_sessions s
    join public.services v on v.id = s.service_id
    where s.follows_group_id in (old.group_id, new.group_id)
      and v.date >= public.church_today()
  loop
    perform public.session_follow_sync(one);
  end loop;
  return null;
end;
$function$;

drop trigger if exists department_roles_group_reaches_sessions on public.department_roles;
create trigger department_roles_group_reaches_sessions
  after update of group_id on public.department_roles
  for each row when (old.group_id is distinct from new.group_id)
  execute function public.role_group_change_reaches_sessions();

-- 7 -- the rota decides ---------------------------------------------------------------------------
-- A leader of a following session cannot be added, changed or taken off from the app: only by the
-- rota, which does it from inside a trigger. Standing in and translating are still the planner's.
create or replace function public.session_leads_follow_the_rota()
returns trigger
language plpgsql
security definer
set search_path = public
as $function$
declare
  row_now record := coalesce(new, old);
  is_lead boolean;
  named text;
begin
  -- Written by the rota, a cascade, or a guest's rows moving to their account (0293): not somebody's hand.
  if pg_trigger_depth() > 1 or current_setting('rim.same_person_moving', true) = 'on' then
    return coalesce(new, old);
  end if;

  if tg_op = 'INSERT' then
    new.from_rota := false;
    is_lead := not new.is_substitute and not new.is_translator;
  elsif tg_op = 'UPDATE' then
    new.from_rota := old.from_rota;
    is_lead := not (old.is_substitute or old.is_translator) or not (new.is_substitute or new.is_translator);
  else
    is_lead := not old.is_substitute and not old.is_translator;
  end if;

  if is_lead then
    select s.session_name into named
    from public.service_sessions s
    where s.id = row_now.session_id and (s.follows_role_id is not null or s.follows_group_id is not null);
    if found then
      raise exception '% takes whoever leads it from the rota. Change them on Team Rota, or set the session by hand first.', named
        using errcode = '42501';
    end if;
  end if;
  return coalesce(new, old);
end;
$function$;

drop trigger if exists service_session_assignees_follow_the_rota on public.service_session_assignees;
create trigger service_session_assignees_follow_the_rota
  before insert or update or delete on public.service_session_assignees
  for each row execute function public.session_leads_follow_the_rota();

-- 8 -- telling somebody they are on a session ----------------------------------------------------
-- As 0340 left it, with one more reason to say nothing: sessions being linked to a rota that was
-- filled in before today. Those people were told by the rota when they were put on it.
create or replace function public.session_assignee_is_told()
returns trigger
language plpgsql
security definer
set search_path = public
as $function$
declare
  s public.service_sessions%rowtype;
  v public.services%rowtype;
begin
  if tg_op = 'DELETE' then
    -- Off the session: a message nobody has read yet would now be wrong.
    if old.user_id is not null then
      delete from public.notifications n
      where n.user_id = old.user_id and n.reference_id = old.session_id and n.read_boolean = false
        and n.type in ('session_assigned', 'session_description')
        -- Unless they are still on it another way (moved from one list to another).
        and not exists (
          select 1 from public.service_session_assignees o
          where o.session_id = old.session_id and o.user_id = old.user_id and o.id <> old.id
        );
    end if;
    return null;
  end if;

  -- Only an account can be told, and nobody needs telling what they did themselves.
  if new.user_id is null or new.user_id is not distinct from auth.uid() then
    return null;
  end if;
  -- Linking what was already on the rota (0376).
  if current_setting('rim.session_follow_quiet', true) = 'on' then
    return null;
  end if;
  select * into s from public.service_sessions where id = new.session_id;
  if not found or s.skipped_at is not null then
    return null;
  end if;
  select * into v from public.services where id = s.service_id;
  if not found or v.date < public.church_today() or public.service_has_finished(v.id) then
    return null;
  end if;
  -- Once: a name moved between lists while the plan is written is one message.
  if exists (
    select 1 from public.notifications n
    where n.user_id = new.user_id and n.type = 'session_assigned' and n.reference_id = new.session_id
      and n.created_at > now() - interval '30 minutes'
  ) then
    return null;
  end if;

  insert into public.notifications (user_id, type, reference_id, body)
  values (new.user_id, 'session_assigned', new.session_id,
    case
      when new.is_substitute then 'You are standing in for '
      when new.is_translator then 'You are translating '
      else 'You are leading '
    end || s.session_name || ' at ' || public.session_when_words(s.id) || '.');
  return null;
end;
$function$;

-- 9 -- what a template's sessions follow, as the template editor saves it -------------------------
-- p_follows: [{"session_name": "Worship 1", "role_id": "…"}, {"session_name": "Worship", "group_id": "…"}].
-- Replaces what the template said. Then, unless p_upcoming is false ("Leave them as they are", as
-- the template editor offers for everything else it saves), the services to come that were made
-- from it, which have not begun and which the caller may plan, are brought into line by name:
--   * a session set by hand with nobody typed in as leading starts to follow;
--   * one with somebody typed in is left: the rota may not have them yet, and their name would go;
--   * one following what the template used to say follows what it says now, or nothing.
-- A session somebody linked themselves to something the template never said is left alone.
create or replace function public.set_service_template_follows(p_template uuid, p_follows jsonb, p_upcoming boolean default true)
returns jsonb
language plpgsql
security definer
set search_path = public
as $function$
declare
  was_roles uuid[];
  was_groups uuid[];
  one record;
  to_role uuid;
  to_group uuid;
  from_rota_ids uuid[];
  linked int := 0;
  unlinked int := 0;
begin
  if not public.may(auth.uid(), 'svc.templates') then
    raise exception 'Changing templates is not open to you.' using errcode = '42501';
  end if;
  if p_follows is null or jsonb_typeof(p_follows) <> 'array' then
    raise exception 'Send what the sessions follow as a list.' using errcode = '22023';
  end if;
  if not exists (select 1 from public.service_templates t where t.id = p_template) then
    raise exception 'There is no such template.' using errcode = '22023';
  end if;
  if exists (
    select 1 from jsonb_array_elements(p_follows) e
    where btrim(coalesce(e ->> 'session_name', '')) = ''
       or ((e ->> 'role_id') is null) = ((e ->> 'group_id') is null)
       or ((e ->> 'role_id') is not null and not exists (select 1 from public.department_roles r where r.id = (e ->> 'role_id')::uuid))
       or ((e ->> 'group_id') is not null and not exists (select 1 from public.department_role_groups g where g.id = (e ->> 'group_id')::uuid))
  ) then
    raise exception 'Each session follows one role or one group of roles, and it has to be one there is.' using errcode = '22023';
  end if;

  select coalesce(array_agg(f.role_id) filter (where f.role_id is not null), '{}'),
         coalesce(array_agg(f.group_id) filter (where f.group_id is not null), '{}')
  into was_roles, was_groups
  from public.service_template_follows f where f.template_id = p_template;

  delete from public.service_template_follows where template_id = p_template;
  insert into public.service_template_follows (template_id, session_key, role_id, group_id)
  select distinct on (lower(btrim(e ->> 'session_name')))
         p_template, lower(btrim(e ->> 'session_name')), (e ->> 'role_id')::uuid, (e ->> 'group_id')::uuid
  from jsonb_array_elements(p_follows) with ordinality as x(e, o)
  order by lower(btrim(e ->> 'session_name')), o;

  if not coalesce(p_upcoming, true) then
    return jsonb_build_object('linked', 0, 'unlinked', 0);
  end if;

  for one in
    select s.id, s.session_name, s.follows_role_id, s.follows_group_id
    from public.service_sessions s
    join public.services v on v.id = s.service_id
    where public.service_template_of(v.id) = p_template
      and v.date >= public.church_today()
      and not public.service_has_finished(v.id)
      and s.start_time > now() and s.held_at is null and s.skipped_at is null
      and public.may(auth.uid(), 'svc.sessions', null::uuid, v.id)
    order by s.start_time, s.order_index
  loop
    to_role := null;
    to_group := null;
    select f.role_id, f.group_id into to_role, to_group
    from public.service_template_follows f
    where f.template_id = p_template and f.session_key = lower(btrim(one.session_name));

    if to_role is not distinct from one.follows_role_id and to_group is not distinct from one.follows_group_id then
      continue;
    end if;

    if one.follows_role_id is null and one.follows_group_id is null then
      -- By hand, and the template now says it follows: only where nobody was typed in.
      if not exists (
        select 1 from public.service_session_assignees a
        where a.session_id = one.id and not a.is_substitute and not a.is_translator
      ) then
        update public.service_sessions set follows_role_id = to_role, follows_group_id = to_group where id = one.id;
        linked := linked + 1;
      end if;
    elsif one.follows_role_id = any (was_roles) or one.follows_group_id = any (was_groups) then
      -- Following what the template used to say.
      if to_role is null and to_group is null then
        -- It follows nothing now (the template lost the session, or its name moved to another row):
        -- the rota's people leave with the link, or "Prayer" would keep the worship leaders.
        select coalesce(array_agg(a.id), '{}') into from_rota_ids
        from public.service_session_assignees a where a.session_id = one.id and a.from_rota;
        update public.service_sessions set follows_role_id = null, follows_group_id = null where id = one.id;
        delete from public.service_session_assignees where id = any (from_rota_ids);
        unlinked := unlinked + 1;
      else
        update public.service_sessions set follows_role_id = to_role, follows_group_id = to_group where id = one.id;
        linked := linked + 1;
      end if;
    end if;
  end loop;

  return jsonb_build_object('linked', linked, 'unlinked', unlinked);
end;
$function$;
revoke all on function public.set_service_template_follows(uuid, jsonb, boolean) from public, anon;
grant execute on function public.set_service_template_follows(uuid, jsonb, boolean) to authenticated;

-- 10 -- the sessions my team is in ---------------------------------------------------------------
-- For whoever asks and nobody else: the sessions, in services to come, that follow the rota of a
-- team they are on the rota of for that service, and which they are not already on themselves
-- (those are my_sessions()). A drummer sees "Worship 1, 10:15, 25 min" as its leader does.
-- A function of its own, not more rows from my_sessions(): an app from before today reads a part
-- it does not know as "You are leading".
create or replace function public.my_team_sessions()
returns jsonb
language sql
stable
security definer
set search_path = public
as $function$
  select coalesce(jsonb_agg(jsonb_build_object(
      'rota_id', mine.id,
      'role', mine.role_label,
      'team', d.name,
      'session_id', s.id,
      'session_name', s.session_name,
      'starts_at', s.start_time,
      'minutes', coalesce(s.duration_minutes, 0) + coalesce(s.added_minutes, 0),
      'note', nullif(btrim(coalesce(s.note, '')), ''),
      'service', jsonb_build_object('id', v.id, 'date', v.date, 'service_type', v.service_type),
      'leaders', (
        select coalesce(jsonb_agg(
            coalesce(nullif(btrim(coalesce(p.first_name, '') || ' ' || coalesce(p.last_name, '')), ''), g.name, 'Somebody')
            order by o.order_index, o.created_at), '[]'::jsonb)
        from public.service_session_assignees o
        left join public.profiles p on p.id = o.user_id
        left join public.guests g on g.id = o.guest_id
        where o.session_id = s.id and not o.is_substitute and not o.is_translator
      )
    ) order by s.start_time, s.order_index), '[]'::jsonb)
  from public.service_sessions s
  join public.services v on v.id = s.service_id
  join public.departments d on d.id = coalesce(
    (select r.department_id from public.department_roles r where r.id = s.follows_role_id),
    (select g.department_id from public.department_role_groups g where g.id = s.follows_group_id))
  join lateral (
    select ra.id, ra.role_label
    from public.rota_assignments ra
    where ra.user_id = auth.uid() and ra.service_id = s.service_id and ra.department_id = d.id
    -- Their part in it before their coordinating of it.
    order by (lower(btrim(ra.role_label)) in ('coordinator', 'team coordinator')), ra.created_at
    limit 1
  ) mine on true
  where auth.uid() is not null
    and v.date >= public.church_today()
    and s.skipped_at is null
    and not public.service_has_finished(v.id)
    and s.start_time + make_interval(mins => coalesce(s.duration_minutes, 0) + coalesce(s.added_minutes, 0)) > now()
    and not exists (
      select 1 from public.service_session_assignees a where a.session_id = s.id and a.user_id = auth.uid()
    );
$function$;
revoke all on function public.my_team_sessions() from public, anon;
grant execute on function public.my_team_sessions() to authenticated;

-- 11 -- this church, today -----------------------------------------------------------------------
-- "Worship 1" follows Worship Leader 1, "Worship 2" Worship Leader 2, and "Worship" every role in
-- the Worship Leaders group, wherever the worship team has them: in every template, and in
-- the sessions of services from today on that nobody has been typed into. Past services stay as
-- they were typed (the Owner, asked). Nobody is told: they were, by the rota.
do $backfill$
declare
  worship uuid;
  leaders uuid;
begin
  -- The team that keeps the set lists (departments.is_worship), whatever it is called; else one called Worship.
  select d.id into worship from public.departments d
  where d.is_worship or lower(btrim(d.name)) = 'worship'
  order by d.is_worship desc, d.created_at limit 1;
  if worship is null then
    return;
  end if;
  select g.id into leaders from public.department_role_groups g
  where g.department_id = worship and lower(btrim(g.name)) = 'worship leaders' limit 1;

  perform set_config('rim.session_follow_quiet', 'on', true);

  insert into public.service_template_follows (template_id, session_key, role_id)
  select distinct ts.template_id, lower(btrim(ts.session_name)), r.id
  from public.service_template_sessions ts
  join public.department_roles r
    on r.department_id = worship
   and lower(btrim(r.name)) = 'worship leader ' || substring(lower(btrim(ts.session_name)) from '^worship ([0-9]+)$')
  where lower(btrim(ts.session_name)) ~ '^worship [0-9]+$'
  on conflict do nothing;

  if leaders is not null then
    insert into public.service_template_follows (template_id, session_key, group_id)
    select distinct ts.template_id, 'worship', leaders
    from public.service_template_sessions ts
    where lower(btrim(ts.session_name)) = 'worship'
    on conflict do nothing;
  end if;

  update public.service_sessions s
  set follows_role_id = r.id
  from public.services v, public.department_roles r
  where v.id = s.service_id
    and v.date >= public.church_today()
    and not public.service_has_finished(v.id)
    and s.skipped_at is null
    and s.follows_role_id is null and s.follows_group_id is null
    and lower(btrim(s.session_name)) ~ '^worship [0-9]+$'
    and r.department_id = worship
    and lower(btrim(r.name)) = 'worship leader ' || substring(lower(btrim(s.session_name)) from '^worship ([0-9]+)$')
    and not exists (
      select 1 from public.service_session_assignees a
      where a.session_id = s.id and not a.is_substitute and not a.is_translator
    );

  if leaders is not null then
    update public.service_sessions s
    set follows_group_id = leaders
    from public.services v
    where v.id = s.service_id
      and v.date >= public.church_today()
      and not public.service_has_finished(v.id)
      and s.skipped_at is null
      and s.follows_role_id is null and s.follows_group_id is null
      and lower(btrim(s.session_name)) = 'worship'
      and not exists (
        select 1 from public.service_session_assignees a
        where a.session_id = s.id and not a.is_substitute and not a.is_translator
      );
  end if;

  perform set_config('rim.session_follow_quiet', 'off', true);
end
$backfill$;

notify pgrst, 'reload schema';
select public.migration_done(376, '0376_a_session_takes_its_leaders_from_the_rota', 'a096e55e24de45bf9b48a50769d828bb4dc033a99f598103f5883fc624d7ed64');
