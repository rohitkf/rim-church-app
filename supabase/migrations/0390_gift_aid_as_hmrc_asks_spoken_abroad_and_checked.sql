/*
 * 0390 -- Gift Aid as HMRC asks: said out loud, living abroad, and checked each year
 *
 * The Owner, 10 December 2026, sent HMRC's page on Gift Aid declarations
 * "to see if we missed anything or not". Read beside the rest of that
 * guide, HMRC's detailed guidance (chapter 3) and its own claim
 * spreadsheet, three things were missing here. Told of them: "build all
 * four gaps" (the fourth, the small donations scheme, is 0391).
 *
 * 1. A declaration made out loud. HMRC (3.10.1): unless a recording is
 *    kept, the charity must send the donor a written record of it, and
 *    the declaration "is not effective" until that is sent. The app took a
 *    spoken declaration as good from the day it was made. It now waits:
 *    gift_aid_declarations.written_sent_on, set by whoever keeps the
 *    records once the record has gone, and gift_aid_standing() answers
 *    'no_written_record' for a gift only such a declaration covers. The
 *    page writes the record to send.
 *
 * 2. A donor who does not live in the UK. They may Gift Aid if they pay
 *    UK tax, and the declaration must say they are a non-UK donor; for the
 *    Channel Islands and the Isle of Man it must carry no postcode. The
 *    app asked everybody for a UK postcode. givers.residence is 'uk',
 *    'islands' or 'abroad'; an address abroad is given in full, with its
 *    country; the islands keep no postcode at all; and the declaration's
 *    wording says "non-UK donor". HMRC's spreadsheet wants the address in
 *    the house column and X for the postcode (the page does that).
 *
 * 3. Reminding donors. HMRC (3.5.5, 3.9.2): a charity should remind
 *    donors regularly that they must have paid enough tax, and check
 *    their details every two years. gift_aid_declarations.confirmed_on is
 *    the last day somebody said it was still right. A member is asked
 *    once a year, on Giving and on their Dashboard (my_open_requests(),
 *    'gift_aid_check'), and answers in one press; whoever keeps the
 *    records sees who has not been checked and can record a check made in
 *    person. A declaration nobody has confirmed is still a declaration:
 *    HMRC asks for the reminder, not for a renewal.
 *
 * Signatures: gift_aid_wording(), gift_aid_declare_mine() and giver_save()
 * each gain arguments with defaults and stay one function of the name, so
 * the page that is live while this lands keeps working.
 */

-- 1 -- where a giver lives ---------------------------------------------------------------------
alter table public.givers add column if not exists residence text not null default 'uk';
alter table public.givers add column if not exists country text;
alter table public.givers drop constraint if exists givers_residence_known;
alter table public.givers add constraint givers_residence_known check (residence in ('uk', 'islands', 'abroad'));
alter table public.givers drop constraint if exists givers_country_len;
alter table public.givers add constraint givers_country_len check (country is null or char_length(btrim(country)) between 2 and 60);
-- HMRC: no postcode for an address in the Channel Islands or the Isle of Man.
alter table public.givers drop constraint if exists givers_islands_no_postcode;
alter table public.givers add constraint givers_islands_no_postcode check (residence <> 'islands' or postcode is null);
comment on column public.givers.residence is
  'Where the giver''s home is (0390): uk; islands (the Channel Islands or the Isle of Man: a non-UK donor, and no postcode is kept); abroad (a non-UK donor: the address in full, with its country).';

-- What of a giver's address HMRC still needs before Gift Aid can be claimed; null when it has it all.
create or replace function public.giver_address_gap(v public.givers)
returns text
language sql
immutable
set search_path = public
as $function$
  select case
    when v.house is null then 'house'
    when v.residence = 'uk' and v.postcode is null then 'postcode'
    when v.residence <> 'uk' and nullif(btrim(coalesce(v.address, '')), '') is null then 'address'
    when v.residence = 'abroad' and v.country is null then 'country'
  end
$function$;
revoke all on function public.giver_address_gap(public.givers) from public, anon, authenticated;

