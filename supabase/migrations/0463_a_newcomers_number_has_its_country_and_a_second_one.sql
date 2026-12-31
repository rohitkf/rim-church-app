-- A newcomer's number has its country, and they can give a second one (0463).
--
-- The Owner, 31 December 2026: "for phone numbers add support for country code as well as necessary validations as
-- well. Also add option to add secondary number". The form's phone box is the app's own (components/PhoneField): a
-- country beside the number, checked against that country's numbers as it is typed, and kept in the international
-- form ("+447700900123"). Under it, "Add another number" for a second.
--
-- Which country a number belongs to is checked on the phone, where the list of countries is. Here a number from the
-- form only has to be shaped like one: digits, with a + before them if it likes, seven to fifteen of them. Whoever
-- keeps the list, and a file brought in, may still hold a number as it was written, since the 586 people brought
-- over have theirs that way.
--
-- newcomers_list() and newcomers_on() hand back the second number as their last column. A function's columns cannot
-- be changed in place, so each is dropped and made again, in this one transaction. The app already live reads them
-- by name and takes no notice of a column it does not know.

alter table public.newcomers add column if not exists phone_2 text check (char_length(phone_2) <= 30);
comment on column public.newcomers.phone_2 is
  'A second number they gave, if any (0463). The same shapes as phone: international from the form, as written from a file or by hand.';

-- Shaped like a phone number: only what one is written with, and seven to fifteen digits.
create or replace function public.newcomer_phone_ok(p text)
returns boolean
language sql
immutable
set search_path to 'public'
as $function$
  select p ~ '^[+]?[0-9() .-]+$' and char_length(regexp_replace(p, '\D', '', 'g')) between 7 and 15
$function$;
revoke all on function public.newcomer_phone_ok(text) from public, anon, authenticated;

create or replace function public.newcomer_form_submit(p_link text, p_id uuid, p_answers jsonb)
returns void
language plpgsql
security definer
set search_path to 'public'
as $function$
declare
  me uuid;
  way text;
  f public.newcomer_form%rowtype;
  a jsonb := coalesce(p_answers, '{}'::jsonb);
  v_first text := public.newcomer_word(a ->> 'first_name', 80);
  v_phone text := public.newcomer_word(a ->> 'phone', 30);
  v_phone2 text := public.newcomer_word(a ->> 'phone_2', 30);
  v_email text := lower(public.newcomer_word(a ->> 'email', 160));
  v_heard text := public.newcomer_word(a ->> 'heard_from', 60);
  v_consent boolean := coalesce(a ->> 'photo_consent' = 'true', false);
