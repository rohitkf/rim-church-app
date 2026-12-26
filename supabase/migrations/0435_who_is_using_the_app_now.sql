-- Who is using the app now: a green sign beside their name, or a grey one.
--
-- The Owner, 26 December 2026: "add a feature to see ONLINE/OFFLINE. So basically if anyone is using the app or something it
-- shows green online status or else grey offline status. We can see this anywhere that person's name appears in the app".
--
-- Every open app already holds one private channel, `live` (0202), and lets it go a minute after it is out of sight. Being on
-- that channel is being online: Realtime keeps who is there while they are (its Presence), and nothing is written down, so
-- there is no record of when anybody used the app.
--
-- Two doors, both for `presence` only and both shut to a blocked account, as 0331 shut the rest: hearing who is there, and
-- saying that you are. Nobody can send a `broadcast` on it from the app still, so nobody can tell every screen to refetch.

do $listen$
begin
  if to_regclass('realtime.messages') is null then
    return;
  end if;
  drop policy if exists live_sees_who_is_here on realtime.messages;
  create policy live_sees_who_is_here on realtime.messages
    for select to authenticated
    using (
      realtime.topic() = 'live' and realtime.messages.extension = 'presence'
      and not public.account_is_blocked((select auth.uid()))
    );
  drop policy if exists live_says_i_am_here on realtime.messages;
  create policy live_says_i_am_here on realtime.messages
    for insert to authenticated
    with check (
      realtime.topic() = 'live' and realtime.messages.extension = 'presence'
      and not public.account_is_blocked((select auth.uid()))
    );
end $listen$;

select public.migration_done(435, '0435_who_is_using_the_app_now', '5e6fe6cca16c4fbc0e62dbae07c62a5d2c699856767cac60cad4a67c32848b12');
