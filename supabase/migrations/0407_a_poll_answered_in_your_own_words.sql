/*
 * 0407 -- a poll can be answered in the person's own words
 *
 * The Owner, 21 December 2026: "Instead of adding MCQ and choosing multiple
 * options ... would it be possible to ask a question then allow a free text
 * field where people can send their inputs?"
 *
 * So a poll is asked one of two ways (team_polls.answer_kind): 'choice', every
 * poll so far, with its options; or 'written', a question and a box. It is a
 * column of its own rather than a third choice_mode because the app already
 * in people's hands reads choice_mode as one of two and would refuse the whole
 * list on seeing a third: a written poll keeps choice_mode 'single', and that
 * app shows its question with nothing to pick until it updates.
 *
 * **An answer** (team_poll_answers) is one person's words, one to a poll, up to
 * 2,000 characters. They change it or take it back while the poll is open, as
 * a vote is (poll_answer_set). After the deadline it is final.
 *
 * **Who reads the answers** is the asker's choice (answers_seen_by), because
 * words can say what a tap cannot:
 *   'asker'    -- whoever asked, and whoever may see the voters of an anonymous
 *                 poll by Settings › Polls (the Owner; Admins or team leads as
 *                 the church sets it). The default.
 *   'everyone' -- everybody the poll is for, as the counts of a choice are.
 * Everybody it is for sees how many have answered, and their own answer.
 * **Whose answer it is** follows the poll's Anonymous / Named, as a vote does:
 * a named poll's answers carry names for whoever may read them; an anonymous
 * one's only for whoever may see the voters (may_see_poll_voters). Nobody
 * else gets a name from this function.
 *
 * Also: the first answer settles whether the poll is anonymous, as the first
 * vote does; a poll's way of being answered cannot change once anybody has
 * answered it; and the Dashboard's "waiting on you" counts a written poll as
 * answered once the words are in.
 */

-- 1 -- how a poll is answered, and who reads the words ----------------------------------------
alter table public.team_polls
  add column if not exists answer_kind text not null default 'choice',
  add column if not exists answers_seen_by text not null default 'asker';
alter table public.team_polls drop constraint if exists team_polls_answer_kind_check;
alter table public.team_polls add constraint team_polls_answer_kind_check check (answer_kind in ('choice', 'written'));
alter table public.team_polls drop constraint if exists team_polls_answers_seen_by_check;
alter table public.team_polls add constraint team_polls_answers_seen_by_check check (answers_seen_by in ('asker', 'everyone'));
comment on column public.team_polls.answer_kind is
  'choice: picked from its options (choice_mode says one or any). written: answered in the person''s own words, in team_poll_answers (0407).';
comment on column public.team_polls.answers_seen_by is
  'For a written poll (0407): asker -- whoever asked, and whoever may see an anonymous poll''s voters; everyone -- everybody it is for.';

