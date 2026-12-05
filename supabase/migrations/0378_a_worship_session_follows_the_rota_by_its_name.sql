/*
 * 0378 -- a session called Worship follows the worship rota by its name, and can be typed while the rota is empty
 *
 * 0376 linked a session to a rota role in two ways: its template said so,
 * by name, when the session was made; or somebody chose it from the
 * session's menu. A session named "Worship" by hand linked nothing. The
 * Owner asked what happens then, was told, and said: "I want it to be
 * something dynamic", and, offered the ways: "Go with your best recommended
 * decisions. I just want it to be dynamically work".
 *
 * Two rules, then.
 *
 *   1. BY ITS NAME. A session called "Worship" follows everybody in the
 *      worship team's leaders group; "Worship 3" follows its Worship Leader
 *      3. Wherever it gets the name: made from a template, added in the
 *      planner, renamed. Renamed to something else, it stops. A role made
 *      or renamed later links the sessions already waiting for it. What a
 *      template says for a name still comes first.
 *
 *      A person's own choice is not overruled. follow_chosen marks a
 *      session somebody set from its menu, to a rota or to their own hand:
 *      names and templates leave that one alone.
 *
 *   2. THE ROTA DECIDES WHEN IT HAS SOMEBODY. 0376 refused a leader typed
 *      into a following session outright, which was right for a Sunday the
 *      rota had filled and wrong for a session added mid-service that
 *      nobody is on the rota for: the Owner's case, "we'll have to be able
 *      to add who'll be worship leaders etc without having to rely on the
 *      rota purely". Now, while the rota has nobody for a session, its
 *      leaders can be typed and are kept. The moment the rota has somebody,
 *      they lead it and what was typed goes.
 *
 * Nothing here gives anybody a right. Who may change a session, a template
 * or a rota is as it was.
 */

-- 1 -- somebody chose -------------------------------------------------------------------------------
alter table public.service_sessions
  add column if not exists follow_chosen boolean not null default false;
comment on column public.service_sessions.follow_chosen is
  'Somebody set, from the session''s menu, what it follows or that it is by hand (0378). Its name and its template then leave it alone.';

-- 2 -- what a name follows --------------------------------------------------------------------------
-- The worship team is the one that keeps the set lists (departments.is_worship), whatever it is
-- called; else one called Worship. Its leaders group is called Worship Leaders, or Leaders; its
-- leader roles Worship Leader N, or Leader N. lib/sessionFollow.ts has the same rule, for the
-- words the page shows before anything is saved: change both or neither.
create or replace function public.session_follow_by_name(p_name text, out role_id uuid, out group_id uuid)
language plpgsql
stable
security definer
set search_path = public
as $function$
declare
  k text := lower(btrim(regexp_replace(coalesce(p_name, ''), '\s+', ' ', 'g')));
  n text := substring(k from '^worship ?0*([0-9]{1,3})$');
  worship uuid;
begin
  if k <> 'worship' and n is null then
    return;
  end if;
  select d.id into worship from public.departments d
  where d.is_worship or lower(btrim(d.name)) = 'worship'
  order by d.is_worship desc, d.created_at limit 1;
  if worship is null then
    return;
  end if;
  if n is null then
    select g.id into group_id from public.department_role_groups g
    where g.department_id = worship and lower(btrim(g.name)) ~ '^(worship )?lead(er)?s?$'
    order by g.sort_order, g.name limit 1;
  else
    select r.id into role_id from public.department_roles r
    where r.department_id = worship and lower(btrim(r.name)) ~ ('^(worship )?lead(er)? ?0*' || n || '$')
    order by r.sort_order, r.name limit 1;
  end if;
end;
$function$;
revoke all on function public.session_follow_by_name(text) from public, anon, authenticated;

-- What a session of this name in this service should follow, left to itself: what its template
-- says for the name, else what the name says.
create or replace function public.session_follow_wanted(p_service uuid, p_name text, out role_id uuid, out group_id uuid)
language plpgsql
stable
security definer
set search_path = public
as $function$
begin
  select f.role_id, f.group_id into role_id, group_id
  from public.service_template_follows f
  where f.template_id = public.service_template_of(p_service)
    and f.session_key = lower(btrim(p_name));
  if not found then
    select w.role_id, w.group_id into role_id, group_id from public.session_follow_by_name(p_name) w;
  end if;
