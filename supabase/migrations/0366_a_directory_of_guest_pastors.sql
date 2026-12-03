/*
 * A directory of guest pastors (the Owner, 2–3 December 2026, for the Pastor:
 * "a page where we could have the directory of all guest pastors in our
 * church, with the informations … that we get from them in detail every time
 * they come … the track record of every pastor that comes (can have option to
 * add a profile pic) … Pastor abc - jan 26 2026 (with all info at that time in
 * a card, collapsed by default) … they can register and fill in the details
 * (no access to app, like in registration)").
 *
 *   - One right, `guests.pastors`, "Keep the guest pastors directory": a
 *     Pastor and an Admin out of the box, and the Owner; anybody else as the
 *     church gives it.
 *   - A guest pastor: title, name, how to reach them, their home church and
 *     where it is, a photo, and the church's own notes. Linked to the guest
 *     list (0343's "owed to a guest") where there is one of that name, so the
 *     expense claims raised for them show on their visits.
 *   - A visit: the days they are with us and what for, and a link of its own
 *     (thirty-two hex characters, as a claim's status link is). The link opens
 *     the church's "Guest Pastors' To Do Form" with no account: how to reach
 *     them, their home church, when they would like to meet, arrival and
 *     departure, how they travel and what help they need with it, where they
 *     stay, anything they need for access, what they eat, anything else, and
 *     their confirmation. A returning pastor finds last time's answers already
 *     in it. They can change it until the visit is over; after that the link
 *     says nothing. What they sent is kept on the visit as it was sent: the
 *     record of that visit, not of the pastor now.
 *   - On a visit, the church's own: private notes, the services they spoke at
 *     (kept by date and name, so the record outlives the service's own row),
 *     money given that did not go through a claim, and files.
 *   - The same pastor twice: adding somebody whose email or phone is already
 *     in the directory opens the one that is there; a name alone asks. A form
 *     that comes back with another pastor's email or phone marks the visit for
 *     whoever keeps the directory to merge the two, or say they are different.
 *   - Emails to the pastor (the link, a reminder, "we have your details") are
 *     rows push-notify sends, as a guest's claim emails are (0358). Whoever
 *     keeps the directory presses the button; the app sends nothing on its own
 *     but the thank-you.
 *
 * Read by whoever holds the right; written only through the functions. Nothing
 * here is an account's own data: it is the church's record of its guests.
 */

-- 1 -- the right ---------------------------------------------------------------------------
insert into public.permission_catalog (capability, role_key, reaches, default_reach) values
  ('guests.pastors', 'admin', '{none,all}', 'all'),
  ('guests.pastors', 'head', '{none,all}', 'none'),
  ('guests.pastors', 'assistant', '{none,all}', 'none'),
  ('guests.pastors', 'coordinator', '{none,all}', 'none'),
  ('guests.pastors', 'member', '{none,all}', 'none'),
  ('guests.pastors', 'newcomer', '{none,all}', 'none'),
  ('guests.pastors', 'pastor', '{none,all}', 'all'),
  ('guests.pastors', 'overwatch', '{none,all}', 'none')
on conflict (capability, role_key) do update
  set reaches = excluded.reaches, default_reach = excluded.default_reach;

-- 2 -- the tables --------------------------------------------------------------------------
-- A phone number as far as two spellings of it agree: its last nine digits.
create or replace function public.guest_phone_key(p text)
returns text
language sql
immutable
set search_path = public
as $function$
  select nullif(right(regexp_replace(coalesce(p, ''), '\D', '', 'g'), 9), '')
$function$;

