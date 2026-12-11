-- 0398: the church's logo on every page opened from a link.
--
-- The Owner, 11 December 2026, having turned on the open registration link for guest pastors and
-- opened it: "I want the logo in there as well".
--
-- A page opened from a link (PublicShell) draws the church's logo when it is handed the logo's path.
-- Only the event pages were: their public functions carry `logo_path` with the rest of the event
-- (0244). The guest pastor's form, the open registration page, a guest's expense claim, and every
-- "this link is not right" page were handed nothing, and showed the church's name alone.
--
-- church_logo_path() is that one fact for whoever asks, signed in or not, so the frame can ask for
-- it itself and no page has to remember to pass it. It gives away nothing new: the event pages have
-- handed the same path to anybody since 0244, and the branding bucket has been readable by anybody
-- since then too (branding_public_select), because a logo is the most public thing a church has.
-- It is the path only; the app signs it for an hour as it does everywhere else.

create or replace function public.church_logo_path()
returns text
language sql
stable
security definer
set search_path = public
as $function$
  select s.logo_url from public.app_settings s limit 1
$function$;
revoke all on function public.church_logo_path() from public;
grant execute on function public.church_logo_path() to anon, authenticated;
comment on function public.church_logo_path() is
  'The path of the church''s logo in the branding bucket, or null (0398). For anybody: a page opened from a link draws it.';

select public.migration_done(398, '0398_the_churchs_logo_on_every_page_opened_from_a_link', '351979191edb54bb7fe765fa7e48cd8d203d43d50170562198c2eeb8882c1728');
