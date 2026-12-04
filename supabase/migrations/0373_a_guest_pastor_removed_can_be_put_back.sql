/*
 * 0373 -- a guest pastor or a visit removed can be put back, and the church
 *         says for how long
 *
 * The Owner, 4 December 2026, told that a removed guest pastor and a removed
 * visit were gone for good: "Add 30 day recovery (can be customised in
 * settings)".
 *
 * Recently deleted (0359) already holds expense claims, call requests and
 * diary entries for thirty days. This adds two kinds to it, and makes the
 * thirty a setting.
 *
 *   * A pastor removed goes into the bin whole: their own row, every visit,
 *     what they spoke at, what they were paid, the record of their files.
 *     A visit removed goes in with the same things of its own. Either comes
 *     back as it was: the pastor's number, the visit's form link, the form
 *     as they sent it.
 *   * Who may see and put one back: whoever keeps the directory
 *     (guests.pastors) and the Owner. Not "whoever deleted it", as the other
 *     kinds allow: a person who has since lost the directory does not keep a
 *     door into it through the bin.
 *   * A visit cannot come back to a pastor who is not there: the pastor is
 *     put back first, and the bin says so.
 *   * What a restored row named that has since gone (the guest list's entry,
 *     a service cleared after its fortnight, somebody's account) is left
 *     blank, as deleting it would have left it. The row still comes back.
 *   * How long: app_settings.recycle_bin_days, thirty out of the box, one day
 *     to a year, changed in Settings, General, by whoever holds that room. It
 *     is one number for everything in the bin, old kinds and new.
 *   * The files. Removing a pastor or a visit never took their files out of
 *     the bucket, so until now they stayed there for ever with nothing
 *     pointing at them. They still wait while the bin holds the record, so a
 *     restore finds them. Once nothing points at one (no pastor, no file
 *     row, nothing in the bin) guest_file_orphans() names it and the app
 *     removes it through storage (a file is removed through storage, not
 *     SQL: 0287), the next time somebody who keeps the directory opens it.
 *
 * recycle_bin_list() gains a column, `parent_id` (a removed visit's pastor),
 * so a pastor's own page can list their removed visits. A function's return
 * type cannot be changed in place, so it is dropped and made again in the
 * same transaction; an app that does not know the column ignores it.
 */

-- 1 -- how long the bin keeps things ---------------------------------------------------------
alter table public.app_settings
  add column if not exists recycle_bin_days integer not null default 30
  check (recycle_bin_days between 1 and 365);
comment on column public.app_settings.recycle_bin_days is
  'How many days a deleted claim, call request, diary entry, guest pastor or visit waits in Recently deleted before it is gone for good (0373).';

create or replace function public.recycle_bin_days()
returns integer
language sql
stable
security definer
set search_path = public
as $function$
  select coalesce((select s.recycle_bin_days from public.app_settings s where s.id), 30)
$function$;
revoke all on function public.recycle_bin_days() from public, anon, authenticated;

-- Whose it is to change: the room that holds the whole church's settings. Restated from 0334.
create or replace function public.app_setting_rooms(col text)
returns text[]
language sql
immutable
set search_path = public
as $function$
  select case
    when col in ('id', 'updated_at', 'updated_by', 'call_time_notice_sent_on') then null
    when col = 'logo_url' then array['settings.logo']
    when col = 'video_tutorial_url' then array['settings.video']
    when col = 'feedback_retention_days' then array['settings.feedback']
    when col in ('timezone', 'notification_keep_count', 'notification_retention_days', 'privacy_details', 'recycle_bin_days') then array['settings.general']
    when col = 'nav_layout' then array['settings.menu']
    when col = 'overwatch_pages' then array['settings.overwatch']
    when col = 'coordinator_color' then array['settings.rota']
    when col in ('stage_clear_dow', 'stage_clear_hour') then array['settings.stage', 'settings.pages']
    when col like 'clock\_in\_%' then array['settings.clockin', 'settings.pages']
    when col like 'prayer\_%' then array['settings.prayer', 'settings.pages']
    else array['settings.pages']
  end;
