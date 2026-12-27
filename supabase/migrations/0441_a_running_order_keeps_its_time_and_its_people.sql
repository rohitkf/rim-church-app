-- A running order keeps its time and its people (0441).
--
-- What was wrong, and what is true now:
--
--   * minutes added to a session, and a session skipped, were left out when a running order was moved about or a length
--     changed, so later sessions were given a start before the one before them had finished. Both are counted now, as the
--     page counts them, and what comes before the first session moved keeps the time it really started;
--   * the same two were left out of when a service ends, so a debrief, an issue or an after-service checklist could look
--     open and be refused, or the other way about. The page and the database now agree;
--   * moving a session in a template moved its name and not the people on it, so somebody was left on a different session.
--     Sessions are matched by name first, and by position only for what is left;
--   * moving a service to another day moves its sessions with it, in the same step;
--   * one service made from a template is made with its sessions, all at once, at the church's own time, as a repeat's are;
--   * a repeat whose first service is too far ahead to be made yet cannot be set up twice;
--   * a set list could still be changed after its service. It locks when the running order does;
--   * changing who leads a song wrote that list's key, link and words over newer ones in the song library. Only what was
--     changed is written.
--
-- No rows are changed by this file, and nobody is told anything.

-- 1. How long a session takes: its length and what it was given, or nothing when it was skipped.
CREATE OR REPLACE FUNCTION public.reorder_service_sessions(svc uuid, ids uuid[])
 RETURNS void
 LANGUAGE plpgsql
 SET search_path TO 'public'
AS $function$
declare
  i int;
  cursor_time timestamptz;
  dur int;
  was uuid[];
begin
  if coalesce(array_length(ids, 1), 0) <> (
    select count(*) from public.service_sessions where service_id = svc
  ) then
    raise exception 'a reorder needs every session of the service, once each';
  end if;
  if coalesce(array_length(ids, 1), 0) = 0 then
    return;
  end if;

  update public.service_sessions
     set order_index = -order_index
   where service_id = svc;
  if not found then
    raise exception 'cannot reorder this running order';
  end if;
  -- Read once the rows are held, so that somebody else moving one at the same moment is counted.
  select array_agg(id order by order_index desc) into was
  from public.service_sessions where service_id = svc;

  for i in 1..array_length(ids, 1) loop
    -- What comes before the first one moved keeps the time it really started: in a live service that is the record of it.
    if cursor_time is null and ids[i] = was[i] then
      update public.service_sessions set order_index = i where id = ids[i];
      continue;
    end if;
    if cursor_time is null then
      select start_time into cursor_time from public.service_sessions where id = was[i];
    end if;
    update public.service_sessions
       set order_index = i, start_time = cursor_time
     where id = ids[i] and service_id = svc
    returning case when skipped_at is null then coalesce(duration_minutes, 0) + coalesce(added_minutes, 0) else 0 end into dur;
    if not found then
      raise exception 'cannot reorder this running order';
    end if;
    cursor_time := cursor_time + make_interval(mins => coalesce(dur, 0));
  end loop;
end;
$function$;

CREATE OR REPLACE FUNCTION public.recalculate_session_chain()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  prev_start timestamptz;
  prev_duration int;
  r record;
begin
  select start_time, case when skipped_at is null then coalesce(duration_minutes, 0) + coalesce(added_minutes, 0) else 0 end
  into prev_start, prev_duration
  from public.service_sessions
  where service_id = new.service_id and order_index = new.order_index;

  for r in
    select id, case when skipped_at is null then coalesce(duration_minutes, 0) + coalesce(added_minutes, 0) else 0 end as takes
    from public.service_sessions
    where service_id = new.service_id and order_index > new.order_index
    order by order_index asc
  loop
    prev_start := prev_start + make_interval(mins => prev_duration);
    update public.service_sessions
      set start_time = prev_start
      where id = r.id;
    prev_duration := r.takes;
  end loop;

  return null;
end;
$function$;

