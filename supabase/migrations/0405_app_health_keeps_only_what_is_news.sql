/*
 * App Health: two kinds of report that were not news (the Owner, 18
 * December 2026: "I saw some app errors in the app health section").
 *
 * 1. Reads refused because the session had run out. One installed copy on
 *    a Mac, a release behind, sent 45 over three days, each time it woke:
 *    "permission denied for function team_arrivals / my_open_requests /
 *    my_clock_in_today", "for table app_notices". Its sign-in failed to
 *    renew as it woke, so its reads went without one, and the database
 *    refused them by name, as it should. Nobody was shown an error and
 *    nothing was exposed. Reported by nobody signed in, from a page only a
 *    signed-in person sees, such a refusal is now not kept.
 * 2. Firefox on iPhone writes its own script into every page
 *    (window.__firefox__) and it trips over itself there. Not kept, as a
 *    wallet's already was not on the device (0284's app side).
 *
 * report_client_error() is restated whole from 0284 with those two checks.
 */

create or replace function public.report_client_error(
  p_source text,
  p_message text,
  p_stack text default null,
  p_page text default null,
  p_build text default null,
  p_device text default null,
  p_installed boolean default null
)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid := auth.uid();
  v_source text := case when p_source in ('page', 'boundary', 'window', 'promise', 'query', 'save') then p_source else 'window' end;
  v_message text := left(btrim(coalesce(p_message, '')), 500);
  v_stack text := nullif(left(btrim(coalesce(p_stack, '')), 2000), '');
  v_page text;
  v_build text := nullif(left(btrim(coalesce(p_build, '')), 40), '');
  v_device text := nullif(left(btrim(coalesce(p_device, '')), 200), '');
  v_id uuid;
  recent integer;
begin
  if v_message = '' then
    return null;
  end if;

  -- The path, nothing after it: a reset link's token rides in the rest.
  v_page := split_part(split_part(btrim(coalesce(p_page, '')), '?', 1), '#', 1);
  v_page := regexp_replace(v_page, '^/ticket/[^/]+', '/ticket/…');
  v_page := nullif(left(v_page, 200), '');

  -- Not news (0405). A read refused by name ("permission denied for function
  -- team_arrivals") on a page only a signed-in person sees, reported by
  -- nobody signed in: the session ran out under the page, so the read went
  -- without one. The app tries to hold these back itself (isLapsedSessionRefusal),
  -- but a sign-in that fails to renew as a laptop wakes leaves it believing
  -- it is still signed in, and an installed copy a release behind sends them
  -- whatever the app learns. On a page anybody may open (a ticket, a claim's
  -- status, a guest's form, signing in) the same refusal is the app's mistake,
  -- and is kept.
  if uid is null and v_source = 'query'
     and v_message ~ '^42501: permission denied for (function|table|view) '
     and coalesce(v_page, '/') !~ '^/(login|signup|forgot-password|reset-password|privacy|register/|ticket/|claim/|guest-form/|guest-register/)' then
    return null;
  end if;
  -- A browser's own script in the page, not this app's: Firefox on iPhone
  -- (window.__firefox__), a wallet's (window.ethereum and its kind).
  if v_message ~ '__firefox__|\mwindow\.(ethereum|solana|tronWeb|web3|phantom|trustwallet)\M' then
    return null;
  end if;

  -- Again, from the same person, on the same page and build, within the hour.
  update public.client_errors e
     set times = least(e.times + 1, 9999), last_at = now()
   where e.id = (
     select c.id
       from public.client_errors c
      where c.user_id is not distinct from uid
        and c.created_at > now() - interval '1 hour'
        and c.message = v_message
        and c.build is not distinct from v_build
        and c.page is not distinct from v_page
      order by c.created_at desc
      limit 1
   )
  returning e.id into v_id;
  if v_id is not null then
    return upper(left(replace(v_id::text, '-', ''), 8));
  end if;

  if uid is not null then
    select count(*) into recent from public.client_errors c
     where c.user_id = uid and c.created_at > now() - interval '1 hour';
    if recent >= 20 then return null; end if;
  else
    select count(*) into recent from public.client_errors c
     where c.user_id is null and c.created_at > now() - interval '1 hour';
    if recent >= 30 then return null; end if;
  end if;

  select count(*) into recent from public.client_errors c where c.created_at > now() - interval '1 day';
  if recent >= 500 then return null; end if;

  select count(*) into recent from public.client_errors;
  if recent >= 5000 then return null; end if;

  insert into public.client_errors (user_id, source, message, stack, page, build, device, installed)
  values (uid, v_source, v_message, v_stack, v_page, v_build, v_device, p_installed)
  returning id into v_id;

  return upper(left(replace(v_id::text, '-', ''), 8));
end;
$$;

notify pgrst, 'reload schema';
select public.migration_done(405, '0405_app_health_keeps_only_what_is_news', '60af074bb78131859fda161e8a8fb85e7ae170095aed44ff8f0695ef4009361a');
