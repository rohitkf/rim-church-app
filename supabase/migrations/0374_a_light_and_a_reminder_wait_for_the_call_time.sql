/*
 * 0374 -- a team's light and its reminder wait for the call time, for everybody but the Owner
 *
 * The Owner, 4 December 2026, looking at Checklists two days before a
 * service: "the remind everyone button as well as the toggles are inactive
 * or disabled for everyone else except owner right ? (Until call time).
 * Show even a countdown timer if needed to know when it'll start getting
 * activated".
 *
 * They were not, quite.
 *
 *   * A team's "ready for service" light has waited for the team's call
 *     time since 0122, for everybody but an Admin: an Admin could turn one
 *     green on a Thursday. Now it waits for an Admin as well. The Owner
 *     alone can turn one before the call time.
 *   * "Remind whoever hasn't finished" has never waited for anything. Sent
 *     before a checklist has opened it reaches everybody on the rota, for
 *     not having ticked a list they cannot tick yet. Now it waits for the
 *     call time too: the one team's when it is for one team, and the first
 *     of them when it is for every team on the service. The Owner alone can
 *     send one earlier.
 *
 * Ticking a checklist is not touched: an Admin may still put a service's
 * ticks right before or after the fact (0079), which is a different thing
 * from saying a team is ready or chasing people.
 *
 * The app holds both controls back and counts down to the moment; this is
 * the database holding the same rule (0331: a rule the app follows, the
 * database holds too).
 */

-- When reminders about a service's checklists may first go: the call time of the one team, or the
-- first call time among the teams the rota has on the service. Null where the rota has nobody.
create or replace function public.checklist_nudge_opens_at(svc_id uuid, dept_id uuid default null)
returns timestamptz
language sql
stable
security definer
set search_path = public
as $function$
  select min(public.checklist_opens_at(t.department_id, svc_id))
  from (
    select distinct a.department_id
    from public.rota_assignments a
    where a.service_id = svc_id and (dept_id is null or a.department_id = dept_id)
  ) t
$function$;
revoke all on function public.checklist_nudge_opens_at(uuid, uuid) from public, anon;
grant execute on function public.checklist_nudge_opens_at(uuid, uuid) to authenticated;

-- Restated whole, as it stands, with the wait.
create or replace function public.nudge_checklist(svc_id uuid, dept_id uuid default null)
returns integer
language plpgsql
security definer
set search_path = public
as $function$
declare
  opens timestamptz;
begin
  if dept_id is null then
    if not public.may(auth.uid(), 'day.nudge', null, svc_id) then
      raise exception 'Nudging every team at once is not open to you.';
    end if;
  elsif not public.may(auth.uid(), 'day.nudge', dept_id, svc_id) then
    raise exception 'Nudging that team is not open to you.';
  end if;
  if public.service_has_finished(svc_id) then
    raise exception 'That service has finished — its checklists are closed.';
  end if;
  -- Nobody can have finished a list that has not opened: the Owner alone may chase before then.
  opens := public.checklist_nudge_opens_at(svc_id, dept_id);
  if opens is not null and now() < opens
     and not exists (select 1 from public.app_owner o where o.user_id = auth.uid()) then
    raise exception 'Reminders about a checklist can be sent from the call time on the day of the service (% church time).',
      to_char(opens at time zone public.church_timezone(), 'HH24:MI')
      using errcode = '42501';
  end if;
  return public.notify_people(
    array(select user_id from public.awaiting_checklist(svc_id, dept_id)),
    'checklist_reminder',
    svc_id
  );
end;
$function$;

-- Restated from 0122: before the call time it is the Owner's alone, no longer every Admin's.
create or replace function public.set_team_ready(service uuid, department uuid, is_ready boolean)
returns void
language plpgsql
security definer
set search_path = public
as $function$
begin
  if not public.may_mark_team_ready(auth.uid(), service, department) then
    raise exception 'Only the team’s Coordinator, its Head or an Admin can say whether it is ready.'
      using errcode = '42501';
  end if;
  if public.service_has_finished(service) then
    raise exception 'That service has finished — its lights are a record now.'
      using errcode = 'P0001';
  end if;
  if not exists (select 1 from public.app_owner o where o.user_id = auth.uid())
     and not public.checklist_is_open(department, service) then
    raise exception 'A team can say it is ready from its call time on the day of the service (% church time).',
      to_char(public.checklist_opens_at(department, service) at time zone public.church_timezone(), 'HH24:MI')
      using errcode = '42501';
  end if;

  insert into public.service_team_readiness (service_id, department_id, ready, marked_by, marked_at)
  values (service, department, is_ready, auth.uid(), now())
  on conflict (service_id, department_id) do update
    set ready = excluded.ready,
        marked_by = excluded.marked_by,
        marked_at = excluded.marked_at;
end;
$function$;

notify pgrst, 'reload schema';
select public.migration_done(374, '0374_a_light_and_a_reminder_wait_for_the_call_time', 'd0b97494ee3b277630ec987e991b16f7c040667ae2ae6929218a5d2a67415bc3');
