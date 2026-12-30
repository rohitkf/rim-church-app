-- Newcomers register on a phone handed to them, and the church keeps the list (0460).
--
-- The Owner, 30 December 2026: "a page where volunteers can use to give to new comers where they can give the
-- information etc and also the consent ... a page called NEW COMER REGISTERATION with 2 tabs ... only people given
-- access to the 2nd tab should only be able to see that tab". The church had this on a site of its own, whose
-- registration page handed the whole list to any browser that opened it. Here the form reads nothing about anybody.
--
--   newcomers.register  may open the page and start the form on their own phone.
--   newcomers.view      may read the list, search it and export it.
--   newcomers.manage    may change, remove and import, and set what the form says.
--
-- The Owner's, and an Admin's out of the box; nobody else's ("only owner and admins for now").
--
-- Two ways to the form. Somebody who may register starts it from the page, and what is sent carries their name: the
-- page hands their phone a pass for the day, because the form opens in another window and an installed app's other
-- window is not signed in. The church can also turn on a link for a QR code, so a newcomer fills it in on their own phone: the one door here with no
-- account behind it, so it is counted (40 in ten minutes, 400 in a day), takes no file, and a new link stops the old
-- one at once.
--
-- No signed-in person may ask the table anything: a count the API lets the planner guess at is made from every row
-- (0459). Whoever reads the list reads newcomers_list().

insert into public.permission_catalog (capability, role_key, reaches, default_reach) values
  ('newcomers.register', 'admin', '{none,all}', 'all'),
  ('newcomers.register', 'pastor', '{none,all}', 'none'),
  ('newcomers.register', 'overwatch', '{none,all}', 'none'),
  ('newcomers.register', 'head', '{none,all}', 'none'),
  ('newcomers.register', 'assistant', '{none,all}', 'none'),
  ('newcomers.register', 'coordinator', '{none,all}', 'none'),
  ('newcomers.register', 'member', '{none,all}', 'none'),
  ('newcomers.register', 'newcomer', '{none,all}', 'none'),
  ('newcomers.view', 'admin', '{none,all}', 'all'),
  ('newcomers.view', 'pastor', '{none,all}', 'none'),
  ('newcomers.view', 'overwatch', '{none,all}', 'none'),
  ('newcomers.view', 'head', '{none,all}', 'none'),
  ('newcomers.view', 'assistant', '{none,all}', 'none'),
  ('newcomers.view', 'coordinator', '{none,all}', 'none'),
  ('newcomers.view', 'member', '{none,all}', 'none'),
  ('newcomers.view', 'newcomer', '{none,all}', 'none'),
  ('newcomers.manage', 'admin', '{none,all}', 'all'),
  ('newcomers.manage', 'pastor', '{none,all}', 'none'),
  ('newcomers.manage', 'overwatch', '{none,all}', 'none'),
  ('newcomers.manage', 'head', '{none,all}', 'none'),
  ('newcomers.manage', 'assistant', '{none,all}', 'none'),
  ('newcomers.manage', 'coordinator', '{none,all}', 'none'),
  ('newcomers.manage', 'member', '{none,all}', 'none'),
  ('newcomers.manage', 'newcomer', '{none,all}', 'none')
on conflict (capability, role_key) do update set reaches = excluded.reaches, default_reach = excluded.default_reach;

-- 1 -- the list --------------------------------------------------------------------------------------
create table if not exists public.newcomers (
  id uuid primary key default gen_random_uuid(),
  registered_on date not null default public.church_today(),
  first_name text not null check (char_length(btrim(first_name)) between 1 and 80),
  last_name text check (char_length(last_name) <= 80),
  phone text not null check (char_length(btrim(phone)) between 1 and 30),
  email text check (char_length(email) <= 160),
  heard_from text check (char_length(heard_from) <= 60),
  referrer text check (char_length(referrer) <= 120),
  other_details text check (char_length(other_details) <= 300),
  location text check (char_length(location) <= 120),
  other_church boolean,
  -- Null is "not recorded": the people brought over from the old site, whose answer was never kept.
  photo_consent boolean,
  consent_text text check (char_length(consent_text) <= 2000),
  consent_at timestamptz,
  prayer_request text check (char_length(prayer_request) <= 2000),
  source text not null default 'form' check (source in ('form', 'link', 'hand', 'import')),
  taken_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz,
  updated_by uuid references public.profiles (id) on delete set null
);
comment on table public.newcomers is
  'People who registered as new to the church (0460). Written only through newcomer_form_submit(), newcomer_save() and newcomers_import(); read only through newcomers_list().';
