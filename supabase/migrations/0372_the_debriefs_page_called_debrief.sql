/*
 * 0372 -- the debriefs page, called "Debrief" in the church's menu
 *
 * The Owner, 4 December 2026, of the entry that had been named "After the
 * Service": "instead of after the service, you can still name it as
 * Debrief". The picture of the menu the Owner had drawn that morning says
 * the same word, written over the struck-out name.
 *
 * The entry has been under its own name since that picture, and the app's
 * own name for the page is "Debriefs". The Owner says "Debrief", twice. So
 * the church's saved menu names the page "Debrief", the way it already
 * names the issues page "Service Related Issues": a name in `labels`, which
 * the menu and the page's own title both wear, and which the Owner can
 * retype in Settings, Menu.
 *
 * A name the church has already given the page is left alone, and so is a
 * church with no saved menu. Run twice, the second run finds the name there
 * and does nothing.
 */

update public.app_settings
   set nav_layout = jsonb_set(
         nav_layout,
         '{labels}',
         coalesce(nav_layout -> 'labels', '{}'::jsonb) || jsonb_build_object('/debriefs', 'Debrief')
       )
 where id = true
   and jsonb_typeof(nav_layout) = 'object'
   and not coalesce(nav_layout -> 'labels', '{}'::jsonb) ? '/debriefs';
select public.migration_done(372, '0372_the_debriefs_page_called_debrief', 'a340576fb8138ef7f8a0382c300eb22225984078ed8125f33e19757f7261c8a4');