end;
$function$;
revoke all on function public.session_follow_wanted(uuid, text) from public, anon, authenticated;

-- 3 -- a session gets its name, or a new one -------------------------------------------------------
-- In place of 0376's insert-only trigger.
--
-- A statement from the app that itself sets what a session follows is somebody's choice: it is left
-- as written and marked chosen HERE, not by the app, so a phone still running the build from before
-- today marks it too ("Set who leads by hand" there sends the two columns and nothing else). The
-- database's own bringing into line (section 6) says it is not a choice; a role being deleted
-- arrives from inside a trigger and is not one either.
create or replace function public.service_session_follows_by_name()
returns trigger
language plpgsql
security definer
set search_path = public
as $function$
begin
  if tg_op = 'INSERT' then
    if new.follows_role_id is not null or new.follows_group_id is not null then
      new.follow_chosen := true;
      return new;
    end if;
  elsif new.follows_role_id is distinct from old.follows_role_id or new.follows_group_id is distinct from old.follows_group_id then
    if pg_trigger_depth() = 1 and coalesce(current_setting('rim.follow_auto', true), '') <> 'on' then
      new.follow_chosen := true;
    end if;
    return new;
  end if;
  if new.follow_chosen then
    return new;
  end if;
  if tg_op = 'INSERT' or new.session_name is distinct from old.session_name or old.follow_chosen then
    select w.role_id, w.group_id into new.follows_role_id, new.follows_group_id
    from public.session_follow_wanted(new.service_id, new.session_name) w;
  end if;
  return new;
end;
$function$;

drop trigger if exists service_sessions_follow_template on public.service_sessions;
drop function if exists public.service_session_follows_its_template();
drop trigger if exists service_sessions_follow_by_name on public.service_sessions;
create trigger service_sessions_follow_by_name
  before insert or update of session_name, follow_chosen, follows_role_id, follows_group_id on public.service_sessions
  for each row execute function public.service_session_follows_by_name();

-- 4 -- keeping a following session in step, when the rota has somebody ------------------------------
create or replace function public.session_follow_sync(p_session uuid)
returns void
language plpgsql
security definer
set search_path = public
as $function$
declare
  s public.service_sessions%rowtype;
  has_somebody boolean;
begin
  select * into s from public.service_sessions where id = p_session;
  if not found or (s.follows_role_id is null and s.follows_group_id is null) then
    return;
  end if;
  if public.service_has_finished(s.service_id) then
    return;
  end if;
  select exists (select 1 from public.session_follow_leads(s.id)) into has_somebody;

  -- Off: the rota's people it no longer has. And, once the rota has somebody, anybody typed in
  -- while it had nobody: the rota decides.
  delete from public.service_session_assignees a
  where a.session_id = s.id
    and not a.is_substitute and not a.is_translator
    and (a.from_rota or has_somebody)
    and not exists (
      select 1 from public.session_follow_leads(s.id) w
      where w.user_id is not distinct from a.user_id and w.guest_id is not distinct from a.guest_id
    );

  -- Somebody already on it another way (typed in, standing in, translating) whom the rota has leading: leads, as the rota's.
  update public.service_session_assignees a
  set is_substitute = false, is_translator = false, from_rota = true, order_index = w.ord
  from public.session_follow_leads(s.id) w
  where a.session_id = s.id
    and w.user_id is not distinct from a.user_id and w.guest_id is not distinct from a.guest_id
    and (a.is_substitute or a.is_translator or not a.from_rota or a.order_index <> w.ord);

  -- On: whoever the rota has and the session does not.
  insert into public.service_session_assignees (session_id, user_id, guest_id, order_index, from_rota)
  select s.id, w.user_id, w.guest_id, w.ord, true
  from public.session_follow_leads(s.id) w
  where not exists (
    select 1 from public.service_session_assignees a
    where a.session_id = s.id
      and w.user_id is not distinct from a.user_id and w.guest_id is not distinct from a.guest_id
  )
  on conflict do nothing;
end;
$function$;
revoke all on function public.session_follow_sync(uuid) from public, anon, authenticated;

