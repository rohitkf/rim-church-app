-- What is said reaches who it is for, and goes when it is taken back (0443).
--
-- Messages, alerts, polls and emails, where what the app said and what happened were not the same:
--
--   * a post taken off the message board, by hand or when the board clears, takes its words out of the notifications of
--     whoever it mentioned, as it already did for everybody else. A team chat message does the same, deleted or cleared:
--     the notice about the room stays, without the words;
--   * an alert to a whole team reaches its Team Head and Assisting Heads, on its member list or not, as its chat does;
--   * a mention in a team's chat is its own kind of notification, so tapping it opens that chat and not the board;
--   * a poll and its options are saved together, so nobody is told of a poll with nothing to pick, and pressing Post again
--     after a lost answer does not ask it twice. It cannot be posted already closed. An option somebody has picked cannot
--     be deleted from under their answer; deleting the whole poll still takes everything with it;
--   * Overwatch reads every poll, as it did, and answers only what it was asked. On a written poll it was not asked, it is
--     told how many have answered;
--   * a poll and a church update notify only whoever may open the page they are on;
--   * an email to a guest about a claim, or to a guest pastor about a visit, that never got as far as the sender is asked
--     for again every five minutes for a day, as emails about claims and purchases already are. Only the latest word on
--     each, never one a day old, and never one that went;
--   * a blocked account hears nothing when prayer changes, as with everything else since 0331.
--
-- Rows this touches: notifications of a mention whose post is already gone are deleted. Nothing is sent to anybody.

-- ---------------------------------------------------------------------------
-- Messages and alerts
-- ---------------------------------------------------------------------------

-- Whatever takes a post away: its author, whoever looks after the board, the weekly clear.
create or replace function public.message_gone_takes_its_words()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  delete from public.notifications n
   using gone g
   where n.type in ('message', 'mention') and n.reference_id = g.id;
  return null;
end;
$$;
revoke all on function public.message_gone_takes_its_words() from public, anon, authenticated;

drop trigger if exists messages_gone_take_their_words on public.messages;
create trigger messages_gone_take_their_words
  after delete on public.messages
  referencing old table as gone
  for each statement execute function public.message_gone_takes_its_words();

-- The ones left behind before this.
delete from public.notifications n
 where n.type = 'mention'
   and n.reference_id is not null
   and not exists (select 1 from public.messages m where m.id = n.reference_id)
   and not exists (select 1 from public.team_messages t where t.id = n.reference_id and t.deleted_at is null);

CREATE OR REPLACE FUNCTION public.guard_team_message_edit()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  -- An edit is an edit: whose message it is, which room it is in and when it
  -- was said are not the author's to change, and a policy cannot see the old
  -- row to say so.
  new.id := old.id;
  new.author_id := old.author_id;
  new.department_id := old.department_id;
  new.created_at := old.created_at;
  new.kind := old.kind;

  -- Gone is gone.
  if old.deleted_at is not null then
    raise exception 'a deleted message cannot be changed';
  end if;

  -- Taking a message down is not editing it: the body goes with it.
  if new.deleted_at is not null then
    new.body := '';
    new.mentions := '{}';
    return new;
  end if;

  -- Only somebody's own words can be rewritten, and only by them.
  if new.body is distinct from old.body then
    if auth.uid() <> old.author_id then
      raise exception 'only the author can edit a message';
    end if;
    if length(btrim(new.body)) = 0 then
      raise exception 'an edited message still needs something in it';
    end if;
    new.edited_at := now();
  else
    new.edited_at := old.edited_at;
  end if;

  return new;
end;
$function$;

-- Taken down by hand, or cleared when its time is up. A room has one notice, so that is left there without the words: there
-- may be more in the room to read. It was made with the message, at the same moment.
create or replace function public.team_message_gone_takes_its_words()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  delete from public.notifications where type in ('mention', 'team_mention') and reference_id = old.id;
  update public.notifications set body = null
   where type = 'team_chat' and reference_id = old.department_id and created_at = old.created_at and body is not null;
  return null;
