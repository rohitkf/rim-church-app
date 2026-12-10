/*
 * 0384 -- a guest pastor's visit, as the church has arranged it; and an open
 *         link to register by
 *
 * The Owner, 10 December 2026, of the Guest Pastors directory:
 *
 *   "a link that be sent to him via email which shows information regarding
 *   the service time, their accommodation if set by church etc"
 *
 *   "we can add a guest pastor and their details ourselves or send a link
 *   for them to register their details ... if that pastor is registering
 *   for the first time"
 *
 * Asked what the visit page should carry besides the services and where
 * they stay, the Owner ticked all four: a contact person, travel and
 * pickup, meals and schedule, and a note from the church. Asked how a
 * first-time pastor registers: "Both option 1 or option 2 are supported"
 * -- the personal link as it is, and one open link as well, whose entries
 * wait to be approved.
 *
 * 1. The church's arrangements for a visit: guest_pastor_visits.plan
 *    (where they stay, who to ring, travel and pickup, meals, anything
 *    else planned, and a note), set by whoever keeps the directory
 *    (guest_visit_plan_save). The pastor's own link shows it, with the
 *    services they speak at and each one's start time where the service
 *    has a running order: guest_form_view() gives `plan` and `talks`. One
 *    link, as before: what they tell the church, and what the church tells
 *    them.
 *
 * 2. An email that carries it: guest_pastor_mail takes a fourth kind,
 *    `plan`, queued by guest_visit_send_plan() when whoever keeps the
 *    directory presses the button. The details are in the email itself as
 *    well as behind the link. Nothing is sent on its own.
 *
 * 3. An open link. guest_open_link holds one token, turned on, replaced or
 *    turned off by whoever keeps the directory. Whoever has the link fills
 *    in the same form (guest_open_submit): it makes a pastor marked
 *    `pending` and a visit whose days are theirs, and hands back their own
 *    link. A pending pastor is in the directory's waiting list until
 *    somebody approves them (guest_pastor_approve) or removes them.
 *
 *    The open link is the one door here with no account and no invitation
 *    behind it, so it is kept narrow: thirty waiting at most, five in ten
 *    minutes, no photo upload, and no email goes to whatever address was
 *    typed until a person has approved the entry. Replacing the link stops
 *    the old one at once.
 */

-- 1 -- what a pastor and a visit gain ------------------------------------------------------------
alter table public.guest_pastors add column if not exists pending boolean not null default false;
comment on column public.guest_pastors.pending is
  'Registered through the open link and not yet approved by whoever keeps the directory (0384).';
alter table public.guest_pastor_visits add column if not exists plan jsonb;
comment on column public.guest_pastor_visits.plan is
  'What the church has arranged for the visit, shown to the pastor on their link (0384): stay, contact_name, contact_phone, travel, meals, schedule, note.';

-- 2 -- the church's arrangements -----------------------------------------------------------------
-- The seven things a plan may hold, trimmed and kept to a length. Null when there is nothing in it.
create or replace function public.guest_plan_clean(p jsonb)
returns jsonb
language sql
immutable
set search_path = public
as $function$
  select nullif(jsonb_strip_nulls(jsonb_build_object(
    'stay', nullif(left(btrim(coalesce(p ->> 'stay', '')), 600), ''),
    'contact_name', nullif(left(btrim(coalesce(p ->> 'contact_name', '')), 120), ''),
    'contact_phone', nullif(left(btrim(coalesce(p ->> 'contact_phone', '')), 30), ''),
    'travel', nullif(left(btrim(coalesce(p ->> 'travel', '')), 1000), ''),
    'meals', nullif(left(btrim(coalesce(p ->> 'meals', '')), 600), ''),
    'schedule', nullif(left(btrim(coalesce(p ->> 'schedule', '')), 2000), ''),
    'note', nullif(left(btrim(coalesce(p ->> 'note', '')), 2000), '')
  )), '{}'::jsonb)
$function$;
revoke all on function public.guest_plan_clean(jsonb) from public, anon, authenticated;

create or replace function public.guest_visit_plan_save(p_id uuid, p_plan jsonb)
returns void
language plpgsql
security definer
set search_path = public
as $function$
begin
  perform public.guest_keeper();
  update public.guest_pastor_visits set plan = public.guest_plan_clean(p_plan), updated_at = now() where id = p_id;
  if not found then
    raise exception 'That visit is no longer in the directory.';
  end if;
end;
$function$;
revoke all on function public.guest_visit_plan_save(uuid, jsonb) from public, anon;
grant execute on function public.guest_visit_plan_save(uuid, jsonb) to authenticated;

