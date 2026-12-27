-- What people are told about their own things is so (0444).
--
-- The app says things about private prayers, a guest pastor's details and a person's own record that the database did not
-- quite do. Nobody can see anything here that they could not before, except each person their own: the copy of their own
-- data has more of it in it.
--
--   * a private prayer request, once answered, stays with the pastors unless whoever asked shares it, as they are told when
--     they mark it. The people asked to pray for it, and a prayer list it is on, have it while it is open. A name goes on a
--     testimony only where the testimony is shared;
--   * a guest pastor removed for good takes the church's emails to them along: the log kept their name, address, days and
--     link. An email about a visit that is over is kept 30 days, as the ones about claims are;
--   * merging a new form into somebody already in the directory leaves them approved;
--   * a guest form is the pastor's own once it is signed, and not because the account that filled it in for them has gone;
--   * unlinking somebody from a family tells the family, as it does when an Admin does it. A son or daughter takes
--     themselves out of their parents' home, not a parent out of it;
--   * the copy of your own data has your expense claims, purchase requests, giving, staff hours, address, the family you wrote
--     in and the updates on your prayer requests.
--
-- Rows this touches: emails to guest pastors whose visit is already gone for good are deleted. Nothing is sent to anybody.

-- ---------------------------------------------------------------------------
-- Prayer
-- ---------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.prayer_may_see(uid uuid, r prayer_requests)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select uid is not null and (
    r.author_id = uid
    or public.prayer_pastoral(uid)
    or (
      public.can_open_page(uid, 'prayer')
      and (
        (r.kind = 'general' and r.status in ('open', 'answered'))
        or (r.kind = 'private' and r.status = 'answered' and r.shared)
      )
    )
    -- Asked to pray for it, or on a list it is on — until it is closed; a private one, until it is answered (0444).
    or (
      r.status <> 'closed'
      and (r.kind = 'general' or r.status = 'open')
      and (
        exists (select 1 from public.prayer_assignments a where a.request_id = r.id and a.user_id = uid)
        or exists (
          select 1 from public.prayer_list_items i join public.prayer_lists l on l.id = i.list_id
          where i.request_id = r.id and public.prayer_on_list(uid, l)
        )
      )
    )
  );
$function$;

CREATE OR REPLACE FUNCTION public.prayer_names_author(uid uuid, r prayer_requests)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select r.author_id = uid
    or public.prayer_pastoral(uid)
    or (r.status = 'answered' and r.testimony_named and (r.kind = 'general' or r.shared))
    or (r.status <> 'answered' and r.kind = 'general' and not r.anonymous)
    -- A private request, named by the pastor who passed it on.
    or (
      r.status <> 'answered' and r.kind = 'private'
      and (
        exists (select 1 from public.prayer_assignments a where a.request_id = r.id and a.user_id = uid and a.show_name)
        or exists (
          select 1 from public.prayer_list_items i join public.prayer_lists l on l.id = i.list_id
          where i.request_id = r.id and i.show_name and public.prayer_on_list(uid, l)
        )
      )
    );
$function$;