comment on column public.newcomers.photo_consent is
  'Whether they ticked the photo and video consent, with the words they were shown in consent_text. Null: not recorded.';
comment on column public.newcomers.source is
  'form: on a phone handed to them by taken_by. link: through the open link, on their own. hand: typed in by taken_by. import: from a file.';
create index if not exists newcomers_registered_on_idx on public.newcomers (registered_on desc, created_at desc);
create index if not exists newcomers_same_person_idx
  on public.newcomers (lower(btrim(first_name)), right(regexp_replace(phone, '\D', '', 'g'), 10));
alter table public.newcomers enable row level security;
revoke all on public.newcomers from anon, authenticated;
-- Nobody signed in may read the table itself (above). The rule is here for the day somebody grants it.
drop policy if exists newcomers_read on public.newcomers;
create policy newcomers_read on public.newcomers for select to authenticated
  using (public.may((select auth.uid()), 'newcomers.view') or public.may((select auth.uid()), 'newcomers.manage'));

drop trigger if exists newcomers_live on public.newcomers;
create trigger newcomers_live after insert or update or delete on public.newcomers
  for each statement execute function public.live_table_changed();

-- 2 -- what the form says ----------------------------------------------------------------------------
-- One row. `link` is the open link's token while it is on.
create table if not exists public.newcomer_form (
  only_one boolean primary key default true check (only_one),
  welcome_text text not null default 'Welcome to Rehoboth' check (char_length(btrim(welcome_text)) between 1 and 80),
  consent_text text not null default 'I hereby grant Rehoboth permission to take photographs and videos of me during church events and activities. I understand that these images may be used on the church''s social media platforms, website, and promotional materials. I acknowledge that I will not receive any compensation for the use of these images. I understand that I can withdraw my consent at any time by contacting the church office in writing.'
    check (char_length(btrim(consent_text)) between 1 and 2000),
  -- "A friend" and "Other" are always offered after these, each with its own box.
  heard_from text[] not null default '{Facebook,Instagram,YouTube}'
    check (cardinality(heard_from) <= 12 and array_position(heard_from, null) is null),
  asks_prayer boolean not null default true,
  link text unique check (link ~ '^[0-9a-f]{32}$'),
  updated_at timestamptz,
  updated_by uuid references public.profiles (id) on delete set null
);
comment on table public.newcomer_form is
  'What the newcomers'' form says, and its open link while that is on (0460). Read by whoever may register or manage; written only through newcomer_form_save() and newcomer_form_link_set().';
insert into public.newcomer_form (only_one) values (true) on conflict (only_one) do nothing;
alter table public.newcomer_form enable row level security;
revoke all on public.newcomer_form from anon;
revoke insert, update, delete on public.newcomer_form from authenticated;
grant select on public.newcomer_form to authenticated;
drop policy if exists newcomer_form_read on public.newcomer_form;
create policy newcomer_form_read on public.newcomer_form for select to authenticated
  using (public.may((select auth.uid()), 'newcomers.register') or public.may((select auth.uid()), 'newcomers.manage'));

drop trigger if exists newcomer_form_live on public.newcomer_form;
create trigger newcomer_form_live after insert or update or delete on public.newcomer_form
  for each statement execute function public.live_table_changed();

