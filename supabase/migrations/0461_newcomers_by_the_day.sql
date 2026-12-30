-- The newcomers of one day, for whoever is given that and no more (0461).
--
-- The Owner, 30 December 2026: "another tab where people given access can see the list of the new comers registered
-- that day (can move the dates as well to see the filtered list of newcomers got that date)".
--
--   newcomers.day  may open the By day tab: who registered on one day, and which days anybody did.
--
-- The Owner's, and an Admin's out of the box, as the three before it (0460). Whoever may see or keep the whole list
-- has this tab too. It is one day at a time, with nothing to search, export or change, and it leaves out what
-- somebody asked prayer for: the form tells them only the people who look after newcomers read that, and the Owner
-- kept it to whoever sees the list.

insert into public.permission_catalog (capability, role_key, reaches, default_reach) values
  ('newcomers.day', 'admin', '{none,all}', 'all'),
  ('newcomers.day', 'pastor', '{none,all}', 'none'),
  ('newcomers.day', 'overwatch', '{none,all}', 'none'),
  ('newcomers.day', 'head', '{none,all}', 'none'),
  ('newcomers.day', 'assistant', '{none,all}', 'none'),
  ('newcomers.day', 'coordinator', '{none,all}', 'none'),
  ('newcomers.day', 'member', '{none,all}', 'none'),
  ('newcomers.day', 'newcomer', '{none,all}', 'none')
on conflict (capability, role_key) do update set reaches = excluded.reaches, default_reach = excluded.default_reach;

-- Whether somebody may look at a day: by this right, or by either that reads the whole list.
create or replace function public.newcomers_day_open(uid uuid)
returns boolean
language sql
stable
security definer
set search_path to 'public'
as $function$
  select uid is not null
     and (coalesce(public.may(uid, 'newcomers.day'), false)
          or coalesce(public.may(uid, 'newcomers.view'), false)
          or coalesce(public.may(uid, 'newcomers.manage'), false))
$function$;
revoke all on function public.newcomers_day_open(uuid) from public, anon, authenticated;

-- Everybody who registered on one day, the latest first. The same answers as newcomers_list(), with the prayer
-- request left empty for whoever holds only this tab.
create or replace function public.newcomers_on(p_day date)
returns table (id uuid, registered_on date, first_name text, last_name text, phone text, email text, heard_from text, referrer text,
               other_details text, location text, other_church boolean, photo_consent boolean, consent_text text, consent_at timestamptz,
               prayer_request text, source text, taken_by_name text, created_at timestamptz, updated_at timestamptz)
language plpgsql
stable
security definer
set search_path to 'public'
as $function$
#variable_conflict use_column
declare
  me uuid := auth.uid();
  v_all boolean;
begin
  if not public.newcomers_day_open(me) then
    raise exception 'The newcomers of a day are not open to you.' using errcode = '42501';
  end if;
  if p_day is null then
    raise exception 'Choose a day.' using errcode = '22023';
  end if;
  v_all := coalesce(public.may(me, 'newcomers.view'), false) or coalesce(public.may(me, 'newcomers.manage'), false);
  return query
    select n.id, n.registered_on, n.first_name, n.last_name, n.phone, n.email, n.heard_from, n.referrer, n.other_details, n.location,
           n.other_church, n.photo_consent, n.consent_text, n.consent_at,
           case when v_all then n.prayer_request end, n.source,
           nullif(btrim(concat_ws(' ', p.first_name, p.last_name)), ''), n.created_at, n.updated_at
    from public.newcomers n
    left join public.profiles p on p.id = n.taken_by
    where n.registered_on = p_day
    order by n.created_at desc, n.id
    limit 5000;
end;
$function$;
revoke all on function public.newcomers_on(date) from public, anon;
grant execute on function public.newcomers_on(date) to authenticated;

-- The days anybody registered on, the latest first, with how many: what the tab steps between.
create or replace function public.newcomers_days()
returns table (day date, people integer)
language plpgsql
stable
security definer
set search_path to 'public'
as $function$
begin
  if not public.newcomers_day_open(auth.uid()) then
    raise exception 'The newcomers of a day are not open to you.' using errcode = '42501';
  end if;
  return query
    select n.registered_on, count(*)::integer
    from public.newcomers n
    group by n.registered_on
    order by n.registered_on desc
    limit 5000;
end;
$function$;
revoke all on function public.newcomers_days() from public, anon;
grant execute on function public.newcomers_days() to authenticated;
select public.migration_done(461, '0461_newcomers_by_the_day', '9e2064053b1fb3fd5620d6bd959ec4e306579faa48347f6b1518a9432fab9300');
