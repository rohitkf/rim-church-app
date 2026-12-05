/*
 * 0377 -- the team on a following session, for everybody who reads the running order
 *
 * 0376 put the rest of a team under a session that takes its leaders from
 * that team's rota, read by the page straight off the rota tables. Those
 * are readable by anybody on a team, or with Team Rota open to them, and
 * the running order is open to every Church Member: so a Church Member on
 * no team saw who leads Worship 1 and not the band. I told the Owner so,
 * as the one place the work differed from what had been agreed.
 *
 * The Owner, 5 December 2026: "Show the band to everyone".
 *
 * So one function answers it, for anybody who may open the Service Planner
 * (can_open_page, the same rule the page itself is under): for one service,
 * the people the rota has on the teams its sessions follow. Their names
 * and their roles, which is what the rota shows of them, and nothing else
 * of the rota: not another team's people, not a service whose sessions
 * follow nothing, not who is free or who was asked.
 *
 * The rota tables' own rule is not changed. Team Rota is as closed to a
 * Church Member as it was.
 */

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
          'role_id', x.role_id
        ) order by x.name, x.id)
      from (
        select ra.id, ra.department_id, ra.user_id::text as person,
               coalesce(nullif(btrim(coalesce(p.first_name, '') || ' ' || coalesce(p.last_name, '')), ''), 'Somebody') as name,
               ra.role_label, ra.role_id
        from public.rota_assignments ra
        join public.profiles p on p.id = ra.user_id
        where ra.service_id = p_service
        union all
        select ga.id, ga.department_id, 'guest:' || ga.guest_id::text,
               coalesce(nullif(btrim(coalesce(g.title || ' ', '') || coalesce(g.name, '')), ''), 'Somebody'),
               ga.role_label, ga.role_id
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

notify pgrst, 'reload schema';
select public.migration_done(377, '0377_the_team_on_a_session_for_everybody_who_reads_it', '86bcfdc2de99f0bc14229ebc7a05447ab51194131c3530df65d58a304c705240');