begin
  select d.way, d.taken_by into way, me from public.newcomer_form_door(p_link) d;
  if way is null then
    raise exception 'This form is not open. Please hand the phone back to whoever gave it to you.' using errcode = '42501';
  end if;
  if p_id is null then
    raise exception 'That could not be sent. Open the form again and send it once more.' using errcode = '22023';
  end if;
  if v_first is null then
    raise exception 'Please give your first name.' using errcode = '22023';
  end if;
  if v_phone is null or not public.newcomer_phone_ok(v_phone) then
    raise exception 'Please give a phone number we can reach you on.' using errcode = '22023';
  end if;
  if v_phone2 is not null and not public.newcomer_phone_ok(v_phone2) then
    raise exception 'That second phone number does not look right. Check it, or leave it empty.' using errcode = '22023';
  end if;
  -- The same number given twice is one number.
  if regexp_replace(v_phone2, '\D', '', 'g') = regexp_replace(v_phone, '\D', '', 'g') then
    v_phone2 := null;
  end if;
  if v_email is not null and v_email !~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$' then
    raise exception 'That email address does not look right. Check it, or leave it empty.' using errcode = '22023';
  end if;
  select * into f from public.newcomer_form where only_one;
  if v_heard is not null and v_heard not in ('Friend', 'Other') and not (v_heard = any (f.heard_from)) then
    v_heard := null;
  end if;

  -- One at a time, so two quick sends cannot both get under the limits, and one press sent twice is one.
  perform pg_advisory_xact_lock(hashtextextended('newcomer-form', 0));
  if exists (select 1 from public.newcomers n where n.id = p_id) then
    return;
  end if;
  if way = 'link' then
    if (select count(*) from public.newcomers n where n.source = 'link' and n.created_at > now() - interval '10 minutes') >= 40
       or (select count(*) from public.newcomers n where n.source = 'link' and n.created_at > now() - interval '1 day') >= 400 then
      raise exception 'Many people are registering just now. Please try again in a few minutes, or ask one of the team.' using errcode = '22023';
    end if;
  elsif (select count(*) from public.newcomers n where n.taken_by = me and n.source = 'form' and n.created_at > now() - interval '1 day') >= 500 then
    raise exception 'This phone has registered 500 people today, which is the most. Ask somebody else to carry on.' using errcode = '22023';
  end if;

  insert into public.newcomers (id, first_name, last_name, phone, phone_2, email, heard_from, referrer, other_details, location, other_church,
                                photo_consent, consent_text, consent_at, prayer_request, source, taken_by)
  values (
    p_id, v_first, public.newcomer_word(a ->> 'last_name', 80), v_phone, v_phone2, v_email, v_heard,
    case when v_heard = 'Friend' then public.newcomer_word(a ->> 'referrer', 120) end,
    case when v_heard = 'Other' then public.newcomer_word(a ->> 'other_details', 300) end,
    public.newcomer_word(a ->> 'location', 120),
    case when a ->> 'other_church' in ('true', 'false') then (a ->> 'other_church')::boolean end,
    -- The answer is kept either way, with the words they were shown: a tick left empty is a no, not a blank.
    v_consent, f.consent_text, now(),
    case when f.asks_prayer then nullif(left(btrim(coalesce(a ->> 'prayer_request', ''), E' \t\r\n'), 2000), '') end,
    case when way = 'person' then 'form' else 'link' end,
    case when way = 'person' then me end
  );
end;
$function$;
revoke all on function public.newcomer_form_submit(text, uuid, jsonb) from public;
grant execute on function public.newcomer_form_submit(text, uuid, jsonb) to anon, authenticated;

create or replace function public.newcomer_save(p_id uuid, p_answers jsonb)
returns uuid
language plpgsql
security definer
set search_path to 'public'
as $function$
declare
  me uuid := auth.uid();
  a jsonb := coalesce(p_answers, '{}'::jsonb);
  v_first text := public.newcomer_word(a ->> 'first_name', 80);
  v_phone text := public.newcomer_word(a ->> 'phone', 30);
  v_phone2 text := public.newcomer_word(a ->> 'phone_2', 30);
  v_email text := lower(public.newcomer_word(a ->> 'email', 160));
  v_on date := coalesce(case when a ->> 'registered_on' ~ '^\d{4}-\d{2}-\d{2}$' then (a ->> 'registered_on')::date end, public.church_today());
  v_id uuid;