create table if not exists public.guest_pastors (
  id uuid primary key default gen_random_uuid(),
  number integer generated always as identity unique,
  title text check (title is null or char_length(btrim(title)) between 1 and 30),
  name text not null check (char_length(btrim(name)) between 2 and 120),
  email text check (email is null or (char_length(email) <= 254 and email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$')),
  phone text check (phone is null or char_length(btrim(phone)) between 5 and 30),
  home_church text check (home_church is null or char_length(home_church) <= 160),
  place text check (place is null or char_length(place) <= 160),
  -- A path in the `guest-pastors` bucket.
  photo_path text,
  notes text check (notes is null or char_length(notes) <= 4000),
  -- The guest list's entry for them (0343), where claims for them are raised.
  guest_id uuid references public.guests(id) on delete set null,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
comment on table public.guest_pastors is
  'A pastor who has visited or is to visit the church (0365). Read by whoever holds guests.pastors; written only through the guest_pastor_* functions.';
create index if not exists guest_pastors_email on public.guest_pastors (lower(email));
create index if not exists guest_pastors_phone on public.guest_pastors (public.guest_phone_key(phone));
create index if not exists guest_pastors_guest on public.guest_pastors (guest_id);

create table if not exists public.guest_pastor_visits (
  id uuid primary key default gen_random_uuid(),
  pastor_id uuid not null references public.guest_pastors(id) on delete cascade,
  occasion text check (occasion is null or char_length(btrim(occasion)) between 1 and 120),
  from_date date not null,
  to_date date not null,
  token text not null unique default replace(gen_random_uuid()::text, '-', ''),
  -- The form as they sent it: the record of this visit.
  answers jsonb,
  submitted_at timestamptz,
  answered_at timestamptz,
  answer_count integer not null default 0,
  -- The church's own notes on the visit. The pastor never sees them.
  notes text check (notes is null or char_length(notes) <= 4000),
  -- Their form came back with another pastor's email or phone.
  maybe_same_as uuid references public.guest_pastors(id) on delete set null,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (to_date >= from_date),
  check (to_date - from_date <= 120)
);
comment on table public.guest_pastor_visits is
  'One visit of a guest pastor (0365): its days, its form link, what they sent and the church''s notes.';
create index if not exists guest_pastor_visits_pastor on public.guest_pastor_visits (pastor_id, from_date desc);

create table if not exists public.guest_pastor_talks (
  id uuid primary key default gen_random_uuid(),
  visit_id uuid not null references public.guest_pastor_visits(id) on delete cascade,
  -- Services are cleared after a while; the day and the name are kept here.
  service_id uuid references public.services(id) on delete set null,
  on_date date not null,
  service_name text not null check (char_length(btrim(service_name)) between 1 and 120),
  topic text check (topic is null or char_length(topic) <= 300),
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);
create index if not exists guest_pastor_talks_visit on public.guest_pastor_talks (visit_id);
create index if not exists guest_pastor_talks_service on public.guest_pastor_talks (service_id);

create table if not exists public.guest_pastor_money (
  id uuid primary key default gen_random_uuid(),
  visit_id uuid not null references public.guest_pastor_visits(id) on delete cascade,
  kind text not null check (kind in ('honorarium', 'travel', 'accommodation', 'meals', 'gift', 'other')),
  amount_pence integer not null check (amount_pence > 0 and amount_pence <= 10000000),
  note text check (note is null or char_length(note) <= 300),
  paid_on date,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);
create index if not exists guest_pastor_money_visit on public.guest_pastor_money (visit_id);

create table if not exists public.guest_pastor_files (
  id uuid primary key default gen_random_uuid(),
  pastor_id uuid not null references public.guest_pastors(id) on delete cascade,
  visit_id uuid references public.guest_pastor_visits(id) on delete cascade,
  path text not null unique,
  file_name text not null check (char_length(btrim(file_name)) between 1 and 120),
  mime text not null,
  bytes integer not null default 0,
  added_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);
create index if not exists guest_pastor_files_pastor on public.guest_pastor_files (pastor_id);
create index if not exists guest_pastor_files_visit on public.guest_pastor_files (visit_id);

-- One row an email to send, as expense_claim_payee_news is (0358).
create table if not exists public.guest_pastor_mail (
  id uuid primary key default gen_random_uuid(),
  visit_id uuid references public.guest_pastor_visits(id) on delete set null,
  kind text not null check (kind in ('invite', 'reminder', 'received')),
  email text not null,
  facts jsonb not null,
  created_at timestamptz not null default now(),
  sent_at timestamptz,
  failed text
);
create index if not exists guest_pastor_mail_visit on public.guest_pastor_mail (visit_id, created_at desc);

do $rls$
declare
  t text;
begin
  foreach t in array array['guest_pastors', 'guest_pastor_visits', 'guest_pastor_talks', 'guest_pastor_money', 'guest_pastor_files', 'guest_pastor_mail'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon', t);
    execute format('revoke insert, update, delete on public.%I from authenticated', t);
    execute format('grant select on public.%I to authenticated', t);
    execute format('drop policy if exists %I on public.%I', t || '_read', t);
    execute format(
      'create policy %I on public.%I for select to authenticated using (public.may(auth.uid(), ''guests.pastors''))',
      t || '_read', t
    );
  end loop;
end
$rls$;

-- Each says when it has changed, so open screens refetch (written out, one a table: lib/liveTriggers.test reads them).
drop trigger if exists guest_pastors_live on public.guest_pastors;
create trigger guest_pastors_live after insert or update or delete on public.guest_pastors
  for each statement execute function public.live_table_changed();
drop trigger if exists guest_pastor_visits_live on public.guest_pastor_visits;
create trigger guest_pastor_visits_live after insert or update or delete on public.guest_pastor_visits
  for each statement execute function public.live_table_changed();
drop trigger if exists guest_pastor_talks_live on public.guest_pastor_talks;
create trigger guest_pastor_talks_live after insert or update or delete on public.guest_pastor_talks
  for each statement execute function public.live_table_changed();
drop trigger if exists guest_pastor_money_live on public.guest_pastor_money;
create trigger guest_pastor_money_live after insert or update or delete on public.guest_pastor_money
  for each statement execute function public.live_table_changed();
drop trigger if exists guest_pastor_files_live on public.guest_pastor_files;
create trigger guest_pastor_files_live after insert or update or delete on public.guest_pastor_files
  for each statement execute function public.live_table_changed();
drop trigger if exists guest_pastor_mail_live on public.guest_pastor_mail;
create trigger guest_pastor_mail_live after insert or update or delete on public.guest_pastor_mail
  for each statement execute function public.live_table_changed();

-- 3 -- small helpers -----------------------------------------------------------------------
create or replace function public.guest_keeper()
returns void
language plpgsql
stable
security definer
set search_path = public
as $function$
begin
  if auth.uid() is null or not public.may(auth.uid(), 'guests.pastors') then
    raise exception 'Only whoever keeps the guest pastors directory can do that.' using errcode = '42501';
  end if;
end;
$function$;
revoke all on function public.guest_keeper() from public, anon, authenticated;

create or replace function public.guest_today()
returns date
language sql
stable
set search_path = public
as $function$
  select (now() at time zone public.church_timezone())::date
$function$;

-- Who in the directory this might be: the same email, the same phone, or the same name.
create or replace function public.guest_pastor_alike(p_name text, p_email text, p_phone text, p_not uuid)
returns table (id uuid, how text)
language sql
stable
security definer
set search_path = public
as $function$
  select g.id,
         case
           when nullif(btrim(coalesce(p_email, '')), '') is not null and lower(g.email) = lower(btrim(p_email)) then 'email'
           when public.guest_phone_key(p_phone) is not null and char_length(public.guest_phone_key(p_phone)) >= 7
                and public.guest_phone_key(g.phone) = public.guest_phone_key(p_phone) then 'phone'
           else 'name'
         end
    from public.guest_pastors g
   where g.id is distinct from p_not
     and (
       (nullif(btrim(coalesce(p_email, '')), '') is not null and lower(g.email) = lower(btrim(p_email)))
       or (public.guest_phone_key(p_phone) is not null and char_length(public.guest_phone_key(p_phone)) >= 7
           and public.guest_phone_key(g.phone) = public.guest_phone_key(p_phone))
       or (nullif(btrim(coalesce(p_name, '')), '') is not null
           and lower(regexp_replace(btrim(g.name), '\s+', ' ', 'g')) = lower(regexp_replace(btrim(p_name), '\s+', ' ', 'g')))
     )
   order by 2, g.created_at
$function$;
revoke all on function public.guest_pastor_alike(text, text, text, uuid) from public, anon, authenticated;

create or replace function public.guest_person_name(uid uuid)
returns text
language sql
stable
security definer
set search_path = public
as $function$
  select coalesce(nullif(btrim(coalesce(p.first_name, '') || ' ' || coalesce(p.last_name, '')), ''), 'Somebody')
    from public.profiles p where p.id = uid
$function$;
revoke all on function public.guest_person_name(uuid) from public, anon, authenticated;

-- 4 -- the pastor --------------------------------------------------------------------------
/*
 * Add or change a pastor. Adding one whose email or phone is already in the
 * directory hands back the one that is there ({"id", "found": "email"}); a
 * name alone asks ({"ask": [ids]}) unless p_anyway says they are different.
 */
create or replace function public.guest_pastor_save(
  p_id uuid, p_title text, p_name text, p_email text, p_phone text, p_home_church text, p_place text, p_notes text,
  p_anyway boolean default false
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $function$
declare
  saved uuid;
  sure record;
  asks uuid[];
  list_entry uuid;
  email_ text := nullif(lower(btrim(coalesce(p_email, ''))), '');
  phone_ text := nullif(btrim(coalesce(p_phone, '')), '');
begin
  perform public.guest_keeper();
  if char_length(btrim(coalesce(p_name, ''))) < 2 then
    raise exception 'A guest pastor needs a name.';
  end if;
  if email_ is not null and email_ !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then
    raise exception 'That is not an email address.';
  end if;

  if p_id is null then
    select a.id, a.how into sure from public.guest_pastor_alike(p_name, email_, phone_, null) a where a.how in ('email', 'phone') limit 1;
    if sure.id is not null then
      return jsonb_build_object('id', sure.id, 'found', sure.how);
    end if;
    if not coalesce(p_anyway, false) then
      select array_agg(a.id) into asks from public.guest_pastor_alike(p_name, email_, phone_, null) a;
      if coalesce(cardinality(asks), 0) > 0 then
        return jsonb_build_object('ask', to_jsonb(asks));
      end if;
    end if;
    -- The guest list's entry of the same name, when there is exactly one and no other pastor has it.
    select min(g.id::text)::uuid into list_entry
      from public.guests g
     where lower(btrim(g.name)) in (lower(btrim(p_name)), lower(btrim(coalesce(p_title, '') || ' ' || p_name)))
       and not exists (select 1 from public.guest_pastors x where x.guest_id = g.id)
    having count(*) = 1;
    insert into public.guest_pastors (title, name, email, phone, home_church, place, notes, guest_id, created_by)
    values (
      nullif(btrim(coalesce(p_title, '')), ''), btrim(p_name), email_, phone_,
      nullif(btrim(coalesce(p_home_church, '')), ''), nullif(btrim(coalesce(p_place, '')), ''),
      nullif(btrim(coalesce(p_notes, '')), ''), list_entry, auth.uid()
    )
    returning id into saved;
    return jsonb_build_object('id', saved, 'made', true);
  end if;

  update public.guest_pastors set
    title = nullif(btrim(coalesce(p_title, '')), ''),
    name = btrim(p_name),
    email = email_,
    phone = phone_,
    home_church = nullif(btrim(coalesce(p_home_church, '')), ''),
    place = nullif(btrim(coalesce(p_place, '')), ''),
    notes = nullif(btrim(coalesce(p_notes, '')), ''),
    updated_at = now()
  where id = p_id
  returning id into saved;
  if saved is null then
    raise exception 'That pastor is no longer in the directory.';
  end if;
  return jsonb_build_object('id', saved);
end;
$function$;

create or replace function public.guest_pastor_set_photo(p_id uuid, p_path text)
returns void
language plpgsql
security definer
set search_path = public
as $function$
declare
  there boolean := true;
begin
  perform public.guest_keeper();
  if p_path is not null then
    if p_path !~ ('^pastor/' || p_id::text || '/[0-9a-f-]{36}\.(jpg|jpeg|png|webp)$') then
      raise exception 'That photo cannot go on this pastor.' using errcode = '42501';
    end if;
    if to_regclass('storage.objects') is not null then
      execute 'select exists (select 1 from storage.objects where bucket_id = ''guest-pastors'' and name = $1)' into there using p_path;
    end if;
    if not there then
      raise exception 'That photo has not been uploaded.';
    end if;
  end if;
  update public.guest_pastors set photo_path = p_path, updated_at = now() where id = p_id;
  if not found then
    raise exception 'That pastor is no longer in the directory.';
  end if;
end;
$function$;

create or replace function public.guest_pastor_link_guest(p_id uuid, p_guest uuid)
returns void
language plpgsql
security definer
set search_path = public
as $function$
begin
  perform public.guest_keeper();
  if p_guest is not null and not exists (select 1 from public.guests where id = p_guest) then
    raise exception 'That guest is no longer on the guest list.';
  end if;
  update public.guest_pastors set guest_id = p_guest, updated_at = now() where id = p_id;
  if not found then
    raise exception 'That pastor is no longer in the directory.';
  end if;
end;
$function$;

create or replace function public.guest_pastor_remove(p_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $function$
begin
  perform public.guest_keeper();
  delete from public.guest_pastors where id = p_id;
end;
$function$;

-- Two entries that are one person: p_gone's visits and files go to p_keep, which keeps its own details and takes what it lacks.
create or replace function public.guest_pastor_merge(p_keep uuid, p_gone uuid)
returns void
language plpgsql
security definer
set search_path = public
as $function$
declare
  k public.guest_pastors;
  g public.guest_pastors;
begin
  perform public.guest_keeper();
  if p_keep is null or p_gone is null or p_keep = p_gone then
    raise exception 'Choose two different entries to merge.';
  end if;
  select * into k from public.guest_pastors where id = p_keep for update;
  select * into g from public.guest_pastors where id = p_gone for update;
  if k.id is null or g.id is null then
    raise exception 'One of them is no longer in the directory.';
  end if;
  update public.guest_pastor_visits set pastor_id = p_keep, updated_at = now() where pastor_id = p_gone;
  update public.guest_pastor_visits set maybe_same_as = null where maybe_same_as in (p_keep, p_gone);
  update public.guest_pastor_files set pastor_id = p_keep where pastor_id = p_gone;
  update public.guest_pastors set
    title = coalesce(k.title, g.title),
    email = coalesce(k.email, g.email),
    phone = coalesce(k.phone, g.phone),
    home_church = coalesce(k.home_church, g.home_church),
    place = coalesce(k.place, g.place),
    photo_path = coalesce(k.photo_path, g.photo_path),
    guest_id = coalesce(k.guest_id, g.guest_id),
    notes = nullif(concat_ws(E'\n\n', k.notes, g.notes), ''),
    updated_at = now()
  where id = p_keep;
  delete from public.guest_pastors where id = p_gone;
end;
$function$;

-- 5 -- a visit -----------------------------------------------------------------------------
create or replace function public.guest_visit_save(p_id uuid, p_pastor uuid, p_occasion text, p_from date, p_to date, p_notes text)
returns uuid
language plpgsql
security definer
set search_path = public
as $function$
declare
  saved uuid;
begin
  perform public.guest_keeper();
  if p_from is null or p_to is null or p_to < p_from then
    raise exception 'Say the first and the last day of the visit.';
  end if;
  if p_to - p_from > 120 then
    raise exception 'A visit is four months at most. Make a second one for longer.';
  end if;
  if p_id is null then
    if not exists (select 1 from public.guest_pastors where id = p_pastor) then
      raise exception 'That pastor is no longer in the directory.';
    end if;
    insert into public.guest_pastor_visits (pastor_id, occasion, from_date, to_date, notes, created_by)
    values (p_pastor, nullif(btrim(coalesce(p_occasion, '')), ''), p_from, p_to, nullif(btrim(coalesce(p_notes, '')), ''), auth.uid())
    returning id into saved;
  else
    update public.guest_pastor_visits set
      occasion = nullif(btrim(coalesce(p_occasion, '')), ''),
      from_date = p_from,
      to_date = p_to,
      notes = nullif(btrim(coalesce(p_notes, '')), ''),
      updated_at = now()
    where id = p_id
    returning id into saved;
    if saved is null then
      raise exception 'That visit is no longer in the directory.';
    end if;
  end if;
  return saved;
end;
$function$;

create or replace function public.guest_visit_remove(p_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $function$
begin
  perform public.guest_keeper();
  delete from public.guest_pastor_visits where id = p_id;
end;
$function$;

-- Their form said another pastor's email or phone, and they are not the same person.
create or replace function public.guest_visit_is_different(p_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $function$
begin
  perform public.guest_keeper();
  update public.guest_pastor_visits set maybe_same_as = null, updated_at = now() where id = p_id;
end;
$function$;

-- What an email about a visit says.
create or replace function public.guest_visit_facts(v public.guest_pastor_visits, p_by uuid)
returns jsonb
language sql
stable
security definer
set search_path = public
as $function$
  select jsonb_build_object(
    'name', concat_ws(' ', g.title, g.name),
    'occasion', v.occasion,
    'from', v.from_date,
    'to', v.to_date,
    'token', v.token,
    'by', case when p_by is null then null else public.guest_person_name(p_by) end,
    'returning', exists (select 1 from public.guest_pastor_visits o where o.pastor_id = v.pastor_id and o.id <> v.id and o.answers is not null)
  )
  from public.guest_pastors g where g.id = v.pastor_id
$function$;
revoke all on function public.guest_visit_facts(public.guest_pastor_visits, uuid) from public, anon, authenticated;

-- Email the pastor their link: the first time an invitation, after that a reminder.
create or replace function public.guest_visit_send(p_id uuid)
returns text
language plpgsql
security definer
set search_path = public
as $function$
declare
  v public.guest_pastor_visits;
  address text;
  sent integer;
  latest timestamptz;
  kind_ text;
begin
  perform public.guest_keeper();
  select * into v from public.guest_pastor_visits where id = p_id;
  if v.id is null then
    raise exception 'That visit is no longer in the directory.';
  end if;
  if v.to_date < public.guest_today() then
    raise exception 'That visit is over, so its form is closed.';
  end if;
  select email into address from public.guest_pastors where id = v.pastor_id;
  if address is null then
    raise exception 'Add the pastor''s email first, or copy the link and send it yourself.';
  end if;
  select count(*), max(created_at) into sent, latest from public.guest_pastor_mail where visit_id = p_id and kind in ('invite', 'reminder');
  if latest is not null and latest > now() - interval '1 minute' then
    raise exception 'It was sent a moment ago.';
  end if;
  if sent >= 6 then
    raise exception 'The link has been emailed six times for this visit. Copy it and send it another way.';
  end if;
  kind_ := case when sent = 0 then 'invite' else 'reminder' end;
  insert into public.guest_pastor_mail (visit_id, kind, email, facts)
  values (p_id, kind_, address, public.guest_visit_facts(v, auth.uid()));
  return kind_;
end;
$function$;

-- 6 -- what the church adds to a visit -----------------------------------------------------
create or replace function public.guest_talk_save(p_id uuid, p_visit uuid, p_service uuid, p_on date, p_service_name text, p_topic text)
returns uuid
language plpgsql
security definer
set search_path = public
as $function$
declare
  saved uuid;
  day date := p_on;
  called text := nullif(btrim(coalesce(p_service_name, '')), '');
begin
  perform public.guest_keeper();
  if p_service is not null then
    select s.date, coalesce(called, s.service_type) into day, called from public.services s where s.id = p_service;
    if day is null then
      raise exception 'That service is no longer on the calendar. Add it by its date and name.';
    end if;
  end if;
  if day is null or called is null then
    raise exception 'Say which day and which service.';
  end if;
  if p_id is null then
    insert into public.guest_pastor_talks (visit_id, service_id, on_date, service_name, topic, created_by)
    values (p_visit, p_service, day, left(called, 120), nullif(btrim(coalesce(p_topic, '')), ''), auth.uid())
    returning id into saved;
  else
    update public.guest_pastor_talks set
      service_id = p_service, on_date = day, service_name = left(called, 120), topic = nullif(btrim(coalesce(p_topic, '')), '')
    where id = p_id
    returning id into saved;
    if saved is null then
      raise exception 'That is no longer on the visit.';
    end if;
  end if;
  return saved;
end;
$function$;

create or replace function public.guest_talk_remove(p_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $function$
begin
  perform public.guest_keeper();
  delete from public.guest_pastor_talks where id = p_id;
end;
$function$;

create or replace function public.guest_money_save(p_id uuid, p_visit uuid, p_kind text, p_amount_pence integer, p_note text, p_paid_on date)
returns uuid
language plpgsql
security definer
set search_path = public
as $function$
declare
  saved uuid;
begin
  perform public.guest_keeper();
  if p_amount_pence is null or p_amount_pence <= 0 then
    raise exception 'Say how much, in pounds and pence.';
  end if;
  if p_id is null then
    insert into public.guest_pastor_money (visit_id, kind, amount_pence, note, paid_on, created_by)
    values (p_visit, p_kind, p_amount_pence, nullif(btrim(coalesce(p_note, '')), ''), p_paid_on, auth.uid())
    returning id into saved;
  else
    update public.guest_pastor_money set
      kind = p_kind, amount_pence = p_amount_pence, note = nullif(btrim(coalesce(p_note, '')), ''), paid_on = p_paid_on
    where id = p_id
    returning id into saved;
    if saved is null then
      raise exception 'That is no longer on the visit.';
    end if;
  end if;
  return saved;
end;
$function$;

create or replace function public.guest_money_remove(p_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $function$
begin
  perform public.guest_keeper();
  delete from public.guest_pastor_money where id = p_id;
end;
$function$;

-- Where a keeper's upload may go: files/<pastor id>/…, or a photo at pastor/<pastor id>/….
create or replace function public.guest_file_may(p_name text)
returns boolean
language sql
stable
security definer
set search_path = public
as $function$
  select auth.uid() is not null
     and public.may(auth.uid(), 'guests.pastors')
     and p_name ~ '^(files|pastor)/[0-9a-f-]{36}/[0-9a-f-]{36}\.[a-z0-9]{2,5}$'
     and exists (select 1 from public.guest_pastors g where g.id::text = split_part(p_name, '/', 2))
$function$;

-- Once the file is in the bucket: put it on the pastor, or on one of their visits.
create or replace function public.guest_file_add(p_pastor uuid, p_visit uuid, p_path text, p_name text)
returns uuid
language plpgsql
security definer
set search_path = public
as $function$
declare
  size integer;
  kind text;
  file uuid;
begin
  perform public.guest_keeper();
  if p_path !~ ('^files/' || p_pastor::text || '/') or not public.guest_file_may(p_path) then
    raise exception 'That file cannot go on this pastor.' using errcode = '42501';
  end if;
  if p_visit is not null and not exists (select 1 from public.guest_pastor_visits where id = p_visit and pastor_id = p_pastor) then
    raise exception 'That visit is not this pastor''s.';
  end if;
  if (select count(*) from public.guest_pastor_files where pastor_id = p_pastor) >= 200 then
    raise exception 'This pastor has 200 files, which is the most one can hold.';
  end if;
  if to_regclass('storage.objects') is not null then
    execute $q$
      select (o.metadata->>'size')::integer, o.metadata->>'mimetype'
      from storage.objects o where o.bucket_id = 'guest-pastors' and o.name = $1
    $q$ into size, kind using p_path;
    if size is null then
      raise exception 'That file has not been uploaded.';
    end if;
  end if;
  insert into public.guest_pastor_files (pastor_id, visit_id, path, file_name, mime, bytes, added_by)
  values (p_pastor, p_visit, p_path, left(coalesce(nullif(btrim(p_name), ''), 'File'), 120), coalesce(kind, 'application/octet-stream'), coalesce(size, 0), auth.uid())
  returning id into file;
  return file;
end;
$function$;

-- Takes the file off the record and says where it was, for the bucket to be cleared.
create or replace function public.guest_file_remove(p_id uuid)
returns text
language plpgsql
security definer
set search_path = public
as $function$
declare
  was text;
begin
  perform public.guest_keeper();
  delete from public.guest_pastor_files where id = p_id returning path into was;
  return was;
end;
$function$;

-- 7 -- the form, for the pastor: no account ------------------------------------------------
-- What the form may hold, trimmed; anything else is dropped, anything too long refused.
create or replace function public.guest_form_clean(p jsonb)
returns jsonb
language plpgsql
immutable
set search_path = public
as $function$
declare
  made jsonb := '{}'::jsonb;
  k text;
  most integer;
  v text;
  diet jsonb;
begin
  if jsonb_typeof(p) is distinct from 'object' then
    raise exception 'The form did not arrive whole. Please try again.';
  end if;
  for k, most in
    select * from (values
      ('full_name', 120), ('phone', 30), ('email', 254), ('home_church', 160), ('place', 160),
      ('meeting_times', 500), ('travel_other', 120), ('travel_details', 300), ('assist_notes', 500),
      ('accommodation_other', 160), ('accessibility', 500), ('special_other', 500), ('allergies', 500),
      ('other_needs', 1000), ('signed_name', 120)
    ) t(key, len)
  loop
    v := nullif(btrim(coalesce(p ->> k, '')), '');
    if v is not null then
      if char_length(v) > most then
        raise exception 'One of the answers is longer than the form can take. Please shorten it.';
      end if;
      made := made || jsonb_build_object(k, v);
    end if;
  end loop;
  -- When they arrive and leave, as their own clock says it: "2026-12-03T14:30".
  foreach k in array array['arrival', 'departure'] loop
    v := nullif(btrim(coalesce(p ->> k, '')), '');
    if v is not null then
      if v !~ '^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$' then
        raise exception 'Give your arrival and departure as a day and a time.';
      end if;
      perform v::timestamp;
      made := made || jsonb_build_object(k, v);
    end if;
  end loop;
  v := nullif(p ->> 'travel_mode', '');
  if v is not null then
    if v not in ('airplane', 'train', 'car', 'other') then
      raise exception 'Choose how you are travelling from the list.';
    end if;
    made := made || jsonb_build_object('travel_mode', v);
  end if;
  v := nullif(p ->> 'accommodation', '');
  if v is not null then
    if v not in ('hotel', 'pastors_house', 'member', 'other') then
      raise exception 'Choose where you would like to stay from the list.';
    end if;
    made := made || jsonb_build_object('accommodation', v);
  end if;
  foreach k in array array['assist_booking', 'assist_local', 'confirmed'] loop
    if (p -> k) = 'true'::jsonb then
      made := made || jsonb_build_object(k, true);
    end if;
  end loop;
  if jsonb_typeof(p -> 'diet') = 'array' then
    select coalesce(jsonb_agg(distinct d), '[]'::jsonb) into diet
      from jsonb_array_elements_text(p -> 'diet') d
     where d in ('vegetarian', 'non_vegetarian', 'gluten_free', 'allergies');
    if diet <> '[]'::jsonb then
      made := made || jsonb_build_object('diet', diet);
    end if;
  end if;
  return made;
end;
$function$;
revoke all on function public.guest_form_clean(jsonb) from public, anon, authenticated;

/*
 * The form behind a link. Nothing for a link that is not one; "closed" once
 * the visit is over. Open, it comes with what they sent for this visit, or
 * for a first look what they sent last time (who they are and what they eat
 * and need, not last time's travel), and how the church has them down.
 */
create or replace function public.guest_form_view(p_token text)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $function$
declare
  v public.guest_pastor_visits;
  g public.guest_pastors;
  earlier jsonb;
  filled jsonb;
begin
  if p_token is null or p_token !~ '^[0-9a-f]{32}$' then
    return null;
  end if;
  select * into v from public.guest_pastor_visits where token = p_token;
  if v.id is null then
    return null;
  end if;
  if v.to_date < public.guest_today() then
    return jsonb_build_object('state', 'closed');
  end if;
  select * into g from public.guest_pastors where id = v.pastor_id;
  if v.answers is not null then
    filled := v.answers;
  else
    select o.answers - array['arrival', 'departure', 'travel_mode', 'travel_other', 'travel_details', 'assist_booking', 'assist_local',
                             'assist_notes', 'meeting_times', 'special_other', 'other_needs', 'confirmed', 'signed_name', 'signed_on']
      into earlier
      from public.guest_pastor_visits o
     where o.pastor_id = v.pastor_id and o.id <> v.id and o.answers is not null
     order by o.answered_at desc nulls last
     limit 1;
    filled := coalesce(earlier, '{}'::jsonb) || jsonb_strip_nulls(jsonb_build_object(
      'full_name', concat_ws(' ', g.title, g.name),
      'phone', g.phone,
      'email', g.email,
      'home_church', g.home_church,
      'place', g.place
    ));
  end if;
  return jsonb_build_object(
    'state', 'open',
    'name', concat_ws(' ', g.title, g.name),
    'occasion', v.occasion,
    'from', v.from_date,
    'to', v.to_date,
    'sent', v.answers is not null,
    'sent_at', v.answered_at,
    'from_last_time', v.answers is null and earlier is not null,
    'has_photo', g.photo_path is not null,
    'answers', filled
  );
end;
$function$;
revoke all on function public.guest_form_view(text) from public;
grant execute on function public.guest_form_view(text) to anon, authenticated;

-- Where the pastor's own photo may go from the form: form/<token>/<uuid>.jpg, five at most, while the visit is open.
create or replace function public.guest_form_may_upload(p_name text)
returns boolean
language plpgsql
stable
security definer
set search_path = public
as $function$
declare
  n integer := 0;
begin
  if p_name !~ '^form/[0-9a-f]{32}/[0-9a-f-]{36}\.(jpg|jpeg|png|webp)$' then
    return false;
  end if;
  if not exists (
    select 1 from public.guest_pastor_visits v
     where v.token = split_part(p_name, '/', 2) and v.to_date >= public.guest_today()
  ) then
    return false;
  end if;
  if to_regclass('storage.objects') is not null then
    execute 'select count(*) from storage.objects where bucket_id = ''guest-pastors'' and name like $1'
      into n using 'form/' || split_part(p_name, '/', 2) || '/%';
  end if;
  return n < 5;
end;
$function$;

create or replace function public.guest_form_submit(p_token text, p_answers jsonb, p_photo text default null)
returns void
language plpgsql
security definer
set search_path = public
as $function$
declare
  v public.guest_pastor_visits;
  g public.guest_pastors;
  a jsonb;
  first_time boolean;
  other uuid;
  there boolean := true;
  said text;
begin
  if p_token is null or p_token !~ '^[0-9a-f]{32}$' then
    raise exception 'This link is not one of ours. Please use the link the church sent you.';
  end if;
  select * into v from public.guest_pastor_visits where token = p_token for update;
  if v.id is null then
    raise exception 'This link is not one of ours. Please use the link the church sent you.';
  end if;
  if v.to_date < public.guest_today() then
    raise exception 'This form is closed, because the visit is over.';
  end if;
  if v.answer_count >= 30 then
    raise exception 'This form has been changed many times. Please tell the church what else has changed.';
  end if;
  a := public.guest_form_clean(p_answers);
  if a ->> 'full_name' is null then
    raise exception 'Please give your name.';
  end if;
  if a ->> 'phone' is null and a ->> 'email' is null then
    raise exception 'Please give a phone number or an email, so the church can reach you.';
  end if;
  if a ->> 'email' is not null and (a ->> 'email') !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then
    raise exception 'That email does not look right. Please check it.';
  end if;
  if a ->> 'phone' is not null and char_length(a ->> 'phone') < 5 then
    raise exception 'That phone number looks too short. Please check it.';
  end if;
  if a ->> 'arrival' is not null and a ->> 'departure' is not null and (a ->> 'departure')::timestamp < (a ->> 'arrival')::timestamp then
    raise exception 'Your departure is before your arrival. Please check the two.';
  end if;
  if (a -> 'confirmed') is distinct from 'true'::jsonb or a ->> 'signed_name' is null then
    raise exception 'Please tick the confirmation and type your name to sign.';
  end if;
  a := a || jsonb_build_object('signed_on', public.guest_today());

  select * into g from public.guest_pastors where id = v.pastor_id for update;
  first_time := v.answers is null;
  update public.guest_pastor_visits set
    answers = a,
    submitted_at = coalesce(submitted_at, now()),
    answered_at = now(),
    answer_count = answer_count + 1,
    updated_at = now()
  where id = v.id;

  -- How to reach them now is how the church has them down. Their name stays as the church wrote it.
  update public.guest_pastors set
    email = coalesce(lower(a ->> 'email'), email),
    phone = coalesce(a ->> 'phone', phone),
    home_church = coalesce(a ->> 'home_church', home_church),
    place = coalesce(a ->> 'place', place),
    updated_at = now()
  where id = g.id;

  -- Their own photo, where they sent one and the directory has none of the church's choosing since.
  if p_photo is not null and p_photo ~ ('^form/' || p_token || '/[0-9a-f-]{36}\.(jpg|jpeg|png|webp)$') then
    if to_regclass('storage.objects') is not null then
      execute 'select exists (select 1 from storage.objects where bucket_id = ''guest-pastors'' and name = $1)' into there using p_photo;
    end if;
    if there then
      update public.guest_pastors set photo_path = p_photo where id = g.id;
    end if;
  end if;

  -- Somebody else in the directory with this email or phone: for the keepers to say.
  select x.id into other from public.guest_pastor_alike(null, a ->> 'email', a ->> 'phone', g.id) x where x.how in ('email', 'phone') limit 1;
  update public.guest_pastor_visits set maybe_same_as = other where id = v.id;

  said := concat_ws(' ', g.title, g.name)
          || case when first_time then ' has filled in the guest form' else ' has changed their guest form' end
          || coalesce(' for ' || v.occasion, '') || '.';
  insert into public.notifications (user_id, type, reference_id, body)
  select p.id, 'guest_pastor', g.id, said
    from public.profiles p
   where public.may(p.id, 'guests.pastors')
     and not exists (select 1 from public.account_blocks k where k.user_id = p.id);

  -- A thank-you with the link, the first time, where they gave an email.
  if first_time and a ->> 'email' is not null then
    insert into public.guest_pastor_mail (visit_id, kind, email, facts)
    select v.id, 'received', lower(a ->> 'email'), public.guest_visit_facts(n, null)
      from public.guest_pastor_visits n where n.id = v.id;
  end if;
end;
$function$;
revoke all on function public.guest_form_submit(text, jsonb, text) from public;
grant execute on function public.guest_form_submit(text, jsonb, text) to anon, authenticated;

-- 8 -- the emails ---------------------------------------------------------------------------
-- Hand the new rows to push-notify, as a guest's claim emails are handed over (0358).
create or replace function public.guest_pastor_mail_send()
returns trigger
language plpgsql
security definer
set search_path = public
as $function$
declare
  ids uuid[];
  target text;
  key text;
begin
  select array_agg(n.id) into ids from added n;
  if coalesce(cardinality(ids), 0) = 0 then return null; end if;
  if to_regprocedure('net.http_post(text,jsonb,jsonb,jsonb,integer)') is null then return null; end if;
  if to_regclass('vault.decrypted_secrets') is not null then
    execute $q$
      select (select decrypted_secret from vault.decrypted_secrets where name = 'push_notify_url'),
             (select decrypted_secret from vault.decrypted_secrets where name = 'push_notify_key')
    $q$ into target, key;
  end if;
  if coalesce(target, '') = '' or coalesce(key, '') = '' then
    perform public.push_note_failures('An email to a guest pastor could not go: Vault has no push_notify_url or push_notify_key.');
    return null;
  end if;
  execute $q$ select net.http_post(url := $1, body := $2, headers := $3, timeout_milliseconds := 30000) $q$
    using target,
          jsonb_build_object('guest_pastor', to_jsonb(ids)),
          jsonb_build_object('Content-Type', 'application/json', 'Authorization', 'Bearer ' || key);
  return null;
end;
$function$;
revoke all on function public.guest_pastor_mail_send() from public, anon, authenticated;

drop trigger if exists guest_pastor_mail_send on public.guest_pastor_mail;
create trigger guest_pastor_mail_send
  after insert on public.guest_pastor_mail
  referencing new table as added
  for each statement execute function public.guest_pastor_mail_send();

create or replace function public.guest_pastor_mail_for(p_ids uuid[])
returns table (id uuid, kind text, email text, facts jsonb)
language sql
stable
security definer
set search_path = public
as $function$
  select n.id, n.kind, n.email, n.facts
    from public.guest_pastor_mail n
   where n.id = any (p_ids) and n.sent_at is null and n.failed is null
   order by n.created_at
$function$;

create or replace function public.guest_pastor_mail_done(p_id uuid, p_ok boolean, p_detail text default null)
returns void
language sql
security definer
set search_path = public
as $function$
  update public.guest_pastor_mail
     set sent_at = case when p_ok then now() end,
         failed = case when p_ok then null else left(coalesce(p_detail, 'not sent'), 300) end
   where id = p_id;
$function$;

revoke all on function public.guest_pastor_mail_for(uuid[]) from public, anon, authenticated;
revoke all on function public.guest_pastor_mail_done(uuid, boolean, text) from public, anon, authenticated;
do $grant$
begin
  if exists (select 1 from pg_roles where rolname = 'service_role') then
    grant execute on function public.guest_pastor_mail_for(uuid[]) to service_role;
    grant execute on function public.guest_pastor_mail_done(uuid, boolean, text) to service_role;
  end if;
end
$grant$;

-- 9 -- who may call what --------------------------------------------------------------------
do $grants$
declare
  f text;
begin
  foreach f in array array[
    'public.guest_pastor_save(uuid, text, text, text, text, text, text, text, boolean)',
    'public.guest_pastor_set_photo(uuid, text)',
    'public.guest_pastor_link_guest(uuid, uuid)',
    'public.guest_pastor_remove(uuid)',
    'public.guest_pastor_merge(uuid, uuid)',
    'public.guest_visit_save(uuid, uuid, text, date, date, text)',
    'public.guest_visit_remove(uuid)',
    'public.guest_visit_is_different(uuid)',
    'public.guest_visit_send(uuid)',
    'public.guest_talk_save(uuid, uuid, uuid, date, text, text)',
    'public.guest_talk_remove(uuid)',
    'public.guest_money_save(uuid, uuid, text, integer, text, date)',
    'public.guest_money_remove(uuid)',
    'public.guest_file_add(uuid, uuid, text, text)',
    'public.guest_file_remove(uuid)'
  ] loop
    execute format('revoke all on function %s from public, anon', f);
    execute format('grant execute on function %s to authenticated', f);
  end loop;
end
$grants$;
revoke all on function public.guest_file_may(text) from public, anon;
grant execute on function public.guest_file_may(text) to authenticated;
revoke all on function public.guest_form_may_upload(text) from public;
grant execute on function public.guest_form_may_upload(text) to anon, authenticated;

-- 10 -- the bucket --------------------------------------------------------------------------
do $buckets$
begin
  if to_regclass('storage.buckets') is not null then
    insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
    values ('guest-pastors', 'guest-pastors', false, 10485760, array[
      'image/png', 'image/jpeg', 'image/webp', 'application/pdf', 'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
    ])
    on conflict (id) do update
      set public = excluded.public, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

    drop policy if exists guest_pastors_insert on storage.objects;
    drop policy if exists guest_pastors_select on storage.objects;
    drop policy if exists guest_pastors_delete on storage.objects;
    drop policy if exists guest_pastors_form_insert on storage.objects;
    create policy guest_pastors_insert on storage.objects
      for insert to authenticated with check (bucket_id = 'guest-pastors' and public.guest_file_may(name));
    create policy guest_pastors_select on storage.objects
      for select to authenticated using (bucket_id = 'guest-pastors' and public.may(auth.uid(), 'guests.pastors'));
    create policy guest_pastors_delete on storage.objects
      for delete to authenticated using (bucket_id = 'guest-pastors' and public.may(auth.uid(), 'guests.pastors'));
    -- The pastor's own photo, from the form: no account, only under their link, only pictures.
    create policy guest_pastors_form_insert on storage.objects
      for insert to anon, authenticated with check (bucket_id = 'guest-pastors' and public.guest_form_may_upload(name));
  end if;
end $buckets$;

-- 11 -- the church's saved menu: under Leadership, after Giving Records ----------------------
do $menu$
declare
  layout jsonb;
  groups jsonb := '[]'::jsonb;
  g jsonb;
  items jsonb;
begin
  select nav_layout into layout from public.app_settings where id = true;
  if layout is null or jsonb_typeof(layout -> 'groups') <> 'array' or layout::text like '%"/guest-pastors"%' then
    return;
  end if;
  for g in select value from jsonb_array_elements(layout -> 'groups') loop
    items := g -> 'items';
    if g ->> 'name' = 'Leadership' then
      if items ? '/giving-records' then
        select jsonb_agg(p order by n) into items from (
          select p, n::numeric from jsonb_array_elements_text(items) with ordinality as t(p, n)
          union all
          select '/guest-pastors', n + 0.5 from jsonb_array_elements_text(items) with ordinality as t(p, n) where p = '/giving-records'
        ) s;
      else
        items := items || '["/guest-pastors"]'::jsonb;
      end if;
    end if;
    groups := groups || jsonb_build_array(jsonb_build_object('name', g ->> 'name', 'items', items));
  end loop;
  update public.app_settings set nav_layout = jsonb_set(layout, '{groups}', groups) where id = true;
end
$menu$;

notify pgrst, 'reload schema';
select public.migration_done(366, '0366_a_directory_of_guest_pastors', '1cae4f0229f0557ff5ce0823938f1aa298a4630e83b1f1e1ae8275c8084c9cf0');
