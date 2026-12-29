-- Teams can be kept under a group (0456).
--
-- The Owner, 29 December 2026: "a team can be like an umbrella team as well with multiple teams inside it ... A group named
-- MEDIA as team name with Livestream team and social media team under it."
--
-- A group is a name over some teams, and nothing else: it has no members, no head, no rota and no rights. Each team under it
-- stays the team it was, with its own of each. A team is under one group at most. A group with nothing under it is kept
-- until somebody deletes it, and deleting one leaves its teams where they were before it.
create table if not exists public.team_groups (
  id uuid primary key default gen_random_uuid(),
  name text not null check (name = btrim(name) and char_length(name) between 1 and 60),
  created_at timestamptz not null default now()
);
create unique index if not exists team_groups_name_once on public.team_groups (lower(name));
comment on table public.team_groups is 'Names some teams are kept under on the Teams page, such as Media over Livestream and Social Media (0456).';

alter table public.departments add column if not exists group_id uuid references public.team_groups(id) on delete set null;
create index if not exists departments_group_idx on public.departments (group_id) where group_id is not null;
comment on column public.departments.group_id is 'The group this team is kept under on the Teams page, if any (0456).';

-- Everybody signed in reads team names already (departments_select), and a group is one more. Only the functions write.
alter table public.team_groups enable row level security;
revoke all on public.team_groups from anon, authenticated;
grant select on public.team_groups to authenticated;
drop policy if exists team_groups_read on public.team_groups;
create policy team_groups_read on public.team_groups for select to authenticated using (auth.uid() is not null);

drop trigger if exists team_groups_live on public.team_groups;
create trigger team_groups_live after insert or update or delete on public.team_groups
  for each statement execute function public.live_table_changed();

-- How the church's teams are arranged is for whoever makes teams. A Head may change their own team's row
-- (departments_head_update), so this one column is held here.
create or replace function public.departments_guard_group()
returns trigger
language plpgsql
security definer
set search_path = public
as $function$
begin
  if auth.uid() is not null and not public.may(auth.uid(), 'team.create') then
    raise exception 'Putting a team under a group is not open to you.';
  end if;
  return new;
end;
$function$;
revoke all on function public.departments_guard_group() from public, anon, authenticated;
drop trigger if exists departments_guard_group on public.departments;
create trigger departments_guard_group before update of group_id on public.departments
  for each row when (new.group_id is distinct from old.group_id) execute function public.departments_guard_group();

-- Makes a group, or changes one: its name, and exactly which teams are under it. A team named here that was under another
-- group moves.
create or replace function public.team_group_save(p_id uuid, p_name text, p_teams uuid[])
returns uuid
language plpgsql
security definer
set search_path = public
as $function$
declare
  wanted text := btrim(coalesce(p_name, ''));
  saved uuid;
begin
  if auth.uid() is null then raise exception 'Sign in first'; end if;
  if not public.may(auth.uid(), 'team.create') then
    raise exception 'Making a group of teams is not open to you.';
  end if;
  if wanted = '' then raise exception 'Give the group a name.'; end if;
  if char_length(wanted) > 60 then raise exception 'That name is too long. Keep it to 60 characters.'; end if;
  if exists (select 1 from public.team_groups g where lower(g.name) = lower(wanted) and g.id is distinct from p_id) then
    raise exception 'There is a group called % already.', wanted;
  end if;
  if p_id is null then
    insert into public.team_groups (name) values (wanted) returning id into saved;
  else
    update public.team_groups set name = wanted where id = p_id returning id into saved;
    if saved is null then raise exception 'That group has been deleted.'; end if;
  end if;
  update public.departments d
     set group_id = case when d.id = any (coalesce(p_teams, '{}')) then saved end
   where (d.id = any (coalesce(p_teams, '{}')) and d.group_id is distinct from saved)
      or (d.group_id = saved and not d.id = any (coalesce(p_teams, '{}')));
  return saved;
end;
$function$;
revoke all on function public.team_group_save(uuid, text, uuid[]) from public, anon;
grant execute on function public.team_group_save(uuid, text, uuid[]) to authenticated;

create or replace function public.team_group_delete(p_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $function$
begin
  if auth.uid() is null then raise exception 'Sign in first'; end if;
  if not public.may(auth.uid(), 'team.create') then
    raise exception 'Deleting a group of teams is not open to you.';
  end if;
  delete from public.team_groups where id = p_id;
end;
$function$;
revoke all on function public.team_group_delete(uuid) from public, anon;
grant execute on function public.team_group_delete(uuid) to authenticated;
notify pgrst, 'reload schema';
select public.migration_done(456, '0456_teams_can_be_kept_under_a_group', '1519caaf0379b588a22bb39e81364237febe110a38dc78c7689896fa21a05024');