end;
$$;
revoke all on function public.team_message_gone_takes_its_words() from public, anon, authenticated;

drop trigger if exists team_messages_deleted_take_their_words on public.team_messages;
create trigger team_messages_deleted_take_their_words
  after update of deleted_at on public.team_messages
  for each row when (old.deleted_at is null and new.deleted_at is not null)
  execute function public.team_message_gone_takes_its_words();
drop trigger if exists team_messages_gone_take_their_words on public.team_messages;
create trigger team_messages_gone_take_their_words
  after delete on public.team_messages
  for each row execute function public.team_message_gone_takes_its_words();

CREATE OR REPLACE FUNCTION public.notify_on_team_message()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  recipients uuid[];
  told uuid[];
  line text;
begin
  if new.kind = 'alert' then
    if new.service_id is null then
      recipients := array(
        select user_id from public.department_members where department_id = new.department_id
        union
        select user_id from public.user_roles
        where department_id = new.department_id and role_type in ('department_head', 'assisting_head')
      );
    else
      recipients := array(
        select user_id from public.rota_assignments
        where service_id = new.service_id and department_id = new.department_id
        union
        -- An answer counts only from somebody who is on the team today.
        select a.user_id from public.availability a
        join public.department_members m
          on m.department_id = a.department_id and m.user_id = a.user_id
        where a.service_id = new.service_id
          and a.department_id = new.department_id
          and a.status in ('available', 'tentative')
      );
    end if;

    perform public.notify_people(
      array(select unnest(recipients) except select new.author_id),
      'team_alert',
      new.id,
      new.body
    );
    return new;
  end if;

  if array_length(new.mentions, 1) is not null then
    -- Only people who can already read the room: an @ must not become a
    -- way to show an outsider what was said in it.
    perform public.notify_people(
      array(
        select m from unnest(new.mentions) as m
        where m <> new.author_id
          and (
            public.is_dept_member(m, new.department_id)
            or public.is_dept_head_or_assisting(m, new.department_id)
            or public.is_admin(m)
          )
      ),
      'team_mention',
      new.id,
      new.body
    );
  end if;

  -- Everybody else in the room: its team and its Heads, who may read it.
  told := array(
    select distinct who
    from (
      select m.user_id as who from public.department_members m where m.department_id = new.department_id
      union
      select r.user_id from public.user_roles r
      where r.department_id = new.department_id
        and r.role_type in ('department_head', 'assisting_head')
    ) room
    where who is not null
      and who <> new.author_id
      and not (who = any (coalesce(new.mentions, '{}'::uuid[])))
      and public.may(who, 'msg.chat', new.department_id)
  );
  if coalesce(array_length(told, 1), 0) = 0 then
    return new;
  end if;

  line := left(
    coalesce(public.person_name(new.author_id), 'Someone')
      || coalesce(' in ' || (select d.name from public.departments d where d.id = new.department_id), '')
      || ': ' || btrim(coalesce(new.body, '')),
    160
  );

  delete from public.notifications n
  where n.type = 'team_chat'
    and n.read_boolean = false
    and n.reference_id = new.department_id
    and n.user_id = any (told);

  insert into public.notifications (user_id, type, reference_id, body)
  select t, 'team_chat', new.department_id, line from unnest(told) t;

  return new;
end;
$function$;