-- 2. When a service ends: the last session that ran, with the time it was given.
CREATE OR REPLACE FUNCTION public.service_ended_at(svc_id uuid)
 RETURNS timestamp with time zone
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select coalesce(
    (select ended_at from public.services where id = svc_id),
    (select max(start_time + make_interval(mins => coalesce(duration_minutes, 0) + coalesce(added_minutes, 0)))
     from public.service_sessions where service_id = svc_id and skipped_at is null)
  );
$function$;

CREATE OR REPLACE FUNCTION public.service_has_finished(svc_id uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  with svc as (
    select ended_at, end_held_at from public.services where id = svc_id
  ),
  plan as (
    select max(start_time + make_interval(mins => coalesce(duration_minutes, 0) + coalesce(added_minutes, 0)))
             filter (where skipped_at is null) as ends,
           coalesce(bool_or(held_at is not null and skipped_at is null), false) as waiting
      from public.service_sessions
     where service_id = svc_id
  ),
  grace as (
    select make_interval(mins => (select edit_grace_minutes from public.app_settings)) as allowed
  )
  select coalesce(
    case
      -- The end was called: that is when it ended.
      when (select ended_at from svc) is not null
        then (select ended_at from svc) + (select allowed from grace) < now()
      -- Held open: a session not started yet, or the service not ended.
      when ((select end_held_at from svc) is not null or (select waiting from plan))
           and now() < (select ends from plan) + interval '6 hours'
        then false
      else (select ends from plan) + (select allowed from grace) < now()
    end,
    false
  );
$function$;

-- 3. A template's sessions, moved, take their people with them.
-- For each session of the first list, where it is in the second: the same name, then the same name but for its number
-- (a Worship that became Worship 1), then the same place, each taken once. Null for one that has gone.
create or replace function public.sessions_matched(p_from text[], p_to text[])
 returns integer[]
 language plpgsql
 immutable
 set search_path to 'public'
as $function$
declare
  place int[] := array_fill(null::int, array[coalesce(cardinality(p_from), 0)]);
begin
  for pass in 1 .. 3 loop
    for i in 1 .. coalesce(cardinality(p_from), 0) loop
      continue when place[i] is not null;
      place[i] := (
        select k from generate_subscripts(p_to, 1) as g(k)
        where array_position(place, k) is null
          and case pass
            when 1 then lower(btrim(p_to[k])) = lower(btrim(p_from[i]))
            when 2 then regexp_replace(lower(btrim(p_to[k])), '\s+\d+$', '') = regexp_replace(lower(btrim(p_from[i])), '\s+\d+$', '')
            else k = i
          end
        order by k limit 1
      );
    end loop;
  end loop;
  return place;
end;
$function$;
revoke all on function public.sessions_matched(text[], text[]) from public, anon, authenticated;

CREATE OR REPLACE FUNCTION public.save_service_template(p_id uuid, p_name text, p_start time without time zone, p_sessions jsonb, p_upcoming text DEFAULT 'keep'::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  tpl uuid := p_id;
  old_start time;
  old_names text[];
  old_mins int[];
  new_names text[];
  new_mins int[];
  n_new int;
  tz text := public.church_timezone();
  today date := (now() at time zone public.church_timezone())::date;
  svc record;
  ids uuid[];
  names text[];
  mins int[];
  starts timestamptz[];
  first_start timestamptz;
  exact boolean;
  changed boolean;
  hand boolean;
  i int;
  j int;
  place int[];
  was int[];
  n_svc int;
  updated int := 0;
  kept int := 0;
  untouched int := 0;
begin
  if not public.may(auth.uid(), 'svc.templates') then
    raise exception 'Changing templates is not open to you.' using errcode = '42501';
  end if;
  if p_upcoming not in ('keep', 'all', 'none') then
    raise exception 'Say keep, all or none for the upcoming services.' using errcode = '22023';
  end if;
  if btrim(coalesce(p_name, '')) = '' then
    raise exception 'A template needs a name.' using errcode = '22023';
  end if;
  if p_sessions is null or jsonb_typeof(p_sessions) <> 'array' then
    raise exception 'Send the sessions as a list.' using errcode = '22023';
  end if;

  select array_agg(btrim(e ->> 'session_name') order by o),
         array_agg((e ->> 'duration_minutes')::int order by o)
  into new_names, new_mins
  from jsonb_array_elements(p_sessions) with ordinality as x(e, o)
  where btrim(coalesce(e ->> 'session_name', '')) <> '';
  n_new := coalesce(cardinality(new_names), 0);

  if tpl is null then
    insert into public.service_templates (name, start_time) values (btrim(p_name), p_start) returning id into tpl;
  else
    select t.start_time into old_start from public.service_templates t where t.id = tpl for update;
    if not found then
      raise exception 'There is no such template.' using errcode = '22023';
    end if;
    select array_agg(session_name order by order_index), array_agg(duration_minutes order by order_index)
    into old_names, old_mins
    from public.service_template_sessions where template_id = tpl;
    update public.service_templates set name = btrim(p_name), start_time = p_start where id = tpl;
    delete from public.service_template_sessions where template_id = tpl;
  end if;

  if n_new > 0 then
    insert into public.service_template_sessions (template_id, order_index, session_name, duration_minutes)
    select tpl, g.k, new_names[g.k], new_mins[g.k] from generate_subscripts(new_names, 1) as g(k);
  end if;

  if p_id is null or p_upcoming = 'none' then
    return jsonb_build_object('id', tpl, 'updated', 0, 'kept', 0, 'untouched', 0);
  end if;

  for svc in
    select s.id, s.date from public.services s
    where s.series_id in (select id from public.service_series where template_id = tpl)
      and s.date >= today
    order by s.date
  loop
    if public.service_has_finished(svc.id)
       or exists (
         select 1 from public.service_sessions x
         where x.service_id = svc.id
           and (x.start_time <= now() or x.held_at is not null or x.skipped_at is not null)
       )
       or not public.may(auth.uid(), 'svc.sessions', null, svc.id) then
      untouched := untouched + 1;
      continue;
    end if;

    select array_agg(id order by order_index), array_agg(session_name order by order_index),
           array_agg(duration_minutes order by order_index), array_agg(start_time order by order_index)
    into ids, names, mins, starts
    from public.service_sessions where service_id = svc.id;
    n_svc := coalesce(cardinality(ids), 0);

    exact := names is not distinct from old_names and mins is not distinct from old_mins
      and (n_svc = 0 or (starts[1] at time zone tz)::time = old_start);
    changed := false;
    hand := not exact;

    if p_upcoming = 'all' or exact then
      -- The template's running order again. Each session keeps its own row, so the people on it move with it.
      place := public.sessions_matched(names, new_names);
      update public.service_sessions set order_index = -order_index where service_id = svc.id;
      for i in 1 .. n_svc loop
        if place[i] is null then
          delete from public.service_sessions where id = ids[i];
        else
          update public.service_sessions
          set order_index = place[i], session_name = new_names[place[i]], duration_minutes = new_mins[place[i]]
          where id = ids[i];
        end if;
      end loop;
      for j in 1 .. n_new loop
        if array_position(place, j) is null then
          insert into public.service_sessions (service_id, order_index, start_time, duration_minutes, session_name)
          values (svc.id, j, now(), new_mins[j], new_names[j]);
        end if;
      end loop;
      first_start := (svc.date + p_start) at time zone tz;
      changed := not exact or names is distinct from new_names or mins is distinct from new_mins or old_start is distinct from p_start;
      hand := false;
    else
      -- Only what still says what the template used to. A session only moved in the template stays where it is here.
      was := public.sessions_matched(names, old_names);
      place := public.sessions_matched(old_names, new_names);
      for i in 1 .. n_svc loop
        j := place[was[i]];
        continue when j is null;
        if names[i] = old_names[was[i]] and new_names[j] is distinct from names[i] then
          update public.service_sessions set session_name = new_names[j] where id = ids[i];
          changed := true;
        end if;
        if mins[i] = old_mins[was[i]] and new_mins[j] is distinct from mins[i] then
          update public.service_sessions set duration_minutes = new_mins[j] where id = ids[i];
          changed := true;
        end if;
      end loop;
      if n_svc > 0 and (starts[1] at time zone tz)::time = old_start and p_start is distinct from old_start then
        first_start := (svc.date + p_start) at time zone tz;
        changed := true;
      else
        first_start := starts[1];
      end if;
    end if;

    -- Start times: the first at its time, each after the one before.
    if first_start is not null then
      update public.service_sessions x
      set start_time = first_start + make_interval(mins => c.before)
      from (
        select id, coalesce(sum(duration_minutes + coalesce(added_minutes, 0)) over (order by order_index rows between unbounded preceding and 1 preceding), 0)::int as before
        from public.service_sessions where service_id = svc.id
      ) c
      where x.id = c.id and x.start_time is distinct from first_start + make_interval(mins => c.before);
    end if;

    if changed then updated := updated + 1; end if;
    if hand then kept := kept + 1; end if;
  end loop;

  return jsonb_build_object('id', tpl, 'updated', updated, 'kept', kept, 'untouched', untouched);
end;
$function$;

-- 4. A service moved to another day takes its sessions with it: the same times by the church's clock.
create or replace function public.service_day_moves_sessions()
 returns trigger
 language plpgsql
 security definer
 set search_path to 'public'
as $function$
declare
  tz text := public.church_timezone();
  days int;
begin
  select new.date - (min(start_time) at time zone tz)::date into days
  from public.service_sessions where service_id = new.id;
  update public.service_sessions
     set start_time = ((start_time at time zone tz) + make_interval(days => days)) at time zone tz
   where service_id = new.id and days <> 0;
  return null;
end;
$function$;
revoke all on function public.service_day_moves_sessions() from public, anon, authenticated;

create trigger services_day_moves_sessions
  after update of date on public.services
  for each row when (old.date is distinct from new.date)
  execute function public.service_day_moves_sessions();

-- 5. One service, with its template's sessions, or neither.
create or replace function public.create_service(p_date date, p_name text, p_template uuid default null)
 returns uuid
 language plpgsql
 security definer
 set search_path to 'public'
as $function$
declare
  made uuid;
begin
  if not public.may(auth.uid(), 'svc.manage') then
    raise exception 'Creating services is not open to you.' using errcode = '42501';
  end if;
  if p_date is null or btrim(coalesce(p_name, '')) = '' then
    raise exception 'A service needs a date and a name.' using errcode = '22023';
  end if;
  if exists (select 1 from public.services where date = p_date and service_type = btrim(p_name)) then
    raise exception 'A service of that name already exists on that date.' using errcode = '22023';
  end if;

  insert into public.services (date, service_type, template_id)
  values (p_date, btrim(p_name), p_template)
  returning id into made;

  insert into public.service_sessions (service_id, order_index, start_time, duration_minutes, session_name)
  select
    made,
    ts.order_index,
    ((p_date + t.start_time) at time zone public.church_timezone())
      + make_interval(mins => coalesce(sum(ts.duration_minutes) over (
          order by ts.order_index rows between unbounded preceding and 1 preceding
        ), 0)::int),
    ts.duration_minutes,
    ts.session_name
  from public.service_templates t
  join public.service_template_sessions ts on ts.template_id = t.id
  where t.id = p_template;

  return made;
end;
$function$;
revoke all on function public.create_service(date, text, uuid) from public, anon;
grant execute on function public.create_service(date, text, uuid) to authenticated;
select public.make_repeat_safe('public.create_service(date, text, uuid)'::regprocedure);

-- 6. A repeat that has not made its first service yet is there all the same.
CREATE OR REPLACE FUNCTION public.create_service_series(first_date date, service_name text, how_often text, template uuid DEFAULT NULL::uuid)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  series uuid;
  first_service uuid;
begin
  if not public.may(auth.uid(), 'svc.repeat') then
    raise exception 'Setting services to repeat is not open to you.' using errcode = '42501';
  end if;
  if exists (
    select 1 from public.services where date = first_date and service_type = btrim(service_name)
  ) then
    raise exception 'There is already a % on that date.', btrim(service_name) using errcode = '23505';
  end if;

  if exists (
    select 1 from public.service_series
    where service_type = btrim(service_name) and anchor_date = first_date
      and stopped_at is null and generated_through < anchor_date
  ) then
    raise exception 'A repeat of % starting on that date is already saved.', btrim(service_name) using errcode = '22023';
  end if;

  insert into public.service_series
    (service_type, template_id, frequency, anchor_date, generated_through, created_by)
  values
    (btrim(service_name), template, how_often, first_date, first_date - 1, auth.uid())
  returning id into series;

  perform public.extend_service_series(series);

  select id into first_service
  from public.services
  where series_id = series and date = first_date;
  return first_service;
end;
$function$;

-- 7. A set list locks when its running order does.
alter policy set_list_items_write_insert on public.set_list_items
  with check (public.can_edit_set_list(auth.uid()) and not public.service_has_finished(service_id));
alter policy set_list_items_write_update on public.set_list_items
  using (public.can_edit_set_list(auth.uid()) and not public.service_has_finished(service_id))
  with check (public.can_edit_set_list(auth.uid()) and not public.service_has_finished(service_id));
alter policy set_list_items_write_delete on public.set_list_items
  using (public.can_edit_set_list(auth.uid()) and not public.service_has_finished(service_id));

-- 8. The song library learns what was changed on a set list, and only that.
CREATE OR REPLACE FUNCTION public.song_into_library()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  sung date;
  -- A song new to this list, or renamed into another: all of it is news. Otherwise only what was changed.
  fresh boolean := tg_op = 'INSERT'
    or lower(regexp_replace(btrim(new.title), '\s+', ' ', 'g')) <> lower(regexp_replace(btrim(old.title), '\s+', ' ', 'g'));
begin
  select date into sung from public.services where id = new.service_id;
  insert into public.songs as s (title, song_key, link, lyrics, last_sung_on, times_sung)
  values (btrim(new.title), new.song_key, new.link, new.lyrics, sung,
          case when tg_op = 'INSERT' then 1 else 0 end)
  on conflict (title_key) do update
  -- The latest spelling of it ("Goodness of God", not "goodness of god").
  set title = case when fresh or new.title is distinct from old.title then excluded.title else s.title end,
      song_key = case when fresh or new.song_key is distinct from old.song_key then coalesce(excluded.song_key, s.song_key) else s.song_key end,
      link = case when fresh or new.link is distinct from old.link then coalesce(excluded.link, s.link) else s.link end,
      lyrics = case when fresh or new.lyrics is distinct from old.lyrics then coalesce(excluded.lyrics, s.lyrics) else s.lyrics end,
      last_sung_on = greatest(s.last_sung_on, excluded.last_sung_on),
      times_sung = s.times_sung + excluded.times_sung,
      updated_at = now();
  return new;
end;
$function$;

drop trigger set_list_items_into_library on public.set_list_items;
create trigger set_list_items_into_library
  after insert on public.set_list_items
  for each row execute function public.song_into_library();
create trigger set_list_items_change_into_library
  after update of title, song_key, link, lyrics on public.set_list_items
  for each row when (
    old.title is distinct from new.title or old.song_key is distinct from new.song_key
    or old.link is distinct from new.link or old.lyrics is distinct from new.lyrics
  )
  execute function public.song_into_library();

select public.migration_done(441, '0441_a_running_order_keeps_its_time_and_its_people', 'fff199b9183b12d8256836032074572762999e876999aa09b1b52ceae55e83fc');
