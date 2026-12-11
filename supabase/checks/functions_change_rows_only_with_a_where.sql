-- No function deletes or updates without a WHERE.
--
-- Supabase loads `safeupdate` into every session that comes through the API, and it refuses a DELETE
-- or an UPDATE with no WHERE: "DELETE requires a WHERE clause". It does so inside a security definer
-- function too. Nothing here has safeupdate, so such a function passes every test and fails the first
-- time somebody presses its button: guest_open_link_set() did, from 0384 until 0396 (the Owner's
-- screenshot, 11 December 2026).
--
-- This reads each function's own text: comments and quoted strings taken out, split at the semicolons,
-- and any statement that deletes from or updates a table and never says WHERE is named. Where every
-- row is meant, say so: `where true`, or the column that makes it so (`where only_one`).
--
-- It reads text, not a parse: a WHERE anywhere in the statement satisfies it, and a statement built
-- as a string for EXECUTE is not seen. It is a net for the plain case, which is the one that happened.
--
-- Silent when there is nothing to say. Run by CI's database job after the migrations.

do $check$
declare
  bad text;
begin
  select string_agg(format('  %s(%s): %s', f.proname, f.args, left(f.stmt, 100)), E'\n' order by f.proname)
    into bad
  from (
    select p.proname,
           pg_get_function_identity_arguments(p.oid) as args,
           btrim(regexp_replace(lower(s.stmt), '\s+', ' ', 'g')) as stmt
    from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace and n.nspname = 'public'
    cross join lateral regexp_split_to_table(
      regexp_replace(
        regexp_replace(regexp_replace(p.prosrc, '--[^\n]*', '', 'g'), '/\*.*?\*/', '', 'g'),
        '''([^'']|'''')*''', '''''', 'g'),
      ';') as s(stmt)
    where p.prokind in ('f', 'p')
  ) f
  where (f.stmt ~ '\mdelete from (only )?[a-z_.]+' or f.stmt ~ '\mupdate (only )?[a-z_.]+( as)?( [a-z_]+)? set\M')
    -- "insert ... on conflict ... do update set" is an insert.
    and f.stmt !~ '\mdo update set\M'
    and f.stmt !~ '\mwhere\M'
    -- Run by pg_cron and by nobody else (0224 revokes it from every API role), so it never meets
    -- safeupdate; app_settings has one row. Give it a WHERE the next time it is rewritten.
    and f.proname <> 'send_weekly_call_times';

  if bad is not null then
    raise exception E'These functions delete or update with no WHERE, which production refuses (safeupdate):\n%', bad;
  end if;
end
$check$;