CREATE OR REPLACE FUNCTION public.my_open_requests()
 RETURNS TABLE(kind text, ref_id uuid, title text, detail text, on_date date, due_at timestamp with time zone, created_at timestamp with time zone)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  with me as (select auth.uid() as uid)
  -- Polls asked of me.
  select 'poll'::text, p.id, p.question, null::text, null::date, p.closes_at, p.created_at
  from public.team_polls p, me
  where me.uid is not null
    and public.can_open_page(me.uid, 'polls')
    and p.created_by <> me.uid
    and p.clears_at > now()
    and (p.closes_at is null or p.closes_at > now())
    and me.uid = any (public.poll_recipients(p))
    and not exists (
      select 1 from public.team_poll_votes v where v.poll_id = p.id and v.user_id = me.uid
    )
    -- A poll answered in words is answered once the words are in (0407).
    and not exists (
      select 1 from public.team_poll_answers a where a.poll_id = p.id and a.user_id = me.uid
    )

  union all

  -- Can I serve? Asked of a team's core members.
  select 'availability'::text, s.id, s.service_type, string_agg(d.name, ', ' order by d.name),
         s.date, public.availability_closes_at(s.id), null::timestamptz
  from public.services s
  join public.department_members m on m.member_type = 'core'
  join public.departments d on d.id = m.department_id and d.kind = 'service'
  cross join me
  where me.uid is not null
    and m.user_id = me.uid
    and public.can_open_page(me.uid, 'availability')
    and s.date >= current_date
    and s.date <= current_date + coalesce((select rota_window_days from public.app_settings limit 1), 7)
    and not public.availability_is_closed(s.id)
    -- Not while today's services are still on: next week's question waits
    -- until the last one today has ended (End service, or its last
    -- session's planned end — service_ended_at, the moment every page
    -- calls a service over). A service with no running order holds
    -- nothing back.
    and not exists (
      select 1 from public.services t
      where t.date = (now() at time zone public.church_timezone())::date
        and t.date < s.date
        and public.service_ended_at(t.id) > now()
    )
    and not exists (
      select 1 from public.availability a
      where a.user_id = me.uid and a.department_id = m.department_id and a.service_id = s.id
    )
  group by s.id, s.service_type, s.date

  union all

  -- Named on the board or in a team's chat, not yet opened.
  select n.type, n.reference_id, coalesce(n.body, ''), null::text, null::date, null::timestamptz, n.created_at
  from public.notifications n, me
  where me.uid is not null
    and n.user_id = me.uid
    and n.type in ('mention', 'team_mention')
    and n.read_boolean = false

  union all

  -- Somebody asked to be called back (0353): for whoever takes calls — not the
  -- Owner as Owner — until somebody says they will call.
  select 'call_request'::text, r.id, r.asked_by_name, r.about, null::date, null::timestamptz, r.created_at
  from public.call_requests r, me
  where me.uid is not null
    and r.status = 'waiting'
    and r.asked_by is distinct from me.uid
    and public.may(me.uid, 'calls.take')
    and not exists (select 1 from public.app_owner o where o.user_id = me.uid)

  union all

  -- A call you said you would make (0353), until it is made or closed.
  select 'call_promised'::text, r.id, r.asked_by_name, r.about, null::date, null::timestamptz, r.taken_at
  from public.call_requests r, me
  where me.uid is not null
    and r.status = 'taken'
    and r.taken_by = me.uid

  union all

  -- A report on a call, in and waiting to be read (0383): for whoever oversees calls, until they
  -- close the request or send it back. Whoever call_overseers() names: not the Owner as Owner,
  -- unless nobody else oversees calls, so a report is never left with nobody to read it.
  select 'call_report'::text, r.id, r.asked_by_name,
         coalesce(r.taken_by_name, 'Somebody') || ' called them and wrote a report',
         null::date, null::timestamptz, coalesce(r.reported_at, r.updated_at)
  from public.call_requests r, me
  where me.uid is not null
    and r.status = 'reported'
    and r.asked_by is distinct from me.uid
    -- Asked only once a report is waiting (0436): naming the overseers was most of what this function cost.
    and case when r.status = 'reported' then me.uid in (select public.call_overseers()) else false end

  union all

  -- Your own Gift Aid declaration, a year on from when it was made or last said to be right
  -- (0390): until you say it still is, change your details, or cancel it.
  select 'gift_aid_check'::text, d.id, 'Your Gift Aid declaration',
         'Is it still right? You pay enough UK tax, and your name and address are the same',
         null::date, null::timestamptz,
         (coalesce(d.confirmed_on, d.made_on) + interval '1 year')::timestamptz
  from public.gift_aid_declarations d
  join public.givers v on v.id = d.giver_id
  cross join me
  where me.uid is not null
    and v.user_id = me.uid
    and d.cancelled_on is null
    and coalesce(d.confirmed_on, d.made_on) <= (current_date - interval '1 year')::date
    and public.can_open_page(me.uid, 'giving')

  union all

  -- Gifts that givers have told the church about and nobody has confirmed yet (0395): one line
  -- for whoever keeps the giving records, however many wait, until each is confirmed or
  -- turned down. The oldest decides how long it has been waiting.
  select 'gift_report'::text, (array_agg(r.id order by r.created_at))[1], 'Gifts to confirm',
         case count(*) when 1 then '1 gift a giver told the church about is waiting to be confirmed'
              else count(*) || ' gifts givers told the church about are waiting to be confirmed' end,
         null::date, null::timestamptz, min(r.created_at)
  from public.gift_reports r, me
  where me.uid is not null
    and r.status = 'waiting'
    and public.may(me.uid, 'giving.records')
  group by me.uid

  union all

  -- Claims and purchase requests waiting on me, and questions about mine (0422).
  select w.kind, w.ref_id, w.title, w.detail, null::date, null::timestamptz, w.created_at
  from me cross join lateral public.requests_waiting_on(me.uid) w
  where me.uid is not null;