create or replace function public.newcomer_form_save(p_welcome text, p_consent text, p_heard text[], p_prayer boolean)
returns void
language plpgsql
security definer
set search_path to 'public'
as $function$
declare
  v_welcome text := btrim(regexp_replace(coalesce(p_welcome, ''), '\s+', ' ', 'g'));
  v_consent text := btrim(coalesce(p_consent, ''), E' \t\r\n');
  v_heard text[];
begin
  if not coalesce(public.may(auth.uid(), 'newcomers.manage'), false) then
    raise exception 'Changing the newcomers'' form is not open to you.' using errcode = '42501';
  end if;
  if v_welcome = '' or char_length(v_welcome) > 80 then
    raise exception 'Give the welcome words, 80 characters at most.' using errcode = '22023';
  end if;
  if v_consent = '' or char_length(v_consent) > 2000 then
    raise exception 'Give the consent wording, 2,000 characters at most.' using errcode = '22023';
  end if;
  -- Each once, in the order given, and never the two the form always ends with.
  select coalesce(array_agg(c order by first), '{}') into v_heard
  from (
    select min(x.c) as c, min(x.n) as first
    from (select left(btrim(regexp_replace(t.c, '\s+', ' ', 'g')), 40) as c, t.n from unnest(coalesce(p_heard, '{}')) with ordinality as t (c, n)) x
    where x.c <> '' and lower(x.c) not in ('friend', 'a friend', 'other')
    group by lower(x.c)
  ) kept;
  if cardinality(v_heard) > 12 then
    raise exception 'Twelve choices at most.' using errcode = '22023';
  end if;
  update public.newcomer_form
  set welcome_text = v_welcome, consent_text = v_consent, heard_from = v_heard, asks_prayer = coalesce(p_prayer, true),
      updated_at = now(), updated_by = auth.uid()
  where only_one;
end;
$function$;
revoke all on function public.newcomer_form_save(text, text, text[], boolean) from public, anon;
grant execute on function public.newcomer_form_save(text, text, text[], boolean) to authenticated;

-- On: a new link, which stops any old one at once. Off: no link, and the form is for a signed-in phone only.
create or replace function public.newcomer_form_link_set(p_on boolean)
returns text
language plpgsql
security definer
set search_path to 'public'
as $function$
declare
  made text;
begin
  if not coalesce(public.may(auth.uid(), 'newcomers.manage'), false) then
    raise exception 'Changing the newcomers'' form is not open to you.' using errcode = '42501';
  end if;
  if coalesce(p_on, false) then
    made := replace(gen_random_uuid()::text, '-', '');
  end if;
  update public.newcomer_form set link = made, updated_at = now(), updated_by = auth.uid() where only_one;
  return made;
end;
$function$;
revoke all on function public.newcomer_form_link_set(boolean) from public, anon;
grant execute on function public.newcomer_form_link_set(boolean) to authenticated;

-- 3 -- the form itself -------------------------------------------------------------------------------
-- A pass for the form, for whoever may register newcomers: good for twelve hours on whatever window opens it, signed
-- in or not. The same one is handed back while it has an hour left, so a page opened twice does not make two.
create table if not exists public.newcomer_form_passes (
  token text primary key check (token ~ '^[0-9a-f]{32}$'),
  user_id uuid not null references public.profiles (id) on delete cascade,
  expires_at timestamptz not null
);
comment on table public.newcomer_form_passes is
  'Passes that open the newcomers'' form in the name of whoever started it (0460). Made by newcomer_form_pass(); read by nobody.';
create index if not exists newcomer_form_passes_user_idx on public.newcomer_form_passes (user_id);
alter table public.newcomer_form_passes enable row level security;
revoke all on public.newcomer_form_passes from anon, authenticated;

create or replace function public.newcomer_form_pass()
returns text
language plpgsql
security definer
set search_path to 'public'
as $function$
declare
  me uuid := auth.uid();
  made text;
