-- Rights and refusals say what is true (0445).
--
-- What was wrong, and is now so:
--
--   * the Staff Rota is the one right an Admin starts without, on the Owner's word. The catalogue said an Admin starts with
--     it, so putting the defaults back would have opened it. It now says No, which is what is chosen today: nobody's access
--     changes. The Owner may still give it;
--   * an account cannot be removed, blocked or unblocked while it is an Admin's, unless the Owner does it. The refusals said
--     only "Only the owner can", which left out that taking the Admin role away first is the other way. They say both now;
--   * who has been given a right by name, or refused one, was readable by every signed-in person. It is now read by the
--     person themselves, by their team where the team was given it, and by whoever may change it. An Admin still reads what
--     teams were given, for View as. Nobody's rights change: may() reads the lists as itself;
--   * a page Overwatch has no answer stored for is open, and Volunteers was treated the same although the app shows it
--     closed until it is opened. The database now agrees with the app;
--   * sending the tour to everybody was refused outright to somebody who may send it to one team. It now goes to the people
--     they may send it to.
--
-- No row of anybody's is changed or deleted, and nothing is sent.

-- 1 -- the Staff Rota starts at No for an Admin ----------------------------------------------------------

insert into public.permission_catalog (capability, role_key, reaches, default_reach) values
  ('staff.manage', 'admin', '{none,all}', 'none')
on conflict (capability, role_key) do update
  set reaches = excluded.reaches, default_reach = excluded.default_reach;

-- 2 -- what a refusal about an Admin's account says ------------------------------------------------------

create or replace function public.admin_delete_user(target_user_id uuid)
returns void
language plpgsql
security definer
set search_path to 'public'
as $function$
declare
  addr text;
begin
  if not public.may(auth.uid(), 'people.remove') then
    raise exception 'Removing accounts is not open to you.';
  end if;
  if target_user_id = auth.uid() then
    raise exception 'You cannot remove your own account';
  end if;
  if public.is_super_admin(target_user_id) then
    raise exception 'The owner''s account cannot be removed — transfer ownership first';
  end if;
  if public.is_admin(target_user_id) and not public.is_super_admin(auth.uid()) then
    raise exception 'That person is an Admin. Take their Admin role away first, or ask the Owner to remove the account.';
  end if;

  -- The invitation that admitted them goes with them.
  select email into addr from auth.users where id = target_user_id;
  delete from public.invitations where lower(email) = lower(addr);

  delete from auth.users where id = target_user_id;
end;
$function$;

create or replace function public.block_account(target_user_id uuid, why text default null::text)
returns void
language plpgsql
security definer
set search_path to 'public'
as $function$
begin
  if not public.may(auth.uid(), 'people.block') then
    raise exception 'Blocking accounts is not open to you.';
  end if;
  if target_user_id = auth.uid() then
    raise exception 'You cannot block your own account';
  end if;
  if not exists (select 1 from public.profiles p where p.id = target_user_id) then
    raise exception 'That account is no longer here';
  end if;
  if public.is_super_admin(target_user_id) then
    raise exception 'The owner''s account cannot be blocked';
  end if;
  if public.is_admin(target_user_id) and not public.is_super_admin(auth.uid()) then
    raise exception 'That person is an Admin. Take their Admin role away first, or ask the Owner to block the account.';
  end if;

  insert into public.account_blocks (user_id, reason, blocked_by)
  values (target_user_id, nullif(left(btrim(coalesce(why, '')), 300), ''), auth.uid())
  on conflict (user_id) do update set reason = excluded.reason;
end;
$function$;

create or replace function public.unblock_account(target_user_id uuid)
returns void
language plpgsql
security definer
set search_path to 'public'
as $function$
begin
  if not public.may(auth.uid(), 'people.block') then
    raise exception 'Unblocking accounts is not open to you.';
  end if;
  if public.is_admin(target_user_id) and not public.is_super_admin(auth.uid()) then
    raise exception 'That person is an Admin. Take their Admin role away first, or ask the Owner to unblock the account.';
  end if;

  delete from public.account_blocks b where b.user_id = target_user_id;
end;
$function$;

create or replace function public.profiles_guard_admin_removal()
returns trigger
language plpgsql
security definer
set search_path to 'public'
as $function$
begin
  -- No session behind the delete: a cascade from admin_delete_user, a
  -- scheduled job, a migration.
  if auth.uid() is null then
    return old;
  end if;
  if public.is_super_admin(old.id) then
    raise exception 'The owner''s account cannot be removed — transfer ownership first';
  end if;
  if public.is_admin(old.id) and not public.is_super_admin(auth.uid()) then
    raise exception 'That person is an Admin. Take their Admin role away first, or ask the Owner to remove the account.';
  end if;
  return old;
