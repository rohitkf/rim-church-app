-- A checklist reminder waits for each team's call time, the Owner's too (0454).
--
-- The Owner, 29 December 2026: "i see the REMIND WHO HASN'T FINISHED button in an upcoming service(s). We don't want this
-- button to be active or shown until the calltime for that service for that team starts".
--
-- 0374 held the reminder until the call time for everybody but the Owner, and let one press for the whole service go at the
-- first team's call time, to everybody on the rota: a team called an hour later was chased about a list that had not opened.
--
--   * Nobody sends it early now, the Owner included. The page does not show the button until then.
--   * A reminder for the whole service reaches only the teams whose own call time has come.
--
-- The teams' ready lights are as 0374 left them: before the call time they are still the Owner's to turn.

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
  -- Nobody can have finished a list that has not opened, so nobody is chased about one, whoever asks.
  opens := public.checklist_nudge_opens_at(svc_id, dept_id);
  if opens is not null and now() < opens then
    raise exception 'Reminders about a checklist can be sent from the call time on the day of the service (% church time).',
      to_char(opens at time zone public.church_timezone(), 'HH24:MI')
      using errcode = '42501';
  end if;
  return public.notify_people(
    array(
      select distinct w.user_id
      from (
        select distinct a.department_id
        from public.rota_assignments a
        where a.service_id = svc_id and (dept_id is null or a.department_id = dept_id)
      ) t
      cross join lateral public.awaiting_checklist(svc_id, t.department_id) w
      -- Each team from its own call time.
      where now() >= public.checklist_opens_at(t.department_id, svc_id)
    ),
    'checklist_reminder',
    svc_id
  );
end;
$function$;

notify pgrst, 'reload schema';
select public.migration_done(454, '0454_a_checklist_reminder_waits_for_each_teams_call_time', 'e80187d8d72126ec1114a2cb08428c5175513b74b55bf737a70d548aeae05f49');
