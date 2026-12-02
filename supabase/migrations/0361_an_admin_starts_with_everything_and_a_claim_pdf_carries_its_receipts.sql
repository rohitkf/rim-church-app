-- 0361: an Admin starts with everything; a claim's PDF carries its receipts.
--
-- The Owner, 2 December 2026:
--   * "Owner should by default be able to see everything and have all the
--     permissions. Admins also could have the same permissions but owner can
--     remove them if needed. Remember this from now on." The Owner already
--     passes every right (may()). An Admin now starts at Yes on every row
--     where Yes can be chosen: the 28 rows below started at No — the
--     Settings rooms that were the Owner's, the Service Planner's live
--     buttons, pastoral prayer, DBS and family details, keeping a diary,
--     erasing data, taking the Admin role off somebody. A church that set a
--     row already keeps its own setting (role_permissions); none of these had
--     one on 2 December. The two rows fixed at No for an Admin are things
--     only Overwatch does, as Overwatch, and stay so. frontend/src/lib/
--     permissions.ts says the same (ruleFor), and permissionCatalog.test.ts
--     holds the two together.
--   * "I want whatever was uploaded to be in the pdf as well."
--     expense_claim_pdf_files() names a claim's receipt files, for push-notify
--     to read from the bucket and put in the PDF, a page each. It answers the
--     service role only, and push-notify asks it only after
--     expense_claim_pdf_facts() has said the reader may see the claim.

-- 1 -- an Admin starts with everything ---------------------------------------------------------
insert into public.permission_catalog (capability, role_key, reaches, default_reach) values
  ('people.unadmin', 'admin', '{none,all}', 'all'),
  ('settings.logo', 'admin', '{none,all}', 'all'),
  ('settings.video', 'admin', '{none,all}', 'all'),
  ('settings.feedback', 'admin', '{none,all}', 'all'),
  ('settings.erase', 'admin', '{none,all}', 'all'),
  ('settings.notices', 'admin', '{none,all}', 'all'),
  ('settings.health', 'admin', '{none,all}', 'all'),
  ('feedback.manage', 'admin', '{none,all}', 'all'),
  ('people.contacts', 'admin', '{none,all}', 'all'),
  ('people.compliance', 'admin', '{none,all}', 'all'),
  ('svc.comment', 'admin', '{none,all}', 'all'),
  ('prayer.pastoral', 'admin', '{none,all}', 'all'),
  ('prayer.assign', 'admin', '{none,all}', 'all'),
  ('prayer.lists', 'admin', '{none,all}', 'all'),
  ('planner.start', 'admin', '{none,all}', 'all'),
  ('planner.hold', 'admin', '{none,all}', 'all'),
  ('planner.add_time', 'admin', '{none,all}', 'all'),
  ('planner.skip', 'admin', '{none,all}', 'all'),
  ('planner.substitute', 'admin', '{none,all}', 'all'),
  ('planner.translator', 'admin', '{none,all}', 'all'),
  ('planner.add_below', 'admin', '{none,all}', 'all'),
  ('planner.remove', 'admin', '{none,all}', 'all'),
  ('planner.end', 'admin', '{none,all}', 'all'),
  ('team.request_join', 'admin', '{none,all}', 'all'),
  ('day.check_all', 'admin', '{none,all}', 'all'),
  ('debrief.contribute', 'admin', '{none,all}', 'all'),
  ('people.family', 'admin', '{none,all}', 'all'),
  ('diary.keep', 'admin', '{none,all}', 'all')
on conflict (capability, role_key) do update
  set reaches = excluded.reaches, default_reach = excluded.default_reach;

-- 2 -- a claim's receipts, for its PDF ----------------------------------------------------------
create or replace function public.expense_claim_pdf_files(p_claim uuid)
returns table (name text, path text, mime text, bytes integer)
language sql
stable
security definer
set search_path = public
as $function$
  select f.file_name, f.path, f.mime, f.bytes
  from public.expense_claim_files f
  where f.claim_id = p_claim
  order by f.created_at
$function$;
revoke all on function public.expense_claim_pdf_files(uuid) from public, anon, authenticated;
do $grant$
begin
  if exists (select 1 from pg_roles where rolname = 'service_role') then
    grant execute on function public.expense_claim_pdf_files(uuid) to service_role;
  end if;
end
$grant$;

notify pgrst, 'reload schema';
select public.migration_done(361, '0361_an_admin_starts_with_everything_and_a_claim_pdf_carries_its_receipts', '1d6d012780b6a31614b727dc9a7bd3c4b71fcc5dc12c87d848b85928664be057');
