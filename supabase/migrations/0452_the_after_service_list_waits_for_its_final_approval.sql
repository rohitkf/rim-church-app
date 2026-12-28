-- The after-service list waits for its final approval (0452).
--
-- The Owner, 28 December 2026: "the after the service checklist can stay open even though service ended. It can be closed
-- separately after 3rd set of verification or approval etc."
--
-- It closed two hours after the service (0115), and on 28 December no after-service line of the three services still kept had
-- its final approval. Now each person's list stays open until every line on it has the third signature, and closes by itself then.
--
--   * app_settings.after_service_checklist_until_approved: on to start with. Off, the minutes of 0115 are the rule again
--     (Settings > Page by Page > Checklists).
--   * What counts: the lines that person carries, an optional one only once it is taken on (0259), and nothing added to the
--     role after the service ended. A list with nothing that counts keeps the minutes.
--   * Whoever may take a final approval back still can, which opens the list again.
--
-- The lists of the services already held open again with this, for as long as the church keeps them. Nobody is told.

alter table public.app_settings add column if not exists after_service_checklist_until_approved boolean not null default true;
comment on column public.app_settings.after_service_checklist_until_approved is
  'The after-service half of a checklist stays open until every line on it has its final approval, not for a set time (0452).';

-- Whether a line on this person's after-service list still waits for its final approval. Null when no line counts.
create or replace function public.after_list_waits(p_assignment uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $function$
  select bool_or(coalesce(p.status, 'pending') <> 'coordinator_verified')
  from public.rota_assignments a
  join public.department_role_checklist_items i on i.role_id = a.role_id and i.phase = 'post'
  left join public.rota_checklist_progress p on p.assignment_id = a.id and p.item_id = i.id
  where a.id = p_assignment
    and public.assignment_carries_part(a.include_pre, a.include_during, a.include_post, i.phase)
    and not (i.optional and coalesce(p.status, 'pending') = 'pending')
    and i.created_at <= coalesce(public.service_ended_at(a.service_id), 'infinity');
$function$;
-- Asked only by the function below, which runs as the owner.
revoke all on function public.after_list_waits(uuid) from public, anon, authenticated;

-- 0260's, with the after-service half as above.
create or replace function public.checklist_item_writable(p_assignment uuid, p_item uuid)
returns boolean
language plpgsql
stable
security definer
set search_path = public
as $function$
declare
  svc uuid := public.rota_assignment_service(p_assignment);
  ended timestamptz;
  starts timestamptz;
  item_phase text;
  opens_before integer;
  stays_after integer;
  until_approved boolean;
  waits boolean;
begin
  select i.phase into item_phase from public.department_role_checklist_items i where i.id = p_item;
  if item_phase = 'post' then
    ended := public.service_ended_at(svc);
    if ended is null then
      return false;
    end if;
    select s.after_service_checklist_opens_minutes, s.after_service_checklist_minutes, s.after_service_checklist_until_approved
      into opens_before, stays_after, until_approved
      from public.app_settings s;
    if now() < ended - make_interval(mins => coalesce(opens_before, 20)) then
      return false;
    end if;
    if now() < ended then
      return true;
    end if;
    if coalesce(until_approved, true) then
      waits := public.after_list_waits(p_assignment);
      if waits is not null then
        -- Closed, a list still lets its final approval be taken back.
        return waits or exists (
          select 1 from public.rota_checklist_progress p
          where p.assignment_id = p_assignment and p.item_id = p_item and p.status = 'coordinator_verified');
      end if;
    end if;
    return now() <= ended + make_interval(mins => coalesce(stays_after, 120));
  end if;
  if item_phase = 'during' then
    -- Not before the service starts; a service with no times has no start
    -- to wait for (0260).
    select min(ss.start_time) into starts from public.service_sessions ss where ss.service_id = svc;
    if starts is not null and now() < starts then
      return false;
    end if;
  end if;
  return not public.service_has_finished(svc);
end;
$function$;

notify pgrst, 'reload schema';
select public.migration_done(452, '0452_the_after_service_list_waits_for_its_final_approval', '2e6b3bc59f1b391365657f0dfeead72d6306d9d10941ef1c6732ddec8bc16a12');