-- 2 -- the declaration: when its written record went, and when it was last said to be right ------
alter table public.gift_aid_declarations add column if not exists written_sent_on date;
alter table public.gift_aid_declarations add column if not exists confirmed_on date;
alter table public.gift_aid_declarations drop constraint if exists gift_aid_declarations_written_after_made;
alter table public.gift_aid_declarations add constraint gift_aid_declarations_written_after_made
  check (written_sent_on is null or written_sent_on >= made_on);
alter table public.gift_aid_declarations drop constraint if exists gift_aid_declarations_confirmed_after_made;
alter table public.gift_aid_declarations add constraint gift_aid_declarations_confirmed_after_made
  check (confirmed_on is null or confirmed_on >= made_on);
comment on column public.gift_aid_declarations.written_sent_on is
  'For a declaration made out loud (0390): the day its written record was sent to the giver. Until then HMRC does not count it, and gift_aid_standing() answers no_written_record.';
comment on column public.gift_aid_declarations.confirmed_on is
  'The last day the giver, or whoever keeps the records for them, said the declaration was still right (0390). Null: not since it was made.';

drop function if exists public.gift_aid_wording(boolean);
create or replace function public.gift_aid_wording(p_past boolean, p_non_uk boolean default false)
returns text
language sql
stable
security definer
set search_path = public
as $function$
  select format(
    'I want to Gift Aid my donation and any donations I make in the future%s to %s. '
    'I am a UK taxpayer and understand that if I pay less Income Tax and/or Capital Gains Tax '
    'than the amount of Gift Aid claimed on all my donations in that tax year it is my '
    'responsibility to pay any difference.%s',
    case when p_past then ' or have made in the past 4 years' else '' end,
    coalesce((select nullif(btrim(charity_name), '') from public.giving_page limit 1), 'the church'),
    -- HMRC: the declaration says so where the donor does not live in the UK.
    case when coalesce(p_non_uk, false) then ' I am a non-UK donor: my home address is outside the UK.' else '' end
  )
$function$;
revoke all on function public.gift_aid_wording(boolean, boolean) from public, anon;
grant execute on function public.gift_aid_wording(boolean, boolean) to authenticated;

-- May Gift Aid be claimed on this gift, and if not, why not.
create or replace function public.gift_aid_standing(g public.gifts)
returns text
language sql
stable
security definer
set search_path = public
as $function$
  select case
    when g.claim_id is not null then 'claimed'
    when not g.aidable then 'not_aidable'
    when g.giver_id is null then 'no_giver'
    when not exists (
      select 1 from public.gift_aid_declarations d
       where d.giver_id = g.giver_id
         and d.covers_from <= g.given_on
         and (d.cancelled_on is null or g.given_on < d.cancelled_on)
    ) then 'no_declaration'
    -- Every declaration that covers it was made out loud and has had no written record sent.
    when not exists (
      select 1 from public.gift_aid_declarations d
       where d.giver_id = g.giver_id
         and d.covers_from <= g.given_on
         and (d.cancelled_on is null or g.given_on < d.cancelled_on)
         and (d.how <> 'spoken' or d.written_sent_on is not null)
    ) then 'no_written_record'
    when exists (
      select 1 from public.givers v where v.id = g.giver_id and public.giver_address_gap(v) is not null
    ) then 'no_address'
    else 'claimable'
  end
$function$;
revoke all on function public.gift_aid_standing(public.gifts) from public, anon, authenticated;

-- 3 -- a member's own ---------------------------------------------------------------------------
drop function if exists public.gift_aid_declare_mine(text, text, text, text, text, boolean);
create or replace function public.gift_aid_declare_mine(
  p_title text, p_first text, p_last text, p_house text, p_postcode text, p_past boolean,
  p_residence text default 'uk', p_address text default null, p_country text default null
)
returns uuid
language plpgsql
security definer
set search_path = public
as $function$
declare
  mine uuid := public.giving_me();
  v_res text := coalesce(nullif(btrim(coalesce(p_residence, '')), ''), 'uk');
  v_address text := nullif(btrim(coalesce(p_address, '')), '');
  v_country text := nullif(btrim(coalesce(p_country, '')), '');
  v_post text;
  was_res text;
  open_one uuid;
