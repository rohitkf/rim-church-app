/*
 * 0368 -- a visit the pastor dates: send the form, and they say the days
 *
 * The Owner, 3 December 2026: "How about we also have the option where the
 * ADD THE VISIT can be like a form which we can send them via the link and
 * then they can fill things out and it gets saved here".
 *
 * Until now a visit needed its first and last day before it had a link,
 * so the church had to know the days to ask for anything. Often it does
 * not: the pastor is invited, and tells the church when they can come.
 *
 * A visit can now be added with no days ("ask them"). It has a link like
 * any other. Its form must give the day they arrive and the day they
 * leave, and the visit takes those as its days: the first time it is
 * sent, and again each time they change it, for as long as the days are
 * theirs to say (`days_theirs`). The church setting the days itself, in
 * "Change the visit", ends that: from then the form no longer moves them.
 *
 *   - An arrival or a departure can be a day alone, without a time
 *     ("2026-12-03"): somebody asked when they are coming often knows the
 *     day and not yet the train. A departure with no time is the end of
 *     its day when it is set against the arrival.
 *   - A link with no days behind it cannot close "when the visit is over".
 *     It closes 180 days after the visit was added. One with days closes
 *     the day after the last of them, as before.
 *   - Days in the past, or more than two years off, are refused on the
 *     pastor's form: that is a wrong year, and a past visit would close
 *     the form on them with no way back.
 *
 * guest_visit_save() gains p_ask. The old six-argument one is dropped so
 * there is one function of that name; a page still sending six arguments
 * reaches the new one, whose seventh defaults to false.
 *
 * Idempotent.
 */

alter table public.guest_pastor_visits alter column from_date drop not null;
alter table public.guest_pastor_visits alter column to_date drop not null;
alter table public.guest_pastor_visits add column if not exists days_theirs boolean not null default false;
comment on column public.guest_pastor_visits.days_theirs is
  'The days are the pastor''s to say on the form: the visit takes its first and last day from their arrival and departure. False once the church sets the days itself.';
alter table public.guest_pastor_visits drop constraint if exists guest_pastor_visits_days_both_or_neither;
alter table public.guest_pastor_visits add constraint guest_pastor_visits_days_both_or_neither
  check ((from_date is null) = (to_date is null));
-- A visit with no days is one waiting for the pastor to say them, never one that simply has none.
alter table public.guest_pastor_visits drop constraint if exists guest_pastor_visits_no_days_means_asked;
alter table public.guest_pastor_visits add constraint guest_pastor_visits_no_days_means_asked
  check (from_date is not null or days_theirs);

-- 1 -- when a visit's form is open -----------------------------------------------------------
-- Until the visit is over; or, with no days yet, for 180 days from when it was added.
create or replace function public.guest_visit_open(v public.guest_pastor_visits)
returns boolean
language sql
stable
set search_path = public
as $function$
  select case
    when v.to_date is not null then v.to_date >= public.guest_today()
    else v.created_at > now() - interval '180 days'
  end
$function$;
revoke all on function public.guest_visit_open(public.guest_pastor_visits) from public, anon, authenticated;

-- "2026-12-03T14:30" as it is; "2026-12-03" as the start of that day, or its end for a departure.
create or replace function public.guest_when(p text, p_end boolean)
returns timestamp
language sql
immutable
set search_path = public
as $function$
  select case
    when p is null then null
    when position('T' in p) > 0 then p::timestamp
    when p_end then p::date + interval '1 day' - interval '1 minute'
    else p::date::timestamp
  end
$function$;
revoke all on function public.guest_when(text, boolean) from public, anon, authenticated;

-- 2 -- adding a visit, with its days or asking for them ---------------------------------------
drop function if exists public.guest_visit_save(uuid, uuid, text, date, date, text);
create or replace function public.guest_visit_save(
  p_id uuid, p_pastor uuid, p_occasion text, p_from date, p_to date, p_notes text, p_ask boolean default false
)
returns uuid
language plpgsql
security definer
set search_path = public
as $function$
declare
  saved uuid;
  was public.guest_pastor_visits;
begin
  perform public.guest_keeper();
  if coalesce(p_ask, false) then
    -- The days are the pastor's to say. Whatever days the visit has stay as they are.
    if p_id is null then
      if not exists (select 1 from public.guest_pastors where id = p_pastor) then
        raise exception 'That pastor is no longer in the directory.';
      end if;
      insert into public.guest_pastor_visits (pastor_id, occasion, from_date, to_date, days_theirs, notes, created_by)
      values (p_pastor, nullif(btrim(coalesce(p_occasion, '')), ''), null, null, true, nullif(btrim(coalesce(p_notes, '')), ''), auth.uid())
      returning id into saved;
    else
      select * into was from public.guest_pastor_visits where id = p_id for update;
      if was.id is null then
        raise exception 'That visit is no longer in the directory.';
      end if;
      if not was.days_theirs then
        raise exception 'This visit has days the church set. Add a new visit to ask them for the days.';
      end if;
      update public.guest_pastor_visits set
        occasion = nullif(btrim(coalesce(p_occasion, '')), ''),
        notes = nullif(btrim(coalesce(p_notes, '')), ''),
        updated_at = now()
      where id = p_id
      returning id into saved;
    end if;
    return saved;
  end if;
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
      -- The church has said the days: the form no longer moves them.
      days_theirs = false,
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
revoke all on function public.guest_visit_save(uuid, uuid, text, date, date, text, boolean) from public, anon;
grant execute on function public.guest_visit_save(uuid, uuid, text, date, date, text, boolean) to authenticated;