begin
  if me is null or not (coalesce(public.may(me, 'newcomers.register'), false) or coalesce(public.may(me, 'newcomers.manage'), false)) then
    raise exception 'Registering newcomers is not open to you.' using errcode = '42501';
  end if;
  delete from public.newcomer_form_passes p where p.expires_at < now();
  select p.token into made from public.newcomer_form_passes p
  where p.user_id = me and p.expires_at > now() + interval '1 hour' order by p.expires_at desc limit 1;
  if made is null then
    made := replace(gen_random_uuid()::text, '-', '');
    insert into public.newcomer_form_passes (token, user_id, expires_at) values (made, me, now() + interval '12 hours');
  end if;
  return made;
end;
$function$;
revoke all on function public.newcomer_form_pass() from public, anon;
grant execute on function public.newcomer_form_pass() to authenticated;

-- How somebody comes to the form, and in whose name: 'person' signed in and allowed, or holding the pass of somebody
-- who still is; 'link' with the open link; no row when it is not open to them.
create or replace function public.newcomer_form_door(p_link text)
returns table (way text, taken_by uuid)
language plpgsql
stable
security definer
set search_path to 'public'
as $function$
declare
  me uuid := auth.uid();
  holder uuid;
begin
  if me is not null and (coalesce(public.may(me, 'newcomers.register'), false) or coalesce(public.may(me, 'newcomers.manage'), false)) then
    return query select 'person'::text, me;
    return;
  end if;
  if p_link is null or p_link !~ '^[0-9a-f]{32}$' then
    return;
  end if;
  select p.user_id into holder from public.newcomer_form_passes p where p.token = p_link and p.expires_at > now();
  if holder is not null and (coalesce(public.may(holder, 'newcomers.register'), false) or coalesce(public.may(holder, 'newcomers.manage'), false)) then
    return query select 'person'::text, holder;
  elsif exists (select 1 from public.newcomer_form f where f.link = p_link) then
    return query select 'link'::text, null::uuid;
  end if;
end;
$function$;
revoke all on function public.newcomer_form_door(text) from public, anon, authenticated;

-- What the page behind the form needs, and nothing about anybody. Null: the form is not open to whoever asks.
create or replace function public.newcomer_form_view(p_link text default null)
returns jsonb
language sql
stable
security definer
set search_path to 'public'
as $function$
  select case when exists (select 1 from public.newcomer_form_door(p_link)) then
    (select jsonb_build_object('way', (select d.way from public.newcomer_form_door(p_link) d), 'welcome', f.welcome_text, 'consent', f.consent_text, 'heard_from', to_jsonb(f.heard_from), 'asks_prayer', f.asks_prayer)
     from public.newcomer_form f where f.only_one)
  end
$function$;
revoke all on function public.newcomer_form_view(text) from public;
grant execute on function public.newcomer_form_view(text) to anon, authenticated;

-- One answer, trimmed, with every run of spaces made one; null when nothing is left.
create or replace function public.newcomer_word(p text, p_most integer)
returns text
language sql
immutable
set search_path to 'public'
as $function$
  select nullif(left(btrim(regexp_replace(coalesce(p, ''), '[[:space:]]+', ' ', 'g')), p_most), '')
$function$;
revoke all on function public.newcomer_word(text, integer) from public, anon, authenticated;