-- What it follows was set or changed. Set by hand by somebody: the names stay, as theirs now.
-- Stopped following by its name or its template: the rota's people go with the link, or a session
-- renamed "Prayer" would keep the worship leaders.
create or replace function public.service_session_follow_changed()
returns trigger
language plpgsql
security definer
set search_path = public
as $function$
begin
  if new.follows_role_id is null and new.follows_group_id is null then
    if tg_op = 'UPDATE' then
      if new.follow_chosen then
        update public.service_session_assignees set from_rota = false where session_id = new.id and from_rota;
      else
        delete from public.service_session_assignees where session_id = new.id and from_rota;
      end if;
    end if;
  else
    perform public.session_follow_sync(new.id);
  end if;
  return null;
end;
$function$;

-- 0376 fired this "after update of follows_role_id, follows_group_id". A trigger written that way
-- fires only when the statement itself names the column, and since section 3 a rename changes what a
-- session follows from inside a BEFORE trigger, which names nothing. So: after any update that
-- changed it, however it was changed.
drop trigger if exists service_sessions_follow_changed on public.service_sessions;
create trigger service_sessions_follow_changed
  after update on public.service_sessions
  for each row when (old.follows_role_id is distinct from new.follows_role_id or old.follows_group_id is distinct from new.follows_group_id)
  execute function public.service_session_follow_changed();

-- 5 -- the rota decides, when it has somebody ------------------------------------------------------
create or replace function public.session_leads_follow_the_rota()
returns trigger
language plpgsql
security definer
set search_path = public
as $function$
declare
  row_now record := coalesce(new, old);
  is_lead boolean;
  named text;
begin
  -- Written by the rota, a cascade, or a guest's rows moving to their account (0293): not somebody's hand.
  if pg_trigger_depth() > 1 or current_setting('rim.same_person_moving', true) = 'on' then
    return coalesce(new, old);
  end if;

  if tg_op = 'INSERT' then
    new.from_rota := false;
    is_lead := not new.is_substitute and not new.is_translator;
  elsif tg_op = 'UPDATE' then
    new.from_rota := old.from_rota;
    is_lead := not (old.is_substitute or old.is_translator) or not (new.is_substitute or new.is_translator);
  else
    is_lead := not old.is_substitute and not old.is_translator;
  end if;

  if is_lead then
    select s.session_name into named
    from public.service_sessions s
    where s.id = row_now.session_id and (s.follows_role_id is not null or s.follows_group_id is not null);
    -- While the rota has nobody for it, whoever plans the service names who leads (0378).
    if found and exists (select 1 from public.session_follow_leads(row_now.session_id)) then
      raise exception '% takes whoever leads it from the rota, which has somebody on it. Change them on Team Rota, or set the session by hand first.', named
        using errcode = '42501';
    end if;
  end if;
  return coalesce(new, old);
end;
$function$;

-- 6 -- bringing the sessions to come into line ------------------------------------------------------
-- Every session in a service still to come, which has not begun and which nobody chose for: what
-- its template or its name says. p_template narrows it to the services made from one template;
-- p_as_caller to the services the caller may plan (a template being saved), which a role being
-- renamed by a team's Head is not held to. Answers how many started and stopped following.
create or replace function public.sessions_follow_rederive(p_template uuid default null, p_as_caller boolean default false, out linked int, out unlinked int)
language plpgsql
security definer
set search_path = public
as $function$
declare
  one record;
  w record;
begin
  linked := 0;
  unlinked := 0;
  -- Not somebody's choice: section 3 reads this.
  perform set_config('rim.follow_auto', 'on', true);
  for one in
    select s.id, s.service_id, s.session_name, s.follows_role_id, s.follows_group_id
    from public.service_sessions s
    join public.services v on v.id = s.service_id
    where not s.follow_chosen
      and v.date >= public.church_today()
      and not public.service_has_finished(v.id)
      and s.start_time > now() and s.held_at is null and s.skipped_at is null
      and (p_template is null or public.service_template_of(v.id) = p_template)
      and (not p_as_caller or public.may(auth.uid(), 'svc.sessions', null::uuid, v.id))
    order by s.start_time, s.order_index
  loop
    select x.role_id, x.group_id into w from public.session_follow_wanted(one.service_id, one.session_name) x;
    if w.role_id is not distinct from one.follows_role_id and w.group_id is not distinct from one.follows_group_id then
      continue;
    end if;
    update public.service_sessions set follows_role_id = w.role_id, follows_group_id = w.group_id where id = one.id;
    if w.role_id is null and w.group_id is null then
      unlinked := unlinked + 1;
    else
      linked := linked + 1;
    end if;
  end loop;
  perform set_config('rim.follow_auto', 'off', true);
