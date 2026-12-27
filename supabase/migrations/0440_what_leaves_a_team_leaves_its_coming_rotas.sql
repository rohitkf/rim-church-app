-- What leaves a team leaves its coming rotas, and a few promises about teams, guests and kit are kept (0440).
--
-- Each of these said one thing and did another. What is now true:
--
--   * a role that is deleted, and a person who is taken off a team, come off that team's coming services. Services that
--     have begun or finished keep who served. Nothing already on the rota is changed by this file: it acts from the next time;
--   * a guest who joins the app, or is taken off a team, stays named on the services that have finished;
--   * "You have been added to a team" opens the team;
--   * whoever may create a team, or make one a service team, may do it: the Team Coordinator role it is given is the app's
--     own, not a name somebody chose. Clearing the activity gives that role to service teams only, and only that one;
--   * whoever may invite people to a team may take an unanswered invitation to it off the list. An accepted one is still
--     for whoever may clear records;
--   * the shelves of a register are read by whoever may read what is on them;
--   * files left behind by a deleted team or item are named to whoever may remove them, a day after they were put there.
--
-- Nobody is told anything by this file, and no row is changed or removed by it.

-- 1 -- coming rotas ---------------------------------------------------------------------------

-- Still to come: today or later, and not over. A past service with no plan never counts as finished, so the date is asked too.
create or replace function public.service_is_coming(svc_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from public.services s where s.id = svc_id and s.date >= (now() at time zone public.church_timezone())::date)
     and not public.service_has_finished(svc_id)
$$;
revoke all on function public.service_is_coming(uuid) from public, anon, authenticated;

create or replace function public.role_gone_frees_the_rota()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  delete from public.rota_assignments where role_id = old.id and public.service_is_coming(service_id) and not public.service_has_started(service_id);
  delete from public.guest_rota_assignments where role_id = old.id and public.service_is_coming(service_id) and not public.service_has_started(service_id);
  return old;
end;
$$;
revoke all on function public.role_gone_frees_the_rota() from public, anon, authenticated;

-- Before, not after: once the role is gone the rota's rows no longer say which role they were.
drop trigger if exists department_roles_gone_free_the_rota on public.department_roles;
create trigger department_roles_gone_free_the_rota
  before delete on public.department_roles
  for each row execute function public.role_gone_frees_the_rota();

create or replace function public.member_gone_frees_the_rota()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  delete from public.rota_assignments
  where department_id = old.department_id and user_id = old.user_id
    and public.service_is_coming(service_id) and not public.service_has_started(service_id);
  return old;
end;
$$;
revoke all on function public.member_gone_frees_the_rota() from public, anon, authenticated;

drop trigger if exists department_members_gone_free_the_rota on public.department_members;
create trigger department_members_gone_free_the_rota
  after delete on public.department_members
  for each row execute function public.member_gone_frees_the_rota();

-- Somebody permanent on a role, whose place goes with the role or the membership: the same.
create or replace function public.permanent_ended_frees_the_rota()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  delete from public.rota_assignments
  where permanent_id = old.id and public.service_is_coming(service_id) and not public.service_has_started(service_id);
  return old;
end;
$$;

-- 2 -- a guest's finished services --------------------------------------------------------------

create or replace function public.department_guest_gone_takes_answers()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  -- What has begun or finished is what happened: it stays.
  delete from public.guest_availability
  where guest_id = old.guest_id and department_id = old.department_id
    and public.service_is_coming(service_id) and not public.service_has_started(service_id);
  delete from public.guest_rota_assignments
  where guest_id = old.guest_id and department_id = old.department_id
    and public.service_is_coming(service_id) and not public.service_has_started(service_id);
  return old;
end;
$$;

