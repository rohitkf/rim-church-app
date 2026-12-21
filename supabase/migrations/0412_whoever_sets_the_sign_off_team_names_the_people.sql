/*
 * 0412 -- whoever may choose the sign-off team names the people beside it
 *
 * 0410 kept the naming of final approvers to the Owner and Admins by
 * standing (is_admin). But it sits on the Teams page under the choice it
 * extends -- "Team that signs checklists off" -- and that choice is a row in
 * the grid: `team.edit` at Everywhere, which an Admin's cell starts with and
 * the Owner may take away or give to somebody else (the Owner, 2 December
 * 2026: an Admin starts with everything, the Owner takes away). Two halves
 * of one decision should not answer to two different rules, and a standing
 * check is one the Owner cannot change.
 *
 * So naming, changing, taking off and reading the list all ask
 * may(uid, 'team.edit') with no team -- which only Everywhere answers, never
 * a Head's "their own team". The Owner passes, as with every right.
 * Each person still reads their own row.
 */

drop policy if exists checklist_final_approvers_read on public.checklist_final_approvers;
create policy checklist_final_approvers_read on public.checklist_final_approvers for select to authenticated
  using (user_id = (select auth.uid()) or (select public.may((select auth.uid()), 'team.edit')));

create or replace function public.checklist_final_approver_save(
  p_user uuid, p_pre boolean, p_during boolean, p_post boolean, p_undo boolean)
returns void
language plpgsql
security definer
set search_path = public
as $function$
begin
  if not public.may(auth.uid(), 'team.edit') then
    raise exception 'Naming who gives the final approval is for whoever may change every team.' using errcode = '42501';
  end if;
  if not exists (select 1 from public.profiles p where p.id = p_user) then
    raise exception 'There is no such person.' using errcode = '22023';
  end if;
  if not (coalesce(p_pre, false) or coalesce(p_during, false) or coalesce(p_post, false)) then
    raise exception 'Tick at least one part of the checklist, or take them off the list.' using errcode = '22023';
  end if;
  insert into public.checklist_final_approvers (user_id, signs_pre, signs_during, signs_post, may_undo, added_by)
  values (p_user, coalesce(p_pre, false), coalesce(p_during, false), coalesce(p_post, false), coalesce(p_undo, false), auth.uid())
  on conflict (user_id) do update
    set signs_pre = excluded.signs_pre, signs_during = excluded.signs_during, signs_post = excluded.signs_post,
        may_undo = excluded.may_undo, updated_at = now();
end;
$function$;

create or replace function public.checklist_final_approver_remove(p_user uuid)
returns void
language plpgsql
security definer
set search_path = public
as $function$
begin
  if not public.may(auth.uid(), 'team.edit') then
    raise exception 'Naming who gives the final approval is for whoever may change every team.' using errcode = '42501';
  end if;
  delete from public.checklist_final_approvers where user_id = p_user;
end;
$function$;

revoke all on function public.checklist_final_approver_save(uuid, boolean, boolean, boolean, boolean) from public, anon;
grant execute on function public.checklist_final_approver_save(uuid, boolean, boolean, boolean, boolean) to authenticated;
revoke all on function public.checklist_final_approver_remove(uuid) from public, anon;
grant execute on function public.checklist_final_approver_remove(uuid) to authenticated;

notify pgrst, 'reload schema';
select public.migration_done(412, '0412_whoever_sets_the_sign_off_team_names_the_people', '160d31d9f10dc729ca8d912a0902cd31151590b80f5d607ef1232c9cbca5d343');
