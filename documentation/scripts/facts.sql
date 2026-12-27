-- The live structure of the database, as one JSON value: no rows of anybody's. Reads only.
-- Run it on production, save the answer to a file outside the repository, then:
--   node scripts/facts.mjs <that file>
select json_build_object('version', (select max(version) from public.schema_migrations),
'tables', (select json_agg(t order by name) from (select c.relname name, c.relrowsecurity rls,
  (select json_agg(json_build_object('n',a.attname,'t',format_type(a.atttypid,a.atttypmod),'nn',a.attnotnull,'d',case when a.attgenerated='' then pg_get_expr(d.adbin,d.adrelid) end,'g',case when a.attgenerated<>'' then pg_get_expr(d.adbin,d.adrelid) end) order by a.attnum) from pg_attribute a left join pg_attrdef d on d.adrelid=a.attrelid and d.adnum=a.attnum where a.attrelid=c.oid and a.attnum>0 and not a.attisdropped) cols,
  (select json_agg(json_build_object('n',conname,'k',contype,'d',pg_get_constraintdef(oid)) order by contype,conname) from pg_constraint where conrelid=c.oid and contype in ('p','u','c','f','x')) cons,
  (select json_agg(json_build_object('n',i.relname,'d',pg_get_indexdef(x.indexrelid)) order by i.relname) from pg_index x join pg_class i on i.oid=x.indexrelid where x.indrelid=c.oid) idx,
  (select json_agg(json_build_object('n',policyname,'cmd',cmd,'roles',roles,'perm',permissive,'q',qual,'w',with_check) order by cmd,policyname) from pg_policies p where p.schemaname='public' and p.tablename=c.relname) pol,
  (select json_agg(json_build_object('n',tgname,'d',pg_get_triggerdef(tg.oid),'f',tg.tgfoid::regproc::text) order by tgname) from pg_trigger tg where tg.tgrelid=c.oid and not tgisinternal) trg,
  (select json_agg(json_build_object('g',grantee,'p',privs)) from (select grantee, string_agg(privilege_type,', ' order by privilege_type) privs from information_schema.role_table_grants g where g.table_schema='public' and g.table_name=c.relname and grantee in ('anon','authenticated','service_role') group by grantee) g) grants,
  (select json_agg(json_build_object('c',column_name,'g',grantee,'p',privilege_type)) from information_schema.role_column_grants g where g.table_schema='public' and g.table_name=c.relname and grantee in ('anon','authenticated') and not exists (select 1 from information_schema.role_table_grants x where x.table_schema='public' and x.table_name=c.relname and x.grantee=g.grantee and x.privilege_type=g.privilege_type)) colgrants,
  exists(select 1 from pg_publication_tables pt where pt.pubname='supabase_realtime' and pt.schemaname='public' and pt.tablename=c.relname) live
  from pg_class c where c.relnamespace='public'::regnamespace and c.relkind='r') t),
'functions', (select json_agg(f order by name, args) from (select p.proname name, pg_get_function_identity_arguments(p.oid) args, pg_get_function_result(p.oid) res, l.lanname lang, p.prosecdef definer, has_function_privilege('anon',p.oid,'execute') anon, has_function_privilege('authenticated',p.oid,'execute') auth, p.prosrc src
  from pg_proc p join pg_language l on l.oid=p.prolang where p.pronamespace='public'::regnamespace and p.prokind='f') f)) facts;
