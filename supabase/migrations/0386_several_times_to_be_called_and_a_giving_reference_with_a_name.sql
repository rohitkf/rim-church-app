/*
 * 0386 -- several times to be called, and a giving reference with a name in it
 *
 * Two things the Owner asked for on 10 December 2026.
 *
 * "For call requests let's add ui option to use that to add multiple
 * timings for availability or even time periods as well." Asking for a
 * call took one line of free words, "After 6pm, or any time on Saturday".
 * It now also takes up to six times, each a day (any day, weekdays, the
 * weekend, a day of the week, a date, or a run of dates) and a time (any
 * time, at a time, or between two times). They are kept as said, in
 * call_requests.best_slots, and the free words stay beside them for
 * whatever a list cannot say.
 *
 * best_slots is NULL where nobody gave any, and not an empty list, because
 * 0359 puts a deleted request back with jsonb_populate_record(): a request
 * deleted before today has no such key and comes back as NULL.
 *
 * One function of the name, as 0383 left it: a page still sending five
 * arguments reaches this one, whose sixth is null.
 *
 * "For giving make that reference code unique and somewhat linked to their
 * name or profile or something instead of something generic." A giver's
 * reference was RIM-0042. It is RIM-FRANCIS-0042 now: the church's
 * initials, the giver's surname (its last word, up to eight letters), and
 * the giver's number. The number is what makes it one giver's alone and is
 * the same as before; the name is what makes it theirs to read.
 *
 * It is made once, when the giver is, and never changed after: a standing
 * order set up today has to find its giver in ten years, whatever is
 * corrected in the name meanwhile. So `reference` stops being a generated
 * column and a trigger sets it on insert and keeps it on update.
 *
 * A statement line finds its giver by the number. Where the line also
 * carries a name between RIM and the number, the name has to be the
 * giver's, or the line is left to be matched by hand: a mistyped number
 * with somebody else's name on it is no longer put with the wrong person.
 * RIM-0042, RIM 0042, RIM0042 and GIVE0042 still find their giver, so a
 * reference already in use keeps working.
 * lib/givingRecords.ts `giverIn()` is the same rule for the count shown
 * before a statement is brought in: one rule written twice, change both.
 */

-- 1 -- when somebody can be called -------------------------------------------------------------
alter table public.call_requests add column if not exists best_slots jsonb;
alter table public.call_requests drop constraint if exists call_requests_best_slots_is_a_list;
alter table public.call_requests add constraint call_requests_best_slots_is_a_list
  check (best_slots is null or jsonb_typeof(best_slots) = 'array');
comment on column public.call_requests.best_slots is
  'When whoever asked can be called (0386): up to six of {day, date?, until?, from?, to?}, as call_slots_clean() leaves them. NULL where none were given. best_times is the free words beside it.';

-- What the page sends, read strictly and written back with nothing else in it.
create or replace function public.call_slots_clean(p_slots jsonb)
returns jsonb
language plpgsql
stable
set search_path = public
as $function$
declare
  s jsonb;
  one jsonb;
  cleaned jsonb := '[]'::jsonb;
  today date := (now() at time zone public.church_timezone())::date;
  v_day text;
  v_from text;
  v_to text;
  v_date date;
  v_until date;
