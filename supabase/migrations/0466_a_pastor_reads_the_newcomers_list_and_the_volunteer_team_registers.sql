-- A Pastor reads the newcomers list, and the Volunteer team starts the form (0466).
--
-- The Owner, 31 December 2026, two things about who opens Newcomers:
--
--   "Pastors should be able to see the by day and the list tabs by default. Not the register tab"
--   "Can you give volunteers team access to the new comers registration page as well? (Just the registration page.
--    Not the by day or the lists page)."
--
-- A Pastor. newcomers.day has been a Pastor's since 0462; newcomers.view starts at Yes for a Pastor too. So a Pastor
-- opens By day and the Full list, searches and exports it, and reads a prayer request, which is for whoever sees the
-- whole list. Starting the form (newcomers.register) and keeping the list (newcomers.manage) stay No: a Pastor
-- changes and removes nobody.
--
-- The Volunteer team. Not a rule of the grid but one thing more for one team (permission_grants, 0208): everybody on
-- the team called Volunteer, its Heads and Assisting Heads with them, holds newcomers.register, and none of the other
-- three. They open the Register tab and start the form on their phone; By day and the Full list are not theirs.
-- Whoever joins the team has it from then, and whoever leaves loses it, with no list of names to keep. The Owner
-- takes it away, or gives it to another team, in the access card at the foot of Register newcomers.
--
-- The team is found by its name, since a team's id is its own in each database: where there is no team of that name,
-- as in a fresh copy, nothing is given. Run again while the grant is there it changes nothing, so one the Owner has
-- since narrowed to the team's leads stays narrowed.

insert into public.permission_catalog (capability, role_key, reaches, default_reach) values
  ('newcomers.view', 'pastor', '{none,all}', 'all')
on conflict (capability, role_key) do update set reaches = excluded.reaches, default_reach = excluded.default_reach;

insert into public.permission_grants (capability, department_id, reach, leads_only)
select 'newcomers.register', d.id, 'all', false
from public.departments d
where lower(btrim(d.name)) = 'volunteer'
  and public.permission_grant_is_valid('newcomers.register', 'all')
on conflict (capability, department_id) where department_id is not null do nothing;
select public.migration_done(466, '0466_a_pastor_reads_the_newcomers_list_and_the_volunteer_team_registers', 'f361f59afd96694e8c433df0d72641935e54992ea74401cba891b6d819fd4331');