-- 2 -- the answers ----------------------------------------------------------------------------
create table if not exists public.team_poll_answers (
  id uuid primary key default gen_random_uuid(),
  poll_id uuid not null references public.team_polls(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  answer text not null check (answer = btrim(answer) and char_length(answer) between 1 and 2000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (poll_id, user_id)
);
comment on table public.team_poll_answers is
  'One person''s words in answer to a written poll (0407). Written through poll_answer_set; each person reads their own here, and the rest through poll_written(), which keeps the poll''s rules on who reads them and whose they are.';
create index if not exists team_poll_answers_user on public.team_poll_answers (user_id);

alter table public.team_poll_answers enable row level security;
drop policy if exists team_poll_answers_own on public.team_poll_answers;
create policy team_poll_answers_own on public.team_poll_answers for select to authenticated
  using (user_id = (select auth.uid()));
drop trigger if exists team_poll_answers_live on public.team_poll_answers;
create trigger team_poll_answers_live after insert or update or delete on public.team_poll_answers
  for each statement execute function public.live_table_changed();

-- 3 -- whoever reads a written poll's answers, and whether they see whose ---------------------
-- Everybody it is for reads them when the asker said so; otherwise the asker, and whoever may
-- see an anonymous poll's voters (the same rule as may_see_poll_voters' last part).
create or replace function public.poll_answers_readable(p_poll uuid, p_uid uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $function$
  select exists (
    select 1 from public.team_polls p
    where p.id = p_poll
      and p.answer_kind = 'written'
      and public.may_see_poll(p_poll)
      and (
        p.created_by = p_uid
        or p.answers_seen_by = 'everyone'
        or public.is_super_admin(p_uid)
        or (
          (select s.poll_voters_seen_by from public.app_settings s limit 1) in ('admins', 'leads')
          and public.is_admin(p_uid)
        )
        or (
          (select s.poll_voters_seen_by from public.app_settings s limit 1) = 'leads'
          and p.department_id is not null
          and public.is_dept_head_or_assisting(p_uid, p.department_id)
        )
      )
  );
$function$;
revoke all on function public.poll_answers_readable(uuid, uuid) from public, anon, authenticated;

-- {"<poll id>": {"count": 3, "mine": "…" | null, "answers": [{"id", "answer", "name" | null, "mine", "at"}] | null}}
-- answers is null for somebody who may not read them; name is null where they may not see whose.
create or replace function public.poll_written(p_polls uuid[])
returns jsonb
language sql
stable
security definer
set search_path = public
as $function$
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
    and public.may_see_poll(p.id);
$function$;
revoke all on function public.poll_written(uuid[]) from public, anon;
grant execute on function public.poll_written(uuid[]) to authenticated;

-- 4 -- answering ------------------------------------------------------------------------------
-- The words, or nothing to take an answer back. Only while the poll is open, and only for
-- somebody it is for.
create or replace function public.poll_answer_set(p_poll uuid, p_answer text)
returns void
language plpgsql
security definer
set search_path = public
as $function$
declare
  uid uuid := auth.uid();
  words text := btrim(coalesce(p_answer, ''));
begin
  if uid is null or not public.may_see_poll(p_poll) then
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
revoke all on function public.poll_answer_set(uuid, text) from public, anon;
grant execute on function public.poll_answer_set(uuid, text) to authenticated;

-- 5 -- the first answer settles things --------------------------------------------------------
create or replace function public.poll_anonymity_is_settled_by_the_first_answer()
returns trigger
language plpgsql
security definer
set search_path = public
as $function$
begin
  if new.anonymous is distinct from old.anonymous
     and (exists (select 1 from public.team_poll_votes v where v.poll_id = old.id)
          or exists (select 1 from public.team_poll_answers a where a.poll_id = old.id)) then
    raise exception 'Whether a poll is anonymous cannot change once somebody has answered it.'
      using errcode = '42501';
  end if;
  if new.answer_kind is distinct from old.answer_kind
     and (exists (select 1 from public.team_poll_votes v where v.poll_id = old.id)
          or exists (select 1 from public.team_poll_answers a where a.poll_id = old.id)) then
    raise exception 'How a poll is answered cannot change once somebody has answered it.'
      using errcode = '42501';
  end if;
  return new;
end;
$function$;
drop trigger if exists team_polls_anonymity_is_settled on public.team_polls;
create trigger team_polls_anonymity_is_settled before update of anonymous, answer_kind on public.team_polls
  for each row execute function public.poll_anonymity_is_settled_by_the_first_answer();

-- 6 -- the Dashboard's list: a written poll is answered once the words are in ----------------
-- Copied whole from 0395, with the second "not exists" under polls added.
create or replace function public.my_open_requests()
returns table (
  kind text,
  ref_id uuid,
  title text,
  detail text,
  on_date date,
  due_at timestamptz,
  created_at timestamptz
)
language sql
stable
security definer
set search_path = public
as $$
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
  join public.departments d on d.id = m.department_id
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

  -- Named on a board, not yet opened.
  select 'mention'::text, n.reference_id, coalesce(n.body, ''), null::text, null::date, null::timestamptz, n.created_at
  from public.notifications n, me
  where me.uid is not null
    and n.user_id = me.uid
    and n.type = 'mention'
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
    and me.uid in (select public.call_overseers())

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
  group by me.uid;
$$;

revoke all on function public.my_open_requests() from public, anon;
grant execute on function public.my_open_requests() to authenticated;

notify pgrst, 'reload schema';
select public.migration_done(407, '0407_a_poll_answered_in_your_own_words', '2a8e7a8fbc9b8c910cfa2687b0b36f578a383cfc113d0faff4b893309859967d');
