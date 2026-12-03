/*
 * The menu, as the church asked (the Owner, 3 December 2026):
 *
 *   - "In AFTER THE SERVICE there's 2 tabs … the service issues one should be
 *     under during the service menu. And debrief should be under after the
 *     service menu." Service Related Issues is now a tab beside the Countdown,
 *     under an entry called During the Service; Debriefs is the After the
 *     Service entry alone. That is the app's (lib/navItems); here the church's
 *     saved menu puts the issues before the debriefs, so the two entries read
 *     in the order a Sunday does for somebody who may open the issues and not
 *     the Countdown.
 *   - "The pages visible only to pastors, admins and owners, move it under a
 *     specific menu." A Leadership heading, last: On my way, Clock In, People
 *     (Volunteers, Families, DBS Checks), Giving Records (0364), Registrations
 *     (Reception). The saved menu named some of them under Serving, Church Life
 *     and People & Teams, and a saved menu outranks the app's own headings, so
 *     they are taken out of those and put under Leadership here.
 *
 * Nothing else in the saved menu changes: its other headings, its order and
 * the names the church gave pages stay as they were. A church with no saved
 * menu has nothing to change: it gets the app's own, which already says this.
 */
do $menu$
declare
  leaders constant text[] := array['/on-my-way', '/clock-in', '/volunteers', '/families', '/dbs', '/giving-records', '/registrations', '/door'];
  layout jsonb;
  groups jsonb := '[]'::jsonb;
  g jsonb;
  items jsonb;
begin
  select nav_layout into layout from public.app_settings where id = true;
  if layout is null or jsonb_typeof(layout -> 'groups') <> 'array' then
    return;
  end if;

  for g in select value from jsonb_array_elements(layout -> 'groups') loop
    if g ->> 'name' = 'Leadership' then
      continue;
    end if;
    select coalesce(jsonb_agg(p order by n), '[]'::jsonb) into items
      from jsonb_array_elements_text(g -> 'items') with ordinality as t(p, n)
     where p <> all (leaders);
    -- The issues straight before the debriefs, wherever the two are together.
    if items ? '/issues' and items ? '/debriefs' then
      select jsonb_agg(p order by n) into items from (
        select p, n from jsonb_array_elements_text(items) with ordinality as t(p, n) where p <> '/issues'
        union all
        select '/issues', n - 0.5 from jsonb_array_elements_text(items) with ordinality as t(p, n) where p = '/debriefs'
      ) s;
    end if;
    groups := groups || jsonb_build_array(jsonb_build_object('name', g ->> 'name', 'items', items));
  end loop;
  groups := groups || jsonb_build_array(jsonb_build_object('name', 'Leadership', 'items', to_jsonb(leaders)));

  update public.app_settings
     set nav_layout = jsonb_set(
           jsonb_set(layout, '{groups}', groups),
           '{top}',
           coalesce((select jsonb_agg(p order by n) from jsonb_array_elements_text(layout -> 'top') with ordinality as t(p, n) where p <> all (leaders)), '[]'::jsonb)
         )
   where id = true;
end
$menu$;

notify pgrst, 'reload schema';
select public.migration_done(363, '0363_the_menu_says_during_and_after_the_service_and_has_a_leadership_heading', '0f69fb74e5909296534837238597894aa689633a7d65d1f6553c94ccd09f1cfb');
