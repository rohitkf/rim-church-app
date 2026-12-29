-- Each page's access and settings, on the page itself (0457).
--
-- The Owner, 29 December 2026: "just like we see cards below showing settings for access etc, i wanna introduce this for all
-- the pages for all sorts of access or who can view etc ... only accessible to owner for now. Can change it later as well as
-- to who else can see these configs cards."
--
--   app.page_controls  sees that card at the foot of each page.
--
-- It shows; it does not let anybody change more than they may already. The rules on the card are still app.permissions to
-- change, and the settings settings.pages, both asked by the functions and policies that write them. It starts at No for
-- everybody, an Admin too, and only the Owner gives it: the two functions below are as they were (0447), with it beside the
-- church card's rights. So is restore_permission_defaults(), so an Admin who calls it does not take away what the Owner gave.

insert into public.permission_catalog (capability, role_key, reaches, default_reach) values
  ('app.page_controls', 'admin', '{none,all}', 'none'),
  ('app.page_controls', 'pastor', '{none,all}', 'none'),
  ('app.page_controls', 'overwatch', '{none,all}', 'none'),
  ('app.page_controls', 'head', '{none,all}', 'none'),
  ('app.page_controls', 'assistant', '{none,all}', 'none'),
  ('app.page_controls', 'coordinator', '{none,all}', 'none'),
  ('app.page_controls', 'member', '{none,all}', 'none'),
  ('app.page_controls', 'newcomer', '{none,all}', 'none')
on conflict (capability, role_key) do update set reaches = excluded.reaches, default_reach = excluded.default_reach;

CREATE OR REPLACE FUNCTION public.set_permission_grants(p_changes jsonb)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  change jsonb;
  v_cap text;
  v_reach text;
  v_person uuid;
  v_team uuid;
  v_leads boolean;
  v_dated boolean;
  v_until timestamptz;
  -- Whoever may change the grid may give anything a grant can hold.
  v_all boolean := public.may(auth.uid(), 'app.permissions');
  -- But the church card's list is the Owner's and the tracker's keepers' to give, and never an Admin's (0447). Who sees
  -- a page's controls on the page is the Owner's alone (0457).
  v_owner boolean := public.is_super_admin(auth.uid());
begin
  if p_changes is null or jsonb_typeof(p_changes) <> 'array' then
    raise exception 'Send the changes as a list.' using errcode = '22023';
  end if;

  for change in select value from jsonb_array_elements(p_changes) loop
    v_cap := change ->> 'capability';
    v_reach := change ->> 'reach';
    v_person := nullif(change ->> 'person', '')::uuid;
    v_team := nullif(change ->> 'team', '')::uuid;
    v_leads := coalesce((change ->> 'leads_only')::boolean, false);
    -- An end date (0218): said, as a time or null for good, or not mentioned.
    v_dated := change ? 'until';
    v_until := nullif(change ->> 'until', '')::timestamptz;
    if v_until is not null and v_until <= now() then
      raise exception 'An end date has to be later than now.' using errcode = '22023';
    end if;

    -- Anybody else may give only what belongs to a room of Settings they
    -- hold (0277): the Clock in room's holder, who sees the clock-ins.
    if not (v_all and (v_owner or v_cap not in ('card.hold', 'card.manage', 'app.page_controls')))
       and not coalesce(public.may(auth.uid(), public.permission_room(v_cap)), false) then
      raise exception 'Giving that out is not open to you.' using errcode = '42501';
    end if;

    if (v_person is null) = (v_team is null) then
      raise exception 'A grant is for one person or one team.' using errcode = '22023';
    end if;
    if v_leads and v_team is null then
      raise exception 'Only a team''s grant can be for its Heads alone.' using errcode = '22023';
    end if;
    if v_person is not null and not exists (select 1 from public.profiles p where p.id = v_person) then
      raise exception 'There is no such person.' using errcode = '22023';
    end if;
    if v_team is not null and not exists (select 1 from public.departments d where d.id = v_team) then
      raise exception 'There is no such team.' using errcode = '22023';
    end if;

    if v_reach is null then
      delete from public.permission_grants g
      where g.capability = v_cap
        and (g.user_id = v_person or g.department_id = v_team);
      continue;
    end if;

    if not public.permission_grant_is_valid(v_cap, v_reach) then
      raise exception '% cannot be given to somebody %.', v_cap,
        case v_reach when 'team' then 'on their teams' when 'all' then 'everywhere' else coalesce(v_reach, 'at all') end
        using errcode = '22023';
    end if;

    -- A change that does not mention the date leaves a live one alone, as
    -- the rooms' changes do when they say a grant again; an ended one it
    -- lets go, so saying the thing again gives it for good, as the room shows.
    if v_person is not null then
      insert into public.permission_grants (capability, user_id, reach, granted_by, expires_at)
      values (v_cap, v_person, v_reach, auth.uid(), v_until)
      on conflict (capability, user_id) where user_id is not null do update
        set reach = excluded.reach, granted_by = excluded.granted_by, granted_at = now(),
            expires_at = case
              when v_dated then excluded.expires_at
              when permission_grants.expires_at > now() then permission_grants.expires_at
            end;
    else
      insert into public.permission_grants (capability, department_id, reach, leads_only, granted_by, expires_at)
      values (v_cap, v_team, v_reach, v_leads, auth.uid(), v_until)
      on conflict (capability, department_id) where department_id is not null do update
        set reach = excluded.reach, leads_only = excluded.leads_only,
            granted_by = excluded.granted_by, granted_at = now(),
            expires_at = case
              when v_dated then excluded.expires_at
              when permission_grants.expires_at > now() then permission_grants.expires_at
            end;
    end if;
  end loop;