$function$;

-- 2 -- two more kinds in the bin -------------------------------------------------------------
alter table public.recycle_bin drop constraint if exists recycle_bin_kind_check;
alter table public.recycle_bin add constraint recycle_bin_kind_check
  check (kind in ('expense_claim', 'call_request', 'diary_entry', 'guest_pastor', 'guest_visit'));

-- Whether this person may see, and put back, this row. Restated from 0359 with the directory's two kinds.
create or replace function public.recycle_bin_may(uid uuid, b public.recycle_bin)
returns boolean
language sql
stable
security definer
set search_path = public
as $function$
  select uid is not null
     and not public.account_is_blocked(uid)
     and (
       exists (select 1 from public.app_owner o where o.user_id = uid)
       -- The directory's: whoever keeps it now, and nobody for having once deleted from it.
       or (b.kind in ('guest_pastor', 'guest_visit') and public.may(uid, 'guests.pastors'))
       or (b.kind not in ('guest_pastor', 'guest_visit') and (b.deleted_by = uid or uid = any (b.about)))
       or (b.kind = 'expense_claim' and public.may(uid, 'claims.decide'))
       or (b.kind = 'diary_entry' and public.may(uid, 'diary.others')
           and not exists (select 1 from public.app_owner o where o.user_id = (b.data->>'owner_id')::uuid))
     )
$function$;
revoke all on function public.recycle_bin_may(uuid, public.recycle_bin) from public, anon, authenticated;

-- What this person may put back, of one kind, newest first; kept until the church's own number of days is up.
drop function if exists public.recycle_bin_list(text);
create function public.recycle_bin_list(p_kind text)
returns table (id uuid, kind text, item_id uuid, label text, deleted_at timestamptz, deleted_by_name text, kept_until timestamptz, parent_id uuid)
language sql
stable
security definer
set search_path = public
as $function$
  select b.id, b.kind, b.item_id, b.label, b.deleted_at, b.deleted_by_name,
         b.deleted_at + make_interval(days => public.recycle_bin_days()),
         case when b.kind = 'guest_visit' then (b.data->'visits'->0->>'pastor_id')::uuid end
  from public.recycle_bin b
  where b.kind = p_kind and public.recycle_bin_may(auth.uid(), b)
  order by b.deleted_at desc
  limit 100
$function$;
revoke all on function public.recycle_bin_list(text) from public, anon;
grant execute on function public.recycle_bin_list(text) to authenticated;

-- 3 -- removing a pastor, or a visit, puts it in the bin ---------------------------------------
-- Everything that hangs off these visits, as the bin keeps it.
create or replace function public.guest_bin_of(p_visits uuid[], p_pastor uuid)
returns jsonb
language sql
stable
security definer
set search_path = public
as $function$
  select jsonb_build_object(
    'visits', coalesce((select jsonb_agg(to_jsonb(v) order by v.created_at) from public.guest_pastor_visits v where v.id = any (p_visits)), '[]'::jsonb),
    'talks', coalesce((select jsonb_agg(to_jsonb(t) order by t.created_at) from public.guest_pastor_talks t where t.visit_id = any (p_visits)), '[]'::jsonb),
    'money', coalesce((select jsonb_agg(to_jsonb(m) order by m.created_at) from public.guest_pastor_money m where m.visit_id = any (p_visits)), '[]'::jsonb),
    -- A visit's own files; and, with a pastor, the ones about them rather than any visit.
    'files', coalesce((select jsonb_agg(to_jsonb(f) order by f.created_at) from public.guest_pastor_files f
                        where f.visit_id = any (p_visits) or (p_pastor is not null and f.pastor_id = p_pastor)), '[]'::jsonb),
    -- The emails sent about them are kept, loosed from the visit; this is which were whose.
    'mail', coalesce((select jsonb_agg(jsonb_build_object('id', e.id, 'visit_id', e.visit_id)) from public.guest_pastor_mail e where e.visit_id = any (p_visits)), '[]'::jsonb)
  )
