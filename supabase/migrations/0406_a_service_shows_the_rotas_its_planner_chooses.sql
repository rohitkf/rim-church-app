/*
 * 0406 -- a service shows, under its running order, the rotas its planner chooses
 *
 * The Owner, 19 December 2026: "it'll be great if we can choose which
 * team's rota to also appear at the very bottom of the service planner for
 * that service. For example, if i choose worship team and media team, i can
 * see entire rota (even in preview and export ...)".
 *
 * So a service keeps a short list of teams, in order (service_rota_teams),
 * and one function answers, for one service, each of those teams' rota for
 * it: every role somebody is on, grouped as the team groups its roles, and
 * who is on it. A guest on the rota is there by name, as on the rota page.
 *
 * Who reads it: anybody who may open the Service Planner, the rule 0377
 * set when the Owner said "Show the band to everyone". "Even in preview"
 * is that: Preview shows the page as the team gets it, and the team gets
 * these rotas. Names and roles only, which is what a rota shows of a
 * person: not who is free, who was asked, or anything they answered.
 * The rota tables' own rule is not changed.
 *
 * Who chooses: whoever plans that service's running order or the service
 * itself (svc.sessions or svc.manage, for that service), through
 * set_service_rota_teams. A service in a repeat can hand the same choice
 * to the later services of that repeat, so a Sunday is chosen once.
 */

-- 1 -- which teams a service shows, in order ------------------------------------------------
create table if not exists public.service_rota_teams (
  service_id uuid not null references public.services(id) on delete cascade,
  department_id uuid not null references public.departments(id) on delete cascade,
  sort_order integer not null,
  created_at timestamptz not null default now(),
  primary key (service_id, department_id)
);
comment on table public.service_rota_teams is
  'The teams whose rota a service shows under its running order, in order (0406). Written only through set_service_rota_teams; read by whoever may open the Service Planner.';
create index if not exists service_rota_teams_department on public.service_rota_teams (department_id);

alter table public.service_rota_teams enable row level security;
drop policy if exists service_rota_teams_read on public.service_rota_teams;
create policy service_rota_teams_read on public.service_rota_teams for select to authenticated
  using ((select public.can_open_page((select auth.uid()), 'service-planner')));
drop trigger if exists service_rota_teams_live on public.service_rota_teams;
create trigger service_rota_teams_live after insert or update or delete on public.service_rota_teams
  for each statement execute function public.live_table_changed();

-- 2 -- the rotas, for whoever reads the running order ----------------------------------------
-- {"chosen": [team id, ...], "teams": [{"id", "name", "color",
--   "lines": [{"group": "Band" | null, "people": [{"name", "role", "shadow"}]}]}]}
create or replace function public.service_rotas(p_service uuid)
returns jsonb
language sql
stable
security definer
set search_path = public
as $function$
  with allowed as (
    select auth.uid() is not null and public.can_open_page(auth.uid(), 'service-planner') as ok
  ),
  chosen as (
    select t.department_id, t.sort_order, d.name, d.color
    from public.service_rota_teams t
    join public.departments d on d.id = t.department_id
    where t.service_id = p_service and (select ok from allowed)
  ),
  people as (
    select ra.department_id, ra.role_id, ra.role_label,
           coalesce(nullif(btrim(coalesce(p.first_name, '') || ' ' || coalesce(p.last_name, '')), ''), 'Somebody') as name,
           coalesce(ra.is_shadow, false) as shadow
    from public.rota_assignments ra
    join public.profiles p on p.id = ra.user_id
    where ra.service_id = p_service and ra.department_id in (select department_id from chosen)
    union all
    select ga.department_id, ga.role_id, ga.role_label,
           coalesce(nullif(btrim(coalesce(g.title || ' ', '') || coalesce(g.name, '')), ''), 'Somebody'),
           false
    from public.guest_rota_assignments ga
    join public.guests g on g.id = ga.guest_id
    where ga.service_id = p_service and ga.department_id in (select department_id from chosen)
  ),
  placed as (
    -- Each person with their role as the team names it, and the group that role is in.
    select x.department_id, x.name, x.shadow,
           coalesce(nullif(btrim(r.name), ''), nullif(btrim(x.role_label), ''), '') as role,
           r.sort_order as role_order,
           grp.id as group_id, grp.name as group_name, grp.sort_order as group_order
    from people x
    left join public.department_roles r on r.id = x.role_id
    left join public.department_role_groups grp on grp.id = r.group_id
  ),
  lines as (
    select department_id, group_id, group_name, group_order,
           jsonb_agg(jsonb_build_object('name', name, 'role', role, 'shadow', shadow)
                     order by role_order nulls last, role, shadow, name) as people
    from placed
    group by department_id, group_id, group_name, group_order
  )
  select jsonb_build_object(
    'chosen', coalesce((select jsonb_agg(c.department_id order by c.sort_order) from chosen c), '[]'::jsonb),
    'teams', coalesce((
      select jsonb_agg(jsonb_build_object(
          'id', c.department_id,
          'name', c.name,
          'color', c.color,
          -- Grouped roles first, in the team's order; roles in no group last.
          'lines', coalesce((
            select jsonb_agg(jsonb_build_object('group', l.group_name, 'people', l.people)
                             order by (l.group_id is null), l.group_order nulls last, l.group_name)
            from lines l where l.department_id = c.department_id
          ), '[]'::jsonb)
        ) order by c.sort_order)
      from chosen c
    ), '[]'::jsonb)
  );