begin
  if p_slots is null or jsonb_typeof(p_slots) = 'null' then
    return null;
  end if;
  if jsonb_typeof(p_slots) <> 'array' then
    raise exception 'The times to call could not be read.' using errcode = '22023';
  end if;
  if jsonb_array_length(p_slots) = 0 then
    return null;
  end if;
  if jsonb_array_length(p_slots) > 6 then
    raise exception 'Give at most six times to call.' using errcode = '22023';
  end if;
  for s in select e from jsonb_array_elements(p_slots) e loop
    if jsonb_typeof(s) <> 'object' then
      raise exception 'The times to call could not be read.' using errcode = '22023';
    end if;
    v_day := coalesce(s ->> 'day', '');
    if v_day not in ('any', 'weekdays', 'weekend', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun', 'date') then
      raise exception 'Choose a day for each time to call.' using errcode = '22023';
    end if;
    one := jsonb_build_object('day', v_day);

    if v_day = 'date' then
      if coalesce(s ->> 'date', '') !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$' then
        raise exception 'Choose the date to call you on.' using errcode = '22023';
      end if;
      begin
        v_date := (s ->> 'date')::date;
      exception when others then
        raise exception 'Choose the date to call you on.' using errcode = '22023';
      end;
      if v_date < today then
        raise exception 'A date to call you on has already passed.' using errcode = '22023';
      end if;
      if v_date > today + 90 then
        raise exception 'Choose a date within the next three months.' using errcode = '22023';
      end if;
      one := one || jsonb_build_object('date', to_char(v_date, 'YYYY-MM-DD'));
      if nullif(s ->> 'until', '') is not null then
        if s ->> 'until' !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$' then
          raise exception 'Choose the last date to call you on.' using errcode = '22023';
        end if;
        begin
          v_until := (s ->> 'until')::date;
        exception when others then
          raise exception 'Choose the last date to call you on.' using errcode = '22023';
        end;
        if v_until <= v_date then
          raise exception 'The last date has to be after the first.' using errcode = '22023';
        end if;
        if v_until > v_date + 31 then
          raise exception 'Keep a run of dates within a month.' using errcode = '22023';
        end if;
        one := one || jsonb_build_object('until', to_char(v_until, 'YYYY-MM-DD'));
      end if;
    end if;

    v_from := nullif(s ->> 'from', '');
    v_to := nullif(s ->> 'to', '');
    if (v_from is not null and v_from !~ '^([01][0-9]|2[0-3]):[0-5][0-9]$')
       or (v_to is not null and v_to !~ '^([01][0-9]|2[0-3]):[0-5][0-9]$') then
      raise exception 'Write each time to call like 18:30.' using errcode = '22023';
    end if;
    if v_to is not null and v_from is null then
      raise exception 'Say when the time to call starts.' using errcode = '22023';
    end if;
    if v_to is not null and v_to <= v_from then
      raise exception 'A time to call has to end after it starts.' using errcode = '22023';
    end if;
    if v_from is not null then
      one := one || jsonb_build_object('from', v_from);
    end if;
    if v_to is not null then
      one := one || jsonb_build_object('to', v_to);
    end if;
    cleaned := cleaned || jsonb_build_array(one);
  end loop;
  return cleaned;
end;
$function$;
revoke all on function public.call_slots_clean(jsonb) from public, anon, authenticated;

drop function if exists public.call_request_ask(text, text, text, text, uuid);
create or replace function public.call_request_ask(
  p_phone text, p_about text, p_urgency text, p_best_times text default null, p_category uuid default null, p_slots jsonb default null
)
returns uuid
language plpgsql
security definer
set search_path = public
as $function$
declare
  uid uuid := auth.uid();
  v_phone text := btrim(coalesce(p_phone, ''));
  v_about text := btrim(coalesce(p_about, ''));
  v_times text := nullif(btrim(coalesce(p_best_times, '')), '');
  v_slots jsonb;
  v_name text;
  v_category text;
  v_id uuid;
begin
  if uid is null or public.account_is_blocked(uid) then
    raise exception 'Sign in first.' using errcode = '42501';
  end if;
  if not public.may(uid, 'calls.ask') then
    raise exception 'Asking for a call is not open to you.' using errcode = '42501';
  end if;
  if char_length(regexp_replace(v_phone, '[^0-9]', '', 'g')) < 6 or v_phone !~ '^[0-9+() .-]+$' or char_length(v_phone) > 30 then
    raise exception 'Give a phone number to call, like 07700 900123.' using errcode = '22023';
  end if;
  if v_about = '' or char_length(v_about) > 500 then
    raise exception 'Say what it is about, in under 500 characters.' using errcode = '22023';
  end if;
  if p_urgency is null or p_urgency not in ('now', 'today', 'week') then
    raise exception 'Say how soon.' using errcode = '22023';
  end if;
  if v_times is not null and char_length(v_times) > 200 then
    raise exception 'Keep the best times under 200 characters.' using errcode = '22023';
  end if;
  v_slots := public.call_slots_clean(p_slots);
  if p_category is not null then
    select k.name into v_category from public.call_categories k where k.id = p_category and not k.hidden;
    if v_category is null then
      raise exception 'Choose what it is about from the list.' using errcode = '22023';
    end if;
  end if;
  if (select count(*) from public.call_requests r where r.asked_by = uid and r.status in ('waiting', 'taken')) >= 3 then
    raise exception 'You already have three requests waiting. Withdraw one, or wait for a call.' using errcode = '22023';
  end if;
  v_name := public.expense_person_name(uid);
  insert into public.call_requests (asked_by, asked_by_name, phone, about, urgency, best_times, category_id, best_slots)
  values (uid, v_name, v_phone, v_about, p_urgency, v_times, p_category, v_slots)
  returning id into v_id;
  insert into public.call_request_events (request_id, kind, by_id, by_name) values (v_id, 'asked', uid, v_name);
  insert into public.notifications (user_id, type, reference_id, body)
  select t, 'call_request', v_id,
         v_name || ' asks for a call ' || public.call_urgency_words(p_urgency)
           || coalesce(' (' || v_category || ')', '') || ': ' || left(v_about, 100)
  from (select public.call_takers() union select public.call_overseers()) x(t)
  where t is distinct from uid;
  return v_id;
end;
$function$;
revoke all on function public.call_request_ask(text, text, text, text, uuid, jsonb) from public, anon;
grant execute on function public.call_request_ask(text, text, text, text, uuid, jsonb) to authenticated;

-- 2 -- a giving reference with the giver's name in it --------------------------------------------
-- A name as a bank reference can carry it: capitals, no accents, nothing else.
create or replace function public.giving_name_letters(p text)
returns text
language sql
immutable
set search_path = public
as $function$
  select regexp_replace(
    translate(upper(coalesce(p, '')), 'ÀÁÂÃÄÅÇÈÉÊËÌÍÎÏÑÒÓÔÕÖØÙÚÛÜÝŸ', 'AAAAAACEEEEIIIINOOOOOOUUUUYY'),
    '[^A-Z]', '', 'g')
$function$;
revoke all on function public.giving_name_letters(text) from public, anon, authenticated;

-- RIM-FRANCIS-0042. The surname's last word; the whole surname where that leaves under two
-- letters; the first name where the surname has none; and RIM-0042 where there is no name to use.
create or replace function public.giving_reference_for(p_number integer, p_first text, p_last text)
returns text
language plpgsql
immutable
set search_path = public
as $function$
declare
  word text;
begin
  word := public.giving_name_letters((regexp_match(btrim(coalesce(p_last, '')), '(\S+)$'))[1]);
  if char_length(word) < 2 then
    word := public.giving_name_letters(p_last);
  end if;
  if char_length(word) < 2 then
    word := public.giving_name_letters((regexp_match(btrim(coalesce(p_first, '')), '^(\S+)'))[1]);
  end if;
  if char_length(word) < 2 then
    return 'RIM-' || lpad(p_number::text, 4, '0');
  end if;
  return 'RIM-' || left(word, 8) || '-' || lpad(p_number::text, 4, '0');
end;
$function$;
revoke all on function public.giving_reference_for(integer, text, text) from public, anon, authenticated;

alter table public.givers alter column reference drop expression if exists;
drop trigger if exists givers_reference_is_set on public.givers;
update public.givers
   set reference = public.giving_reference_for(number, first_name, last_name)
 where reference is distinct from public.giving_reference_for(number, first_name, last_name)
   and reference ~ '^(RIM-|GIVE)[0-9]{4}$';
alter table public.givers alter column reference set not null;
alter table public.givers drop constraint if exists givers_reference_form;
alter table public.givers add constraint givers_reference_form check (reference ~ '^RIM-([A-Z]{2,8}-)?[0-9]{4}$');
create unique index if not exists givers_reference_key on public.givers (reference);
comment on column public.givers.reference is
  'What the giver puts on a bank transfer: RIM-FRANCIS-0042 (0386; RIM-0042 before, GIVE0042 before that). Made once by givers_reference_is_set and never changed. gifts_import() finds any of the three on a statement line.';

create or replace function public.givers_reference_is_set()
returns trigger
language plpgsql
set search_path = public
as $function$
begin
  if tg_op = 'INSERT' then
    new.reference := public.giving_reference_for(new.number, new.first_name, new.last_name);
  else
    -- Made once. A name put right later does not change what is already on somebody's standing order.
    new.reference := old.reference;
  end if;
  return new;
end;
$function$;
revoke all on function public.givers_reference_is_set() from public, anon, authenticated;
create trigger givers_reference_is_set
  before insert or update of reference on public.givers
  for each row execute function public.givers_reference_is_set();

create or replace function public.gifts_import(p_rows jsonb, p_method text, p_fund text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $function$
declare
  added integer;
  matched integer;
  total integer;
begin
  perform public.giving_keeper();
  if jsonb_typeof(p_rows) <> 'array' or jsonb_array_length(p_rows) = 0 then
    raise exception 'There are no lines to bring in.';
  end if;
  if jsonb_array_length(p_rows) > 5000 then
    raise exception 'Bring in at most 5,000 lines at a time.';
  end if;
  if p_method not in ('bank', 'standing_order', 'card', 'cash', 'cheque', 'other') then
    raise exception 'Say how these gifts came.';
  end if;

  with lines as (
    select (r ->> 'on')::date as on_day,
           (r ->> 'pence')::integer as pence,
           left(btrim(coalesce(r ->> 'text', '')), 200) as words
      from jsonb_array_elements(p_rows) r
  ),
  keyed as (
    select l.*,
           md5(l.on_day::text || '|' || l.pence || '|' || upper(regexp_replace(l.words, '\s+', ' ', 'g')) || '|' ||
               row_number() over (partition by l.on_day, l.pence, upper(regexp_replace(l.words, '\s+', ' ', 'g')))) as k,
           -- [1] the name between RIM and the number, where there is one; [2] the number.
           regexp_match(upper(l.words),
             '(?:^|[^A-Z0-9])(?:RIM|GIVE)[^A-Z0-9]{0,3}(?:([A-Z]{1,8})[^A-Z0-9]{0,3})?([0-9]{4})(?:$|[^0-9])') as ref
      from lines l
     where l.pence > 0 and l.pence <= 10000000 and l.on_day <= current_date
  ),
  ins as (
    insert into public.gifts (giver_id, amount_pence, given_on, method, fund, bank_text, import_key, created_by)
    select (select v.id from public.givers v
             where v.number = (k.ref)[2]::integer
               and ((k.ref)[1] is null or (k.ref)[1] = substring(v.reference from '^RIM-([A-Z]+)-'))),
           k.pence, k.on_day, p_method, coalesce(nullif(btrim(p_fund), ''), 'General'), nullif(k.words, ''), k.k, auth.uid()
      from keyed k
    on conflict (import_key) do nothing
    returning giver_id
  )
  select count(*), count(giver_id) into added, matched from ins;

  total := jsonb_array_length(p_rows);
  return jsonb_build_object('lines', total, 'added', added, 'matched', matched, 'skipped', total - added);
end;
$function$;

notify pgrst, 'reload schema';
select public.migration_done(386, '0386_several_times_to_be_called_and_a_giving_reference_with_a_name', 'd80d372990ce7f5e75f4df153f17062a7eef037f3407425a812a86323147a86e');
