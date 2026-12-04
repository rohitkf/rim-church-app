/*
 * 0369 -- more than one phone number for a guest pastor
 *
 * The Owner, 3 December 2026: "do we give option to enter multiple numbers
 * as well ? Like personal, office, work, home etc ?", and then "Multiple
 * phone numbers(optional) is a yes".
 *
 * A pastor had one number, as the paper form has one line for it. They
 * now have that one and up to two more, each said to be what it is: a
 * mobile, a WhatsApp number, an office, a home, or something else. For
 * somebody coming from abroad the number that is rung and the number that
 * is messaged are often not the same one.
 *
 * The main number is unchanged and is still the only one a returning
 * pastor is matched by (guest_pastor_alike): an office line is shared, and
 * matching on it would join two people who work in one building.
 *
 * Kept as a list on the pastor (`more_phones`) and in a visit's answers
 * under the same name: [{"label": "whatsapp", "number": "+919847012345"}].
 * guest_phones_clean() is the one place that says what a list may hold.
 *
 * The pastor's form sets the list where it sends one, like the main
 * number: it never clears what the church has by sending none, since a
 * page loaded before this would send none. The church clears it on the
 * pastor's own sheet.
 *
 * guest_pastor_save() gains p_more_phones; the nine-argument one is
 * dropped so there is one function of that name, and a page still sending
 * nine reaches the new one, whose tenth defaults to null (leave as is).
 *
 * Idempotent.
 */

alter table public.guest_pastors
  add column if not exists more_phones jsonb not null default '[]'::jsonb;
comment on column public.guest_pastors.more_phones is
  'Other numbers besides `phone`, two at most: [{"label": "mobile|whatsapp|office|home|other", "number": text}]. Never used to match a returning pastor.';
alter table public.guest_pastors drop constraint if exists guest_pastors_more_phones_is_a_short_list;
alter table public.guest_pastors add constraint guest_pastors_more_phones_is_a_short_list
  check (jsonb_typeof(more_phones) = 'array' and jsonb_array_length(more_phones) <= 2);

-- 1 -- what a list of other numbers may hold ------------------------------------------------
-- Each a label from the list and a number of 5 to 30 characters; one with no number is left out.
create or replace function public.guest_phones_clean(p jsonb)
returns jsonb
language plpgsql
immutable
set search_path = public
as $function$
declare
  made jsonb := '[]'::jsonb;
  item jsonb;
  label_ text;
  number_ text;
begin
  if p is null or jsonb_typeof(p) = 'null' then
    return made;
  end if;
  if jsonb_typeof(p) <> 'array' then
    raise exception 'The other phone numbers did not arrive whole. Please try again.';
  end if;
  for item in select * from jsonb_array_elements(p) loop
    if jsonb_typeof(item) <> 'object' then
      raise exception 'The other phone numbers did not arrive whole. Please try again.';
    end if;
    number_ := nullif(btrim(coalesce(item ->> 'number', '')), '');
    continue when number_ is null;
    label_ := coalesce(nullif(item ->> 'label', ''), 'other');
    if label_ not in ('mobile', 'whatsapp', 'office', 'home', 'other') then
      raise exception 'Choose what each phone number is from the list.';
    end if;
    if char_length(number_) < 5 or char_length(number_) > 30 then
      raise exception 'One of the phone numbers does not look right. Please check it.';
    end if;
    made := made || jsonb_build_array(jsonb_build_object('label', label_, 'number', number_));
  end loop;
  if jsonb_array_length(made) > 2 then
    raise exception 'Two other phone numbers at most.';
  end if;
  return made;
end;
$function$;
revoke all on function public.guest_phones_clean(jsonb) from public, anon, authenticated;

-- 2 -- the church's own entry of a pastor ----------------------------------------------------
drop function if exists public.guest_pastor_save(uuid, text, text, text, text, text, text, text, boolean);
create or replace function public.guest_pastor_save(
  p_id uuid, p_title text, p_name text, p_email text, p_phone text, p_home_church text, p_place text, p_notes text,
  p_anyway boolean default false,
  -- Their other numbers (0369). Null leaves them as they are; a list, even an empty one, is the list.
  p_more_phones jsonb default null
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
  more_ jsonb := case when p_more_phones is null then null else public.guest_phones_clean(p_more_phones) end;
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
    insert into public.guest_pastors (title, name, email, phone, more_phones, home_church, place, notes, guest_id, created_by)
    values (
      nullif(btrim(coalesce(p_title, '')), ''), btrim(p_name), email_, phone_, coalesce(more_, '[]'::jsonb),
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
    more_phones = coalesce(more_, more_phones),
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
revoke all on function public.guest_pastor_save(uuid, text, text, text, text, text, text, text, boolean, jsonb) from public, anon;
grant execute on function public.guest_pastor_save(uuid, text, text, text, text, text, text, text, boolean, jsonb) to authenticated;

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
    -- The one kept keeps its other numbers; with none, it takes the other's.
    more_phones = case when k.more_phones <> '[]'::jsonb then k.more_phones else g.more_phones end,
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
revoke all on function public.guest_pastor_merge(uuid, uuid) from public, anon;
grant execute on function public.guest_pastor_merge(uuid, uuid) to authenticated;

-- 3 -- the form ------------------------------------------------------------------------------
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
  -- Their other numbers, each with what it is: two at most (0369).
  if p ? 'more_phones' then
    diet := public.guest_phones_clean(p -> 'more_phones');
    if diet <> '[]'::jsonb then
      made := made || jsonb_build_object('more_phones', diet);
    end if;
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
    more_phones = coalesce(a -> 'more_phones', more_phones),
    home_church = coalesce(a ->> 'home_church', home_church),
    place = coalesce(a ->> 'place', place),
    updated_at = now()
  where id = v.pastor_id;
end;
$function$;
revoke all on function public.guest_visit_answers_save(uuid, jsonb) from public, anon;
grant execute on function public.guest_visit_answers_save(uuid, jsonb) to authenticated;

select public.migration_done(369, '0369_more_than_one_phone_number_for_a_guest_pastor', '9a92d0fea123fda104453adf3662c3f0569c2f96ccd57b275567fbf61a123b18');
