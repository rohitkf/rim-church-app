/*
 * 0379 -- Worship Leader 1, 2, 3 are head counts, not sessions
 *
 * 0376 and 0378 matched a session called "Worship 2" to the rota's Worship
 * Leader 2. I read that off production, where every service that had both
 * lined up that way, and took a habit of filling the slots in order for a
 * rule. The Owner, 5 December 2026: "Worship leader 3 doesn't mean link to
 * worship 3. That's now how it is. Worship leader 1, 2 , 3 etc are just
 * head counts. There could be one or more worship leaders for a single
 * worship."
 *
 * So:
 *
 *   * Every session called Worship, with a number or without, follows the
 *     worship team's whole leaders group: everybody the rota has as a
 *     worship leader leads it.
 *   * Asked how two worship sessions in one service should each know its
 *     leaders, the Owner chose that the worship head says, on the rota:
 *     rota_assignments.only_sessions (and the guest rota's) narrows one
 *     person to particular sessions. Empty is every session, the usual.
 *   * Asked about the Sunday after this, whose two sessions already showed
 *     one leader each from the old matching, the Owner chose "Leave it as
 *     it is". So what each service to come shows now is kept, as exactly
 *     that kind of narrowing, before the matching goes.
 *
 * Nothing here gives anybody a right: narrowing somebody is a change to
 * their rota row, which is whoever may assign that team's rota (rota.assign).
 */

-- 1 -- narrowing somebody to particular sessions --------------------------------------------------
alter table public.rota_assignments add column if not exists only_sessions uuid[];
alter table public.guest_rota_assignments add column if not exists only_sessions uuid[];

alter table public.rota_assignments drop constraint if exists rota_assignments_only_sessions_check;
alter table public.rota_assignments add constraint rota_assignments_only_sessions_check
  check (only_sessions is null or cardinality(only_sessions) between 1 and 30);
alter table public.guest_rota_assignments drop constraint if exists guest_rota_assignments_only_sessions_check;
alter table public.guest_rota_assignments add constraint guest_rota_assignments_only_sessions_check
  check (only_sessions is null or cardinality(only_sessions) between 1 and 30);

comment on column public.rota_assignments.only_sessions is
  'The sessions of the service this person leads, out of those that follow their role (0379). Null is all of them. Ids of sessions that no longer follow it count for nothing; if none of them still does, it is all again.';
comment on column public.guest_rota_assignments.only_sessions is
  'As rota_assignments.only_sessions (0379).';