-- 3 -- emailing the link ----------------------------------------------------------------------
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
  if not public.guest_visit_open(v) then
    raise exception 'That visit''s form is closed: the visit is over, or its link is too old. Add a new visit to send a new one.';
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
revoke all on function public.guest_visit_send(uuid) from public, anon;
grant execute on function public.guest_visit_send(uuid) to authenticated;

-- 4 -- the form -------------------------------------------------------------------------------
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
      ('other_needs', 1000), ('signed_name', 120),
      -- Where they are coming from and going on to: "19.00 from Newtown", "18.00 to Leicester" (0367).
      ('arrival_from', 160), ('departure_to', 160)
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
  -- When they arrive and leave, as their own clock says it: "2026-12-03T14:30", or the day alone
  -- where the time is not known yet ("2026-12-03", 0368).
  foreach k in array array['arrival', 'departure'] loop
    v := nullif(btrim(coalesce(p ->> k, '')), '');
    if v is not null then
      if v !~ '^\d{4}-\d{2}-\d{2}(T\d{2}:\d{2})?$' then
        raise exception 'Give your arrival and departure as a day, with the time if you know it.';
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
  foreach k in array array['assist_booking', 'assist_local', 'accessibility_needed', 'confirmed'] loop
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
  -- A signature drawn on the form: the pen's path and nothing else, on a pad 600 by 160.
  v := nullif(btrim(coalesce(p ->> 'signature', '')), '');
  if v is not null then
    if char_length(v) > 12000 or v !~ '^M[0-9]{1,3} [0-9]{1,3}( [ML][0-9]{1,3} [0-9]{1,3})*$' then
      raise exception 'The signature did not arrive whole. Please clear it and sign again.';
    end if;
    made := made || jsonb_build_object('signature', v);
  end if;
  return made;
end;
$function$;
revoke all on function public.guest_form_clean(jsonb) from public, anon, authenticated;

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
                             'arrival_from', 'departure_to', 'signature']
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
    -- The days are theirs to say: the form asks for them and the visit takes them (0368).
    'asks_days', v.days_theirs,
    -- Sent by them. A form the church filled in for them is theirs to check, sign and send (0367).
    'sent', v.answers is not null and v.answers_by is null,
    'by_church', v.answers is not null and v.answers_by is not null,
    'sent_at', v.answered_at,
    'from_last_time', v.answers is null and earlier is not null,
    'has_photo', g.photo_path is not null,
    'answers', filled
  );
end;
$function$;
revoke all on function public.guest_form_view(text) from public;
grant execute on function public.guest_form_view(text) to anon, authenticated;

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
     where v.token = split_part(p_name, '/', 2) and public.guest_visit_open(v)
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
revoke all on function public.guest_form_may_upload(text) from public;
grant execute on function public.guest_form_may_upload(text) to anon, authenticated;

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

create or replace function public.guest_visit_answers_save(p_id uuid, p_answers jsonb)
returns void
language plpgsql
security definer
set search_path = public
as $function$
declare
  v public.guest_pastor_visits;
  a jsonb;
  first_day date;
  last_day date;
begin
  perform public.guest_keeper();
  select * into v from public.guest_pastor_visits where id = p_id for update;
  if v.id is null then
    raise exception 'That visit is no longer there.';
  end if;
  if v.answers is not null and v.answers_by is null then
    raise exception 'They sent this form themselves, signed. Ask them to change it from their link, or write what is different in your notes.';
  end if;
  -- The confirmation and the signature are the pastor's to give, never the church's for them.
  a := public.guest_form_clean(p_answers) - array['confirmed', 'signed_name', 'signed_on', 'signature'];
  if a = '{}'::jsonb then
    raise exception 'Nothing is filled in yet.';
  end if;
  if a ->> 'email' is not null and (a ->> 'email') !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then
    raise exception 'That email does not look right. Please check it.';
  end if;
  if a ->> 'phone' is not null and char_length(a ->> 'phone') < 5 then
    raise exception 'That phone number looks too short. Please check it.';
  end if;
  if a ->> 'arrival' is not null and a ->> 'departure' is not null
     and public.guest_when(a ->> 'departure', true) < public.guest_when(a ->> 'arrival', false) then
    raise exception 'The departure is before the arrival. Please check the two.';
  end if;
  -- A visit whose days were theirs to say takes them from what the church writes in, where both are there.
  if v.days_theirs and a ->> 'arrival' is not null and a ->> 'departure' is not null then
    first_day := left(a ->> 'arrival', 10)::date;
    last_day := left(a ->> 'departure', 10)::date;
    if last_day - first_day > 120 then
      raise exception 'A visit is four months at most. Please check the two days.';
    end if;
  end if;
  update public.guest_pastor_visits set
    answers = a,
    answers_by = auth.uid(),
    from_date = coalesce(first_day, from_date),
    to_date = coalesce(last_day, to_date),
    submitted_at = coalesce(submitted_at, now()),
    answered_at = now(),
    updated_at = now()
  where id = v.id;
  -- How to reach them now is how the church has them down, as when they send it themselves.
  update public.guest_pastors set
    email = coalesce(lower(a ->> 'email'), email),
    phone = coalesce(a ->> 'phone', phone),
    home_church = coalesce(a ->> 'home_church', home_church),
    place = coalesce(a ->> 'place', place),
    updated_at = now()
  where id = v.pastor_id;
end;
$function$;
revoke all on function public.guest_visit_answers_save(uuid, jsonb) from public, anon;
grant execute on function public.guest_visit_answers_save(uuid, jsonb) to authenticated;

select public.migration_done(368, '0368_a_visit_the_pastor_dates', 'fd3808710ef37e004dcac0054e8877dcea58ebe2ca7ae4546ffcf87e13fd811b');