$function$;

-- 3 -- choosing them -------------------------------------------------------------------------
-- The teams, in the order given; none clears the list. With p_later, the
-- later services of the same repeat are given the same list.
create or replace function public.set_service_rota_teams(p_service uuid, p_teams uuid[], p_later boolean default false)
returns jsonb
language plpgsql
security definer
set search_path = public
as $function$
declare
  uid uuid := auth.uid();
  svc record;
  targets uuid[];
  t uuid;
begin
  select v.id, v.date, v.series_id into svc from public.services v where v.id = p_service;
  if not found then
    raise exception 'There is no such service.' using errcode = '22023';
  end if;
  if uid is null or not (
    public.may(uid, 'svc.sessions', null::uuid, p_service) or public.may(uid, 'svc.manage', null::uuid, p_service)
  ) then
    raise exception 'Choosing the rotas a service shows is for whoever plans it.' using errcode = '42501';
  end if;
  if coalesce(cardinality(p_teams), 0) > 20 then
    raise exception 'Choose 20 teams at most.' using errcode = '22023';
  end if;
  if exists (select 1 from unnest(coalesce(p_teams, '{}')) as u(id) where not exists (select 1 from public.departments d where d.id = u.id)) then
    raise exception 'One of those teams is not there any more.' using errcode = '22023';
  end if;

  targets := array[p_service];
  if p_later and svc.series_id is not null then
    -- Later services of the repeat that whoever is choosing may plan too.
    targets := targets || coalesce((
      select array_agg(v.id order by v.date)
      from public.services v
      where v.series_id = svc.series_id and v.date > svc.date and v.id <> p_service
        and (public.may(uid, 'svc.sessions', null::uuid, v.id) or public.may(uid, 'svc.manage', null::uuid, v.id))
    ), '{}');
  end if;

  foreach t in array targets loop
    delete from public.service_rota_teams where service_id = t;
    insert into public.service_rota_teams (service_id, department_id, sort_order)
    select t, u.id, min(u.o)::int
    from unnest(coalesce(p_teams, '{}')) with ordinality as u(id, o)
    group by u.id;
  end loop;

  return jsonb_build_object('services', cardinality(targets));
end;
$function$;

-- 4 -- who may call what ---------------------------------------------------------------------
revoke all on function public.service_rotas(uuid) from public, anon;
grant execute on function public.service_rotas(uuid) to authenticated;
revoke all on function public.set_service_rota_teams(uuid, uuid[], boolean) from public, anon;
grant execute on function public.set_service_rota_teams(uuid, uuid[], boolean) to authenticated;
comment on function public.service_rotas(uuid) is
  'For one service, the rota of each team it shows under its running order: roles grouped as the team groups them, and who is on each (0406). For whoever may open the Service Planner.';
comment on function public.set_service_rota_teams(uuid, uuid[], boolean) is
  'Which teams'' rotas a service shows, in order; with p_later, the later services of its repeat too (0406). For whoever plans it.';

notify pgrst, 'reload schema';
select public.migration_done(406, '0406_a_service_shows_the_rotas_its_planner_chooses', '02f05024d2bba23b07b11983dd93c1e2aafeb0db15a4120853b66c8c575057e0');
