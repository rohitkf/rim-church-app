-- 0396: the open registration link can be turned on.
--
-- The Owner, 11 December 2026, with a picture of Guest Pastors: pressing "Turn it on" under "Open
-- registration link" answered "DELETE requires a WHERE clause", every time.
--
-- guest_open_link_set() (0384) clears the one row there can be before it writes the new one, and it
-- said so as `delete from public.guest_open_link` with nothing after it. Supabase loads `safeupdate`
-- into every session that comes through the API (`authenticator` has
-- session_preload_libraries = supautils, safeupdate), and that refuses a DELETE or an UPDATE with no
-- WHERE whoever owns the function it is in: security definer changes whose rights are used, not
-- which libraries the session has loaded. So the function could never have worked from the app.
--
-- It passed its behaviour script because the database those run on has no safeupdate, and the dry
-- run on production because that goes in as `postgres`, which has none either. Two things follow,
-- both in this change: supabase/checks/functions_change_rows_only_with_a_where.sql fails on any
-- function that deletes or updates without a WHERE, on the database CI builds; and a function that
-- writes is tried on production with safeupdate loaded, in a transaction that is thrown away,
-- before it is called done (AGENTS.md §7).
--
-- The table has one row or none (`only_one boolean primary key default true check (only_one)`), so
-- `where only_one` is every row and says which.

create or replace function public.guest_open_link_set(p_on boolean)
returns text
language plpgsql
security definer
set search_path = public
as $function$
declare
  made text;
begin
  perform public.guest_keeper();
  delete from public.guest_open_link where only_one;
  if not coalesce(p_on, false) then
    return null;
  end if;
  insert into public.guest_open_link (token, turned_on_by) values (replace(gen_random_uuid()::text, '-', ''), auth.uid())
  returning token into made;
  return made;
end;
$function$;
revoke all on function public.guest_open_link_set(boolean) from public, anon;
grant execute on function public.guest_open_link_set(boolean) to authenticated;

select public.migration_done(396, '0396_the_open_link_turns_on_under_safeupdate', 'ca8fa67fc335b155fd858168a27ac3889b61fe4a4cf0621e7fdbc18f50f1773c');