end;
$function$;

-- 3 -- who reads what has been given or refused by name --------------------------------------------------

/*
 * Their own row is the policy's to answer, and so is whoever may change Access & Privileges. This is the rest: a team's own
 * people, for a right their team was given; an Admin, for any team's, which View as is drawn from; whoever runs the room a
 * right is given in; and whoever runs registrations, for who has the door. Each answers with a list and is asked once a
 * read, not once a row: every app that opens reads these tables.
 */
create or replace function public.given_teams_seen()
returns uuid[]
language sql
stable security definer
set search_path = public
as $$
  select coalesce(array_agg(d.id), '{}') from public.departments d
  where public.is_admin(auth.uid())
    or exists (select 1 from public.department_members m where m.user_id = auth.uid() and m.department_id = d.id)
    or exists (select 1 from public.user_roles r where r.user_id = auth.uid() and r.department_id = d.id);
$$;
revoke all on function public.given_teams_seen() from public, anon;
grant execute on function public.given_teams_seen() to authenticated, service_role;

create or replace function public.given_rights_seen()
returns text[]
language sql
stable security definer
set search_path = public
as $$
  with rights as (
    select distinct c.capability,
      case when c.capability like 'reg.%' then 'reg.manage' else public.permission_room(c.capability) end as room
    from public.permission_catalog c
  ), held as materialized (
    select r.room from (select distinct room from rights where room is not null) r where public.may(auth.uid(), r.room)
  )
  select coalesce(array_agg(rights.capability), '{}') from rights join held using (room);
$$;
revoke all on function public.given_rights_seen() from public, anon;
grant execute on function public.given_rights_seen() to authenticated, service_role;

alter policy permission_grants_select on public.permission_grants
  using (
    user_id = (select auth.uid())
    or (select public.may(auth.uid(), 'app.permissions'))
    or department_id = any ((select public.given_teams_seen())::uuid[])
    or capability = any ((select public.given_rights_seen())::text[])
  );

alter policy permission_blocks_select on public.permission_blocks
  using (
    user_id = (select auth.uid())
    or (select public.may(auth.uid(), 'app.permissions'))
    or capability = any ((select public.given_rights_seen())::text[])
  );

-- 4 -- Volunteers is closed to Overwatch until it is opened ----------------------------------------------

create or replace function public.overwatch_sees(uid uuid, page text)
returns boolean
language sql
stable security definer
set search_path to 'public'
as $function$
  select public.is_overwatch(uid) and coalesce(
    (select (s.overwatch_pages ->> page)::boolean from public.app_settings s limit 1),
    -- As lib/overwatch.ts: every page but this one is open until it is closed.
    page <> 'volunteers'
  );
$function$;

-- 5 -- the tour for everybody goes to everybody in reach -------------------------------------------------

create or replace function public.push_onboarding(p_users uuid[])
returns integer
language plpgsql
security definer
set search_path to 'public'
as $function$
declare
  me uuid := auth.uid();
  targets uuid[];
  n integer;
begin
  if me is null then
    raise exception 'Sign in first';
  end if;

  if p_users is null then
    -- Everybody they may send it to, as prompt_setup() reads it.
    select coalesce(array_agg(p.id), '{}') into targets from public.profiles p where public.may_onboard(me, p.id);
    if cardinality(targets) = 0 then
      raise exception 'Sending the tour is not open to you.';
    end if;
  else
    select coalesce(array_agg(distinct u), '{}') into targets from unnest(p_users) as u;
  end if;

  if exists (select 1 from unnest(targets) as t where not public.may_onboard(me, t)) then
    raise exception 'Sending the tour to those people is not open to you.';
  end if;

  insert into public.onboarding (user_id, pushed_at, pushed_by, updated_at)
  select t, now(), me, now() from unnest(targets) as t
  on conflict (user_id) do update
    set pushed_at = now(), pushed_by = excluded.pushed_by, updated_at = now();
  get diagnostics n = row_count;

  perform public.notify_people(targets, 'tour_pushed', null, 'A tour of the app is waiting for you. It opens the next time you open the app.');
  return n;
end;
$function$;

select public.migration_done(445, '0445_rights_say_what_is_true', '0cabe627fcbc979a7097836aedf3288ea98a64023e4f1220cc2b1052379be692');