begin
  if v_res not in ('uk', 'islands', 'abroad') then
    raise exception 'Say where your home is.';
  end if;
  if char_length(btrim(coalesce(p_first, ''))) = 0 or char_length(btrim(coalesce(p_last, ''))) = 0 then
    raise exception 'Gift Aid needs your first and last name.';
  end if;
  if char_length(btrim(coalesce(p_house, ''))) = 0 then
    raise exception 'Gift Aid needs your house name or number.';
  end if;
  if v_res = 'uk' then
    if char_length(btrim(coalesce(p_postcode, ''))) = 0 then
      raise exception 'Gift Aid needs your house name or number and your postcode.';
    end if;
    v_post := public.giving_postcode(p_postcode);
    v_country := null;
  else
    if v_address is null then
      raise exception 'Gift Aid needs the rest of your home address: street, town and region.';
    end if;
    if v_res = 'abroad' and v_country is null then
      raise exception 'Gift Aid needs the country your home is in.';
    end if;
    -- The islands keep no postcode; elsewhere it is whatever that country writes, where it has one.
    v_post := case when v_res = 'abroad' then nullif(upper(btrim(coalesce(p_postcode, ''))), '') end;
    if char_length(v_post) > 10 then
      raise exception 'Keep the postal code to ten characters.';
    end if;
  end if;
  select residence into was_res from public.givers where id = mine;
  update public.givers
     set title = nullif(btrim(coalesce(p_title, '')), ''),
         first_name = btrim(p_first),
         last_name = btrim(p_last),
         house = btrim(p_house),
         postcode = v_post,
         residence = v_res,
         -- A home in the UK needs no more than the house and postcode: what was there is kept.
         address = coalesce(v_address, case when v_res = 'uk' then address end),
         country = v_country,
         updated_at = now()
   where id = mine;
  select id into open_one from public.gift_aid_declarations where giver_id = mine and cancelled_on is null;
  if open_one is not null and (was_res = 'uk') = (v_res = 'uk') then
    -- Details put right under a declaration that stands: HMRC asks for no new one. Saying so is a check.
    update public.gift_aid_declarations set confirmed_on = greatest(current_date, made_on) where id = open_one;
    return open_one;
  end if;
  if open_one is not null then
    -- Moved into or out of the UK: the old words no longer say where they live. It covers what it
    -- covered up to today, and a new one is made from today.
    update public.gift_aid_declarations
       set cancelled_on = greatest(current_date, made_on), cancelled_by = auth.uid()
     where id = open_one;
    p_past := false;
  end if;
  insert into public.gift_aid_declarations (giver_id, made_on, covers_from, how, wording, made_by)
  values (
    mine,
    current_date,
    case when coalesce(p_past, false) then (current_date - interval '4 years')::date else current_date end,
    'app',
    public.gift_aid_wording(coalesce(p_past, false), v_res <> 'uk'),
    auth.uid()
  )
  returning id into open_one;
  return open_one;
end;
$function$;
revoke all on function public.gift_aid_declare_mine(text, text, text, text, text, boolean, text, text, text) from public, anon;
grant execute on function public.gift_aid_declare_mine(text, text, text, text, text, boolean, text, text, text) to authenticated;

-- "Yes, it is still right": the yearly check, answered by the giver.
create or replace function public.gift_aid_confirm_mine()
returns void
language plpgsql
security definer
set search_path = public
as $function$
begin
  if auth.uid() is null then
    raise exception 'Sign in first.' using errcode = '42501';
  end if;
  update public.gift_aid_declarations d
     set confirmed_on = greatest(current_date, d.made_on)
    from public.givers g
   where g.id = d.giver_id and g.user_id = auth.uid() and d.cancelled_on is null;
  if not found then
    raise exception 'You have no Gift Aid declaration to confirm.';
  end if;
end;
$function$;
revoke all on function public.gift_aid_confirm_mine() from public, anon;
grant execute on function public.gift_aid_confirm_mine() to authenticated;

