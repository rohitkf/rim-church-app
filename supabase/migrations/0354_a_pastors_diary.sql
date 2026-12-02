/*
 * The Pastor's Diary (the Owner, 2 December 2026, for the Pastor: "so that
 * pastor can see and manage his calendar and availability etc (will later
 * decide if we should allow view, edit or delete access to anyone else or
 * not)").
 *
 *   - One row in the grid, `diary.keep`: a Pastor's out of the box; anybody
 *     else's as the church gives it. The Owner passes, as always.
 *   - Each person who keeps a diary has their own, and only they read or
 *     write it. Nobody else sees it — not an Admin, not the Owner through the
 *     app — until the Owner decides who may; that is a new right then, not a
 *     change to this one.
 *   - An entry is an appointment, a time the Pastor is unavailable (a day
 *     off, away), or a time they are free (office hours); with a place,
 *     notes, a whole day or a time, and a weekly repeat until a date.
 *   - The Diary page shows the church's services and events beside it; they
 *     are read from where they already are, not copied here.
 *   - An entry goes with its owner's account and is in their download.
 */

-- 1 -- the right ---------------------------------------------------------------------------
insert into public.permission_catalog (capability, role_key, reaches, default_reach) values
  ('diary.keep', 'admin', '{none,all}', 'none'),
  ('diary.keep', 'head', '{none,all}', 'none'),
  ('diary.keep', 'assistant', '{none,all}', 'none'),
  ('diary.keep', 'coordinator', '{none,all}', 'none'),
  ('diary.keep', 'member', '{none,all}', 'none'),
  ('diary.keep', 'newcomer', '{none,all}', 'none'),
  ('diary.keep', 'pastor', '{none,all}', 'all'),
  ('diary.keep', 'overwatch', '{none,all}', 'none')
on conflict (capability, role_key) do update
  set reaches = excluded.reaches, default_reach = excluded.default_reach;

-- 2 -- the entries -------------------------------------------------------------------------
create table if not exists public.diary_entries (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  kind text not null default 'appointment' check (kind in ('appointment', 'unavailable', 'available')),
  title text not null check (char_length(btrim(title)) between 1 and 120),
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  all_day boolean not null default false,
  place text check (place is null or char_length(place) <= 120),
  notes text check (notes is null or char_length(notes) <= 2000),
  -- Every week on the same day and times, up to and including this date.
  repeat_weekly_until date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (ends_at > starts_at),
  check (ends_at - starts_at <= interval '31 days'),
  check (repeat_weekly_until is null or repeat_weekly_until >= (starts_at at time zone 'UTC')::date - 1)
);
comment on table public.diary_entries is
  'A Pastor''s own diary (0354): appointments, and when they are unavailable or free. Read and written only by its owner, while they hold diary.keep.';
create index if not exists diary_entries_owner on public.diary_entries (owner_id, starts_at);

alter table public.diary_entries enable row level security;
drop policy if exists diary_entries_read on public.diary_entries;
create policy diary_entries_read on public.diary_entries
  for select to authenticated using (owner_id = auth.uid() and public.may(auth.uid(), 'diary.keep'));
drop policy if exists diary_entries_add on public.diary_entries;
create policy diary_entries_add on public.diary_entries
  for insert to authenticated with check (owner_id = auth.uid() and public.may(auth.uid(), 'diary.keep'));
drop policy if exists diary_entries_change on public.diary_entries;
create policy diary_entries_change on public.diary_entries
  for update to authenticated
  using (owner_id = auth.uid() and public.may(auth.uid(), 'diary.keep'))
  with check (owner_id = auth.uid() and public.may(auth.uid(), 'diary.keep'));
drop policy if exists diary_entries_remove on public.diary_entries;
create policy diary_entries_remove on public.diary_entries
  for delete to authenticated using (owner_id = auth.uid() and public.may(auth.uid(), 'diary.keep'));
grant select, insert, update, delete on public.diary_entries to authenticated;

-- Live, so a diary changed on the phone is current on the computer.
drop trigger if exists diary_entries_live on public.diary_entries;
create trigger diary_entries_live after insert or update or delete on public.diary_entries
  for each statement execute function public.live_table_changed();

notify pgrst, 'reload schema';
select public.migration_done(354, '0354_a_pastors_diary', '304d6b671176d1419a9e03f0fa2a66d0bdb1ec454df1d67804b902da28c58a9d');