end;
$function$;

CREATE OR REPLACE FUNCTION public.set_permissions(p_changes jsonb)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  change jsonb;
  v_role text;
  v_cap text;
  v_reach text;
  v_dept uuid;
  entry public.permission_catalog%rowtype;
  v_all boolean := public.may(auth.uid(), 'app.permissions');
  -- The Overwatch room's holder sets the five things Overwatch does as
  -- itself (0277) — the room's own cells — and nothing else in the grid.
  v_overwatch boolean := public.may(auth.uid(), 'settings.overwatch');
begin
  if p_changes is null or jsonb_typeof(p_changes) <> 'array' then
    raise exception 'Send the changes as a list.' using errcode = '22023';
  end if;

  for change in select value from jsonb_array_elements(p_changes) loop
    v_role := change ->> 'role';
    v_cap := change ->> 'capability';
    v_reach := change ->> 'reach';
    v_dept := nullif(change ->> 'department', '')::uuid;

    if not v_all and not (
      v_overwatch and v_dept is null and v_role = 'overwatch'
      and v_cap in ('msg.board_post', 'msg.chat', 'msg.polls', 'issue.as_overwatch', 'debrief.as_overwatch')
    ) then
      raise exception 'Changing that permission is not open to you.' using errcode = '42501';
    end if;

    -- The church card is for the Owner to give (0447): an Admin is on the card list, and does not choose who else is.
    if v_cap in ('card.hold', 'card.manage') and not public.is_super_admin(auth.uid()) then
      raise exception 'Only the Owner can change who has the church card.' using errcode = '42501';
    end if;

    if v_cap = 'app.page_controls' and not public.is_super_admin(auth.uid()) then
      raise exception 'Only the Owner can change who sees the controls on each page.' using errcode = '42501';
    end if;

    select * into entry from public.permission_catalog
    where role_key = v_role and capability = v_cap;
    if not found then
      raise exception 'There is no permission % for %.', v_cap, v_role using errcode = '22023';
    end if;

    if v_dept is not null then
      if not exists (select 1 from public.departments d where d.id = v_dept) then
        raise exception 'There is no such team.' using errcode = '22023';
      end if;
      if v_role not in ('head', 'assistant', 'coordinator', 'member') or not ('team' = any(entry.reaches)) then
        raise exception '% is not a team''s to set for %.', v_cap, v_role using errcode = '42501';
      end if;
      if v_reach is null then
        delete from public.department_permissions
        where department_id = v_dept and role_key = v_role and capability = v_cap;
      else
        if v_reach = 'all' or not (v_reach = any(entry.reaches)) then
          raise exception 'A team cannot give % % for %.', v_cap, v_reach, v_role using errcode = '22023';
        end if;
        insert into public.department_permissions (department_id, role_key, capability, reach, updated_by, updated_at)
        values (v_dept, v_role, v_cap, v_reach, auth.uid(), now())
        on conflict (department_id, role_key, capability) do update
          set reach = excluded.reach, updated_by = excluded.updated_by, updated_at = excluded.updated_at;
      end if;
      continue;
    end if;

    if cardinality(entry.reaches) = 1 then
      raise exception '% is fixed for %.', v_cap, v_role using errcode = '42501';
    end if;
    if v_reach is null or not (v_reach = any(entry.reaches)) then
      raise exception '% cannot be given % for %.', v_cap, coalesce(v_reach, 'nothing'), v_role
        using errcode = '22023';
    end if;

    if v_reach = entry.default_reach then
      delete from public.role_permissions where role_key = v_role and capability = v_cap;
    else
      insert into public.role_permissions (role_key, capability, reach, updated_by, updated_at)
      values (v_role, v_cap, v_reach, auth.uid(), now())
      on conflict (role_key, capability) do update
        set reach = excluded.reach, updated_by = excluded.updated_by, updated_at = excluded.updated_at;
    end if;
  end loop;
end;
$function$;

CREATE OR REPLACE FUNCTION public.restore_permission_defaults()
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  if not public.may(auth.uid(), 'app.permissions') then
    raise exception 'Only the Owner or an Admin can change permissions.' using errcode = '42501';
  end if;
  -- The church card's cells (0447), and who sees a page's controls (0457), are left as the Owner set them, unless it is
  -- the Owner asking.
  delete from public.role_permissions
  where role_key is not null
    and (public.is_super_admin(auth.uid()) or capability not in ('card.hold', 'card.manage', 'app.page_controls'));
  delete from public.department_permissions where role_key is not null;
end;
$function$;
select public.migration_done(457, '0457_each_pages_controls_are_on_the_page', 'cd09f4dcb25220349c0efbddf8224e5920656507b46db8233ab18caeb01a51d1');
