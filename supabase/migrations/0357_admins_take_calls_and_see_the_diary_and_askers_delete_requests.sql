-- 0357: Admins with the Pastor on calls and the diary; whoever asked deletes a request.
--
-- The Owner, 2 December 2026:
--   * "I hope call requests and diary etc are all accessible by owner and
--     admin." The Owner already passes every right. An Admin now takes
--     calls out of the box (calls.take), as a Pastor does: every request,
--     told the moment one comes, I'll call / Called / Close. And a new row,
--     diary.others, opens and changes the diary of whoever keeps one: an
--     Admin's out of the box, the Owner's always, anybody's the church
--     gives it to. A diary's keeper still keeps it (diary.keep).
--   * "If someone raised a request they should be able to delete it too."
--     call_request_delete(): the asker (or the Owner) removes a request for
--     good, at any stage, its history with it. Whoever said they would call,
--     or everybody it went to while it waited, is told there is no need.

-- 1 -- the rights ------------------------------------------------------------------------------
insert into public.permission_catalog (capability, role_key, reaches, default_reach) values
  ('calls.take', 'admin', '{none,all}', 'all'),
  ('diary.others', 'admin', '{none,all}', 'all'),
  ('diary.others', 'head', '{none,all}', 'none'),
  ('diary.others', 'assistant', '{none,all}', 'none'),
  ('diary.others', 'coordinator', '{none,all}', 'none'),
  ('diary.others', 'member', '{none,all}', 'none'),
  ('diary.others', 'newcomer', '{none,all}', 'none'),
  ('diary.others', 'pastor', '{none,all}', 'none'),
  ('diary.others', 'overwatch', '{none,all}', 'none')
on conflict (capability, role_key) do update
  set reaches = excluded.reaches, default_reach = excluded.default_reach;

-- 2 -- whose diary this person may open -------------------------------------------------------
-- Their own, while they keep one; or the diary of anybody who keeps one, with diary.others —
-- the Owner's own diary aside, which is the Owner's (the Owner passes diary.keep as every right).
create or replace function public.diary_may(p_keeper uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $function$
  select auth.uid() is not null
     and p_keeper is not null
     and public.may(p_keeper, 'diary.keep')
     and (p_keeper = auth.uid() or (
       public.may(auth.uid(), 'diary.others')
       and not exists (select 1 from public.app_owner o where o.user_id = p_keeper)
     ))
$function$;

create or replace function public.diary_keepers()
returns table (id uuid, name text)
language sql
stable
security definer
set search_path = public
as $function$
  select p.id, btrim(coalesce(p.first_name, '') || ' ' || coalesce(p.last_name, '')) as name
  from public.profiles p
  where public.may(auth.uid(), 'diary.others')
    and p.id <> auth.uid()
    and not exists (select 1 from public.app_owner o where o.user_id = p.id)
    and public.may(p.id, 'diary.keep')
  order by 2
$function$;

-- 3 -- deleting a request: whoever asked, or the Owner ------------------------------------------
create or replace function public.call_request_delete(p_request uuid)
returns void
language plpgsql
security definer
set search_path = public
as $function$
declare
  uid uuid := auth.uid();
  r public.call_requests%rowtype;
  said text;
begin
  if uid is null then
    raise exception 'Sign in first.' using errcode = '42501';
  end if;
  select * into r from public.call_requests where id = p_request for update;
  if not found then
    raise exception 'That request is not there.' using errcode = '22023';
  end if;
  if r.asked_by is distinct from uid and not exists (select 1 from public.app_owner o where o.user_id = uid) then
    raise exception 'Only whoever asked can delete a call request.' using errcode = '42501';
  end if;
  -- Still open: whoever said they would call, or everybody it went to, need not call now.
  if r.status in ('waiting', 'taken') then
    said := r.asked_by_name || ' deleted their call request: no need to call.';
    if r.taken_by is not null then
      perform public.call_tell(r.taken_by, uid, p_request, said);
    else
      insert into public.notifications (user_id, type, reference_id, body)
      select t, 'call_request', p_request, said
      from public.call_takers() t where t is distinct from uid;
    end if;
  end if;
  delete from public.call_requests where id = p_request;
end;
$function$;
revoke all on function public.call_request_delete(uuid) from public, anon;
grant execute on function public.call_request_delete(uuid) to authenticated;

notify pgrst, 'reload schema';
select public.migration_done(357, '0357_admins_take_calls_and_see_the_diary_and_askers_delete_requests', 'ed27d2d88a8b6df549615110eec9d4513e93ace6d2a83d4d97d96d66bd20dd40');
