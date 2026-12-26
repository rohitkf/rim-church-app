-- 0418: the church's staff have a rota and a time sheet, kept by the Pastor.
--
-- The Owner, 25 December 2026: a rota for church staff, "access to pastor and owner for now", where the Pastor keeps
-- their time sheets. Who is staff, what each is down to work, what they worked, and a week signed off once it is right.

insert into public.permission_catalog (capability, role_key, reaches, default_reach) values
  ('staff.manage', 'admin', '{none,all}', 'all'),
  ('staff.manage', 'pastor', '{none,all}', 'all'),
  ('staff.manage', 'overwatch', '{none,all}', 'none'),
  ('staff.manage', 'head', '{none,all}', 'none'),
  ('staff.manage', 'assistant', '{none,all}', 'none'),
  ('staff.manage', 'coordinator', '{none,all}', 'none'),
  ('staff.manage', 'member', '{none,all}', 'none'),
  ('staff.manage', 'newcomer', '{none,all}', 'none')
on conflict (capability, role_key) do update set reaches = excluded.reaches, default_reach = excluded.default_reach;
-- An Admin starts with every right. This one the Owner asked to keep to the Pastor and themselves for now, so it
-- starts taken away: Settings > Permissions gives it back.
insert into public.role_permissions (role_key, capability, reach) values ('admin', 'staff.manage', 'none')
on conflict (role_key, capability) do nothing;