$function$;

-- ---------------------------------------------------------------------------
-- Church updates and polls
-- ---------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.post_church_update(title text, body text, pinned boolean DEFAULT false)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  made uuid;
begin
  if not public.may(auth.uid(), 'msg.updates') then
    raise exception 'Posting church updates is not open to you.' using errcode = '42501';
  end if;
  if title is null or length(btrim(title)) = 0 then
    raise exception 'An update needs a title.';
  end if;
  if body is null or length(btrim(body)) = 0 then
    raise exception 'An update needs something to say.';
  end if;

  insert into public.church_updates (title, body, pinned, created_by)
  values (btrim(title), btrim(body), coalesce(pinned, false), auth.uid())
  returning id into made;

  -- Everybody who may open Church Updates, in the app and on their phone. The words on the lock screen
  -- are the title; the rest is a tap away.
  perform public.notify_people(
    array(select id from public.profiles where public.can_open_page(id, 'updates')),
    'church_update',
    made,
    btrim(title)
  );
  return made;
end;
$function$;

CREATE OR REPLACE FUNCTION public.post_church_update(title text, body text, pinned boolean, ends_at timestamp with time zone)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  made uuid;
begin
  if not public.may(auth.uid(), 'msg.updates') then
    raise exception 'Posting church updates is not open to you.' using errcode = '42501';
  end if;
  if title is null or length(btrim(title)) = 0 then
    raise exception 'An update needs a title.';
  end if;
  if body is null or length(btrim(body)) = 0 then
    raise exception 'An update needs something to say.';
  end if;
  if ends_at is not null and ends_at <= now() then
    raise exception 'An update has to end in the future.';
  end if;
  if ends_at is not null and ends_at > now() + interval '366 days' then
    raise exception 'An update can run for a year at most.';
  end if;

  insert into public.church_updates (title, body, pinned, created_by, ends_at)
  values (btrim(title), btrim(body), coalesce(pinned, false), auth.uid(), ends_at)
  returning id into made;

  -- Everybody who may open Church Updates, in the app and on their phone. The words on the lock screen
  -- are the title; the rest is a tap away.
  perform public.notify_people(
    array(select id from public.profiles where public.can_open_page(id, 'updates')),
    'church_update',
    made,
    btrim(title)
  );
  return made;
end;
$function$;

CREATE OR REPLACE FUNCTION public.notify_on_team_poll()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  -- The poll itself as the reference, so the bell can open it.
  perform public.notify_people(
    array(select r from unnest(public.poll_recipients(new)) r where public.can_open_page(r, 'polls')),
    'team_poll', new.id, new.question);
  return new;
end;
$function$;

