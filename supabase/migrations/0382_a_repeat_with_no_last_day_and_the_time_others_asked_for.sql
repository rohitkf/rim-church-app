/*
 * 0382 -- the Pastor's Diary: a repeat with no last day, shorter meetings,
 *         and the time somebody else has asked for
 *
 * The Owner, 10 December 2026, going through the diary point by point:
 *
 *   "pastor can mark his availability throughout the days for any numbers
 *   of days in any month or even repeat that with or without an end date"
 *
 *   "if pastor has made a slot of 1 hour marked as available, and if a
 *   person just chooses 5m of that slot, pastor can see that and accept
 *   that slot. Others should be shown that someone else has raised a
 *   request if they choose an overlapping time slot or something and
 *   should suggest any other 2 or 3 time slots for them. Others should
 *   also see the time slot that's blocked by others (name hidden
 *   obviously)."
 *
 *   and, asked how short a meeting may be: a quarter of an hour on the
 *   grid, "and if they want shorter time than that, they can change it in
 *   the modal that pops up".
 *
 * 1. A repeat with no last day. A repeating entry is one whose
 *    repeat_weekly_until is set; that is how every function here and the
 *    app tell a repeat from a single entry, and 0359 puts a deleted entry
 *    back column by column. So "never ends" is a day nothing reaches,
 *    9999-12-31, and not a null or a new column. diary_occurrences()
 *    already stops at the end of the span it is asked for, so nothing
 *    walks to that day. No change to a function; the column says so.
 *
 * 2. Meetings on the five minutes. diary_book_request() asked for the
 *    quarter hour; it now takes any five-minute mark, so five minutes is
 *    the shortest meeting. The grid still snaps to the quarter hour; the
 *    sheet offers the shorter lengths. diary_free_slots() shows free time
 *    of five minutes or more, where it hid anything under a quarter hour:
 *    what is left of an hour after 10:00 to 10:05 has to stay askable.
 *    Every other limit is as it was.
 *
 * 3. diary_taken(): the time other people have asked for or been given
 *    in a keeper's diary, as when and which of the two, never who or
 *    what about. For whoever may ask for time there, as diary_free_slots
 *    is. The caller's own requests are left out: they have those already,
 *    by name. Row security on diary_bookings is unchanged; this counts as
 *    the owner and gives back three columns.
 *
 * Saying yes still turns down anybody else waiting on an overlapping time
 * (0362), and the rest of the free time stays free.
 */

comment on column public.diary_entries.repeat_weekly_until is
  'The last day a repeat falls on; null for an entry that does not repeat. 9999-12-31 is a repeat with no last day (0382).';

-- 1 -- asking, on the five minutes ---------------------------------------------------------------
create or replace function public.diary_book_request(p_keeper uuid, p_start timestamptz, p_end timestamptz, p_about text, p_how text)
returns uuid
language plpgsql
security definer
set search_path = public
as $function$
declare
  uid uuid := auth.uid();
  about text := btrim(coalesce(p_about, ''));
  keeper text;
  me text;
  new_id uuid;
