-- The records of a service day hold what was really done (0442).
--
-- Five things found by reading the day's work through, each changed at the rule that decides it:
--
--   * a late change to an answer carries its reason across as the note beside the answer, and a note is 200 characters at
--     most. A longer reason was taken when it was asked and then could not be approved by anybody. It is now cut to fit;
--   * a checklist line keeps who did each step. Whoever ticked it stays its ticker when somebody else verifies it, and each
--     name and time is written here, by who is signed in, rather than by the page;
--   * a checklist line that has been verified or signed off is part of the record, and is not taken out of it;
--   * a clock-in is corrected only to a time that has come, as one added by hand already was;
--   * Headcount is enough by itself to mark who turned up on that team. It asked for the right to change answers as well, so
--     somebody trusted with the headcount alone could not take it. The answers themselves stay as they were: changing one,
--     or its note, still asks for that other right, and nobody sees a row they did not see before.

create or replace function public.availability_request_applies_on_approval()
 returns trigger
 language plpgsql
 security definer
 set search_path to 'public'
as $function$
begin
  if new.status <> 'approved' or old.status = 'approved' then return new; end if;

  perform set_config('rim.availability_request', new.id::text, true);

  insert into public.availability (user_id, service_id, department_id, status, note)
  -- 200 is availability_note_is_a_note.
  values (new.user_id, new.service_id, new.department_id, new.requested_status, left(new.reason, 200))
  on conflict (user_id, service_id, department_id)
  do update set status = excluded.status, note = coalesce(excluded.note, availability.note);

  perform set_config('rim.availability_request', '', true);

  return new;
end;
$function$;

create or replace function public.clock_in_set_time(clock_in_id uuid, new_at timestamp with time zone, note text default null::text)
 returns void
 language plpgsql
 security definer
 set search_path to 'public'
as $function$
declare
  row public.clock_ins%rowtype;
begin
  if not public.clock_in_admin(auth.uid()) then
    raise exception 'Only the Owner or an Admin can change a clock-in.' using errcode = '42501';
  end if;
  select * into row from public.clock_ins where id = clock_in_id;
  if not found then raise exception 'That clock-in has gone.'; end if;
  if new_at is null then raise exception 'Give the time it should say.'; end if;
  -- The time stays on the day it belongs to.
  if (new_at at time zone public.church_timezone())::date <> row.on_date then
    raise exception 'The time has to be on the day of the clock-in.';
  end if;
  -- As clock_in_add() has it: a few minutes are allowed for a phone whose clock runs fast.
  if new_at > now() + interval '5 minutes' then raise exception 'That time has not happened yet.'; end if;
  perform set_config('rim.clock_in_note', left(nullif(btrim(coalesce(note, '')), ''), 500), true);
  update public.clock_ins set clocked_at = new_at where id = clock_in_id;
  perform set_config('rim.clock_in_note', '', true);
end;
$function$;

-- Its own trigger, not part of rota_checklist_guard(), which lets an Admin and Check all through before it has read the line.
create or replace function public.rota_checklist_stamps()
 returns trigger
 language plpgsql
 security definer
 set search_path to 'public'
as $function$
declare
  was integer := 0;
  is_now integer := public.checklist_stage_rank(new.status);
begin
  -- Nobody signed in is the database's own work.
  if auth.uid() is null then return new; end if;
  if tg_op = 'UPDATE' then was := public.checklist_stage_rank(old.status); end if;

  -- A name already there is kept while its person is: removing an account empties the name, and that has to go through.
  new.completed_by := case when is_now < 1 then null when was < 1 then auth.uid()
    else (select p.id from public.profiles p where p.id = old.completed_by) end;
  new.completed_at := case when is_now < 1 then null when was < 1 then now() else old.completed_at end;

  new.verified_by_head := case when is_now < 2 then null when was < 2 then auth.uid()
    else (select p.id from public.profiles p where p.id = old.verified_by_head) end;
  new.verified_by_head_at := case when is_now < 2 then null when was < 2 then now() else old.verified_by_head_at end;

  new.verified_by_coordinator := case when is_now < 3 then null when was < 3 then auth.uid()
    else (select p.id from public.profiles p where p.id = old.verified_by_coordinator) end;
  new.verified_by_coordinator_at := case when is_now < 3 then null when was < 3 then now() else old.verified_by_coordinator_at end;
  return new;
end;
$function$;
revoke all on function public.rota_checklist_stamps() from public, anon, authenticated;

drop trigger if exists rota_checklist_progress_stamps on public.rota_checklist_progress;
create trigger rota_checklist_progress_stamps
  before insert or update on public.rota_checklist_progress
  for each row execute function public.rota_checklist_stamps();

alter policy rota_checklist_progress_write_delete on public.rota_checklist_progress
  using (
    status in ('pending', 'member_complete')
    and public.checklist_item_writable(assignment_id, item_id)
    and (
      (public.is_admin(auth.uid()) and public.may(auth.uid(), 'day.verify', public.rota_assignment_department(assignment_id), public.rota_assignment_service(assignment_id)))
      or (
        public.assignment_checklist_is_open(assignment_id)
        and (
          auth.uid() = public.rota_assignment_user(assignment_id)
          or public.may(auth.uid(), 'day.verify', public.rota_assignment_department(assignment_id), public.rota_assignment_service(assignment_id))
          or public.is_service_flow_signer(auth.uid(), public.rota_assignment_service(assignment_id))
          or public.final_approver_signs_item(auth.uid(), item_id)
        )
      )
    )
  );

-- Never their own row by the headcount: that would let them change their own answer after answers close.
-- What may change on somebody else's row is held by availability_guard_own_answer() and availability_guard_attendance().
alter policy availability_update on public.availability
  using (
    public.may(auth.uid(), 'avail.edit_others', department_id, service_id)
    or (user_id = auth.uid() and public.is_dept_member(auth.uid(), department_id) and not public.availability_is_closed(service_id))
    or (user_id <> auth.uid() and public.may(auth.uid(), 'day.attendance', department_id, service_id))
  )
  with check (
    public.may(auth.uid(), 'avail.edit_others', department_id, service_id)
    or (user_id = auth.uid() and public.is_dept_member(auth.uid(), department_id) and not public.availability_is_closed(service_id))
    or (user_id <> auth.uid() and public.may(auth.uid(), 'day.attendance', department_id, service_id))
  );

select public.migration_done(442, '0442_the_day_s_records_hold_what_was_done', '3e6c0eb66a4c939b14f69996dc0f4eca25eb399e2fb6426391c54c701367b6fd');
