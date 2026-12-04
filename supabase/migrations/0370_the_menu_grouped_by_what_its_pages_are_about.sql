/*
 * 0370 -- the menu, grouped by what its pages are about
 *
 * The Owner, 4 December 2026: "revisit the menu and rearrange and group
 * them wisely. Create new group names if needed. But i want things to be
 * properly grouped together and named".
 *
 * The headings had drifted. "Church Life" held praying, the Pastor's diary
 * and expense claims. "People & Teams" held the teams and a cupboard while
 * the people were under "Leadership". "Leadership" held seven things with
 * nothing in common but who opens them. Money was in three places. And
 * "Serving" sat beside "Services", two words a glance does not tell apart.
 *
 * A heading now says what its pages are about, and who may open a page is
 * left to the page's own rule:
 *
 *   Teams & Rota      Availability, Team Rota, Checklists, Teams, Inventory
 *   Services          Set Lists (Songs), Stage Layout, During the Service, After the Service
 *   Communications    Church Updates, Chat, Polls, Feedback
 *   Pastoral Care     Prayer Requests, Call Requests, Pastor's Diary
 *   Giving & Finance  Giving, Expense Claims, Giving Records
 *   Attendance        Arrivals, Clock In
 *   People & Guests   People (DBS Checks), Families, Guest Pastors, Registrations (Reception)
 *
 * The app's own menu says this (lib/navItems). But a church's saved menu
 * outranks the app's, and this church has one, under the six old names. So
 * the saved one is rewritten here to the same seven, or nothing would
 * change on anybody's screen.
 *
 * Only a saved menu that still has exactly the six old headings is
 * touched: one the church has arranged its own way since is the church's,
 * and is left alone. What the church put above the headings stays there,
 * and every page keeps the name the church gave it ("Church Calendar",
 * "Songs Database"). Run twice, the second run finds the new headings and
 * does nothing.
 *
 * lib/menuMigration.test.ts holds the list below to the app's own.
 */

do $menu$
declare
  -- The app's own arrangement, heading by heading (lib/navLayout's defaultNavLayout(NAV_ITEMS)).
  arranged constant jsonb := $json$[
    {"name": "Teams & Rota", "items": ["/availability", "/rota", "/checklists", "/departments", "/inventory"]},
    {"name": "Services", "items": ["/service-planner", "/set-lists", "/songs", "/stage", "/countdown", "/issues", "/debriefs"]},
    {"name": "Communications", "items": ["/updates", "/messages", "/team-chat", "/polls", "/feedback"]},
    {"name": "Pastoral Care", "items": ["/prayer", "/calls", "/diary"]},
    {"name": "Giving & Finance", "items": ["/giving", "/expenses", "/giving-records"]},
    {"name": "Attendance", "items": ["/on-my-way", "/clock-in"]},
    {"name": "People & Guests", "items": ["/volunteers", "/families", "/dbs", "/guest-pastors", "/registrations", "/door"]}
  ]$json$::jsonb;
  old constant text[] := array['Church Life', 'Communications', 'Leadership', 'People & Teams', 'Services', 'Serving'];
  layout jsonb;
  had text[];
  above jsonb;
  groups jsonb;
begin
  select nav_layout into layout from public.app_settings where id = true;
  if layout is null or jsonb_typeof(layout -> 'groups') <> 'array' then
    return;
  end if;
  select coalesce(array_agg(g ->> 'name'), '{}') into had from jsonb_array_elements(layout -> 'groups') g;
  -- The same six, in whatever order the church keeps them.
  if not (had <@ old and old <@ had) or cardinality(had) <> cardinality(old) then
    return;
  end if;
  above := case when jsonb_typeof(layout -> 'top') = 'array' then layout -> 'top' else '[]'::jsonb end;
  -- A page the church keeps above the headings stays there, and is not listed twice.
  select jsonb_agg(
           jsonb_build_object(
             'name', g ->> 'name',
             'items', coalesce((select jsonb_agg(p order by n) from jsonb_array_elements_text(g -> 'items') with ordinality as t(p, n) where not above ? p), '[]'::jsonb)
           )
           order by i
         )
    into groups
    from jsonb_array_elements(arranged) with ordinality as a(g, i);
  update public.app_settings set nav_layout = jsonb_set(layout, '{groups}', groups) where id = true;
end
$menu$;

select public.migration_done(370, '0370_the_menu_grouped_by_what_its_pages_are_about', 'de970f692a9c7cd8ef6d09934b3a27d4a44609ad2a7806d554073f2d9d8d1e02');