create or replace function public.guest_joined_moves_teams()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if old.became_member is null and new.became_member is not null then
    insert into public.department_members (department_id, user_id, member_type)
    select dg.department_id, new.became_member, dg.member_type
    from public.department_guests dg
    where dg.guest_id = new.id
      -- Linking adds a person only to the teams the linker may add people to (0331).
      and (auth.uid() is null or public.may(auth.uid(), 'team.members', dg.department_id))
    on conflict (department_id, user_id) do nothing;

    insert into public.availability (user_id, service_id, department_id, status, note)
    select new.became_member, ga.service_id, ga.department_id, ga.status, ga.note
    from public.guest_availability ga
    where ga.guest_id = new.id
      and public.service_is_coming(ga.service_id)
    on conflict (user_id, service_id, department_id) do nothing;

    insert into public.rota_assignments (service_id, department_id, user_id, role_label, role_id)
    select gr.service_id, gr.department_id, new.became_member, gr.role_label, gr.role_id
    from public.guest_rota_assignments gr
    where gr.guest_id = new.id
      and public.service_is_coming(gr.service_id)
      and not exists (
        select 1 from public.rota_assignments ra
        where ra.service_id = gr.service_id and ra.user_id = new.became_member
      );

    -- Only what has moved: a finished service goes on naming the guest who served at it.
    delete from public.guest_rota_assignments where guest_id = new.id and public.service_is_coming(service_id);
    delete from public.guest_availability where guest_id = new.id and public.service_is_coming(service_id);
    delete from public.department_guests where guest_id = new.id;

    -- The sessions they were taking (0293).
    perform public.guest_sessions_move_to_account(new.id, new.became_member);
  end if;
  return new;
end;
$$;

-- 3 -- a request to join, answered ----------------------------------------------------------------

