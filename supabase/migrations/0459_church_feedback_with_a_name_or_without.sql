-- Feedback about the church, with a name on it or without one (0459).
--
-- The Owner, 29 December 2026: "add a CHURCH FEEDBACK option ... a new page where people in church can give feedbacks and
-- can mark themselves as anonymous or not. However owner should be able to see all the names by default but also see tags
-- like ANONYMOUS".
--
--   voice.send    may send it: everybody with an account, out of the box.
--   voice.manage  may read everybody's and answer: the Owner, and an Admin out of the box.
--
-- Who sent an anonymous one is the Owner's alone to see, and is not a right that can be given: the page promises the
-- sender that, and a name nobody could see last month must not be one somebody can see this month. So no row of the table
-- reaches anybody but its sender and the Owner, and whoever else reads it reads church_feedback_list(), which leaves the
-- name out. Nor may a signed-in person ask the table anything: a count the API lets the planner guess at
-- (Prefer: count=planned) is made from every row, and told a reader how many somebody had sent (tried, before this was
-- applied).

insert into public.permission_catalog (capability, role_key, reaches, default_reach) values
  ('voice.send', 'admin', '{none,all}', 'all'),
  ('voice.send', 'pastor', '{none,all}', 'all'),
  ('voice.send', 'overwatch', '{none,all}', 'all'),
  ('voice.send', 'head', '{none,all}', 'all'),
  ('voice.send', 'assistant', '{none,all}', 'all'),
  ('voice.send', 'coordinator', '{none,all}', 'all'),
  ('voice.send', 'member', '{none,all}', 'all'),
  ('voice.send', 'newcomer', '{none,all}', 'all'),
  ('voice.manage', 'admin', '{none,all}', 'all'),
  ('voice.manage', 'pastor', '{none,all}', 'none'),
  ('voice.manage', 'overwatch', '{none,all}', 'none'),
  ('voice.manage', 'head', '{none,all}', 'none'),
  ('voice.manage', 'assistant', '{none,all}', 'none'),
  ('voice.manage', 'coordinator', '{none,all}', 'none'),
  ('voice.manage', 'member', '{none,all}', 'none'),
  ('voice.manage', 'newcomer', '{none,all}', 'none')
on conflict (capability, role_key) do update set reaches = excluded.reaches, default_reach = excluded.default_reach;

create table if not exists public.church_feedback (
  id uuid primary key default gen_random_uuid(),
  topic text not null check (topic in ('services', 'worship', 'teaching', 'children', 'welcome', 'events', 'building', 'other')),
  body text not null check (char_length(btrim(body)) between 1 and 4000),
  anonymous boolean not null default false,
  created_by uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  status text not null default 'new' check (status in ('new', 'looking', 'done')),
  reply text check (char_length(reply) <= 2000),
  replied_by uuid references public.profiles (id) on delete set null,
  status_changed_at timestamptz
);
create index if not exists church_feedback_created_by_idx on public.church_feedback (created_by);
create index if not exists church_feedback_replied_by_idx on public.church_feedback (replied_by);
alter table public.church_feedback enable row level security;
revoke all on public.church_feedback from anon, authenticated;
-- Nobody signed in may read the table itself (above). The rule is here for the day somebody grants it.
drop policy if exists church_feedback_own on public.church_feedback;
create policy church_feedback_own on public.church_feedback for select to authenticated
  using (created_by = (select auth.uid()) or exists (select 1 from public.app_owner o where o.user_id = (select auth.uid())));

drop trigger if exists church_feedback_live on public.church_feedback;
create trigger church_feedback_live after insert or update or delete on public.church_feedback
  for each statement execute function public.live_table_changed();

-- What the page reads: your own, and everybody's for whoever may read them. The name of an anonymous one is for the Owner
-- and for whoever sent it.
create or replace function public.church_feedback_list()
returns table (id uuid, topic text, body text, anonymous boolean, mine boolean, sender text, created_at timestamptz,
               status text, reply text, replier text, status_changed_at timestamptz)
language plpgsql
stable
security definer
set search_path to 'public'
as $function$
#variable_conflict use_column
declare
  me uuid := auth.uid();
  v_owner boolean := exists (select 1 from public.app_owner o where o.user_id = me);
  v_all boolean := coalesce(public.may(me, 'voice.manage'), false);
begin
  if me is null then
    raise exception 'Sign in first.' using errcode = '42501';
  end if;
  return query
    select f.id, f.topic, f.body, f.anonymous, f.created_by = me,
      case when not f.anonymous or v_owner or f.created_by = me then btrim(concat_ws(' ', s.first_name, s.last_name)) end,
      f.created_at, f.status, f.reply, r.first_name, f.status_changed_at
    from public.church_feedback f
    join public.profiles s on s.id = f.created_by
    left join public.profiles r on r.id = f.replied_by
    where v_all or f.created_by = me
    order by f.created_at desc, f.id
    limit 1000;
end;
$function$;
revoke all on function public.church_feedback_list() from public, anon;
grant execute on function public.church_feedback_list() to authenticated;

-- p_id is made on the phone as the form opens, so the same press sent twice is one piece of feedback. A second press may
-- say something else: the first was kept, its answer was lost, and the sender has since asked to be anonymous. What they
-- said last is what is kept, and nobody is told of it twice.
create or replace function public.church_feedback_send(p_id uuid, p_topic text, p_body text, p_anonymous boolean)
returns uuid
language plpgsql
security definer
set search_path to 'public'
as $function$
declare
  me uuid := auth.uid();
  v_body text := btrim(coalesce(p_body, ''), E' \t\r\n');
  v_anonymous boolean := coalesce(p_anonymous, false);
  v_notice text := left(split_part(v_body, E'\n', 1), 140);
  was public.church_feedback%rowtype;
  v_id uuid;
