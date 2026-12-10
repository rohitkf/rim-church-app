-- 0393: whoever is to make a call can be reminded of it.
--
-- The Owner, 10 December 2026: "For requests assigned to someone else, can we
-- keep tract of the status until they send back the report ? Can we click a
-- button to remind them to complete it ?"
--
-- Keeping track needed nothing new here: a request says who is to call and
-- since when, and its history says every try, so the page reads where it
-- stands from what is already kept. What was missing is the nudge.
--
--   * `call_request_remind(request)`: for whoever oversees calls
--     (`calls.oversee`: a Pastor and an Admin out of the box, and the Owner).
--     Only while a request is with somebody (`taken`), and never one's own
--     call: there is nobody to remind. Whoever is to call is told on their
--     bell and their phone, the same way they were told when it was handed
--     to them, and the request is still on their Dashboard as before.
--   * No more than one an hour for a request, so a button cannot be leant on.
--   * It is a line in the request's history (`reminded`, with the name of
--     whoever was reminded), so who was chased and when is on the record:
--     read by whoever oversees or takes calls and whoever has the request,
--     as every line but a report is (0383's policy; nothing changes there).

alter table public.call_request_events drop constraint if exists call_request_events_kind_check;
alter table public.call_request_events add constraint call_request_events_kind_check
  check (kind in ('asked', 'taken', 'tried', 'called', 'closed', 'withdrawn', 'assigned', 'unassigned', 'follow_up', 'finished', 'reminded'));

create or replace function public.call_request_remind(p_request uuid)
returns timestamptz
language plpgsql
security definer
set search_path = public
as $function$
declare
  uid uuid := auth.uid();
  r public.call_requests%rowtype;
  me text;
  last_one timestamptz;
  sent timestamptz;
begin
  if uid is null or public.account_is_blocked(uid) then
    raise exception 'Sign in first.' using errcode = '42501';
  end if;
  if not public.may(uid, 'calls.oversee') then
    raise exception 'Reminding somebody of a call is not open to you.' using errcode = '42501';
  end if;
  select * into r from public.call_requests where id = p_request for update;
  if not found then
    raise exception 'That request is not there.' using errcode = '22023';
  end if;
  if r.status <> 'taken' or r.taken_by is null then
    raise exception 'Nobody is being waited on for this request.' using errcode = '22023';
  end if;
  if r.taken_by = uid then
    raise exception 'This call is yours to make: there is nobody to remind.' using errcode = '22023';
  end if;
  select max(e.at) into last_one from public.call_request_events e where e.request_id = p_request and e.kind = 'reminded';
  if last_one is not null and last_one > now() - interval '1 hour' then
    raise exception 'They were reminded less than an hour ago. Give it an hour between reminders.' using errcode = '22023';
  end if;
  me := public.expense_person_name(uid);
  insert into public.call_request_events (request_id, kind, by_id, by_name, note)
  values (p_request, 'reminded', uid, me, r.taken_by_name)
  returning at into sent;
  perform public.call_tell(r.taken_by, uid, p_request,
    me || ' reminds you to call ' || r.asked_by_name || ' and report back: ' || left(r.about, 100));
  return sent;
end;
$function$;
revoke all on function public.call_request_remind(uuid) from public, anon;
grant execute on function public.call_request_remind(uuid) to authenticated;

notify pgrst, 'reload schema';
select public.migration_done(393, '0393_whoever_is_to_call_can_be_reminded', 'e318e0d48a395e5053e78f2fe2dad1b77d2dc54256268d1d4275e7a450ed621d');
