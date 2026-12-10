-- 0392: calls and the diary open to everybody, claims to Team Heads, and the
-- Owner answers their own clock-in request.
--
-- The Owner, 10 December 2026:
--   * "open up prayer requests, call requests and pastors diary to everyone."
--   * "Open the expense claims as well to all team heads."
--   * "i hope that the owner has all the access to all these pages as well as
--     the options and permissions ... i raised a call request and was able to
--     see only withdraw and delete. So if things like these are there in
--     other pages fix it."
--
-- 1. The catalog already starts `calls.ask` and `diary.book` at Yes in every
--    column (0356, 0362), and `claims.raise` at Yes for a Team Head (0343).
--    What kept them shut was the church's own cells, set to No on 4 and 9
--    December at the Owner's word then. Those cells are taken away, so each
--    reads the catalog's Yes again; it is the Owner's word now that undoes
--    the Owner's word then. An Assisting Head's `claims.raise` cell is left
--    at No: "team heads" was what was asked for, and it is one tick in
--    Access & Privileges if it is wanted too. Prayer Requests needed nothing:
--    the page is "everyone" and nobody's cell says otherwise.
--
--    `permission_changes` logs each cell as it goes, with nobody's name
--    against it, which is how a change made by a migration reads there.
--
--    Opening the diary means asking for time in it: whoever holds
--    `diary.book` sees when the Pastor is free and asks for a time
--    (0362). Reading the diary itself stays with whoever keeps it.
--
-- 2. Nobody deals with their own request, except the Owner: so said 0325 for
--    a DBS, 0343 for a claim and 0383 for a call. A request to be clocked in
--    (0194) had no such exception, so an Owner whose phone would not clock
--    them in waited on somebody else. The page that hid the Owner's own call
--    request from the lists that carry its steps is the app's to fix, and is
--    fixed there; the database was already right.

-- 1 -- the cells that said No ---------------------------------------------------------------------
delete from public.role_permissions
where reach = 'none'
  and (capability in ('calls.ask', 'diary.book') or (capability = 'claims.raise' and role_key = 'head'));

-- 2 -- the Owner answers their own request to be clocked in ------------------------------------------
-- Copied whole from 0225; the one change is the refusal below, which now lets the Owner by.
create or replace function public.clock_in_decide(request_id uuid, approve boolean, note text DEFAULT NULL::text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  me uuid := auth.uid();
  asked public.clock_in_requests%rowtype;
  why text := left(nullif(btrim(coalesce(note, '')), ''), 500);
  by_name text;
begin
  if not public.may_approve_clock_ins(me) then
    raise exception 'You cannot answer clock-in requests.' using errcode = '42501';
  end if;
  select * into asked from public.clock_in_requests where id = request_id for update;
  if not found or asked.status <> 'pending' then raise exception 'That request is not waiting any more.'; end if;
  -- Nobody answers their own, bar the Owner: there is nobody above them to do it (as with a DBS, 0325).
  if asked.user_id = me and not public.is_super_admin(me) then
    raise exception 'Somebody else has to answer your own request.';
  end if;
  if approve is null then raise exception 'Say yes or no.'; end if;

  update public.clock_in_requests
  set status = case when approve then 'approved' else 'declined' end,
      decided_by = me, decided_at = now(), decision_note = why
  where id = request_id;

  if approve then
    if exists (select 1 from public.clock_ins where user_id = asked.user_id and on_date = asked.on_date) then
      raise exception 'They have already clocked in that day.';
    end if;
    perform set_config('rim.clock_in_note', coalesce(why, ''), true);
    insert into public.clock_ins (
      user_id, on_date, clocked_at, method, latitude, longitude, accuracy_m, distance_m,
      address, address_looked_up_at, created_by
    )
    values (
      asked.user_id, asked.on_date, coalesce(asked.arrived_at, asked.asked_at), 'request', asked.latitude, asked.longitude,
      asked.accuracy_m, asked.distance_m, asked.address, asked.address_looked_up_at, me
    );
    perform set_config('rim.clock_in_note', '', true);
    perform public.clock_in_mark_present(asked.user_id, asked.on_date);
  end if;

  update public.notifications set read_boolean = true
  where type = 'clock_in_request' and reference_id = request_id;

  select btrim(first_name || ' ' || last_name) into by_name from public.profiles where id = me;
  insert into public.notifications (user_id, type, reference_id, body)
  values (
    asked.user_id, 'clock_in_decided', request_id,
    case when approve
      then 'You are clocked in at ' || to_char(coalesce(asked.arrived_at, asked.asked_at) at time zone public.church_timezone(), 'HH24:MI')
           || ' — approved by ' || coalesce(nullif(by_name, ''), 'an approver') || '.'
      else 'Your request to be clocked in was declined by ' || coalesce(nullif(by_name, ''), 'an approver')
           || coalesce(': ' || why, '.')
    end
  );
end;
$function$;

revoke all on function public.clock_in_decide(uuid, boolean, text) from public, anon;
grant execute on function public.clock_in_decide(uuid, boolean, text) to authenticated;

notify pgrst, 'reload schema';
select public.migration_done(392, '0392_calls_and_the_diary_open_to_everyone_and_the_owner_answers_their_own', '31723bfbc9ed006b26cdd53a7be35e4d0cabb83b5c1225a87c21decb9ccb052b');
