-- 0415: the weather at church, on the Dashboard.
--
-- The Owner, 26 December 2026: "is it possible to get for free the weather info ? If yes, then we
-- could get the live weather info and show it in the dashboard".
--
-- The app asks a free weather service (Open-Meteo) from the browser, and needs to say roughly where.
-- The church's spot is the Owner's and Admins' to read (0191), and stays so: this hands anybody signed
-- in the spot rounded to one decimal place, a square about ten kilometres across. That is a town and
-- not an address, and a forecast is no better for more.
--
-- Null until the church's spot is set (Settings, Clock in), and then the Dashboard has no weather.

create or replace function public.church_weather_spot()
returns jsonb
language sql
stable
security definer
set search_path = public
as $function$
  select jsonb_build_object(
    'latitude', round(p.latitude::numeric, 1),
    'longitude', round(p.longitude::numeric, 1)
  )
  from public.clock_in_place p
  where auth.uid() is not null
  limit 1
$function$;
revoke all on function public.church_weather_spot() from public, anon;
grant execute on function public.church_weather_spot() to authenticated;
comment on function public.church_weather_spot() is
  'Where the church is to about ten kilometres, for the Dashboard''s weather (0415). Never the spot itself (0191).';

notify pgrst, 'reload schema';
select public.migration_done(415, '0415_the_weather_at_church', 'c6b1bdd2159d071ede91d0c1e6294680685e9862d6301955b7dbb4881cfbd6d1');