-- 4 -- the records, for whoever keeps them --------------------------------------------------------
drop function if exists public.giver_save(uuid, uuid, text, text, text, text, text, text, text, text, text);
create or replace function public.giver_save(
  p_id uuid, p_user uuid, p_title text, p_first text, p_last text, p_house text, p_postcode text,
  p_address text, p_email text, p_phone text, p_notes text,
  p_residence text default null, p_country text default null
)
returns uuid
language plpgsql
security definer
set search_path = public
as $function$
declare
  saved uuid;
  was public.givers%rowtype;
  v_res text;
  v_post text;
  v_country text;
begin
  perform public.giving_keeper();
  if char_length(btrim(coalesce(p_first, ''))) = 0 or char_length(btrim(coalesce(p_last, ''))) = 0 then
    raise exception 'A giver needs a first and a last name.';
  end if;
  if p_user is not null and exists (select 1 from public.givers where user_id = p_user and id is distinct from p_id) then
    raise exception 'That member already has a giver record.';
  end if;
  if p_id is not null then
    select * into was from public.givers where id = p_id;
    if was.id is null then
      raise exception 'That giver is no longer on the records.';
    end if;
  end if;
  -- A page from before 0390 says nothing of where they live: what the record holds is kept.
  v_res := coalesce(nullif(btrim(coalesce(p_residence, '')), ''), was.residence, 'uk');
  if v_res not in ('uk', 'islands', 'abroad') then
    raise exception 'Say where the giver''s home is.';
  end if;
  v_post := case v_res
              when 'uk' then public.giving_postcode(p_postcode)
              when 'abroad' then nullif(upper(btrim(coalesce(p_postcode, ''))), '')
            end;
  if char_length(v_post) > 10 then
    raise exception 'Keep the postal code to ten characters.';
  end if;
  v_country := case
                 when v_res = 'uk' then null
                 when p_residence is null then was.country
                 else nullif(btrim(coalesce(p_country, '')), '')
               end;
  if p_id is null then
    insert into public.givers (user_id, title, first_name, last_name, house, postcode, address, email, phone, notes, residence, country, created_by)
    values (
      p_user, nullif(btrim(coalesce(p_title, '')), ''), btrim(p_first), btrim(p_last),
      nullif(btrim(coalesce(p_house, '')), ''), v_post,
      nullif(btrim(coalesce(p_address, '')), ''), nullif(btrim(coalesce(p_email, '')), ''),
      nullif(btrim(coalesce(p_phone, '')), ''), nullif(btrim(coalesce(p_notes, '')), ''), v_res, v_country, auth.uid()
    )
    returning id into saved;
  else
    update public.givers set
      user_id = p_user,
      title = nullif(btrim(coalesce(p_title, '')), ''),
      first_name = btrim(p_first),
      last_name = btrim(p_last),
      house = nullif(btrim(coalesce(p_house, '')), ''),
      postcode = v_post,
      address = nullif(btrim(coalesce(p_address, '')), ''),
      email = nullif(btrim(coalesce(p_email, '')), ''),
      phone = nullif(btrim(coalesce(p_phone, '')), ''),
      notes = nullif(btrim(coalesce(p_notes, '')), ''),
      residence = v_res,
      country = v_country,
      updated_at = now()
    where id = p_id
    returning id into saved;
  end if;
  return saved;
end;
$function$;
revoke all on function public.giver_save(uuid, uuid, text, text, text, text, text, text, text, text, text, text, text) from public, anon;
grant execute on function public.giver_save(uuid, uuid, text, text, text, text, text, text, text, text, text, text, text) to authenticated;

create or replace function public.gift_aid_declare_for(p_giver uuid, p_made_on date, p_how text, p_past boolean)
returns uuid
language plpgsql
security definer
set search_path = public
as $function$
declare
  made uuid;
  v public.givers;
  gap text;
