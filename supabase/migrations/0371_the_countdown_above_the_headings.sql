/*
 * 0371 -- the Countdown, back above the headings
 *
 * The Owner, 4 December 2026: "Who asked you to move the countdown page. I
 * want it still outside".
 *
 * Nobody had. The church kept the Countdown above the menu's headings,
 * beside the Dashboard. It went under "Services" when the menu was given
 * headings, and on 3 December it went behind an entry called "During the
 * Service" (0363): the Owner had asked for the service issues to go under
 * that name, and they were made a tab beside the Countdown, which took the
 * Countdown's own name off the menu. Neither was asked for.
 *
 * So in the church's saved menu the Countdown is lifted out from under
 * whatever heading holds it and put above them all, after the Calendar
 * where there is one. The app's own menu says the same (lib/navItems), and
 * there the issues are "During the Service" on their own, as the debriefs
 * are "After the Service".
 *
 * A menu that already has the Countdown above its headings is left as it
 * is, and so is one with no saved arrangement. Run twice, the second run
 * finds it there and does nothing.
 */

do $menu$
declare
  layout jsonb;
  above jsonb;
  groups jsonb;
  at_ integer;
begin
  select nav_layout into layout from public.app_settings where id = true;
  if layout is null or jsonb_typeof(layout -> 'groups') <> 'array' then
    return;
  end if;
  above := case when jsonb_typeof(layout -> 'top') = 'array' then layout -> 'top' else '[]'::jsonb end;
  if above ? '/countdown' then
    return;
  end if;

  -- Out from under every heading.
  select coalesce(jsonb_agg(
           jsonb_build_object(
             'name', g ->> 'name',
             'items', coalesce((select jsonb_agg(p order by n) from jsonb_array_elements_text(g -> 'items') with ordinality as t(p, n) where p <> '/countdown'), '[]'::jsonb)
           )
           order by i
         ), '[]'::jsonb)
    into groups
    from jsonb_array_elements(layout -> 'groups') with ordinality as a(g, i);

  -- And above them all: straight after the Calendar, or last of what is there.
  select n into at_ from jsonb_array_elements_text(above) with ordinality as t(p, n) where p = '/events';
  select coalesce(jsonb_agg(p order by k), '[]'::jsonb)
    into above
    from (
      select p, n::numeric as k from jsonb_array_elements_text(above) with ordinality as t(p, n)
      union all
      select '/countdown', coalesce(at_, jsonb_array_length(above)) + 0.5
    ) s;

  update public.app_settings
     set nav_layout = jsonb_set(jsonb_set(layout, '{groups}', groups), '{top}', above)
   where id = true;
end
$menu$;

select public.migration_done(371, '0371_the_countdown_above_the_headings', '0b16882ac5dbe97902b78cdfde7570f3c96cc5f7894032d704753aab6e9200ec');