begin
  if not coalesce(public.may(me, 'newcomers.manage'), false) then
    raise exception 'Changing the newcomers list is not open to you.' using errcode = '42501';
  end if;
  if v_first is null then
    raise exception 'Give their first name.' using errcode = '22023';
  end if;
  if v_phone is null then
    raise exception 'Give their phone number.' using errcode = '22023';
  end if;
  if v_email is not null and v_email !~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$' then
    raise exception 'That email address does not look right. Check it, or leave it empty.' using errcode = '22023';
  end if;
  if v_on > public.church_today() + 1 or v_on < date '2000-01-01' then
    raise exception 'Check the day they registered.' using errcode = '22023';
  end if;
  if p_id is null then
    insert into public.newcomers (registered_on, first_name, last_name, phone, phone_2, email, heard_from, referrer, other_details, location,
                                  other_church, prayer_request, source, taken_by)
    values (v_on, v_first, public.newcomer_word(a ->> 'last_name', 80), v_phone, v_phone2, v_email, public.newcomer_word(a ->> 'heard_from', 60),
            public.newcomer_word(a ->> 'referrer', 120), public.newcomer_word(a ->> 'other_details', 300),
            public.newcomer_word(a ->> 'location', 120), case when a ->> 'other_church' in ('true', 'false') then (a ->> 'other_church')::boolean end,
            nullif(left(btrim(coalesce(a ->> 'prayer_request', ''), E' \t\r\n'), 2000), ''), 'hand', me)
    returning id into v_id;
    return v_id;
  end if;
  update public.newcomers
  set registered_on = v_on, first_name = v_first, last_name = public.newcomer_word(a ->> 'last_name', 80), phone = v_phone, phone_2 = v_phone2, email = v_email,
      heard_from = public.newcomer_word(a ->> 'heard_from', 60), referrer = public.newcomer_word(a ->> 'referrer', 120),
      other_details = public.newcomer_word(a ->> 'other_details', 300), location = public.newcomer_word(a ->> 'location', 120),
      other_church = case when a ->> 'other_church' in ('true', 'false') then (a ->> 'other_church')::boolean end,
      prayer_request = nullif(left(btrim(coalesce(a ->> 'prayer_request', ''), E' \t\r\n'), 2000), ''),
      updated_at = now(), updated_by = me
  where id = p_id;
  if not found then
    raise exception 'They are no longer on the list.' using errcode = '22023';
  end if;
  return p_id;
end;
$function$;
revoke all on function public.newcomer_save(uuid, jsonb) from public, anon;
grant execute on function public.newcomer_save(uuid, jsonb) to authenticated;

create or replace function public.newcomers_import(p_rows jsonb)
returns jsonb
language plpgsql
security definer
set search_path to 'public'
as $function$
declare
  me uuid := auth.uid();
  v_today date := public.church_today();
  v_added integer := 0;
  v_total integer;
  v_bad integer;
begin
  if not coalesce(public.may(me, 'newcomers.manage'), false) then
    raise exception 'Importing newcomers is not open to you.' using errcode = '42501';
  end if;
  if p_rows is null or jsonb_typeof(p_rows) <> 'array' then
    raise exception 'That file could not be read.' using errcode = '22023';
  end if;
  v_total := jsonb_array_length(p_rows);
  if v_total > 1000 then
    raise exception 'A thousand people at a time, at most.' using errcode = '22023';
  end if;
  perform pg_advisory_xact_lock(hashtextextended('newcomer-form', 0));

  with given as (
    select t.n,
           public.newcomer_word(t.r ->> 'first_name', 80) as first_name,
           public.newcomer_word(t.r ->> 'last_name', 80) as last_name,
           public.newcomer_word(t.r ->> 'phone', 30) as phone,
           public.newcomer_word(t.r ->> 'phone_2', 30) as phone_2,
           lower(public.newcomer_word(t.r ->> 'email', 160)) as email,
           public.newcomer_word(t.r ->> 'heard_from', 60) as heard_from,
           public.newcomer_word(t.r ->> 'referrer', 120) as referrer,
           public.newcomer_word(t.r ->> 'other_details', 300) as other_details,
           public.newcomer_word(t.r ->> 'location', 120) as location,
           case when t.r ->> 'other_church' in ('true', 'false') then (t.r ->> 'other_church')::boolean end as other_church,
           nullif(left(btrim(coalesce(t.r ->> 'prayer_request', ''), E' \t\r\n'), 2000), '') as prayer_request,
           case when t.r ->> 'registered_on' ~ '^\d{4}-\d{2}-\d{2}$' then (t.r ->> 'registered_on')::date end as registered_on
    from jsonb_array_elements(p_rows) with ordinality as t (r, n)
  ),
  good as (
    select g.*, lower(g.first_name) as k_name, right(regexp_replace(g.phone, '\D', '', 'g'), 10) as k_phone
    from given g
    where g.first_name is not null and g.phone is not null
  ),
  once as (
    select distinct on (k_name, k_phone) * from good order by k_name, k_phone, registered_on nulls last, n
  ),
  put as (
    insert into public.newcomers (registered_on, first_name, last_name, phone, phone_2, email, heard_from, referrer, other_details, location,
                                  other_church, prayer_request, source, taken_by)
    select least(coalesce(o.registered_on, v_today), v_today), o.first_name, o.last_name, o.phone, o.phone_2, o.email, o.heard_from, o.referrer,
           o.other_details, o.location, o.other_church, o.prayer_request, 'import', me
    from once o
    where not exists (
      select 1 from public.newcomers n
      where lower(btrim(n.first_name)) = o.k_name and right(regexp_replace(n.phone, '\D', '', 'g'), 10) = o.k_phone)
    order by o.n
    returning 1
  )
  select (select count(*) from put), (select count(*) from given g where g.first_name is null or g.phone is null)
  into v_added, v_bad;

  return jsonb_build_object('added', v_added, 'already', v_total - v_bad - v_added, 'unreadable', v_bad);
