-- 0356: the Pastor's Diary is the Owner's too; and anybody may ask for a call.
--
-- The Owner, 2 December 2026:
--   * "Diary access: for now owner and pastor only." Whoever keeps a diary
--     (diary.keep: a Pastor out of the box) and the Owner read and change
--     it — nobody else, not an Admin, not another Pastor. The Owner chooses
--     whose diary on the page; an entry the Owner adds says so.
--   * "Everyone should have access to call requests, by default unless I
--     change it." Everybody signed in already asked as the Church Member
--     they are; the Team Coordinator and Overwatch cells said No, which read
--     as a refusal in the grid. They say Yes now, every column alike.

-- 1 -- asking for a call: Yes in every column -------------------------------------------------
insert into public.permission_catalog (capability, role_key, reaches, default_reach) values
  ('calls.ask', 'coordinator', '{none,all}', 'all'),
  ('calls.ask', 'overwatch', '{none,all}', 'all')
on conflict (capability, role_key) do update
  set reaches = excluded.reaches, default_reach = excluded.default_reach;

-- 2 -- whose diary this person may open ---------------------------------------------------------
-- Their own, while they keep one; or anybody's who keeps one, for the Owner.
create or replace function public.diary_may(p_keeper uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $function$
  select auth.uid() is not null
     and p_keeper is not null
     and public.may(p_keeper, 'diary.keep')
     and (p_keeper = auth.uid() or exists (select 1 from public.app_owner o where o.user_id = auth.uid()))
$function$;
revoke all on function public.diary_may(uuid) from public, anon;
grant execute on function public.diary_may(uuid) to authenticated;

alter table public.diary_entries
  add column if not exists added_by uuid default auth.uid() references public.profiles(id) on delete set null;

drop policy if exists diary_entries_read on public.diary_entries;
create policy diary_entries_read on public.diary_entries
  for select to authenticated using (public.diary_may(owner_id));
drop policy if exists diary_entries_add on public.diary_entries;
create policy diary_entries_add on public.diary_entries
  for insert to authenticated with check (public.diary_may(owner_id) and added_by = auth.uid());
drop policy if exists diary_entries_change on public.diary_entries;
create policy diary_entries_change on public.diary_entries
  for update to authenticated
  using (public.diary_may(owner_id))
  with check (public.diary_may(owner_id));
drop policy if exists diary_entries_remove on public.diary_entries;
create policy diary_entries_remove on public.diary_entries
  for delete to authenticated using (public.diary_may(owner_id));

-- 3 -- the diaries the Owner can open -------------------------------------------------------------
-- Everybody who keeps one, by name; nobody else is given a list.
create or replace function public.diary_keepers()
returns table (id uuid, name text)
language sql
stable
security definer
set search_path = public
as $function$
  select p.id, btrim(coalesce(p.first_name, '') || ' ' || coalesce(p.last_name, '')) as name
  from public.profiles p
  where exists (select 1 from public.app_owner o where o.user_id = auth.uid())
    and p.id <> auth.uid()
    and public.may(p.id, 'diary.keep')
  order by 2
$function$;
revoke all on function public.diary_keepers() from public, anon;
grant execute on function public.diary_keepers() to authenticated;

notify pgrst, 'reload schema';
select public.migration_done(356, '0356_the_owner_keeps_the_pastors_diary_and_everyone_asks_for_calls', 'c808cf5c7f68a8aa3c59b9eb28804a5de197fddc54087c4acedb0fde44a2149a');
