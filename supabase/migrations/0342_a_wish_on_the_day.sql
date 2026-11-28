/*
 * A wish on the day: happy birthday, happy anniversary.
 *
 * The Owner, 28 November 2026: "Add ability for people to like wish them
 * by clicking a wish button ... And show how many people wished. People
 * should only be able to [wish] once ... These data doesn't need to be
 * retained [after] that day passes. And the people being wished at should
 * get notification who wished them. But only in notification."
 *
 * So, on somebody's birthday, or a couple's anniversary, anybody signed in
 * may wish them once. The Dashboard says how many have; it never says who.
 * Whoever was wished is told who in a notification, one for each wish,
 * and both of a couple are. Nobody wishes themselves. On the day only:
 * the database checks the date is today, the way the card works it out
 * (29 February falls on the 28th in a common year), and a couple is the
 * two adults of one home, as married_couples() has it.
 *
 * The wishes go overnight. The table is read by nobody directly; what it
 * says comes through celebration_wishes_today(), which counts and says
 * whether you wished, and nothing else.
 */

-- 1 -- today's wishes -----------------------------------------------------------
create table if not exists public.celebration_wishes (
  kind text not null check (kind in ('birthday', 'anniversary')),
  /* Who is celebrated: the person, or for a couple the first of the two (the lesser id), so the couple is wished once and not once each. */
  person_id uuid not null references public.profiles(id) on delete cascade,
  on_date date not null default public.church_today(),
  wisher uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (kind, person_id, on_date, wisher)
);
comment on table public.celebration_wishes is
  'Who wished whom a happy birthday or anniversary today (0342). Read by nobody directly: counts come through celebration_wishes_today(), names only in the notification to whoever was wished. Deleted overnight.';
create index if not exists celebration_wishes_wisher on public.celebration_wishes (wisher);

alter table public.celebration_wishes enable row level security;
revoke all on public.celebration_wishes from anon, authenticated;

drop trigger if exists celebration_wishes_live on public.celebration_wishes;
create trigger celebration_wishes_live
  after insert or update or delete on public.celebration_wishes
  for each statement execute function public.live_table_changed();

-- 2 -- whether a date comes round today ----------------------------------------------
create or replace function public.comes_round_today(p_date date)
returns boolean
language sql
stable
set search_path = public
as $function$
  select p_date is not null and (
    to_char(p_date, 'MM-DD') = to_char(public.church_today(), 'MM-DD')
    -- 29 February on the 28th when there is no 29th, as the card has it.
    or (to_char(p_date, 'MM-DD') = '02-29' and to_char(public.church_today(), 'MM-DD') = '02-28'
        and extract(day from (make_date(extract(year from public.church_today())::int, 3, 1) - 1)) = 28)
  );
$function$;

-- 3 -- who is celebrated today, for a wish to somebody ---------------------------------
-- The people a wish reaches, the first of them being who it is kept under; nothing when it is not their day.
create or replace function public.celebrated_today(p_kind text, p_person uuid)
returns uuid[]
language plpgsql
stable
security definer
set search_path = public
as $function$
declare
  mine date;
  spouse uuid;
  theirs date;
begin
  if p_kind = 'birthday' then
    select p.dob into mine from public.profiles p where p.id = p_person;
    return case when public.comes_round_today(mine) then array[p_person] end;
  end if;
  if p_kind <> 'anniversary' then
    return null;
  end if;
  select p.anniversary into mine from public.profiles p where p.id = p_person;
  -- The other adult of their home, if there is one with an account.
  select y.user_id into spouse
  from public.household_members x
  join public.household_members y on y.household_id = x.household_id and y.kind = 'adult' and y.user_id is not null and y.user_id <> x.user_id
  where x.user_id = p_person and x.kind = 'adult'
  limit 1;
  if spouse is not null then
    select p.anniversary into theirs from public.profiles p where p.id = spouse;
    -- One day for the two of them when both say it, or only one does; two different days are not paired.
    if (mine is null or theirs is null or to_char(mine, 'MM-DD') = to_char(theirs, 'MM-DD'))
       and public.comes_round_today(coalesce(mine, theirs)) then
      return array[least(p_person, spouse), greatest(p_person, spouse)];
    end if;
  end if;
  return case when public.comes_round_today(mine) then array[p_person] end;