create table if not exists public.church_staff (
  id uuid primary key default gen_random_uuid(),
  -- Their account, when they have one: a member of staff may be written in by name.
  user_id uuid unique references public.profiles(id) on delete set null,
  name text not null check (char_length(btrim(name)) between 1 and 120),
  job_title text check (char_length(job_title) <= 120),
  weekly_hours numeric(5, 2) check (weekly_hours between 0 and 100),
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.staff_shifts (
  id uuid primary key default gen_random_uuid(),
  -- Somebody with shifts is taken off the list, not deleted: their hours are the church's record.
  staff_id uuid not null references public.church_staff(id),
  day date not null,
  kind text not null default 'work' check (kind in ('work', 'holiday', 'sick', 'off')),
  starts time,
  ends time,
  break_minutes integer not null default 0 check (break_minutes between 0 and 480),
  note text check (char_length(note) <= 300),
  worked_starts time,
  worked_ends time,
  worked_break integer check (worked_break between 0 and 480),
  created_at timestamptz not null default now(),
  check (kind <> 'work' or (starts is not null and ends is not null and ends > starts)),
  check (kind = 'work' or (worked_starts is null and worked_ends is null)),
  check ((worked_starts is null) = (worked_ends is null) and (worked_starts is null or worked_ends > worked_starts)),
  check (starts is null or break_minutes < extract(epoch from ends - starts) / 60),
  check (worked_starts is null or coalesce(worked_break, 0) < extract(epoch from worked_ends - worked_starts) / 60)
);
create index if not exists staff_shifts_day_idx on public.staff_shifts (day);
create index if not exists staff_shifts_staff_idx on public.staff_shifts (staff_id, day);

-- A person's week, signed off: from its Monday. While it is, nothing in it changes.
create table if not exists public.staff_weeks (
  staff_id uuid not null references public.church_staff(id),
  week date not null check (extract(isodow from week) = 1),
  approved_by uuid default auth.uid() references public.profiles(id) on delete set null,
  approved_name text,
  approved_at timestamptz not null default now(),
  primary key (staff_id, week)
);
create index if not exists staff_weeks_approved_by_idx on public.staff_weeks (approved_by);

alter table public.church_staff enable row level security;
alter table public.staff_shifts enable row level security;
alter table public.staff_weeks enable row level security;
revoke all on public.church_staff, public.staff_shifts, public.staff_weeks from anon;

do $policies$
declare
  t text;
begin
  foreach t in array array['church_staff', 'staff_shifts', 'staff_weeks'] loop
    execute format('drop policy if exists %I on public.%I', t || '_read', t);
    execute format('create policy %I on public.%I for select to authenticated using ((select public.may((select auth.uid()), ''staff.manage'')))', t || '_read', t);
    execute format('drop policy if exists %I on public.%I', t || '_insert', t);
    execute format('create policy %I on public.%I for insert to authenticated with check ((select public.may((select auth.uid()), ''staff.manage'')))', t || '_insert', t);
    execute format('drop policy if exists %I on public.%I', t || '_delete', t);
    execute format('create policy %I on public.%I for delete to authenticated using ((select public.may((select auth.uid()), ''staff.manage'')))', t || '_delete', t);
  end loop;
  -- A week signed off is taken back and signed again, not edited.
  foreach t in array array['church_staff', 'staff_shifts'] loop
    execute format('drop policy if exists %I on public.%I', t || '_update', t);
    execute format('create policy %I on public.%I for update to authenticated using ((select public.may((select auth.uid()), ''staff.manage''))) with check ((select public.may((select auth.uid()), ''staff.manage'')))', t || '_update', t);
  end loop;
end;
$policies$;

drop trigger if exists church_staff_live on public.church_staff;
create trigger church_staff_live after insert or update or delete on public.church_staff
  for each statement execute function public.live_table_changed();
drop trigger if exists staff_shifts_live on public.staff_shifts;
create trigger staff_shifts_live after insert or update or delete on public.staff_shifts
  for each statement execute function public.live_table_changed();
drop trigger if exists staff_weeks_live on public.staff_weeks;
create trigger staff_weeks_live after insert or update or delete on public.staff_weeks
  for each statement execute function public.live_table_changed();

create or replace function public.staff_week_stamp()
returns trigger
language plpgsql
security definer
set search_path = public
as $function$
begin
  -- One at a time with a shift being put down for them, so nothing lands in the week as it is signed.
  perform 1 from public.church_staff c where c.id = new.staff_id for update;
  -- Who signed it and when are the database's to say.
  new.approved_by := auth.uid();
  new.approved_name := public.expense_person_name(auth.uid());
  new.approved_at := now();
  if exists (select 1 from public.staff_shifts s where s.staff_id = new.staff_id and s.day between new.week and new.week + 6
             and s.kind = 'work' and s.worked_starts is null) then
    raise exception 'Fill in what was worked each day before signing the week off.' using errcode = '22023';
  end if;
  return new;
end;
$function$;
revoke all on function public.staff_week_stamp() from public, anon, authenticated;
drop trigger if exists staff_weeks_stamp on public.staff_weeks;
create trigger staff_weeks_stamp before insert on public.staff_weeks for each row execute function public.staff_week_stamp();

create or replace function public.staff_shift_week_open()
returns trigger
language plpgsql
security definer
set search_path = public
as $function$
begin
  perform 1 from public.church_staff c where c.id = case when tg_op = 'DELETE' then old.staff_id else new.staff_id end for update;
  if tg_op <> 'INSERT' and exists (select 1 from public.staff_weeks w where w.staff_id = old.staff_id and w.week = date_trunc('week', old.day)::date)
     or tg_op <> 'DELETE' and exists (select 1 from public.staff_weeks w where w.staff_id = new.staff_id and w.week = date_trunc('week', new.day)::date) then
    raise exception 'That week is signed off. Take the sign-off back to change it.' using errcode = '22023';
  end if;
  return case when tg_op = 'DELETE' then old else new end;
end;
$function$;
revoke all on function public.staff_shift_week_open() from public, anon, authenticated;
drop trigger if exists staff_shifts_week_open on public.staff_shifts;
create trigger staff_shifts_week_open before insert or update or delete on public.staff_shifts for each row execute function public.staff_shift_week_open();

-- Last week's plan onto this one, for everybody on the list with nothing down yet. What was worked is not copied, nor
-- a holiday or a sick day. Answers how many shifts were put down.
create or replace function public.staff_copy_week(p_from date, p_to date)
returns integer
language plpgsql
security definer
set search_path = public
as $function$
declare
  n integer;
begin
  if not public.may(auth.uid(), 'staff.manage') then
    raise exception 'The staff rota is not yours to change.' using errcode = '42501';
  end if;
  if extract(isodow from p_from) <> 1 or extract(isodow from p_to) <> 1 or p_from = p_to then
    raise exception 'A week starts on a Monday.' using errcode = '22023';
  end if;
  -- One at a time: pressed on two devices at once, the second finds the week filled.
  perform pg_advisory_xact_lock(hashtext('staff_copy_week'));
  insert into public.staff_shifts (staff_id, day, kind, starts, ends, break_minutes, note)
  select s.staff_id, s.day + (p_to - p_from), s.kind, s.starts, s.ends, s.break_minutes, s.note
  from public.staff_shifts s join public.church_staff c on c.id = s.staff_id and c.active
  where s.day between p_from and p_from + 6 and s.kind in ('work', 'off')
    and not exists (select 1 from public.staff_shifts t where t.staff_id = s.staff_id and t.day between p_to and p_to + 6)
    and not exists (select 1 from public.staff_weeks w where w.staff_id = s.staff_id and w.week = p_to);
  get diagnostics n = row_count;
  return n;
end;
$function$;
revoke all on function public.staff_copy_week(date, date) from public, anon;
grant execute on function public.staff_copy_week(date, date) to authenticated;

notify pgrst, 'reload schema';
select public.migration_done(418, '0418_the_staff_have_a_rota_and_a_time_sheet', '169b8e29a35533c3f5668172d1a7a4955f9ad52a930e1715ae00d9f49b314198');