-- The services they speak at, in order: the day, the service, the topic, and when it starts where the
-- service still has a running order (its first session). Never the church's own notes.
create or replace function public.guest_visit_talks(p_visit uuid)
returns jsonb
language sql
stable
security definer
set search_path = public
as $function$
  select coalesce(jsonb_agg(jsonb_strip_nulls(jsonb_build_object(
           'on', t.on_date,
           'name', t.service_name,
           'topic', t.topic,
           'time', (select to_char(min(s.start_time) at time zone public.church_timezone(), 'HH24:MI')
                      from public.service_sessions s where s.service_id = t.service_id and s.start_time is not null)
         )) order by t.on_date, t.created_at), '[]'::jsonb)
    from public.guest_pastor_talks t
   where t.visit_id = p_visit
$function$;
revoke all on function public.guest_visit_talks(uuid) from public, anon, authenticated;

-- 3 -- the form behind the link, with "Your visit" -------------------------------------------------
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
  if not public.guest_visit_open(v) then
    return jsonb_build_object('state', 'closed');
  end if;
  select * into g from public.guest_pastors where id = v.pastor_id;
  if v.answers is not null then
    filled := v.answers;
  else
    select o.answers - array['arrival', 'departure', 'travel_mode', 'travel_other', 'travel_details', 'assist_booking', 'assist_local',
                             'assist_notes', 'meeting_times', 'special_other', 'other_needs', 'confirmed', 'signed_name', 'signed_on',
                             'arrival_from', 'departure_to', 'signature', 'more_phones']
      into earlier
      from public.guest_pastor_visits o
     where o.pastor_id = v.pastor_id and o.id <> v.id and o.answers is not null
     order by o.answered_at desc nulls last
     limit 1;
    filled := coalesce(earlier, '{}'::jsonb) || jsonb_strip_nulls(jsonb_build_object(
      'full_name', concat_ws(' ', g.title, g.name),
      'phone', g.phone,
      'more_phones', nullif(g.more_phones, '[]'::jsonb),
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
    -- The days are theirs to say: the form asks for them and the visit takes them (0368).
    'asks_days', v.days_theirs,
    -- Sent by them. A form the church filled in for them is theirs to check, sign and send (0367).
    'sent', v.answers is not null and v.answers_by is null,
    'by_church', v.answers is not null and v.answers_by is not null,
    'sent_at', v.answered_at,
    'from_last_time', v.answers is null and earlier is not null,
    'has_photo', g.photo_path is not null,
    -- What the church has arranged, and the services they speak at (0384): "Your visit" on the same link.
    'plan', v.plan,
    'talks', public.guest_visit_talks(v.id),
    'answers', filled
  );
end;
$function$;
revoke all on function public.guest_form_view(text) from public;
grant execute on function public.guest_form_view(text) to anon, authenticated;

-- 4 -- what they send: as 0369, but a pending pastor is said to be one, and is sent nothing ---------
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
  first_day date;
  last_day date;
begin
  if p_token is null or p_token !~ '^[0-9a-f]{32}$' then
    raise exception 'This link is not one of ours. Please use the link the church sent you.';
  end if;
  select * into v from public.guest_pastor_visits where token = p_token for update;
  if v.id is null then
    raise exception 'This link is not one of ours. Please use the link the church sent you.';
  end if;
  if not public.guest_visit_open(v) then
    raise exception 'This form is closed. Please ask the church for a new link.';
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
  if a ->> 'arrival' is not null and a ->> 'departure' is not null
     and public.guest_when(a ->> 'departure', true) < public.guest_when(a ->> 'arrival', false) then
    raise exception 'Your departure is before your arrival. Please check the two.';
  end if;
  -- The church asked them for the days: the form must say them, and the visit takes them.
  if v.days_theirs then
    if a ->> 'arrival' is null or a ->> 'departure' is null then
      raise exception 'Please give the day you arrive and the day you leave.';
    end if;
    first_day := left(a ->> 'arrival', 10)::date;
    last_day := left(a ->> 'departure', 10)::date;
    if last_day < public.guest_today() then
      raise exception 'Those days are in the past. Please check the year.';
    end if;
    if first_day > public.guest_today() + 730 then
      raise exception 'Those days are more than two years away. Please check the year.';
    end if;
    if last_day - first_day > 120 then
      raise exception 'A visit is four months at most. Please check the two days, or tell the church.';
    end if;
  end if;
  if (a -> 'confirmed') is distinct from 'true'::jsonb or a ->> 'signed_name' is null then
    raise exception 'Please tick the confirmation and type your name to sign.';
  end if;
  a := a || jsonb_build_object('signed_on', public.guest_today());

  select * into g from public.guest_pastors where id = v.pastor_id for update;
  -- The first time they send it themselves, whether or not the church had filled it in for them.
  first_time := v.answers is null or v.answers_by is not null;
  update public.guest_pastor_visits set
    answers = a,
    answers_by = null,
    from_date = coalesce(first_day, from_date),
    to_date = coalesce(last_day, to_date),
    submitted_at = coalesce(submitted_at, now()),
    answered_at = now(),
    answer_count = answer_count + 1,
    updated_at = now()
  where id = v.id;

  -- How to reach them now is how the church has them down. Their name stays as the church wrote it.
  update public.guest_pastors set
    email = coalesce(lower(a ->> 'email'), email),
    phone = coalesce(a ->> 'phone', phone),
    more_phones = coalesce(a -> 'more_phones', more_phones),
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
          || case when g.pending and first_time then ' registered as a guest pastor through the open link. Approve them, or remove the entry'
                  when first_time then ' has filled in the guest form'
                  else ' has changed their guest form' end
          || coalesce(' for ' || v.occasion, '') || '.';
  insert into public.notifications (user_id, type, reference_id, body)
  select p.id, 'guest_pastor', g.id, said
    from public.profiles p
   where public.may(p.id, 'guests.pastors')
     and not exists (select 1 from public.account_blocks k where k.user_id = p.id);

  -- A thank-you with the link, the first time, where they gave an email. Never to somebody who came by
  -- the open link and is not yet approved (0384): anybody can type any address there, and the church
  -- sends nothing to an address it has not looked at.
  if first_time and a ->> 'email' is not null and not g.pending then
    insert into public.guest_pastor_mail (visit_id, kind, email, facts)
    select v.id, 'received', lower(a ->> 'email'), public.guest_visit_facts(n, null)
      from public.guest_pastor_visits n where n.id = v.id;
  end if;
end;
$function$;
revoke all on function public.guest_form_submit(text, jsonb, text) from public;
grant execute on function public.guest_form_submit(text, jsonb, text) to anon, authenticated;

-- 5 -- emailing them the visit --------------------------------------------------------------------
alter table public.guest_pastor_mail drop constraint if exists guest_pastor_mail_kind_check;
alter table public.guest_pastor_mail add constraint guest_pastor_mail_kind_check
  check (kind in ('invite', 'reminder', 'received', 'plan'));

create or replace function public.guest_visit_send_plan(p_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $function$
declare
  v public.guest_pastor_visits;
  address text;
  talks jsonb;
  sent integer;
  latest timestamptz;
begin
  perform public.guest_keeper();
  select * into v from public.guest_pastor_visits where id = p_id;
  if v.id is null then
    raise exception 'That visit is no longer in the directory.';
  end if;
  if not public.guest_visit_open(v) then
    raise exception 'That visit is over, so its link is closed.';
  end if;
  select email into address from public.guest_pastors where id = v.pastor_id;
  if address is null then
    raise exception 'Add the pastor''s email first, or copy the link and send it yourself.';
  end if;
  talks := public.guest_visit_talks(v.id);
  if v.plan is null and talks = '[]'::jsonb then
    raise exception 'There is nothing to send yet. Add the services they speak at, or what you have arranged.';
  end if;
  select count(*), max(created_at) into sent, latest from public.guest_pastor_mail where visit_id = p_id and kind = 'plan';
  if latest is not null and latest > now() - interval '1 minute' then
    raise exception 'It was sent a moment ago.';
  end if;
  if sent >= 6 then
    raise exception 'The visit details have been emailed six times. Copy the link and send it another way.';
  end if;
  insert into public.guest_pastor_mail (visit_id, kind, email, facts)
  values (p_id, 'plan', address,
          public.guest_visit_facts(v, auth.uid()) || jsonb_build_object('plan', coalesce(v.plan, '{}'::jsonb), 'talks', talks));
end;
$function$;
revoke all on function public.guest_visit_send_plan(uuid) from public, anon;
grant execute on function public.guest_visit_send_plan(uuid) to authenticated;

-- 6 -- the open link ------------------------------------------------------------------------------
-- One row at most: the link is on while it is there.
create table if not exists public.guest_open_link (
  only_one boolean primary key default true check (only_one),
  token text not null unique check (token ~ '^[0-9a-f]{32}$'),
  turned_on_by uuid references public.profiles(id) on delete set null,
  turned_on_at timestamptz not null default now()
);
comment on table public.guest_open_link is
  'The open link a guest pastor can register through (0384). One row while it is on; read by whoever keeps the directory, written only through guest_open_link_set().';
alter table public.guest_open_link enable row level security;
revoke all on public.guest_open_link from anon;
revoke insert, update, delete on public.guest_open_link from authenticated;
grant select on public.guest_open_link to authenticated;
drop policy if exists guest_open_link_read on public.guest_open_link;
create policy guest_open_link_read on public.guest_open_link
  for select to authenticated using (public.may(auth.uid(), 'guests.pastors'));

-- On: a new link, replacing any old one, which stops working at once. Off: no link.
create or replace function public.guest_open_link_set(p_on boolean)
returns text
language plpgsql
security definer
set search_path = public
as $function$
declare
  made text;
begin
  perform public.guest_keeper();
  delete from public.guest_open_link;
  if not coalesce(p_on, false) then
    return null;
  end if;
  insert into public.guest_open_link (token, turned_on_by) values (replace(gen_random_uuid()::text, '-', ''), auth.uid())
  returning token into made;
  return made;
end;
$function$;
revoke all on function public.guest_open_link_set(boolean) from public, anon;
grant execute on function public.guest_open_link_set(boolean) to authenticated;

-- Whether a link is the open one, for the page behind it. Says nothing else.
create or replace function public.guest_open_view(p_token text)
returns jsonb
language sql
stable
security definer
set search_path = public
as $function$
  select case when p_token ~ '^[0-9a-f]{32}$' and exists (select 1 from public.guest_open_link l where l.token = p_token)
              then jsonb_build_object('state', 'open') end
$function$;
revoke all on function public.guest_open_view(text) from public;
grant execute on function public.guest_open_view(text) to anon, authenticated;

-- Registering through it: a pastor waiting to be approved, a visit whose days are theirs, and their own
-- link handed back. Everything the form checks, guest_form_submit() checks: a refusal there undoes it all.
create or replace function public.guest_open_submit(p_token text, p_answers jsonb)
returns text
language plpgsql
security definer
set search_path = public
as $function$
declare
  a jsonb;
  named text;
  pastor uuid;
  theirs text;
begin
  if p_token is null or p_token !~ '^[0-9a-f]{32}$' or not exists (select 1 from public.guest_open_link l where l.token = p_token) then
    raise exception 'This link is no longer open. Please ask the church for a new one.';
  end if;
  -- One at a time, so two quick sends cannot both get under the limits.
  perform pg_advisory_xact_lock(hashtextextended('guest-open-link', 0));
  if (select count(*) from public.guest_pastors g where g.pending) >= 30 then
    raise exception 'Many registrations are waiting to be looked at. Please contact the church directly.';
  end if;
  if (select count(*) from public.guest_pastors g where g.pending and g.created_at > now() - interval '10 minutes') >= 5 then
    raise exception 'Please try again in a few minutes.';
  end if;
  a := public.guest_form_clean(p_answers);
  named := left(btrim(coalesce(a ->> 'full_name', '')), 120);
  if char_length(named) < 2 then
    raise exception 'Please give your name.';
  end if;
  insert into public.guest_pastors (name, pending) values (named, true) returning id into pastor;
  insert into public.guest_pastor_visits (pastor_id, from_date, to_date, days_theirs)
  values (pastor, null, null, true)
  returning token into theirs;
  perform public.guest_form_submit(theirs, p_answers, null);
  return theirs;
end;
$function$;
revoke all on function public.guest_open_submit(text, jsonb) from public;
grant execute on function public.guest_open_submit(text, jsonb) to anon, authenticated;

-- Looked at, and theirs to stay: out of the waiting list, into the directory.
create or replace function public.guest_pastor_approve(p_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $function$
begin
  perform public.guest_keeper();
  update public.guest_pastors set pending = false, created_by = coalesce(created_by, auth.uid()), updated_at = now() where id = p_id and pending;
  if not found then
    raise exception 'That registration is no longer waiting.';
  end if;
end;
$function$;
revoke all on function public.guest_pastor_approve(uuid) from public, anon;
grant execute on function public.guest_pastor_approve(uuid) to authenticated;

notify pgrst, 'reload schema';
select public.migration_done(384, '0384_a_guest_pastors_visit_as_arranged_and_an_open_link', '3830e9c4f4c443636bc7a56ce212eb056ea89260321a4294231a68d2463fe990');