-- Whether a poll was asked of whoever is asking, as well as shown to them: Overwatch reads a team's poll without being on it.
create or replace function public.asked_of_me(p public.team_polls)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select public.can_open_page(auth.uid(), 'polls')
    and public.poll_is_for_me(
      p.audience, p.department_id, p.service_id, p.recipient_ids, p.created_by, p.include_guests, p.guest_ids
    )
    and (
      p.audience <> 'team'
      or p.created_by = auth.uid()
      or public.is_admin(auth.uid())
      or public.is_dept_member(auth.uid(), p.department_id)
      or public.is_dept_head_or_assisting(auth.uid(), p.department_id)
    );
$$;
revoke all on function public.asked_of_me(public.team_polls) from public, anon;
grant execute on function public.asked_of_me(public.team_polls) to authenticated;

alter policy team_poll_votes_insert on public.team_poll_votes
  with check (
    user_id = auth.uid()
    and public.poll_is_open(poll_id)
    and exists (select 1 from public.team_polls p where p.id = poll_id and public.asked_of_me(p))
  );

CREATE OR REPLACE FUNCTION public.poll_answer_set(p_poll uuid, p_answer text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  uid uuid := auth.uid();
  words text := btrim(coalesce(p_answer, ''));
begin
  if uid is null or not exists (select 1 from public.team_polls p where p.id = p_poll and public.asked_of_me(p)) then
    raise exception 'This poll is not one of yours.' using errcode = '42501';
  end if;
  if not exists (select 1 from public.team_polls p where p.id = p_poll and p.answer_kind = 'written') then
    raise exception 'This poll is answered by picking an option.' using errcode = '22023';
  end if;
  if not public.poll_is_open(p_poll) then
    raise exception 'The deadline has passed; answers are final.' using errcode = '42501';
  end if;
  if char_length(words) > 2000 then
    raise exception 'Keep an answer to 2,000 characters.' using errcode = '22023';
  end if;
  if words = '' then
    delete from public.team_poll_answers where poll_id = p_poll and user_id = uid;
    return;
  end if;
  insert into public.team_poll_answers (poll_id, user_id, answer)
  values (p_poll, uid, words)
  on conflict (poll_id, user_id) do update
    set answer = excluded.answer, updated_at = now()
    where public.team_poll_answers.answer is distinct from excluded.answer;
end;
$function$;

CREATE OR REPLACE FUNCTION public.poll_option_note_set(p_option uuid, p_note text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  uid uuid := auth.uid();
  words text := btrim(coalesce(p_note, ''));
  opt record;
begin
  select o.id, o.poll_id, o.asks_note into opt from public.team_poll_options o where o.id = p_option;
  if not found or uid is null or not exists (select 1 from public.team_polls p where p.id = opt.poll_id and public.asked_of_me(p)) then
    raise exception 'This poll is not one of yours.' using errcode = '42501';
  end if;
  if not public.poll_is_open(opt.poll_id) then
    raise exception 'The deadline has passed; answers are final.' using errcode = '42501';
  end if;
  if words = '' then
    delete from public.team_poll_option_notes where option_id = p_option and user_id = uid;
    return;
  end if;
  if not opt.asks_note then
    raise exception 'This option does not ask for a note.' using errcode = '22023';
  end if;
  if not exists (select 1 from public.team_poll_votes v where v.option_id = p_option and v.user_id = uid) then
    raise exception 'Pick the option first, then add your note.' using errcode = '22023';
  end if;
  if char_length(words) > 200 then
    raise exception 'Keep a note to 200 characters.' using errcode = '22023';
  end if;
  insert into public.team_poll_option_notes (option_id, user_id, poll_id, note)
  values (p_option, uid, opt.poll_id, words)
  on conflict (option_id, user_id) do update
    set note = excluded.note, updated_at = now()
    where public.team_poll_option_notes.note is distinct from excluded.note;
end;
$function$;

CREATE OR REPLACE FUNCTION public.poll_written(p_polls uuid[])
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select coalesce(jsonb_object_agg(p.id, jsonb_build_object(
      'count', (select count(*) from public.team_poll_answers a where a.poll_id = p.id),
      'mine', (select a.answer from public.team_poll_answers a where a.poll_id = p.id and a.user_id = auth.uid()),
      'answers', case when public.poll_answers_readable(p.id, auth.uid()) then coalesce((
          select jsonb_agg(jsonb_build_object(
              'id', a.id,
              'answer', a.answer,
              'name', case when public.may_see_poll_voters(p.id) or a.user_id = auth.uid()
                        then coalesce(nullif(btrim(coalesce(pr.first_name, '') || ' ' || coalesce(pr.last_name, '')), ''), 'Somebody')
                      end,
              'mine', a.user_id = auth.uid(),
              'at', a.updated_at
            ) order by a.created_at, a.id)
          from public.team_poll_answers a
          join public.profiles pr on pr.id = a.user_id
          where a.poll_id = p.id
        ), '[]'::jsonb) end
    )), '{}'::jsonb)
  from public.team_polls p
  where p.id = any (p_polls)
    and p.answer_kind = 'written'
    and auth.uid() is not null
    -- Overwatch has the count of any, as poll_tallies() gives it for the others; the words are poll_answers_readable()'s to say.
    and (public.may_see_poll(p.id) or public.overwatch_sees(auth.uid(), 'polls'));
$function$;

-- A poll and its options in one go. Who may ask whom is what the rules on the table say (team_polls_insert and
-- team_polls_overwatch_insert), said again here because this runs past them.
create or replace function public.post_poll(p_poll jsonb, p_options jsonb)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid := auth.uid();
  t public.team_polls := jsonb_populate_record(null::public.team_polls, p_poll);
  kind text := coalesce(t.answer_kind, 'choice');
  made uuid;
begin
  if uid is null or not (
    public.may(uid, 'msg.polls')
    or (t.audience in ('team', 'service') and t.department_id is not null and public.may(uid, 'msg.polls', t.department_id))
    or public.overwatch_may(uid, 'polls')
  ) then
    raise exception 'Asking that poll is not open to you.' using errcode = '42501';
  end if;
  if t.closes_at <= now() then
    raise exception 'The deadline has already passed. Choose a later one.' using errcode = '22023';
  end if;
  if kind = 'choice' and (
    select count(*) from jsonb_array_elements(coalesce(p_options, '[]'::jsonb)) o where btrim(coalesce(o ->> 'label', '')) <> ''
  ) < 2 then
    raise exception 'Write at least two options to pick from.' using errcode = '22023';
  end if;

  insert into public.team_polls (
    audience, department_id, service_id, recipient_ids, include_guests, guest_ids, created_by, question,
    choice_mode, answer_kind, answers_seen_by, anonymous, closes_at, clears_at
  ) values (
    t.audience, t.department_id, t.service_id, coalesce(t.recipient_ids, '{}'), coalesce(t.include_guests, true), t.guest_ids, uid, btrim(t.question),
    coalesce(t.choice_mode, 'single'), kind, coalesce(t.answers_seen_by, 'asker'), coalesce(t.anonymous, true), t.closes_at, t.clears_at
  ) returning id into made;

  if kind = 'choice' then
    insert into public.team_poll_options (poll_id, label, sort_order, asks_note, note_prompt)
    select made, btrim(o.value ->> 'label'), (o.ordinality - 1)::integer,
           coalesce((o.value ->> 'asks_note')::boolean, false), nullif(btrim(coalesce(o.value ->> 'note_prompt', '')), '')
      from jsonb_array_elements(p_options) with ordinality o
     where btrim(coalesce(o.value ->> 'label', '')) <> '';
  end if;
  return made;
end;
$$;
revoke all on function public.post_poll(jsonb, jsonb) from public, anon;
grant execute on function public.post_poll(jsonb, jsonb) to authenticated;
select public.make_repeat_safe('public.post_poll(jsonb, jsonb)'::regprocedure);

create or replace function public.poll_option_keeps_its_answers()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  -- The whole poll going takes its options and answers with it: by then the poll is no longer there to find.
  if exists (select 1 from public.team_poll_votes v where v.option_id = old.id)
     and exists (select 1 from public.team_polls p where p.id = old.poll_id) then
    raise exception 'Somebody has picked “%”, so it stays. It can be renamed.', old.label;
  end if;
  return old;
end;
$$;
revoke all on function public.poll_option_keeps_its_answers() from public, anon, authenticated;

drop trigger if exists team_poll_options_keep_answers on public.team_poll_options;
create trigger team_poll_options_keep_answers
  before delete on public.team_poll_options
  for each row execute function public.poll_option_keeps_its_answers();

-- ---------------------------------------------------------------------------
-- Emails that never got as far as the sender
-- ---------------------------------------------------------------------------

-- Every five minutes (0416). What went is marked, and what the email service refused is marked too: neither is asked for
-- again. One that went and could not be marked is known to the email service by its own key for a day.
create or replace function public.staff_mail_again()
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  batch record;
  target text;
  key text;
  asked integer := 0;
begin
  if to_regprocedure('net.http_post(text,jsonb,jsonb,jsonb,integer)') is null or to_regclass('vault.decrypted_secrets') is null then
    return 0;
  end if;
  execute $q$
    select (select decrypted_secret from vault.decrypted_secrets where name = 'push_notify_url'),
           (select decrypted_secret from vault.decrypted_secrets where name = 'push_notify_key')
  $q$ into target, key;
  if coalesce(target, '') = '' or coalesce(key, '') = '' then
    return 0;
  end if;

  for batch in
    select 'mail' as what, array(
      select s.id from public.staff_mail s
      where s.sent_at is null and s.failed is null and s.created_at between now() - interval '1 day' and now() - interval '5 minutes'
      order by s.created_at limit 20) as ids
    union all
    -- A guest is told where their claim stands now: earlier news they missed is not sent after later news.
    select 'payee', array(
      select n.id from public.expense_claim_payee_news n
      where n.sent_at is null and n.failed is null and n.created_at between now() - interval '1 day' and now() - interval '5 minutes'
        and not exists (select 1 from public.expense_claim_payee_news l where l.claim_id = n.claim_id and l.created_at > n.created_at)
      order by n.created_at limit 20)
    union all
    -- A link sent again since, or a visit removed, is not sent late.
    select 'guest_pastor', array(
      select g.id from public.guest_pastor_mail g
      where g.sent_at is null and g.failed is null and g.created_at between now() - interval '1 day' and now() - interval '5 minutes'
        and g.visit_id is not null
        and not exists (select 1 from public.guest_pastor_mail l where l.visit_id = g.visit_id and l.kind = g.kind and l.created_at > g.created_at)
      order by g.created_at limit 20)
  loop
    continue when cardinality(batch.ids) = 0;
    execute $q$ select net.http_post(url := $1, body := $2, headers := $3, timeout_milliseconds := 30000) $q$
      using target, jsonb_build_object(batch.what, to_jsonb(batch.ids)), jsonb_build_object('Content-Type', 'application/json', 'Authorization', 'Bearer ' || key);
    asked := asked + cardinality(batch.ids);
  end loop;
  return asked;
end;
$$;

-- ---------------------------------------------------------------------------
-- Who hears that prayer changed
-- ---------------------------------------------------------------------------

do $listen$
begin
  if to_regclass('realtime.messages') is null then
    return;
  end if;
  drop policy if exists prayer_listens on realtime.messages;
  create policy prayer_listens on realtime.messages
    for select to authenticated
    using (
      realtime.topic() = 'prayer' and realtime.messages.extension = 'broadcast'
      and not public.account_is_blocked((select auth.uid()))
    );
end $listen$;

notify pgrst, 'reload schema';

select public.migration_done(443, '0443_what_is_said_reaches_who_it_is_for', '8b0f5a6f4121249e87e2853603f8d15491b1a4600f65b00a8d28fc84ac773dd7');