begin
  if uid is null or not public.may(uid, 'diary.book') then
    raise exception 'You can’t ask for time in a diary.';
  end if;
  if p_keeper = uid then
    raise exception 'That is your own diary.';
  end if;
  if not public.may(p_keeper, 'diary.keep') then
    raise exception 'That person doesn’t keep a diary.';
  end if;
  -- One asker at a time, so two quick presses cannot both get under the limits.
  perform pg_advisory_xact_lock(hashtextextended('diary-book:' || uid::text, 0));
  keeper := public.expense_person_name(p_keeper);
  me := public.expense_person_name(uid);
  if char_length(about) < 3 or char_length(about) > 500 then
    raise exception 'Say what it is about, in a few words.';
  end if;
  if p_how is null or p_how not in ('in_person', 'phone', 'video') then
    raise exception 'Say how you would like to meet.';
  end if;
  if p_start is null or p_end is null or p_end <= p_start then
    raise exception 'The end has to be after the start.';
  end if;
  -- 0382: on the five minutes, where it was the quarter hour. Five minutes is then the shortest.
  if extract(epoch from p_start)::bigint % 300 <> 0 or extract(epoch from p_end)::bigint % 300 <> 0 then
    raise exception 'Choose times on the five minutes: 10:00, 10:05, 10:10.';
  end if;
  if p_end - p_start > interval '2 hours' then
    raise exception 'Ask for two hours at most.';
  end if;
  if p_start < now() + interval '2 hours' then
    raise exception 'Ask at least two hours ahead.';
  end if;
  if p_start > now() + interval '42 days' then
    raise exception 'Ask for a time in the next six weeks.';
  end if;
  if exists (select 1 from public.diary_bookings b where b.asked_by = uid and b.keeper_id = p_keeper and b.status = 'waiting') then
    raise exception 'You already have a request waiting with %. Wait for an answer, or cancel it, before asking for another.', keeper;
  end if;
  if (select count(*) from public.diary_bookings b where b.asked_by = uid and b.keeper_id = p_keeper and b.status = 'approved' and b.ends_at > now()) >= 2 then
    raise exception 'You already have two meetings booked with %. Ask for another once one has happened.', keeper;
  end if;
  if (select count(*) from public.diary_bookings b where b.asked_by = uid and b.created_at > now() - interval '7 days') >= 6 then
    raise exception 'You have asked six times this week. Try again in a few days.';
  end if;
  if not (tstzrange(p_start, p_end) <@ public.diary_free_ranges(p_keeper, p_start - interval '1 day', p_end + interval '1 day')) then
    raise exception 'That time isn’t free in %’s diary any more. Choose another.', keeper;
  end if;
  insert into public.diary_bookings (keeper_id, keeper_name, asked_by, asked_by_name, starts_at, ends_at, about, how)
  values (p_keeper, keeper, uid, me, p_start, p_end, about, p_how)
  returning id into new_id;
  insert into public.notifications (user_id, type, reference_id, body)
  values (p_keeper, 'diary_booking', new_id,
          me || ' asked to meet you ' || public.diary_when(p_start, p_end) || ': ' || left(about, 120));
  return new_id;
end;
$function$;
revoke all on function public.diary_book_request(uuid, timestamptz, timestamptz, text, text) from public, anon;
grant execute on function public.diary_book_request(uuid, timestamptz, timestamptz, text, text) to authenticated;

-- 2 -- free time of five minutes or more -----------------------------------------------------------
create or replace function public.diary_free_slots(p_keeper uuid, p_from timestamptz, p_to timestamptz)
returns table (starts_at timestamptz, ends_at timestamptz)
language plpgsql
stable
security definer
set search_path = public
as $function$
declare
  uid uuid := auth.uid();
  lo timestamptz := greatest(p_from, now() + interval '2 hours');
  hi timestamptz := least(p_to, now() + interval '42 days');
begin
  if uid is null or not (public.may(uid, 'diary.book') or public.diary_may(p_keeper)) or not public.may(p_keeper, 'diary.keep') then
    return;
  end if;
  return query
    select lower(r), upper(r)
    from unnest(public.diary_free_ranges(p_keeper, lo, hi)) r
    where upper(r) - lower(r) >= interval '5 minutes'
    order by 1;
end;
$function$;
revoke all on function public.diary_free_slots(uuid, timestamptz, timestamptz) from public, anon;
grant execute on function public.diary_free_slots(uuid, timestamptz, timestamptz) to authenticated;

-- 3 -- what other people have asked for, or been given ---------------------------------------------
create or replace function public.diary_taken(p_keeper uuid, p_from timestamptz, p_to timestamptz)
returns table (starts_at timestamptz, ends_at timestamptz, state text)
language sql
stable
security definer
set search_path = public
as $function$
  select b.starts_at, b.ends_at, case b.status when 'approved' then 'booked' else 'waiting' end
  from public.diary_bookings b
  where auth.uid() is not null
    and (public.may(auth.uid(), 'diary.book') or public.diary_may(p_keeper))
    and public.may(p_keeper, 'diary.keep')
    and b.keeper_id = p_keeper
    and b.asked_by <> auth.uid()
    and b.status in ('waiting', 'approved')
    and b.ends_at > greatest(p_from, now())
    and b.starts_at < least(p_to, now() + interval '42 days')
  order by 1, 2
$function$;
revoke all on function public.diary_taken(uuid, timestamptz, timestamptz) from public, anon;
grant execute on function public.diary_taken(uuid, timestamptz, timestamptz) to authenticated;

notify pgrst, 'reload schema';
select public.migration_done(382, '0382_a_repeat_with_no_last_day_and_the_time_others_asked_for', 'f886fa7c5e628ec8377cf47b65fb961c99cb53daa9c4b4f533e61e6b470ca383');
