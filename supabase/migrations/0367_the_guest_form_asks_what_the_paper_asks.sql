/*
 * 0367 -- the guest form asks what the paper asks, and the church can fill it in
 *
 * The Owner, 3 December 2026, with a picture of the church's "Guest Pastors'
 * To Do Form": "we aren't collecting all the data as per the image i sent
 * you. And the contact number doesn't support worldwide ones."
 *
 * Read against the paper, the form (0366) left out:
 *   - where they arrive from and where they go on to ("Arrival Date: 23rd
 *     Aug 19.00 from Newtown", "Departure Date: 25th Aug 18.00 to Leicester");
 *   - "Accessibility requirements" as a box to tick, not only words;
 *   - a signature: the paper has a line to sign on, and the form took a
 *     typed name alone. A drawn one is kept as the pen's path.
 * The headings and the confirmation's wording are the page's (lib/guestForm);
 * nothing here holds them.
 *
 * And nobody could put a form in but the pastor. A form that came back on
 * paper, or the record of a visit long over, had nowhere to go. Whoever
 * keeps the directory can now fill a visit's form in for them
 * (guest_visit_answers_save): never over one the pastor signed and sent
 * themselves, and with no confirmation or signature, which are the
 * pastor's to give. The pastor opening their link finds it filled in and
 * is asked to check it, sign and send; from then it is theirs.
 *
 * The phone number needed nothing here: the column takes any number of 5
 * to 30 characters. The page now asks for it with the country beside it.
 *
 * Idempotent.
 */

-- Who filled the form in, when it was not the pastor through their link.
alter table public.guest_pastor_visits
  add column if not exists answers_by uuid references public.profiles(id) on delete set null;
comment on column public.guest_pastor_visits.answers_by is
  'Whoever at the church filled the form in for the pastor. Null: the pastor sent it from their link, or nobody has.';

-- 1 -- what the form may hold ---------------------------------------------------------------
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

-- 2 -- the form behind the link --------------------------------------------------------------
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
  -- The first time they send it themselves, whether or not the church had filled it in for them.
  first_time := v.answers is null or v.answers_by is not null;
  update public.guest_pastor_visits set
    answers = a,
    answers_by = null,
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

-- 3 -- the church fills it in for them -------------------------------------------------------
create or replace function public.guest_visit_answers_save(p_id uuid, p_answers jsonb)
returns void
language plpgsql
security definer
set search_path = public
as $function$
declare
  v public.guest_pastor_visits;
  a jsonb;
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
  if a ->> 'arrival' is not null and a ->> 'departure' is not null and (a ->> 'departure')::timestamp < (a ->> 'arrival')::timestamp then
    raise exception 'The departure is before the arrival. Please check the two.';
  end if;
  update public.guest_pastor_visits set
    answers = a,
    answers_by = auth.uid(),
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

select public.migration_done(367, '0367_the_guest_form_asks_what_the_paper_asks', '3c105452da565278b31fb8dbda683a230b612597a0eac35bf49a62f5e1cc501c');