begin
  if me is null or not coalesce(public.may(me, 'voice.send'), false) then
    raise exception 'Sending church feedback is not open to you.' using errcode = '42501';
  end if;
  if v_body = '' then
    raise exception 'Write your feedback.' using errcode = '22023';
  end if;
  -- Two at once are taken one after the other: one press sent twice is one, and the day's 20 are counted.
  perform pg_advisory_xact_lock(hashtextextended('church_feedback:' || me::text, 0));

  select * into was from public.church_feedback f where f.id = p_id and f.created_by = me for update;
  if found then
    if (was.topic, was.body, was.anonymous) is not distinct from (p_topic, v_body, v_anonymous) then
      return p_id;
    end if;
    if was.status <> 'new' then
      raise exception 'This was already sent and somebody has read it, so it can no longer be changed.' using errcode = '22023';
    end if;
    update public.church_feedback set topic = p_topic, body = v_body, anonymous = v_anonymous where id = p_id;
    update public.notifications set body = v_notice
    where type = 'church_feedback_received' and reference_id = p_id and body is distinct from v_notice;
    return p_id;
  end if;

  if (select count(*) from public.church_feedback f where f.created_by = me and f.created_at > now() - interval '1 day') >= 20 then
    raise exception 'You have sent 20 pieces of feedback in a day, which is the most. Send this tomorrow.' using errcode = '22023';
  end if;
  insert into public.church_feedback (id, topic, body, anonymous, created_by)
  values (coalesce(p_id, gen_random_uuid()), p_topic, v_body, v_anonymous, me)
  on conflict (id) do nothing
  returning id into v_id;
  -- An id somebody else has used: not said, and theirs is not touched.
  if v_id is null then
    raise exception 'That could not be sent. Open the page again and send it once more.' using errcode = '22023';
  end if;
  -- Says what it is and never who from: a lock screen is read by whoever is beside it.
  perform public.notify_people(
    coalesce(array(
      select o.user_id from public.app_owner o
      union
      select p.id from public.profiles p where public.may(p.id, 'voice.manage')
    ), '{}'),
    'church_feedback_received', v_id, v_notice);
  return v_id;
end;
$function$;
revoke all on function public.church_feedback_send(uuid, text, text, boolean) from public, anon;
grant execute on function public.church_feedback_send(uuid, text, text, boolean) to authenticated;

create or replace function public.church_feedback_answer(p_id uuid, p_status text, p_reply text)
returns void
language plpgsql
security definer
set search_path to 'public'
as $function$
declare
  was public.church_feedback%rowtype;
  v_reply text := nullif(btrim(coalesce(p_reply, '')), '');
begin
  if not coalesce(public.may(auth.uid(), 'voice.manage'), false) then
    raise exception 'Answering church feedback is not open to you.' using errcode = '42501';
  end if;
  select * into was from public.church_feedback where id = p_id for update;
  if not found then
    raise exception 'That feedback is no longer there.' using errcode = '22023';
  end if;
  if p_status = was.status and v_reply is not distinct from was.reply then
    return;
  end if;
  update public.church_feedback
  set status = p_status,
      reply = v_reply,
      replied_by = case when v_reply is distinct from was.reply then auth.uid() else replied_by end,
      status_changed_at = case when p_status <> was.status then now() else status_changed_at end
  where id = p_id;
  -- The last notice about this one, still unread, says what is no longer so.
  delete from public.notifications
  where user_id = was.created_by and type = 'church_feedback_answered' and reference_id = p_id and read_boolean = false;
  perform public.notify_people(array[was.created_by], 'church_feedback_answered', p_id,
    case when v_reply is distinct from was.reply and v_reply is not null then 'Your church feedback has a reply.'
         when p_status = 'looking' then 'Your church feedback is being looked into.'
         when p_status = 'done' then 'Your church feedback has been dealt with.'
         else 'Your church feedback has been updated.' end);
end;
$function$;
revoke all on function public.church_feedback_answer(uuid, text, text) from public, anon;
grant execute on function public.church_feedback_answer(uuid, text, text) to authenticated;

-- Taken back by whoever sent it while it is still New; cleared by the Owner at any time. Nobody else, so what was said
-- about somebody cannot be removed by them before the Owner has read it.
create or replace function public.church_feedback_remove(p_id uuid)
returns void
language plpgsql
security definer
set search_path to 'public'
as $function$
declare
  me uuid := auth.uid();
begin
  delete from public.church_feedback f
  where f.id = p_id
    and ((f.created_by = me and f.status = 'new') or exists (select 1 from public.app_owner o where o.user_id = me));
  if not found then
    raise exception 'That feedback can no longer be taken back.' using errcode = '42501';
  end if;
  delete from public.notifications where type in ('church_feedback_received', 'church_feedback_answered') and reference_id = p_id;
end;
$function$;
revoke all on function public.church_feedback_remove(uuid) from public, anon;
grant execute on function public.church_feedback_remove(uuid) to authenticated;
select public.migration_done(459, '0459_church_feedback_with_a_name_or_without', 'b3b6518e3bf74e7f11dcafd5aedef88f8af6f931a831af23adeb47bc86e76aa1');