end;
$function$;

-- 4 -- wishing -----------------------------------------------------------------------
create or replace function public.celebration_wish(p_kind text, p_person uuid)
returns integer
language plpgsql
security definer
set search_path = public
as $function$
declare
  uid uuid := auth.uid();
  people uuid[];
  added int;
  who text;
  total int;
  them uuid;
begin
  if uid is null then
    raise exception 'Sign in first.' using errcode = '42501';
  end if;
  if public.account_is_blocked(uid) then
    raise exception 'This account is blocked.' using errcode = '42501';
  end if;
  people := public.celebrated_today(p_kind, p_person);
  if people is null then
    raise exception 'It is not their day today.' using errcode = '22023';
  end if;
  if uid = any (people) then
    raise exception 'Nobody wishes themselves.' using errcode = '22023';
  end if;

  insert into public.celebration_wishes (kind, person_id, wisher)
  values (p_kind, people[1], uid)
  on conflict do nothing;
  get diagnostics added = row_count;

  -- Told who, and only told: the Dashboard says how many.
  if added > 0 then
    select nullif(btrim(coalesce(p.first_name, '') || ' ' || coalesce(p.last_name, '')), '') into who from public.profiles p where p.id = uid;
    foreach them in array people loop
      insert into public.notifications (user_id, type, reference_id, body)
      values (them, 'celebration_wish', null,
        coalesce(who, 'Somebody') || case
          when p_kind = 'birthday' then ' wished you a happy birthday 🎂'
          when cardinality(people) > 1 then ' wished you both a happy anniversary ❣️'
          else ' wished you a happy anniversary ❣️'
        end);
    end loop;
  end if;

  select count(*) into total from public.celebration_wishes w
  where w.kind = p_kind and w.person_id = people[1] and w.on_date = public.church_today();
  return total;
end;
$function$;

-- 5 -- how many, and whether you did ---------------------------------------------------
create or replace function public.celebration_wishes_today()
returns jsonb
language sql
stable
security definer
set search_path = public
as $function$
  select coalesce(jsonb_agg(jsonb_build_object(
      'kind', w.kind,
      'people', to_jsonb(public.celebrated_today(w.kind, w.person_id)),
      'count', w.n,
      'mine', w.mine
    )), '[]'::jsonb)
  from (
    select kind, person_id, count(*)::int as n, bool_or(wisher = auth.uid()) as mine
    from public.celebration_wishes
    where on_date = public.church_today()
    group by kind, person_id
  ) w
  where auth.uid() is not null;
$function$;

-- 6 -- gone overnight ------------------------------------------------------------------
create or replace function public.delete_old_celebration_wishes()
returns void
language sql
security definer
set search_path = public
as $function$
  delete from public.celebration_wishes where on_date < public.church_today();
$function$;

do $cron$
begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.unschedule(jobid) from cron.job where jobname = 'delete-old-celebration-wishes';
    perform cron.schedule('delete-old-celebration-wishes', '45 2 * * *', 'select public.delete_old_celebration_wishes()');
  end if;
end;
$cron$;

-- 7 -- who may call what -----------------------------------------------------------------
revoke all on function public.comes_round_today(date) from public, anon, authenticated;
revoke all on function public.celebrated_today(text, uuid) from public, anon, authenticated;
revoke all on function public.delete_old_celebration_wishes() from public, anon, authenticated;
revoke all on function public.celebration_wish(text, uuid) from public, anon;
grant execute on function public.celebration_wish(text, uuid) to authenticated;
revoke all on function public.celebration_wishes_today() from public, anon;
grant execute on function public.celebration_wishes_today() to authenticated;
comment on function public.celebration_wish(text, uuid) is
  'Wishes somebody a happy birthday, or a couple a happy anniversary, on the day, once; tells them who in a notification. Answers how many have (0342).';
comment on function public.celebration_wishes_today() is
  'Today''s wishes: for each birthday or anniversary wished, who it is for, how many, and whether you did. Never who (0342).';

notify pgrst, 'reload schema';
select public.migration_done(342, '0342_a_wish_on_the_day', 'ef3b6fd4d65008ac95b38a7ea08311dbbabe341437c4c0b09738f25623d2122a');