create or replace function public.respond_team_join(request_id uuid, accept boolean, as_type member_type default 'core'::member_type)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  request public.team_join_requests;
begin
  select * into request from public.team_join_requests where id = request_id;
  if request is null or request.status <> 'pending' then
    raise exception 'That request is no longer open';
  end if;
  if not (
    public.may(auth.uid(), 'team.join', request.department_id)
  ) then
    raise exception 'Answering requests to join that team is not open to you.';
  end if;

  update public.team_join_requests
  set status = (case when accept then 'approved' else 'declined' end)::join_request_status,
      responded_at = now(),
      responded_by = auth.uid(),
      granted_type = case when accept then as_type end
  where id = request_id;

  if accept then
    insert into public.department_members (user_id, department_id, member_type)
    values (request.user_id, request.department_id, as_type)
    on conflict do nothing;
  end if;

  insert into public.notifications (user_id, type, reference_id)
  values (
    request.user_id,
    case when accept then 'team_join_approved' else 'team_join_declined' end,
    -- An accepted one opens the team (notificationLink.ts, push-notify's deepLink).
    case when accept then request.department_id else request_id end
  );
end;
$$;

-- 4 -- the Team Coordinator role every service team is given ------------------------------------------

create or replace function public.ensure_coordinator_role(dept_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  -- The app's own role, not a name somebody chose: role_named_coordinator_guard() lets this one by.
  perform set_config('rim.built_in_role', 'on', true);
  insert into public.department_roles (department_id, name)
  values (dept_id, 'Team Coordinator')
  on conflict (department_id, name) do nothing;
  perform set_config('rim.built_in_role', 'off', true);
end;
$$;

create or replace function public.role_named_coordinator_guard()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if coalesce(current_setting('rim.built_in_role', true), '') = 'on' then
    return new;
  end if;
  if auth.uid() is not null
     and lower(btrim(new.name)) in ('coordinator', 'team coordinator')
     and (tg_op = 'INSERT' or lower(btrim(old.name)) not in ('coordinator', 'team coordinator'))
     and not (public.is_admin(auth.uid()) or public.is_dept_head_or_assisting(auth.uid(), new.department_id)) then
    raise exception 'Only an Admin, or the team''s Head or Assisting Head, can name a Coordinator role.'
      using errcode = '42501';
  end if;
  return new;
end;
$$;

create or replace function public.admin_reset_data(include_setup boolean default false)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  activity_tables constant text[] := array[
    'rota_release_requests',
    'rota_checklist_progress',
    'rota_assignments',
    'availability',
    'checklist_items',
    'checklists',
    'attendance',
    'service_sessions',
    'department_call_times',
    'services',
    'messages',
    'notifications'
  ];
  setup_tables constant text[] := array[
    'inventory_events',
    'inventory_items',
    'service_template_sessions',
    'service_templates',
    'department_role_checklist_items',
    'department_roles',
    'department_members',
    'departments'
  ];
  t text;
begin
  -- Whoever the grid gives "Erase data" (0277): the Owner out of the box,
  -- and nobody else until the Owner says so.
  if not public.may(auth.uid(), 'settings.erase') then
    raise exception 'Erasing the app''s data is not open to you.' using errcode = '42501';
  end if;

  foreach t in array activity_tables loop
    if to_regclass('public.' || quote_ident(t)) is not null then
      execute format('delete from public.%I where ctid is not null', t);
    end if;
  end loop;

  if include_setup then
    foreach t in array setup_tables loop
      if to_regclass('public.' || quote_ident(t)) is not null then
        execute format('delete from public.%I where ctid is not null', t);
      end if;
    end loop;

    -- Everybody but whoever is doing it — and never the Owner, whoever
    -- that is: the one account the app cannot be without.
    delete from auth.users
      where id <> auth.uid() and id not in (select o.user_id from public.app_owner o);
    delete from public.user_roles
      where user_id <> auth.uid() and user_id not in (select o.user_id from public.app_owner o);
  end if;

  -- The role a service team is given, and no other (0421).
  perform public.ensure_coordinator_role(d.id) from public.departments d where d.kind = 'service';
end;
$$;

-- 5 -- who may take an invitation off, and who reads a shelf's name ------------------------------------

alter policy invitations_delete on public.invitations
  using (
    public.may(auth.uid(), 'people.clear_records')
    or (accepted_at is null and public.may(auth.uid(), 'people.invite', department_id))
  );

-- As inventory_items_select: a shelf says no more than the items filed on it.
alter policy inventory_categories_select on public.inventory_categories
  using ((select public.can_open_page(auth.uid(), 'inventory')));

-- 6 -- files nothing points at any more -----------------------------------------------------------------

/*
 * A purchase request's file is let go with the request (0417). When the whole team goes, the requests go first and
 * nobody could take their files out: whoever may delete a team may.
 */
create or replace function public.purchase_file_is_orphan(uid uuid, p_name text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select uid is not null and not public.account_is_blocked(uid)
     and p_name ~ '^[0-9a-f-]{36}/'
     and not exists (select 1 from public.purchase_requests r where r.id::text = split_part(p_name, '/', 1))
     and public.may(uid, 'team.create')
$$;
revoke all on function public.purchase_file_is_orphan(uuid, text) from public, anon;
grant execute on function public.purchase_file_is_orphan(uuid, text) to authenticated, service_role;

/*
 * The files of deleted teams, items and purchase requests, for whoever may remove them. A file is removed through storage,
 * not SQL, so the app asks for these when Inventory opens. Its first day is left alone: it may still be going up.
 */
create or replace function public.team_file_orphans()
returns table(bucket text, name text)
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if auth.uid() is null or to_regclass('storage.objects') is null then
    return;
  end if;
  return query execute $q$
    with old as materialized (
      select o.bucket_id::text as bucket, o.name::text as name, split_part(o.name, '/', 1) as folder
        from storage.objects o
       where o.bucket_id in ('inventory-docs', 'handbooks', 'purchase-files')
         and o.created_at < now() - interval '1 day'
         and o.name ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/'
    ),
    loose as materialized (
      select f.* from old f
       where case f.bucket
               when 'inventory-docs' then not exists (select 1 from public.inventory_documents d where d.storage_path = f.name)
               -- A team with any handbook on file keeps what is in its folder.
               when 'handbooks' then not exists (select 1 from public.departments d where d.id::text = f.folder and d.handbook_url is not null)
               else true
             end
    )
    select l.bucket, l.name from loose l
     where case l.bucket
             when 'inventory-docs' then public.may(auth.uid(), 'inv.items', l.folder::uuid)
             when 'handbooks' then public.may(auth.uid(), 'team.edit', l.folder::uuid)
             else public.purchase_file_is_orphan(auth.uid(), l.name)
           end
     order by 1, 2
     limit 200
  $q$;
end;
$$;
revoke all on function public.team_file_orphans() from public, anon;
grant execute on function public.team_file_orphans() to authenticated, service_role;

do $files$
begin
  if to_regclass('storage.objects') is not null then
    -- Storage reads a file's row to remove it, so removing needs both.
    drop policy if exists purchase_files_orphan_select on storage.objects;
    create policy purchase_files_orphan_select on storage.objects
      for select to authenticated using (bucket_id = 'purchase-files' and public.purchase_file_is_orphan(auth.uid(), name));
    drop policy if exists purchase_files_orphan_delete on storage.objects;
    create policy purchase_files_orphan_delete on storage.objects
      for delete to authenticated using (bucket_id = 'purchase-files' and public.purchase_file_is_orphan(auth.uid(), name));
  end if;
end $files$;
select public.migration_done(440, '0440_what_leaves_a_team_leaves_its_coming_rotas', 'c305568f0360bf51382d656e75676cc41886686e3798d122900b86b5bfc8b032');