end;
$function$;
revoke all on function public.newcomers_import(jsonb) from public, anon;
grant execute on function public.newcomers_import(jsonb) to authenticated;

drop function if exists public.newcomers_list();
create or replace function public.newcomers_list()
returns table (id uuid, registered_on date, first_name text, last_name text, phone text, email text, heard_from text, referrer text,
               other_details text, location text, other_church boolean, photo_consent boolean, consent_text text, consent_at timestamptz,
               prayer_request text, source text, taken_by_name text, created_at timestamptz, updated_at timestamptz, phone_2 text)
language plpgsql
stable
security definer
set search_path to 'public'
as $function$
#variable_conflict use_column
declare
  me uuid := auth.uid();
begin
  if me is null or not (coalesce(public.may(me, 'newcomers.view'), false) or coalesce(public.may(me, 'newcomers.manage'), false)) then
    raise exception 'The newcomers list is not open to you.' using errcode = '42501';
  end if;
  return query
    select n.id, n.registered_on, n.first_name, n.last_name, n.phone, n.email, n.heard_from, n.referrer, n.other_details, n.location,
           n.other_church, n.photo_consent, n.consent_text, n.consent_at, n.prayer_request, n.source,
           nullif(btrim(concat_ws(' ', p.first_name, p.last_name)), ''), n.created_at, n.updated_at, n.phone_2
    from public.newcomers n
    left join public.profiles p on p.id = n.taken_by
    order by n.registered_on desc, n.created_at desc, n.id
    limit 20000;
end;
$function$;
revoke all on function public.newcomers_list() from public, anon;
grant execute on function public.newcomers_list() to authenticated;

drop function if exists public.newcomers_on(date);
create or replace function public.newcomers_on(p_day date)
returns table (id uuid, registered_on date, first_name text, last_name text, phone text, email text, heard_from text, referrer text,
               other_details text, location text, other_church boolean, photo_consent boolean, consent_text text, consent_at timestamptz,
               prayer_request text, source text, taken_by_name text, created_at timestamptz, updated_at timestamptz, phone_2 text)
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
           nullif(btrim(concat_ws(' ', p.first_name, p.last_name)), ''), n.created_at, n.updated_at, n.phone_2
    from public.newcomers n
    left join public.profiles p on p.id = n.taken_by
    where n.registered_on = p_day
    order by n.created_at desc, n.id
    limit 5000;
end;
$function$;
revoke all on function public.newcomers_on(date) from public, anon;
grant execute on function public.newcomers_on(date) to authenticated;
select public.migration_done(463, '0463_a_newcomers_number_has_its_country_and_a_second_one', '29bbc6b124887e1b5ac2243a4e135cacf6cfeb290da5595505577f9519f93e55');
