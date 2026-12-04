/*
 * 0375 -- one day of a repeating diary entry can be changed or taken out by itself
 *
 * The Owner, 4 December 2026, of the Pastor's Diary: "i hope pastor can
 * choose certain times of the day and make them as unavailable so that
 * people don't try and book that time slots of pastor. Also i hope that he
 * has ability to repeat those things as well as make changes to single item
 * of a repeating thing as well... Same like in church calender".
 *
 * The first two were there (0354, 0362): time marked Unavailable is taken
 * out of what anybody can ask for, and an entry repeats every day, every
 * weekday, every week or every other week until a day.
 *
 * The third was not. A repeating entry is one row, so changing it changed
 * every day of it and deleting it deleted them all: a Pastor with "Day off,
 * every Monday" could not work one Monday without losing the rest.
 *
 *   * diary_entries.repeat_except: the days a repeat skips. Empty or null
 *     is none. diary_occurrences() leaves those days out, and everything
 *     that asks when a keeper is free or busy asks it (diary_free_ranges,
 *     diary_book_decide), so a Monday taken out of a day off can be booked
 *     and one taken out of free time cannot.
 *   * diary_repeat_change(): the two writes a change to part of a repeat
 *     takes, as one. "Only this one" skips the day and, when it is a change
 *     and not a removal, writes that day as an entry of its own. "This one
 *     and every one after it" ends the repeat the day before and writes
 *     what follows as a new entry. Done from the app as two requests, a
 *     failure between them would leave a day doubled or a run lost.
 *
 * The function runs as the caller: row security on diary_entries decides
 * who may, as it does for every other write to a diary (0356). It gives no
 * right anybody lacked.
 *
 * The column is nullable on purpose. An entry in Recently deleted from
 * before today has no such key, and is put back with every column named
 * (0359): "not null" would refuse it.
 */

alter table public.diary_entries add column if not exists repeat_except date[];

alter table public.diary_entries drop constraint if exists diary_entries_repeat_except_check;
alter table public.diary_entries add constraint diary_entries_repeat_except_check
  check (repeat_except is null or cardinality(repeat_except) <= 400);

comment on column public.diary_entries.repeat_except is
  'The days, in church time, that a repeating entry skips (0375). Null or empty is none.';

-- 1 -- when an entry falls ---------------------------------------------------------------------
-- As 0362 left it, less the days the entry skips.
create or replace function public.diary_occurrences(p_keeper uuid, p_from timestamptz, p_to timestamptz)
returns table(entry_id uuid, kind text, starts_at timestamptz, ends_at timestamptz, all_day boolean)
language sql
stable
security definer
set search_path = public
as $function$
  with e as (
    select d.id, d.kind, d.all_day, d.repeat_weekly_until, d.repeat_days, d.repeat_every, d.repeat_except,
           (d.starts_at at time zone public.church_timezone()) as local_start,
           d.ends_at - d.starts_at as len
    from public.diary_entries d
    where d.owner_id = p_keeper
      and d.starts_at < p_to
      and (d.repeat_weekly_until is not null or d.ends_at > p_from)
  ),
  days as (
    select e.*, g::date as day
    from e, generate_series(
      greatest(e.local_start::date, (p_from at time zone public.church_timezone())::date - 32),
      least(coalesce(e.repeat_weekly_until, e.local_start::date), (p_to at time zone public.church_timezone())::date),
      interval '1 day') g
  ),
  hits as (
    select id, kind, all_day, len, (day + local_start::time) at time zone public.church_timezone() as at
    from days
    where (day = local_start::date
           or (repeat_weekly_until is not null
               and extract(isodow from day)::smallint = any (coalesce(repeat_days, array[extract(isodow from local_start)::smallint]))
               and ((day - (local_start::date - (extract(isodow from local_start)::int - 1))) / 7) % repeat_every = 0))
      and (repeat_weekly_until is null or repeat_except is null or day <> all (repeat_except))
  )
  select id, kind, at, at + len, all_day
  from hits
  where at < p_to and at + len > p_from
  order by at
$function$;

revoke all on function public.diary_occurrences(uuid, timestamptz, timestamptz) from public, anon, authenticated;

-- 2 -- changing part of a repeat ---------------------------------------------------------------
-- p_only: that day alone, or that day and every one after it. p_new: what to write in its place,
-- as the app writes an entry; null takes it out and writes nothing. Answers the new entry's id.
create or replace function public.diary_repeat_change(p_entry uuid, p_day date, p_only boolean, p_new jsonb)
returns uuid
language plpgsql
security invoker
set search_path = public
as $function$
declare
  e public.diary_entries%rowtype;
  first_day date;
  made uuid;
begin
  -- Row security: an entry in a diary the caller may not write is not found.
  select * into e from public.diary_entries where id = p_entry for update;
  if not found then
    raise exception 'That entry is not in the diary any more.';
  end if;
  if e.repeat_weekly_until is null then
    raise exception 'That entry does not repeat.';
  end if;
  first_day := (e.starts_at at time zone public.church_timezone())::date;
  if p_day is null or p_only is null or p_day < first_day or p_day > e.repeat_weekly_until then
    raise exception 'That day is not one of the days it repeats on.';
  end if;

  if p_only then
    update public.diary_entries
       set repeat_except = (select array_agg(distinct x order by x) from unnest(coalesce(e.repeat_except, '{}') || p_day) x),
           updated_at = now()
     where id = e.id;
  else
    if p_day = first_day then
      raise exception 'From its first day on is the whole entry: change or delete the entry itself.';
    end if;
    update public.diary_entries set repeat_weekly_until = p_day - 1, updated_at = now() where id = e.id;
  end if;

  if p_new is not null then
    insert into public.diary_entries
      (owner_id, kind, title, starts_at, ends_at, all_day, place, notes, repeat_weekly_until, repeat_days, repeat_every, repeat_except)
    values (
      e.owner_id,
      p_new->>'kind',
      p_new->>'title',
      (p_new->>'starts_at')::timestamptz,
      (p_new->>'ends_at')::timestamptz,
      coalesce((p_new->>'all_day')::boolean, false),
      nullif(p_new->>'place', ''),
      nullif(p_new->>'notes', ''),
      -- One day by itself does not repeat, whatever was sent.
      case when p_only then null else (p_new->>'repeat_weekly_until')::date end,
      case when p_only or jsonb_typeof(p_new->'repeat_days') is distinct from 'array' then null
           else (select array_agg(v::smallint) from jsonb_array_elements_text(p_new->'repeat_days') v) end,
      case when p_only then 1 else coalesce((p_new->>'repeat_every')::smallint, 1) end,
      -- What follows keeps the days already taken out of it.
      case when p_only then null else (select array_agg(x order by x) from unnest(e.repeat_except) x where x >= p_day) end)
    returning id into made;
  end if;
  return made;
end;
$function$;

revoke all on function public.diary_repeat_change(uuid, date, boolean, jsonb) from public, anon;
grant execute on function public.diary_repeat_change(uuid, date, boolean, jsonb) to authenticated;

notify pgrst, 'reload schema';
select public.migration_done(375, '0375_one_day_of_a_repeating_diary_entry', '31474de28f239ce02058b388a97fd6fe65a8ad983923f6c9b428ea9b56e97b94');