-- 2 -- who the rota says leads a session ----------------------------------------------------------
-- As 0376, less anybody narrowed to other sessions. A narrowing only counts while one of the
-- sessions it names still follows that person's role: a session renamed or removed does not leave
-- them leading nothing.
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
    select r.id, r.department_id, r.sort_order, r.name, r.group_id
    from public.department_roles r, s
    where r.id = s.follows_role_id
       or (s.follows_group_id is not null and r.group_id = s.follows_group_id)
  ),
  on_rota as (
    select ra.user_id, null::uuid as guest_id, ra.only_sessions, ra.service_id, r.id as role_id, r.group_id, r.sort_order, r.name, ra.created_at
    from s
    join public.rota_assignments ra on ra.service_id = s.service_id
    join roles r on r.id = ra.role_id and r.department_id = ra.department_id
    where not ra.is_shadow
    union all
    select null::uuid, ga.guest_id, ga.only_sessions, ga.service_id, r.id, r.group_id, r.sort_order, r.name, ga.created_at
    from s
    join public.guest_rota_assignments ga on ga.service_id = s.service_id
    join roles r on r.id = ga.role_id and r.department_id = ga.department_id
  ),
  people as (
    select p.* from on_rota p
    where p.only_sessions is null
       or p_session = any (p.only_sessions)
       or not exists (
         select 1 from public.service_sessions other
         where other.id = any (p.only_sessions)
           and other.service_id = p.service_id
           and (other.follows_role_id = p.role_id or (p.group_id is not null and other.follows_group_id = p.group_id))
       )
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

-- A narrowing changed: the rota reaches the sessions, as it does when a person or a role changes.
drop trigger if exists rota_assignments_reach_sessions on public.rota_assignments;
create trigger rota_assignments_reach_sessions
  after insert or delete or update of user_id, role_id, department_id, service_id, is_shadow, only_sessions on public.rota_assignments
  for each row execute function public.rota_change_reaches_sessions();

drop trigger if exists guest_rota_assignments_reach_sessions on public.guest_rota_assignments;
create trigger guest_rota_assignments_reach_sessions
  after insert or delete or update of guest_id, role_id, department_id, service_id, only_sessions on public.guest_rota_assignments
  for each row execute function public.rota_change_reaches_sessions();

-- 3 -- one session's link changing can change who leads the others --------------------------------
-- Somebody narrowed to Worship 1 leads Worship 2 as well once Worship 1 stops following, or goes.
-- So when what a session follows changes, or a following session is removed, every other
-- following session of that service is read again.
create or replace function public.service_follow_resync(p_service uuid, p_but uuid)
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
    where s.service_id = p_service and s.id is distinct from p_but
      and (s.follows_role_id is not null or s.follows_group_id is not null)
  loop
    perform public.session_follow_sync(one);
  end loop;
end;
$function$;
revoke all on function public.service_follow_resync(uuid, uuid) from public, anon, authenticated;

create or replace function public.service_session_follow_changed()
returns trigger
language plpgsql
security definer
set search_path = public
as $function$
begin
  if tg_op = 'DELETE' then
    perform public.service_follow_resync(old.service_id, old.id);
    return null;
  end if;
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
  perform public.service_follow_resync(new.service_id, new.id);
  return null;
end;
$function$;

drop trigger if exists service_sessions_follow_removed on public.service_sessions;
create trigger service_sessions_follow_removed
  after delete on public.service_sessions
  for each row when (old.follows_role_id is not null or old.follows_group_id is not null)
  execute function public.service_session_follow_changed();

-- 4 -- what a name follows ------------------------------------------------------------------------
-- "Worship" and "Worship 3" alike: everybody in the worship team's leaders group. The number in a
-- session's name is which worship it is in the service; the number on a role is a head count.
-- lib/sessionFollow.ts has the same rule: change both or neither.
create or replace function public.session_follow_by_name(p_name text, out role_id uuid, out group_id uuid)
language plpgsql
stable
security definer
set search_path = public
as $function$
declare
  k text := lower(btrim(regexp_replace(coalesce(p_name, ''), '\s+', ' ', 'g')));
  worship uuid;
begin
  if k !~ '^worship( ?[0-9]{1,3})?$' then
    return;
  end if;
  select d.id into worship from public.departments d
  where d.is_worship or lower(btrim(d.name)) = 'worship'
  order by d.is_worship desc, d.created_at limit 1;
  if worship is null then
    return;
  end if;
  select g.id into group_id from public.department_role_groups g
  where g.department_id = worship and lower(btrim(g.name)) ~ '^(worship )?lead(er)?s?$'
  order by g.sort_order, g.name limit 1;
end;
$function$;
revoke all on function public.session_follow_by_name(text) from public, anon, authenticated;

-- 5 -- the rest of the team, and the sessions of somebody's team ----------------------------------
-- A leader narrowed to Worship 2 is not part of Worship 1: not in the team under its card, and it
-- is not among the sessions their team is in. The card works it out (lib/sessionFollow.ts): a
-- person in a role the session follows who is not leading it was narrowed elsewhere, unless they
-- are a shadow, which the rota's answer now says.
create or replace function public.service_follow_teams(p_service uuid)
returns jsonb
language sql
stable
security definer
set search_path = public
as $function$
  select case
    when auth.uid() is not null and public.can_open_page(auth.uid(), 'service-planner') then coalesce((
      select jsonb_agg(jsonb_build_object(
          'id', x.id,
          'department_id', x.department_id,
          -- As the rota page keys a person: an account's id, or guest:<id> (lib/guestRota).
          'person', x.person,
          'name', x.name,
          'role', x.role_label,
          'role_id', x.role_id,
          -- Somebody learning the role beside whoever has it: never one of a session's leaders.
          'shadow', x.is_shadow
        ) order by x.name, x.id)
      from (
        select ra.id, ra.department_id, ra.user_id::text as person,
               coalesce(nullif(btrim(coalesce(p.first_name, '') || ' ' || coalesce(p.last_name, '')), ''), 'Somebody') as name,
               ra.role_label, ra.role_id, ra.is_shadow
        from public.rota_assignments ra
        join public.profiles p on p.id = ra.user_id
        where ra.service_id = p_service
        union all
        select ga.id, ga.department_id, 'guest:' || ga.guest_id::text,
               coalesce(nullif(btrim(coalesce(g.title || ' ', '') || coalesce(g.name, '')), ''), 'Somebody'),
               ga.role_label, ga.role_id, false
        from public.guest_rota_assignments ga
        join public.guests g on g.id = ga.guest_id
        where ga.service_id = p_service
      ) x
      -- Only the teams a session of this service follows.
      where x.department_id in (
        select r.department_id
        from public.service_sessions s join public.department_roles r on r.id = s.follows_role_id
        where s.service_id = p_service
        union
        select g.department_id
        from public.service_sessions s join public.department_role_groups g on g.id = s.follows_group_id
        where s.service_id = p_service
      )
    ), '[]'::jsonb)
    else '[]'::jsonb
  end;
$function$;

revoke all on function public.service_follow_teams(uuid) from public, anon;
grant execute on function public.service_follow_teams(uuid) to authenticated;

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
      -- Not as one of its leaders (0379). A leader the rota has on it leads it, and has it under
      -- Your sessions already; one narrowed to another session is not in this one.
      and (ra.is_shadow or ra.role_id is null or not (
        coalesce(ra.role_id = s.follows_role_id, false)
        or exists (select 1 from public.department_roles lr where lr.id = ra.role_id and lr.group_id = s.follows_group_id)
      ))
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

-- 6 -- this church, today -------------------------------------------------------------------------
do $now$
declare
  worship uuid;
begin
  select d.id into worship from public.departments d
  where d.is_worship or lower(btrim(d.name)) = 'worship'
  order by d.is_worship desc, d.created_at limit 1;
  if worship is null then
    return;
  end if;

  perform set_config('rim.session_follow_quiet', 'on', true);

  -- "Leave it as it is": in a service to come with more than one worship session, each still
  -- following one numbered role by the old matching, whoever the rota has in that role keeps
  -- exactly the sessions they are on now. A service with one worship session needs nothing: all
  -- its leaders lead it.
  with numbered as (
    select s.id, s.service_id, s.follows_role_id
    from public.service_sessions s
    join public.services v on v.id = s.service_id
    join public.department_roles r on r.id = s.follows_role_id and r.department_id = worship
    where not s.follow_chosen
      and lower(btrim(regexp_replace(s.session_name, '\s+', ' ', 'g'))) ~ '^worship ?[0-9]{1,3}$'
      and v.date >= public.church_today()
      and not public.service_has_finished(v.id)
  ),
  several as (
    select n.service_id from numbered n group by n.service_id having count(*) > 1
  ),
  theirs as (
    select n.service_id, n.follows_role_id, array_agg(n.id) as sessions
    from numbered n join several x on x.service_id = n.service_id
    group by n.service_id, n.follows_role_id
  ),
  members as (
    update public.rota_assignments ra set only_sessions = t.sessions
    from theirs t
    where ra.service_id = t.service_id and ra.role_id = t.follows_role_id and ra.only_sessions is null
    returning 1
  )
  update public.guest_rota_assignments ga set only_sessions = t.sessions
  from theirs t
  where ga.service_id = t.service_id and ga.role_id = t.follows_role_id and ga.only_sessions is null;

  -- What 0376 wrote into the templates by that matching goes; a session's name says it now.
  delete from public.service_template_follows f
  using public.department_roles r
  where r.id = f.role_id and r.department_id = worship
    and f.session_key ~ '^worship ?[0-9]{1,3}$'
    and lower(btrim(r.name)) ~ '^(worship )?lead(er)? ?[0-9]+$';

  -- And the sessions to come are brought into line: each worship session to its team's leaders.
  perform public.sessions_follow_rederive(null, false);

  perform set_config('rim.session_follow_quiet', 'off', true);
end
$now$;

notify pgrst, 'reload schema';
select public.migration_done(379, '0379_worship_leader_numbers_are_head_counts', '3f713fb57f901538b3039fe6857fa92fbf79b03574dcbf788e8195a774cdeeca');