-- ---------------------------------------------------------------------------
-- Guest pastors
-- ---------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.guest_pastor_merge(p_keep uuid, p_gone uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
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
    -- Somebody the church already approved stays approved, whichever entry is kept (0444).
    pending = k.pending and g.pending,
    updated_at = now()
  where id = p_keep;
  delete from public.guest_pastors where id = p_gone;
end;
$function$;

CREATE OR REPLACE FUNCTION public.guest_form_view(p_token text)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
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
    -- By the signature, which only they can give: who filled it in is forgotten when that account goes (0444).
    'sent', v.answers ->> 'signed_name' is not null,
    'by_church', v.answers is not null and v.answers ->> 'signed_name' is null,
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

CREATE OR REPLACE FUNCTION public.guest_visit_answers_save(p_id uuid, p_answers jsonb)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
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
  if v.answers ->> 'signed_name' is not null then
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

CREATE OR REPLACE FUNCTION public.guest_form_submit(p_token text, p_answers jsonb, p_photo text DEFAULT NULL::text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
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
  first_time := v.answers ->> 'signed_name' is null;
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

CREATE OR REPLACE FUNCTION public.guest_pastor_mail_done(p_id uuid, p_ok boolean, p_detail text DEFAULT NULL::text)
 RETURNS void
 LANGUAGE sql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  update public.guest_pastor_mail
     set sent_at = case when p_ok then now() end,
         failed = case when p_ok then null else left(coalesce(p_detail, 'not sent'), 300) end
   where id = p_id;
  -- About a visit that is over or gone: kept a month, for looking into; then gone. One still to come keeps its
  -- own, so its card goes on saying when the link was sent (0444).
  delete from public.guest_pastor_mail m
   where m.created_at < now() - interval '30 days'
     and not exists (select 1 from public.guest_pastor_visits v where v.id = m.visit_id and public.guest_visit_open(v));
$function$;

-- A visit's emails are loosed from it when it is removed, and its bin entry says which they were (0397). When the entry goes
-- for good, by hand or by its time, they go. Put back, they are the visit's again by then, and stay.
create or replace function public.guest_bin_gone_takes_mail()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  delete from public.guest_pastor_mail m
   where m.visit_id is null
     and m.id in (select (e ->> 'id')::uuid from jsonb_array_elements(coalesce(old.data -> 'mail', '[]'::jsonb)) e);
  return null;
end;
$$;
revoke all on function public.guest_bin_gone_takes_mail() from public, anon, authenticated;

drop trigger if exists recycle_bin_guest_mail on public.recycle_bin;
create trigger recycle_bin_guest_mail
  after delete on public.recycle_bin
  for each row when (old.kind in ('guest_pastor', 'guest_visit'))
  execute function public.guest_bin_gone_takes_mail();

-- The ones left behind before this: no visit, and nothing in Recently deleted that could bring one back.
delete from public.guest_pastor_mail m
 where m.visit_id is null
   and not exists (
     select 1 from public.recycle_bin b, jsonb_array_elements(coalesce(b.data -> 'mail', '[]'::jsonb)) e
      where b.kind in ('guest_pastor', 'guest_visit') and (e ->> 'id')::uuid = m.id
   );

-- ---------------------------------------------------------------------------
-- Family
-- ---------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.remove_household_person(p_id uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  me uuid := auth.uid();
  hh uuid;
  who uuid;
  told uuid[];
begin
  select household_id, user_id into hh, who from public.household_members where id = p_id;
  if hh is null or not public.in_household(me, hh) then
    raise exception 'That person is not one you can remove.';
  end if;
  -- Somebody with an account (0444): the home's adults may unlink them, and anybody may take themselves out.
  if who is not null then
    if who <> me and public.home_of(me) is distinct from hh then
      raise exception 'Only the adults of that home can unlink somebody from it. You can unlink yourself.' using errcode = '42501';
    end if;
    select array_agg(user_id) into told from public.household_members
    where household_id = hh and user_id is not null and (kind = 'adult' or user_id = who);
  end if;
  delete from public.household_members where id = p_id;
  if who is not null then
    perform public.notify_people(told, 'family_link_answered', hh, 'Your family in the app has changed. Open your profile to see.');
  end if;
end;
$function$;

-- ---------------------------------------------------------------------------
-- The copy of your own data
-- ---------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.my_data()
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  me uuid := auth.uid();
  held jsonb := '{}'::jsonb;
  r record;
  found jsonb;
  label text;
begin
  if me is null then
    raise exception 'Sign in first.' using errcode = '42501';
  end if;

  -- Every table whose rows go when an account goes: those rows are that
  -- person's. One column at a time, so a table tied to the account twice
  -- (asked by, asked of) is read by each.
  for r in
    select cl.oid::regclass as tbl, cl.relname as name, a.attname as col,
           count(*) over (partition by cl.oid) as ties
      from pg_constraint c
      join pg_class cl on cl.oid = c.conrelid
      join pg_namespace n on n.oid = cl.relnamespace
      join pg_attribute a on a.attrelid = c.conrelid and a.attnum = c.conkey[1]
     where c.contype = 'f'
       and c.confdeltype = 'c'
       and array_length(c.conkey, 1) = 1
       and n.nspname = 'public'
       and c.confrelid in ('auth.users'::regclass, 'public.profiles'::regclass)
       -- The keys a browser was given to receive notifications, and the
       -- database's own bookkeeping: nothing a person gave or would read.
       and cl.relname <> all (array[
         'push_subscriptions', 'registration_order_undos', 'clock_in_reminded',
         'profile_completions', 'reception_event_limits'
       ])
     order by cl.relname, a.attname
  loop
    execute format(
      'select coalesce(jsonb_agg(to_jsonb(t)), ''[]''::jsonb) from %s t where t.%I = $1',
      r.tbl, r.col
    ) into found using me;
    if found <> '[]'::jsonb then
      label := case when r.ties > 1 then r.name || ' (' || r.col || ')' else r.name end;
      held := held || jsonb_build_object(label, found);
    end if;
  end loop;

  -- What stays with the church when an account goes, or hangs from a row of theirs, so the look above does not find it
  -- (0444). By name, and only ever through the person asking.
  held := held || coalesce((
    with claims as (
      select c.* from public.expense_claims c where c.raised_by = me or c.owed_to = me
    ), asked as (
      select p.* from public.purchase_requests p where p.requested_by = me or p.submitted_by = me
    ), giver as (
      select g.* from public.givers g where g.user_id = me
    ), staff as (
      select s.* from public.church_staff s where s.user_id = me
    )
    select jsonb_object_agg(x.name, x.found) from (
      -- Not the token: it opens the claim to whoever holds it. The bank details, and what was said and attached, on a
      -- claim somebody else raised for them are for whoever may see those on it, as in the app.
      select 'expense_claims' as name, (
        select jsonb_agg(to_jsonb(c) - 'status_token' - case when public.expense_claim_reads_bank(me, c.id) then '{}'::text[]
                                                             else array['account_name', 'sort_code', 'account_number', 'account_last4'] end)
        from claims c) as found
      union all select 'expense_claim_items', (select jsonb_agg(to_jsonb(i)) from public.expense_claim_items i where i.claim_id in (select id from claims))
      union all select 'expense_claim_files', (
        select jsonb_agg(to_jsonb(f)) from public.expense_claim_files f
        where f.claim_id in (select id from claims) and public.expense_claim_readable(me, f.claim_id)
          -- The bank's own page, for whoever may see it on the claim.
          and (f.kind is distinct from 'payment_proof' or public.expense_claim_reads_bank(me, f.claim_id)))
      union all select 'expense_claim_events', (select jsonb_agg(to_jsonb(e)) from public.expense_claim_events e where e.claim_id in (select id from claims) and public.expense_claim_readable(me, e.claim_id))
      union all select 'purchase_requests', (select jsonb_agg(to_jsonb(p)) from asked p)
      union all select 'givers', (select jsonb_agg(to_jsonb(g)) from giver g)
      union all select 'gift_aid_declarations', (select jsonb_agg(to_jsonb(d)) from public.gift_aid_declarations d where d.giver_id in (select id from giver))
      union all select 'gifts', (select jsonb_agg(to_jsonb(t)) from public.gifts t where t.giver_id in (select id from giver))
      union all select 'gift_reports', (select jsonb_agg(to_jsonb(t)) from public.gift_reports t where t.giver_id in (select id from giver))
      union all select 'church_staff', (select jsonb_agg(to_jsonb(s)) from staff s)
      union all select 'staff_shifts', (select jsonb_agg(to_jsonb(t)) from public.staff_shifts t where t.staff_id in (select id from staff))
      union all select 'staff_weeks', (select jsonb_agg(to_jsonb(t)) from public.staff_weeks t where t.staff_id in (select id from staff))
      union all select 'households', (select jsonb_agg(to_jsonb(h)) from public.households h where h.id = public.home_of(me))
      union all select 'household_members (written in)', (
        select jsonb_agg(to_jsonb(m)) from public.household_members m
        where m.user_id is null and (m.household_id = public.home_of(me) or (m.added_by = me and public.in_household(me, m.household_id))))
      union all select 'prayer_updates', (
        select jsonb_agg(to_jsonb(u)) from public.prayer_updates u join public.prayer_requests a on a.id = u.request_id where a.author_id = me)
    ) x where x.found is not null
  ), '{}'::jsonb);

  return jsonb_build_object(
    'made_at', now(),
    'about', 'What this app holds that is tied to your account: what is deleted when your account is, and your part of the records the church keeps.',
    'account', (
      select jsonb_build_object(
        'email', u.email,
        'created_at', u.created_at,
        'email_confirmed_at', u.email_confirmed_at,
        'last_sign_in_at', u.last_sign_in_at
      ) from auth.users u where u.id = me
    ),
    'tables', held
  );
end;
$function$;

select public.migration_done(444, '0444_what_people_are_told_is_so', '63ca54aee17c6f65397e46211d04ad7fa3c85fcd17a439c6aa74a41fbbb0f50d');