begin
  perform public.giving_keeper();
  select * into v from public.givers where id = p_giver;
  if v.id is null then
    raise exception 'That giver is no longer on the records.';
  end if;
  gap := public.giver_address_gap(v);
  if gap is not null then
    raise exception 'Add % %''s % first: HMRC needs it.', v.first_name, v.last_name,
      case gap
        when 'house' then 'house name or number'
        when 'postcode' then 'postcode'
        when 'address' then 'full home address'
        else 'country'
      end;
  end if;
  if p_how not in ('paper', 'spoken', 'app') then
    raise exception 'Say how the declaration was made.';
  end if;
  if p_made_on is null or p_made_on > current_date then
    raise exception 'A declaration is made on a day that has come.';
  end if;
  if exists (select 1 from public.gift_aid_declarations where giver_id = p_giver and cancelled_on is null) then
    raise exception '% % already has a Gift Aid declaration.', v.first_name, v.last_name;
  end if;
  insert into public.gift_aid_declarations (giver_id, made_on, covers_from, how, wording, made_by)
  values (
    p_giver, p_made_on,
    case when coalesce(p_past, false) then (p_made_on - interval '4 years')::date else p_made_on end,
    p_how, public.gift_aid_wording(coalesce(p_past, false), v.residence <> 'uk'), auth.uid()
  )
  returning id into made;
  return made;
end;
$function$;

-- The written record of a declaration made out loud has gone to the giver (or, with no day, has
-- not after all). From that day HMRC counts the declaration.
create or replace function public.gift_aid_written_sent(p_declaration uuid, p_on date)
returns void
language plpgsql
security definer
set search_path = public
as $function$
declare
  d public.gift_aid_declarations%rowtype;
begin
  perform public.giving_keeper();
  select * into d from public.gift_aid_declarations where id = p_declaration for update;
  if not found then
    raise exception 'That declaration is no longer on the records.';
  end if;
  if d.how <> 'spoken' then
    raise exception 'Only a declaration made out loud needs a written record sent.';
  end if;
  if p_on is not null and (p_on < d.made_on or p_on > current_date) then
    raise exception 'The record is sent on or after the day the declaration was made, and not in days to come.';
  end if;
  if p_on is null and exists (
    select 1 from public.gifts g
     where g.giver_id = d.giver_id and g.claim_id is not null and g.given_on >= d.covers_from
       and (d.cancelled_on is null or g.given_on < d.cancelled_on)
  ) then
    raise exception 'Gift Aid has been claimed under this declaration. Undo the claim first.';
  end if;
  update public.gift_aid_declarations set written_sent_on = p_on where id = p_declaration;
end;
$function$;
revoke all on function public.gift_aid_written_sent(uuid, date) from public, anon;
grant execute on function public.gift_aid_written_sent(uuid, date) to authenticated;

-- A check made with the giver in person, or by letter: recorded by whoever keeps the records.
create or replace function public.gift_aid_confirm(p_declaration uuid, p_on date)
returns void
language plpgsql
security definer
set search_path = public
as $function$
declare
  d public.gift_aid_declarations%rowtype;
  v_on date := coalesce(p_on, current_date);
begin
  perform public.giving_keeper();
  select * into d from public.gift_aid_declarations where id = p_declaration for update;
  if not found then
    raise exception 'That declaration is no longer on the records.';
  end if;
  if d.cancelled_on is not null then
    raise exception 'That declaration is cancelled.';
  end if;
  if v_on < d.made_on or v_on > current_date then
    raise exception 'A check is made on or after the day of the declaration, and not in days to come.';
  end if;
  update public.gift_aid_declarations set confirmed_on = v_on where id = p_declaration;
end;
$function$;
revoke all on function public.gift_aid_confirm(uuid, date) from public, anon;
grant execute on function public.gift_aid_confirm(uuid, date) to authenticated;

-- 5 -- the Dashboard's "waiting on you": the yearly check ---------------------------------------
-- The rest of the function is 0385's, word for word. An app that has not heard of the new kind
-- leaves it out (lib/reminders).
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
    and public.can_open_page(me.uid, 'giving');
$$;
revoke all on function public.my_open_requests() from public, anon;
grant execute on function public.my_open_requests() to authenticated;

notify pgrst, 'reload schema';
select public.migration_done(390, '0390_gift_aid_as_hmrc_asks_spoken_abroad_and_checked', 'be8fc8d747e2cbfc432ce66a36fe6f7f2b6c42de888797162c0e36c3a095bf6a');