end;
$function$;
revoke all on function public.sessions_follow_rederive(uuid, boolean) from public, anon, authenticated;

-- The template editor's save, as 0376 has it, with the bringing into line done by the one function.
create or replace function public.set_service_template_follows(p_template uuid, p_follows jsonb, p_upcoming boolean default true)
returns jsonb
language plpgsql
security definer
set search_path = public
as $function$
declare
  done record;
begin
  if not public.may(auth.uid(), 'svc.templates') then
    raise exception 'Changing templates is not open to you.' using errcode = '42501';
  end if;
  if p_follows is null or jsonb_typeof(p_follows) <> 'array' then
    raise exception 'Send what the sessions follow as a list.' using errcode = '22023';
  end if;
  if not exists (select 1 from public.service_templates t where t.id = p_template) then
    raise exception 'There is no such template.' using errcode = '22023';
  end if;
  if exists (
    select 1 from jsonb_array_elements(p_follows) e
    where btrim(coalesce(e ->> 'session_name', '')) = ''
       or ((e ->> 'role_id') is null) = ((e ->> 'group_id') is null)
       or ((e ->> 'role_id') is not null and not exists (select 1 from public.department_roles r where r.id = (e ->> 'role_id')::uuid))
       or ((e ->> 'group_id') is not null and not exists (select 1 from public.department_role_groups g where g.id = (e ->> 'group_id')::uuid))
  ) then
    raise exception 'Each session follows one role or one group of roles, and it has to be one there is.' using errcode = '22023';
  end if;

  delete from public.service_template_follows where template_id = p_template;
  insert into public.service_template_follows (template_id, session_key, role_id, group_id)
  select distinct on (lower(btrim(e ->> 'session_name')))
         p_template, lower(btrim(e ->> 'session_name')), (e ->> 'role_id')::uuid, (e ->> 'group_id')::uuid
  from jsonb_array_elements(p_follows) with ordinality as x(e, o)
  order by lower(btrim(e ->> 'session_name')), o;

  if not coalesce(p_upcoming, true) then
    return jsonb_build_object('linked', 0, 'unlinked', 0);
  end if;
  select r.linked, r.unlinked into done from public.sessions_follow_rederive(p_template, true) r;
  return jsonb_build_object('linked', done.linked, 'unlinked', done.unlinked);
end;
$function$;
revoke all on function public.set_service_template_follows(uuid, jsonb, boolean) from public, anon;
grant execute on function public.set_service_template_follows(uuid, jsonb, boolean) to authenticated;

-- 7 -- a team's roles change -----------------------------------------------------------------------
-- "Worship 3" waits for a Worship Leader 3: made, renamed, moved between groups or deleted, the
-- sessions to come are looked at again. The same when a group is made or renamed, or another team
-- becomes the worship team. (0376's trigger, which re-reads who a group's sessions have, stays.)
create or replace function public.roles_change_rederives_sessions()
returns trigger
language plpgsql
security definer
set search_path = public
as $function$
begin
  perform public.sessions_follow_rederive(null, false);
  return null;
end;
$function$;

drop trigger if exists department_roles_rederive_sessions on public.department_roles;
create trigger department_roles_rederive_sessions
  after insert or delete or update of name, group_id, department_id on public.department_roles
  for each statement execute function public.roles_change_rederives_sessions();

drop trigger if exists department_role_groups_rederive_sessions on public.department_role_groups;
create trigger department_role_groups_rederive_sessions
  after insert or delete or update of name, department_id on public.department_role_groups
  for each statement execute function public.roles_change_rederives_sessions();

drop trigger if exists departments_worship_rederives_sessions on public.departments;
create trigger departments_worship_rederives_sessions
  after update of is_worship, name on public.departments
  for each statement execute function public.roles_change_rederives_sessions();

-- 8 -- the sessions there are -----------------------------------------------------------------------
-- Brought into line once, as any later change would bring them. Nobody is told by it: whoever the
-- rota has was told by the rota.
do $now$
begin
  perform set_config('rim.session_follow_quiet', 'on', true);
  perform public.sessions_follow_rederive(null, false);
  perform set_config('rim.session_follow_quiet', 'off', true);
end
$now$;

notify pgrst, 'reload schema';
select public.migration_done(378, '0378_a_worship_session_follows_the_rota_by_its_name', '4066fb6c03a9aa7c48555eeb3b585dd03b9ce082a7ff9206621d6d221c72bc67');
