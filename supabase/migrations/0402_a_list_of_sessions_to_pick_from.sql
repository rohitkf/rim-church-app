-- 0402 -- A list of sessions to pick from
--
-- The Owner, 13 December 2026: "the sessions that we add are free text, such as intercessory,
-- offering, and gospel sharing ... why not have it like a pre-filled one, and then we can drag and
-- drop it? ... if we have a session named worship, and it's occurring in multiple places. It
-- should be numbered automatically, like worship 1, worship 2, worship 3."
--
-- So the church keeps one list: each session it runs, by name, with how long it usually takes.
-- The planner and the template editor offer it to drag or tap into a running order. The numbering
-- is done by the app when the running order changes (lib/sessionKinds.ts) and kept in the
-- session's own name, so nothing that already shows a session name changes; a name on this list
-- never ends in a number for that reason.
--
-- Everybody signed in may read it. Whoever builds templates (svc.templates) keeps it: the same
-- people who already decide what a service's sessions are. The Owner always may; an Admin's cell
-- for svc.templates is already Yes.
--
-- It starts with the names the church has used at least three times, with the length each was most
-- often given, the most used first. A number at the end ("Worship 2") is taken off first, so
-- "Worship", "Worship 1" and "Worship 2" are one entry.

create table if not exists public.session_kinds (
  id uuid primary key default gen_random_uuid(),
  name text not null
    check (name = btrim(regexp_replace(name, '\s+', ' ', 'g')) and char_length(name) between 1 and 60 and name !~ '\s\d+$'),
  minutes integer not null default 5 check (minutes between 1 and 600),
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);
comment on table public.session_kinds is
  'The church''s sessions to pick from when building a running order (0402): a name and its usual length. The app numbers a name that comes more than once in a service (Worship 1, Worship 2), so a name here never ends in a number. Read by everybody signed in; kept by whoever builds templates.';

create unique index if not exists session_kinds_name_once on public.session_kinds (lower(name));

alter table public.session_kinds enable row level security;
revoke all on public.session_kinds from anon, authenticated;
grant select, insert, update, delete on public.session_kinds to authenticated;

drop policy if exists "Everybody signed in reads the list" on public.session_kinds;
create policy "Everybody signed in reads the list" on public.session_kinds
  for select to authenticated
  using (true);

drop policy if exists "Whoever builds templates adds to it" on public.session_kinds;
create policy "Whoever builds templates adds to it" on public.session_kinds
  for insert to authenticated
  with check (public.may((select auth.uid()), 'svc.templates'));

drop policy if exists "Whoever builds templates changes it" on public.session_kinds;
create policy "Whoever builds templates changes it" on public.session_kinds
  for update to authenticated
  using (public.may((select auth.uid()), 'svc.templates'))
  with check (public.may((select auth.uid()), 'svc.templates'));

drop policy if exists "Whoever builds templates takes from it" on public.session_kinds;
create policy "Whoever builds templates takes from it" on public.session_kinds
  for delete to authenticated
  using (public.may((select auth.uid()), 'svc.templates'));

drop trigger if exists session_kinds_live on public.session_kinds;
create trigger session_kinds_live
  after insert or update or delete on public.session_kinds
  for each statement execute function public.live_table_changed();

-- What the church already calls its sessions, once each, the most used first.
insert into public.session_kinds (name, minutes, sort_order)
select name, minutes, (row_number() over (order by uses desc, name))::integer
from (
  select
    (array_agg(base order by base_uses desc, base))[1] as name,
    sum(base_uses) as uses,
    (array_agg(usual order by base_uses desc, base))[1] as minutes
  from (
    select
      base,
      lower(base) as key,
      count(*) as base_uses,
      least(greatest(mode() within group (order by duration_minutes), 1), 600) as usual
    from (
      select
        btrim(regexp_replace(regexp_replace(session_name, '\s+', ' ', 'g'), '\s\d+\s*$', '')) as base,
        duration_minutes
      from public.service_sessions
    ) named
    where base <> '' and lower(base) <> 'new session' and char_length(base) <= 60 and base !~ '\s\d+$'
    group by base
  ) spellings
  group by key
  having sum(base_uses) >= 3
) used
on conflict do nothing;
select public.migration_done(402, '0402_a_list_of_sessions_to_pick_from', 'c67effd24527e8ec090c595b2835e63de410a2edb450ceaab86de76c966f303f');