-- p_id is made on the phone as the form opens, so one press sent twice is one newcomer.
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
  if v_phone is null or char_length(regexp_replace(v_phone, '\D', '', 'g')) < 7 or v_phone !~ '^[0-9+() .-]+$' then
    raise exception 'Please give a phone number we can reach you on.' using errcode = '22023';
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

  insert into public.newcomers (id, first_name, last_name, phone, email, heard_from, referrer, other_details, location, other_church,
                                photo_consent, consent_text, consent_at, prayer_request, source, taken_by)
  values (
    p_id, v_first, public.newcomer_word(a ->> 'last_name', 80), v_phone, v_email, v_heard,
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

-- 4 -- reading and keeping the list ------------------------------------------------------------------
create or replace function public.newcomers_list()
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
begin
  if me is null or not (coalesce(public.may(me, 'newcomers.view'), false) or coalesce(public.may(me, 'newcomers.manage'), false)) then
    raise exception 'The newcomers list is not open to you.' using errcode = '42501';
  end if;
  return query
    select n.id, n.registered_on, n.first_name, n.last_name, n.phone, n.email, n.heard_from, n.referrer, n.other_details, n.location,
           n.other_church, n.photo_consent, n.consent_text, n.consent_at, n.prayer_request, n.source,
           nullif(btrim(concat_ws(' ', p.first_name, p.last_name)), ''), n.created_at, n.updated_at
    from public.newcomers n
    left join public.profiles p on p.id = n.taken_by
    order by n.registered_on desc, n.created_at desc, n.id
    limit 20000;
end;
$function$;
revoke all on function public.newcomers_list() from public, anon;
grant execute on function public.newcomers_list() to authenticated;

-- Somebody typed in by hand (p_id null), or one already there put right. The consent they gave is theirs: it is
-- never changed from here.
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
    insert into public.newcomers (registered_on, first_name, last_name, phone, email, heard_from, referrer, other_details, location,
                                  other_church, prayer_request, source, taken_by)
    values (v_on, v_first, public.newcomer_word(a ->> 'last_name', 80), v_phone, v_email, public.newcomer_word(a ->> 'heard_from', 60),
            public.newcomer_word(a ->> 'referrer', 120), public.newcomer_word(a ->> 'other_details', 300),
            public.newcomer_word(a ->> 'location', 120), case when a ->> 'other_church' in ('true', 'false') then (a ->> 'other_church')::boolean end,
            nullif(left(btrim(coalesce(a ->> 'prayer_request', ''), E' \t\r\n'), 2000), ''), 'hand', me)
    returning id into v_id;
    return v_id;
  end if;
  update public.newcomers
  set registered_on = v_on, first_name = v_first, last_name = public.newcomer_word(a ->> 'last_name', 80), phone = v_phone, email = v_email,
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

-- A file of them, a thousand at a time. Somebody already on the list, by first name and the end of their phone
-- number, is left as they are, and so is a second line for the same person in the file: sending a file twice adds
-- nobody. A line with no first name or no phone number is not taken. Says how many of each.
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
    insert into public.newcomers (registered_on, first_name, last_name, phone, email, heard_from, referrer, other_details, location,
                                  other_church, prayer_request, source, taken_by)
    select least(coalesce(o.registered_on, v_today), v_today), o.first_name, o.last_name, o.phone, o.email, o.heard_from, o.referrer,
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

-- 5 -- Recently deleted ------------------------------------------------------------------------------
alter table public.recycle_bin drop constraint if exists recycle_bin_kind_check;
alter table public.recycle_bin add constraint recycle_bin_kind_check
  check (kind in ('expense_claim', 'call_request', 'diary_entry', 'guest_pastor', 'guest_visit', 'newcomer'));

create or replace function public.newcomer_remove(p_id uuid)
returns void
language plpgsql
security definer
set search_path to 'public'
as $function$
declare
  me uuid := auth.uid();
  n public.newcomers%rowtype;
begin
  if not coalesce(public.may(me, 'newcomers.manage'), false) then
    raise exception 'Removing somebody from the newcomers list is not open to you.' using errcode = '42501';
  end if;
  select * into n from public.newcomers where id = p_id for update;
  if not found then
    raise exception 'They are no longer on the list.' using errcode = '22023';
  end if;
  insert into public.recycle_bin (kind, item_id, label, about, data, deleted_by, deleted_by_name)
  values ('newcomer', n.id,
          btrim(concat_ws(' ', n.first_name, n.last_name)) || ' · registered ' || to_char(n.registered_on, 'FMDD Mon YYYY'),
          '{}', to_jsonb(n), me, public.expense_person_name(me));
  delete from public.newcomers where id = n.id;
end;
$function$;
revoke all on function public.newcomer_remove(uuid) from public, anon;
grant execute on function public.newcomer_remove(uuid) to authenticated;

-- recycle_bin_may() and recycle_bin_restore() are production's as they stand (pg_get_functiondef, 30 December 2026),
-- each with the newcomer's lines added.
CREATE OR REPLACE FUNCTION public.recycle_bin_may(uid uuid, b recycle_bin)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select uid is not null
     and not public.account_is_blocked(uid)
     and (
       exists (select 1 from public.app_owner o where o.user_id = uid)
       -- The directory's: whoever keeps it now, and nobody for having once deleted from it.
       or (b.kind in ('guest_pastor', 'guest_visit') and public.may(uid, 'guests.pastors'))
       -- The newcomers list's the same way: whoever keeps it now (0460).
       or (b.kind = 'newcomer' and public.may(uid, 'newcomers.manage'))
       or (b.kind not in ('guest_pastor', 'guest_visit', 'newcomer') and (b.deleted_by = uid or uid = any (b.about)))
       or (b.kind = 'expense_claim' and public.may(uid, 'claims.decide'))
       or (b.kind = 'diary_entry' and public.may(uid, 'diary.others')
           and not exists (select 1 from public.app_owner o where o.user_id = (b.data->>'owner_id')::uuid))
     )
$function$;

CREATE OR REPLACE FUNCTION public.recycle_bin_restore(p_id uuid)
 RETURNS text
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  uid uuid := auth.uid();
  b public.recycle_bin%rowtype;
  c public.expense_claims%rowtype;
  r public.call_requests%rowtype;
  g public.guest_pastors%rowtype;
  k public.diary_bookings%rowtype;
  w public.newcomers%rowtype;
  me text;
begin
  if uid is null then
    raise exception 'Sign in first.' using errcode = '42501';
  end if;
  select * into b from public.recycle_bin where id = p_id for update;
  if not found then
    raise exception 'That is no longer in Recently deleted.' using errcode = '22023';
  end if;
  if not public.recycle_bin_may(uid, b) then
    raise exception 'That is not yours to put back.' using errcode = '42501';
  end if;
  me := public.expense_person_name(uid);

  -- A visit goes back to its pastor, who has to be there.
  if b.kind = 'guest_visit'
     and not exists (select 1 from public.guest_pastors x where x.id = (b.data->'visits'->0->>'pastor_id')::uuid) then
    raise exception 'Their pastor is not in the directory. Put the pastor back first, then the visit.' using errcode = '22023';
  end if;

  begin
    case b.kind
      when 'expense_claim' then
        -- Deleted before the church card (0413) or self sponsored (0434) was a choice, it says nothing of it: somebody's own money, then.
        c := jsonb_populate_record(null::public.expense_claims, '{"church_card": false, "self_sponsored": false}'::jsonb || (b.data->'claim'));
        insert into public.expense_claims overriding system value select (c).*;
        -- Its items before its receipts, which may name them (0403); a claim deleted before items were kept gets its one.
        insert into public.expense_claim_items select * from jsonb_populate_recordset(null::public.expense_claim_items, coalesce(b.data->'items', '[]'::jsonb));
        perform public.expense_claim_items_backfill(c.id);
        insert into public.expense_claim_files select * from jsonb_populate_recordset(null::public.expense_claim_files, b.data->'files');
        insert into public.expense_claim_events overriding system value
          select * from jsonb_populate_recordset(null::public.expense_claim_events, b.data->'events');
        insert into public.expense_claim_file_emails
          select m.* from jsonb_populate_recordset(null::public.expense_claim_file_emails, b.data->'file_emails') m
          where exists (select 1 from public.profiles p where p.id = m.user_id);
        insert into public.expense_claim_events (claim_id, kind, by_id, by_name, note)
        values (c.id, 'edited', uid, me, 'Put back after being deleted.');
        if c.raised_by is distinct from uid then
          perform public.expense_tell(c.raised_by, uid, c.id,
            'Your expense claim ' || c.number || ' (' || public.expense_money(c.amount_pence) || ') was put back by ' || me || '.');
        else
          perform public.expense_tell_reviewers('any', uid, c.id,
            me || ' put back expense claim ' || c.number || ' (' || public.expense_money(c.amount_pence) || ').');
        end if;
        -- A guest who was told it was withdrawn is told it is back.
        if c.payee_email is not null and c.announced_at is not null and c.status not in ('paid', 'closed', 'rejected') then
          insert into public.expense_claim_payee_news (claim_id, kind, email, facts)
          values (c.id, 'sent', c.payee_email, public.expense_claim_payee_facts(c));
        end if;
      when 'call_request' then
        r := jsonb_populate_record(null::public.call_requests, b.data->'request');
        insert into public.call_requests overriding system value select (r).*;
        insert into public.call_request_events overriding system value
          select * from jsonb_populate_recordset(null::public.call_request_events, b.data->'events');
        if r.status in ('waiting', 'taken') then
          if r.taken_by is not null then
            perform public.call_tell(r.taken_by, uid, r.id, r.asked_by_name || ' put back their call request: it still needs a call.');
          else
            insert into public.notifications (user_id, type, reference_id, body)
            select t, 'call_request', r.id, r.asked_by_name || ' put back their call request: it still needs a call.'
            from public.call_takers() t where t is distinct from uid;
          end if;
        end if;
      when 'diary_entry' then
        insert into public.diary_entries select * from jsonb_populate_record(null::public.diary_entries, b.data);
        -- A meeting somebody booked is booked again, and they are told: deleting it had told them it was cancelled (0437).
        select * into k from public.diary_bookings where id = (b.data->>'booking')::uuid for update;
        if k.status = 'cancelled' and k.ends_at > now() then
          if exists (select 1 from public.diary_bookings x where x.keeper_id = k.keeper_id and x.status = 'approved'
                     and tstzrange(x.starts_at, x.ends_at) && tstzrange(k.starts_at, k.ends_at)) then
            raise exception 'Somebody else has a meeting booked at that time now. Move theirs first, then put this one back.' using errcode = '22023';
          end if;
          update public.diary_bookings set status = 'approved', cancelled_by = null, entry_id = b.item_id where id = k.id;
          insert into public.notifications (user_id, type, reference_id, body)
          values (k.asked_by, 'diary_booking', k.id, k.keeper_name || ' put your meeting back: it is on after all, ' || public.diary_when(k.starts_at, k.ends_at) || '.');
        elsif k.status = 'approved' then
          update public.diary_bookings set entry_id = b.item_id where id = k.id;
        end if;
      when 'guest_pastor' then
        g := jsonb_populate_record(null::public.guest_pastors, b.data->'pastor');
        if g.guest_id is not null and not exists (select 1 from public.guests x where x.id = g.guest_id) then
          g.guest_id := null;
        end if;
        if g.created_by is not null and not exists (select 1 from public.profiles p where p.id = g.created_by) then
          g.created_by := null;
        end if;
        -- With the number they had: it is on what the church has written about them.
        insert into public.guest_pastors overriding system value select (g).*;
        perform public.guest_bin_put_back(b.data);
      when 'guest_visit' then
        perform public.guest_bin_put_back(b.data);
      when 'newcomer' then
        w := jsonb_populate_record(null::public.newcomers, b.data);
        -- Whoever registered them, or last changed them, may have left the app since.
        if w.taken_by is not null and not exists (select 1 from public.profiles p where p.id = w.taken_by) then
          w.taken_by := null;
        end if;
        if w.updated_by is not null and not exists (select 1 from public.profiles p where p.id = w.updated_by) then
          w.updated_by := null;
        end if;
        insert into public.newcomers select (w).*;
    end case;
  exception
    when unique_violation then
      raise exception 'It is already back.' using errcode = '22023';
    when foreign_key_violation then
      raise exception 'It can’t be put back: somebody or something it names is no longer in the app.' using errcode = '22023';
  end;

  delete from public.recycle_bin where id = p_id;
  return b.kind;
end;
$function$;
select public.migration_done(460, '0460_newcomers_register_and_the_church_keeps_the_list', 'ded608941268150f3cd5ae32e921a609027d08ab9fbb1c88bb7eac970e586365');
