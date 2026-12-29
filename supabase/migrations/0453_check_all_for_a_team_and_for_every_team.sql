-- Check all, for a team and for every team (0453).
--
-- The Owner, 29 December 2026: "have like a CHECK ALL for each team as well as all team checklists to quickly check
-- everything off."
--
-- Check all (0232) took one part of one person's list. A service has some twenty lists, so this takes several at once: the
-- lists the page names, and the parts it says are open. Every rule is checklist_check_all's own, asked of each list again:
-- who may (day.check_all), how far they may sign, the call time, each part's hours, and the optional lines left alone.
--
-- All or nothing: one list that is not the caller's to check refuses the lot, and nothing is ticked. A list whose role has
-- since left the rota is passed over, because somebody else changing the rota is no reason to refuse the rest.

create or replace function public.checklist_check_all_lists(p_assignments uuid[], p_parts text[])
returns jsonb
language plpgsql
security definer
set search_path = public
as $function$
declare
  one record;
  got jsonb;
  ticked int := 0;
  skipped int := 0;
begin
  if auth.uid() is null then raise exception 'Sign in first'; end if;
  if coalesce(cardinality(p_assignments), 0) > 500 then
    raise exception 'That is too many lists at once.';
  end if;

  for one in
    select ra.id, part.name
    from public.rota_assignments ra
    cross join (select distinct unnest(p_parts) as name) part
    where ra.id = any (p_assignments)
    -- One order for everybody, so two people pressing it together wait for each other and never cross.
    order by ra.id, part.name
  loop
    got := public.checklist_check_all(one.id, one.name);
    ticked := ticked + (got ->> 'ticked')::int;
    skipped := skipped + (got ->> 'skipped')::int;
  end loop;

  return jsonb_build_object('ticked', ticked, 'skipped', skipped);
end;
$function$;

comment on function public.checklist_check_all_lists(uuid[], text[]) is
  'Check all over several people''s lists at once, for a team or a whole service. Each list is held to checklist_check_all (0453).';

revoke all on function public.checklist_check_all_lists(uuid[], text[]) from public, anon;
grant execute on function public.checklist_check_all_lists(uuid[], text[]) to authenticated;

notify pgrst, 'reload schema';
select public.migration_done(453, '0453_check_all_for_a_team_and_for_every_team', '3c45e195efd48885fe4cddafb82fa478fabfce5c7b1f6951a5385788eb845850');
