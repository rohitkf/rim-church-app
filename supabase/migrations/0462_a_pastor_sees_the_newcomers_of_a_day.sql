-- A Pastor sees the newcomers of a day (0462).
--
-- The Owner, 31 December 2026: "Pastor, owner, admin - gets by day ... change/remove allowed only for owner/admin for
-- now". So newcomers.day (0461) starts at Yes for a Pastor, as it does for an Admin. The other three stay as they
-- were: a Pastor opens the By day tab and nothing else of Newcomers, changes and removes nobody, and is not sent what
-- anybody asked prayer for, which is still for whoever sees the whole list.

insert into public.permission_catalog (capability, role_key, reaches, default_reach) values
  ('newcomers.day', 'pastor', '{none,all}', 'all')
on conflict (capability, role_key) do update set reaches = excluded.reaches, default_reach = excluded.default_reach;
select public.migration_done(462, '0462_a_pastor_sees_the_newcomers_of_a_day', 'ee03f000eb8ab2948c0510d546d4ac10e8479268f20e99eecf09b248a64ba184');