$function$;
revoke all on function public.guest_bin_of(uuid[], uuid) from public, anon, authenticated;

create or replace function public.guest_pastor_remove(p_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $function$
declare
  g public.guest_pastors%rowtype;
begin
  perform public.guest_keeper();
  select * into g from public.guest_pastors where id = p_id for update;
  if not found then
    return;
  end if;
  insert into public.recycle_bin (kind, item_id, label, about, data, deleted_by, deleted_by_name)
  values (
    'guest_pastor', g.id, concat_ws(' ', g.title, g.name), '{}',
    jsonb_build_object('pastor', to_jsonb(g))
      || public.guest_bin_of(array(select v.id from public.guest_pastor_visits v where v.pastor_id = g.id), g.id),
    auth.uid(), public.guest_person_name(auth.uid()));
  delete from public.guest_pastors where id = p_id;
end;
$function$;

create or replace function public.guest_visit_remove(p_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $function$
declare
  v public.guest_pastor_visits%rowtype;
  who text;
begin
  perform public.guest_keeper();
  select * into v from public.guest_pastor_visits where id = p_id for update;
  if not found then
    return;
  end if;
  select concat_ws(' ', g.title, g.name) into who from public.guest_pastors g where g.id = v.pastor_id;
  insert into public.recycle_bin (kind, item_id, label, about, data, deleted_by, deleted_by_name)
  values (
    'guest_visit', v.id,
    concat_ws(' · ', who, coalesce(v.occasion, 'A visit'), to_char(v.from_date, 'FMDD FMMon YYYY')),
    '{}',
    public.guest_bin_of(array[v.id], null),
    auth.uid(), public.guest_person_name(auth.uid()));
  delete from public.guest_pastor_visits where id = p_id;
end;
$function$;

-- 4 -- putting them back -----------------------------------------------------------------------
-- The visits in a bin row and what hangs off them, back where they were. What a row named that
-- has since gone is left blank, as its own going would have left it.
create or replace function public.guest_bin_put_back(d jsonb)
returns void
language plpgsql
security definer
set search_path = public
as $function$
declare
  v public.guest_pastor_visits%rowtype;
  t public.guest_pastor_talks%rowtype;
  m public.guest_pastor_money%rowtype;
  f public.guest_pastor_files%rowtype;
  e jsonb;
begin
  for v in select * from jsonb_populate_recordset(null::public.guest_pastor_visits, coalesce(d->'visits', '[]'::jsonb)) loop
    if v.maybe_same_as is not null and not exists (select 1 from public.guest_pastors x where x.id = v.maybe_same_as) then
      v.maybe_same_as := null;
    end if;
    if v.created_by is not null and not exists (select 1 from public.profiles p where p.id = v.created_by) then
      v.created_by := null;
    end if;
    if v.answers_by is not null and not exists (select 1 from public.profiles p where p.id = v.answers_by) then
      v.answers_by := null;
    end if;
    insert into public.guest_pastor_visits select (v).*;
  end loop;
  for t in select * from jsonb_populate_recordset(null::public.guest_pastor_talks, coalesce(d->'talks', '[]'::jsonb)) loop
    -- Services are cleared after a while; the day and the name are on the row for that.
    if t.service_id is not null and not exists (select 1 from public.services s where s.id = t.service_id) then
      t.service_id := null;
    end if;
    if t.created_by is not null and not exists (select 1 from public.profiles p where p.id = t.created_by) then
      t.created_by := null;
    end if;
    insert into public.guest_pastor_talks select (t).*;
  end loop;
  for m in select * from jsonb_populate_recordset(null::public.guest_pastor_money, coalesce(d->'money', '[]'::jsonb)) loop
    if m.created_by is not null and not exists (select 1 from public.profiles p where p.id = m.created_by) then
      m.created_by := null;
    end if;
    insert into public.guest_pastor_money select (m).*;
  end loop;
  for f in select * from jsonb_populate_recordset(null::public.guest_pastor_files, coalesce(d->'files', '[]'::jsonb)) loop
    if f.added_by is not null and not exists (select 1 from public.profiles p where p.id = f.added_by) then
      f.added_by := null;
    end if;
    insert into public.guest_pastor_files select (f).*;
  end loop;
  for e in select * from jsonb_array_elements(coalesce(d->'mail', '[]'::jsonb)) loop
    update public.guest_pastor_mail set visit_id = (e->>'visit_id')::uuid
     where id = (e->>'id')::uuid and visit_id is null;
  end loop;
end;
$function$;
revoke all on function public.guest_bin_put_back(jsonb) from public, anon, authenticated;

-- Restated whole from 0359, with the directory's two kinds.
create or replace function public.recycle_bin_restore(p_id uuid)
returns text
language plpgsql
security definer
set search_path = public
as $function$
declare
  uid uuid := auth.uid();
  b public.recycle_bin%rowtype;
  c public.expense_claims%rowtype;
  r public.call_requests%rowtype;
  g public.guest_pastors%rowtype;
  me text;
begin
  if uid is null then
    raise exception 'Sign in first.' using errcode = '42501';
  end if;
  select * into b from public.recycle_bin where id = p_id for update;
  if not found then
    raise exception 'That is no longer in Recently deleted.' using errcode = '22023';
  end if;
  if not public.recycle_bin_may(uid, b) then
    raise exception 'That is not yours to put back.' using errcode = '42501';
  end if;
  me := public.expense_person_name(uid);

  -- A visit goes back to its pastor, who has to be there.
  if b.kind = 'guest_visit'
     and not exists (select 1 from public.guest_pastors x where x.id = (b.data->'visits'->0->>'pastor_id')::uuid) then
    raise exception 'Their pastor is not in the directory. Put the pastor back first, then the visit.' using errcode = '22023';
  end if;

  begin
    case b.kind
      when 'expense_claim' then
        c := jsonb_populate_record(null::public.expense_claims, b.data->'claim');
        insert into public.expense_claims overriding system value select (c).*;
        insert into public.expense_claim_files select * from jsonb_populate_recordset(null::public.expense_claim_files, b.data->'files');
        insert into public.expense_claim_events overriding system value
          select * from jsonb_populate_recordset(null::public.expense_claim_events, b.data->'events');
        insert into public.expense_claim_file_emails
          select m.* from jsonb_populate_recordset(null::public.expense_claim_file_emails, b.data->'file_emails') m
          where exists (select 1 from public.profiles p where p.id = m.user_id);
        insert into public.expense_claim_events (claim_id, kind, by_id, by_name, note)
        values (c.id, 'edited', uid, me, 'Put back after being deleted.');
        if c.raised_by is distinct from uid then
          perform public.expense_tell(c.raised_by, uid, c.id,
            'Your expense claim ' || c.number || ' (' || public.expense_money(c.amount_pence) || ') was put back by ' || me || '.');
        else
          perform public.expense_tell_reviewers('any', uid, c.id,
            me || ' put back expense claim ' || c.number || ' (' || public.expense_money(c.amount_pence) || ').');
        end if;
        -- A guest who was told it was withdrawn is told it is back.
        if c.payee_email is not null and c.announced_at is not null and c.status not in ('paid', 'closed', 'rejected') then
          insert into public.expense_claim_payee_news (claim_id, kind, email, facts)
          values (c.id, 'sent', c.payee_email, public.expense_claim_payee_facts(c));
        end if;
      when 'call_request' then
        r := jsonb_populate_record(null::public.call_requests, b.data->'request');
        insert into public.call_requests overriding system value select (r).*;
        insert into public.call_request_events overriding system value
          select * from jsonb_populate_recordset(null::public.call_request_events, b.data->'events');
        if r.status in ('waiting', 'taken') then
          if r.taken_by is not null then
            perform public.call_tell(r.taken_by, uid, r.id, r.asked_by_name || ' put back their call request: it still needs a call.');
          else
            insert into public.notifications (user_id, type, reference_id, body)
            select t, 'call_request', r.id, r.asked_by_name || ' put back their call request: it still needs a call.'
            from public.call_takers() t where t is distinct from uid;
          end if;
        end if;
      when 'diary_entry' then
        insert into public.diary_entries select * from jsonb_populate_record(null::public.diary_entries, b.data);
      when 'guest_pastor' then
        g := jsonb_populate_record(null::public.guest_pastors, b.data->'pastor');
        if g.guest_id is not null and not exists (select 1 from public.guests x where x.id = g.guest_id) then
          g.guest_id := null;
        end if;
        if g.created_by is not null and not exists (select 1 from public.profiles p where p.id = g.created_by) then
          g.created_by := null;
        end if;
        -- With the number they had: it is on what the church has written about them.
        insert into public.guest_pastors overriding system value select (g).*;
        perform public.guest_bin_put_back(b.data);
      when 'guest_visit' then
        perform public.guest_bin_put_back(b.data);
    end case;
  exception
    when unique_violation then
      raise exception 'It is already back.' using errcode = '22023';
    when foreign_key_violation then
      raise exception 'It can’t be put back: somebody or something it names is no longer in the app.' using errcode = '22023';
  end;

  delete from public.recycle_bin where id = p_id;
  return b.kind;
end;
$function$;
revoke all on function public.recycle_bin_restore(uuid) from public, anon;
grant execute on function public.recycle_bin_restore(uuid) to authenticated;

-- 5 -- emptied after as many days as the church says ----------------------------------------------
create or replace function public.empty_recycle_bin()
returns integer
language sql
security definer
set search_path = public
as $function$
  with gone as (
    delete from public.recycle_bin where deleted_at < now() - make_interval(days => public.recycle_bin_days()) returning 1
  )
  select count(*)::integer from gone
$function$;
revoke all on function public.empty_recycle_bin() from public, anon, authenticated;

-- 6 -- files nothing points at ----------------------------------------------------------------
-- In the bucket and named by nothing: no pastor's photo, no file on record, nothing the bin is
-- holding, and not a photo a pastor has just put on a form that is still open. A day old at least,
-- so an upload on its way to being recorded is never one of them.
create or replace function public.guest_file_orphans()
returns setof text
language plpgsql
stable
security definer
set search_path = public
as $function$
begin
  if not public.may(auth.uid(), 'guests.pastors') or to_regclass('storage.objects') is null then
    return;
  end if;
  return query execute $q$
    select o.name from storage.objects o
    where o.bucket_id = 'guest-pastors'
      and o.created_at < now() - interval '1 day'
      and not exists (select 1 from public.guest_pastors g where g.photo_path = o.name)
      and not exists (select 1 from public.guest_pastor_files f where f.path = o.name)
      and not exists (
        select 1 from public.recycle_bin b
         where b.kind in ('guest_pastor', 'guest_visit')
           and (b.data->'pastor'->>'photo_path' = o.name
                or exists (select 1 from jsonb_array_elements(coalesce(b.data->'files', '[]'::jsonb)) x where x->>'path' = o.name)))
      and not (o.name like 'form/%' and exists (
        select 1 from public.guest_pastor_visits v
         where v.token = split_part(o.name, '/', 2) and (v.to_date is null or v.to_date >= public.guest_today())))
    limit 200
  $q$;
end;
$function$;
revoke all on function public.guest_file_orphans() from public, anon;
grant execute on function public.guest_file_orphans() to authenticated;

notify pgrst, 'reload schema';
select public.migration_done(373, '0373_a_guest_pastor_removed_can_be_put_back', 'd7f223e2c600baad7a7e0d54691e83e05eabe08d340c0f0c862063e6cb3e0512');
