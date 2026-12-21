/*
 * 0411 -- somebody named to give the final approval can open Checklists
 *
 * 0410 let the church name people who give the final approval. Checklists
 * itself opens to people on a team ("ticked by whoever the rota put on, so
 * it is never a Church Member's"), and three of the tables the page reads
 * ask the same: is_on_a_team(), or the rota page open to you. So a Pastor or
 * an elder the Owner named, who serves on no team, had the right to sign and
 * no page to sign on: the menu had no Checklists, and behind it the rota,
 * the call times and the teams' Ready marks came back empty.
 *
 * Naming somebody is the church saying they belong on that page. So:
 *   - can_open_page(uid, 'checklists') is true for anybody named;
 *   - rota_assignments, department_call_times and service_team_readiness are
 *     readable by anybody named, as they are by anybody on a team.
 * Nothing else opens: not the Team Rota page, not Availability.
 *
 * The row rules ask the table itself, which each person may read their own
 * row of (0410), so no function is opened to the app that was not before.
 */

-- 1 -- the page ----------------------------------------------------------------------------
-- Restated from 0274, with the one line for somebody named.
create or replace function public.can_open_page(uid uuid, page text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select uid is not null and (
    public.overwatch_sees(uid, page)
    or (page = 'checklists' and public.is_final_approver(uid))
    or case
      when exists (
        select 1 from public.permission_catalog c where c.capability = 'page.' || replace(page, '-', '_')
      ) then public.may(uid, 'page.' || replace(page, '-', '_'))
      else public.is_admin(uid) or case public.page_level(page)
        when 'everyone' then true
        when 'team'     then public.is_on_a_team(uid)
        when 'leads'    then public.is_a_lead(uid)
        else false
      end
    end
  );
$$;

-- 2 -- what the page reads -------------------------------------------------------------------
drop policy if exists rota_assignments_select on public.rota_assignments;
create policy rota_assignments_select on public.rota_assignments
  for select using (
    (select public.is_on_a_team(auth.uid()))
    or (select public.can_open_page(auth.uid(), 'rota'))
    or exists (select 1 from public.checklist_final_approvers f where f.user_id = (select auth.uid()))
  );

drop policy if exists department_call_times_select on public.department_call_times;
create policy department_call_times_select on public.department_call_times
  for select using (
    (select public.is_on_a_team(auth.uid()))
    or (select public.can_open_page(auth.uid(), 'rota'))
    or exists (select 1 from public.checklist_final_approvers f where f.user_id = (select auth.uid()))
  );

drop policy if exists service_team_readiness_select on public.service_team_readiness;
create policy service_team_readiness_select on public.service_team_readiness
  for select using (
    (select public.is_on_a_team(auth.uid()))
    or (select public.can_open_page(auth.uid(), 'rota'))
    or exists (select 1 from public.checklist_final_approvers f where f.user_id = (select auth.uid()))
  );

notify pgrst, 'reload schema';
select public.migration_done(411, '0411_somebody_named_can_open_checklists', '2899f5aa9176c480222f0098d942b45ecd3a739dd31a2101a3f36fc5676b02bf');
