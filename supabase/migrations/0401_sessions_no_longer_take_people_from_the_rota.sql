-- 0401 -- A session's people are the planner's again, never the rota's
--
-- 0376–0380 let a session follow a role on a team's rota (a worship session followed the Worship
-- Leader roles, found by its name): whoever the rota had leading was put on the session, taken off
-- when the rota changed, and somebody the planner had standing in or translating was turned into a
-- lead if the rota had them leading. Taking one of the rota's people off the session wrote back to
-- the rota (`not_sessions`). The Owner found the people they had put on services changed from what
-- they set (13 December 2026), and asked for all of it to go.
--
-- So, here:
--   * Every trigger that carried people between the rota and a session is dropped, and so is the
--     one that linked a new session to the rota by its name.
--   * Every session stops following; the people on it now stay on it, exactly as they are, as the
--     planner's own (`from_rota` false), so nothing is taken off by this.
--   * The rota's per-session narrowings (`only_sessions`, `not_sessions`) are cleared: they only
--     ever meant something to the link.
--   * The template rows that said which rota a session follows are cleared, and the two functions
--     that set a link are dropped. The two that read one (`service_follow_teams`,
--     `my_team_sessions`) stay for the app still in people's hands until it updates; with nothing
--     following they answer nothing.
-- The columns stay for now; nothing reads or writes them.

drop trigger if exists service_sessions_follow_by_name on public.service_sessions;
drop trigger if exists service_sessions_follow_set on public.service_sessions;
drop trigger if exists service_sessions_follow_changed on public.service_sessions;
drop trigger if exists service_sessions_follow_removed on public.service_sessions;
drop trigger if exists rota_assignments_reach_sessions on public.rota_assignments;
drop trigger if exists guest_rota_assignments_reach_sessions on public.guest_rota_assignments;
drop trigger if exists department_roles_group_reaches_sessions on public.department_roles;
drop trigger if exists department_roles_rederive_sessions on public.department_roles;
drop trigger if exists department_role_groups_rederive_sessions on public.department_role_groups;
drop trigger if exists departments_worship_rederives_sessions on public.departments;
drop trigger if exists service_session_assignees_follow_the_rota on public.service_session_assignees;
drop trigger if exists service_session_assignees_hand_reaches_rota on public.service_session_assignees;

-- Who is on each session now stays, as the planner's.
update public.service_session_assignees set from_rota = false where from_rota;

update public.service_sessions
set follows_role_id = null, follows_group_id = null, follow_chosen = false
where follows_role_id is not null or follows_group_id is not null or follow_chosen;

update public.rota_assignments
set only_sessions = null, not_sessions = null
where only_sessions is not null or not_sessions is not null;
update public.guest_rota_assignments
set only_sessions = null, not_sessions = null
where only_sessions is not null or not_sessions is not null;

delete from public.service_template_follows where true;

drop function if exists public.set_service_template_follows(uuid, jsonb, boolean);
drop function if exists public.sessions_follow_rederive(uuid, boolean);

select public.migration_done(401, '0401_sessions_no_longer_take_people_from_the_rota', '5461c46f08fb3e204f4cb0102b8108db6141b9eda107ce0a7faf59cfa107d0b3');
