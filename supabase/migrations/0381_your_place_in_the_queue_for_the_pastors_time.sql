/*
 * 0381 -- your place in the queue for the Pastor's time
 *
 * 0362 let anybody ask for a meeting in the Pastor's free time, and told
 * them only "Waiting for an answer". The Owner, 9 December 2026: "pastor
 * can mark when he's available and people can see those and raise request
 * during that availability period. Can show a queue counter so that they
 * can see at what point they are in the waiting list or something."
 *
 * So each request still waiting has a place: one more than the requests
 * waiting with the same keeper that were asked before it. The keeper's
 * own list is put in that order too, so the place means something.
 *
 * Only requests whose time is still ahead count. One whose time has gone
 * cannot be said yes to, so it holds nobody up.
 *
 * Numbers, never names: whoever asks sees how many are ahead of them and
 * whether any of those asked for the same time (a yes to that one turns
 * theirs down, 0362), not who. diary_bookings' row security keeps the
 * rows themselves to the asker and the keeper, so the counting is done
 * here, as the owner, and only the caller's own requests come back.
 *
 * Nothing is stored: the place is worked out when it is read, so it moves
 * the moment a request ahead is answered or cancelled, and the screen
 * hears of that from diary_bookings' live trigger (0362).
 */

create or replace function public.diary_queue()
returns table (booking uuid, place int, waiting int, same_time_before int)
language sql
stable
security definer
set search_path = public
as $function$
  with open as (
    select o.id, o.keeper_id, o.starts_at, o.ends_at, o.created_at
    from public.diary_bookings o
    where o.status = 'waiting' and o.starts_at > now()
  )
  select b.id,
         1 + (select count(*)::int from open o
              where o.keeper_id = b.keeper_id and (o.created_at, o.id) < (b.created_at, b.id)),
         (select count(*)::int from open o where o.keeper_id = b.keeper_id),
         (select count(*)::int from open o
              where o.keeper_id = b.keeper_id and (o.created_at, o.id) < (b.created_at, b.id)
                and tstzrange(o.starts_at, o.ends_at) && tstzrange(b.starts_at, b.ends_at))
  from open b
  join public.diary_bookings mine on mine.id = b.id
  where auth.uid() is not null and mine.asked_by = auth.uid()
$function$;
revoke all on function public.diary_queue() from public, anon;
grant execute on function public.diary_queue() to authenticated;

notify pgrst, 'reload schema';
select public.migration_done(381, '0381_your_place_in_the_queue_for_the_pastors_time', 'adc4ebd7331c1d5f0296fcd226a6e154ee34f7cc9d5b4b390b15cee11a6862de');
