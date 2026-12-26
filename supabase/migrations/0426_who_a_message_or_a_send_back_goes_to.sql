-- 0426: whoever writes about a purchase request, asks about it or sends it back chooses who it goes to.
--
-- The Owner, 26 December 2026: "this write message or send back options ... do they allow to select who to send message or
-- send it back to? Instead of going back directly to the person who raised the request." They did not.
--
--   1  A question or a message goes to the people chosen, from whoever has a part in the request and may read it. Whoever a
--      question was put to answers it. With nobody chosen it goes where it did, which is what an app from before this sends.
--   2  Sending back goes to whoever asked, as before, or one or two steps back: to the Team Head to check the price again, or
--      from buying to the Secondary Approvers. The request keeps its details, its sending and its proof of the price.
--   3  An email carries the proof of this sending, not one from before the request was sent again: the Owner saw the same
--      screenshot twice.

alter table public.purchase_requests add column if not exists question_to uuid[];
comment on column public.purchase_requests.question_to is 'Who the open question was put to by name; null for whoever asked for it or is responsible for it.';
alter table public.purchase_request_events add column if not exists to_names text[];
comment on column public.purchase_request_events.to_names is 'Who a question, an answer, a message or a send-back went to, by name as it was then.';

-- Why it is sent back may be 1,000 characters, as the page and purchase_decline() have it: past 500 it was refused.
alter table public.purchase_requests drop constraint if exists purchase_requests_decision_note_check;
alter table public.purchase_requests add constraint purchase_requests_decision_note_check check (char_length(decision_note) <= 1000);
alter table public.purchase_request_events drop constraint if exists purchase_request_events_kind_check;
alter table public.purchase_request_events add constraint purchase_request_events_kind_check
  check (kind in ('sent', 'edited', 'head_approved', 'approved', 'declined', 'back_head', 'back_second', 'bought', 'file_added',
                  'asked', 'answered', 'message', 'in_inventory', 'not_inventory', 'emailed', 'email_failed'));

create or replace function public.purchase_question_over()
returns trigger
language plpgsql
set search_path = public
as $function$
begin
  if tg_op = 'INSERT' or new.step is distinct from old.step then
    new.question_at := null;
    new.question_by := null;
    new.question_to := null;
  end if;
  return new;
end;
$function$;

create or replace function public.names_each(p_people uuid[])
returns text[]
language sql
stable
security definer
set search_path = public
as $function$
  select array_agg(n order by n) from (select distinct public.expense_person_name(x) as n from unnest(p_people) x where x is not null) s
$function$;

-- Whoever has it now; the Owner where there is nobody.
create or replace function public.purchase_with(p_request uuid)
returns setof uuid
language sql
stable
security definer
set search_path = public
as $function$
  with r as (select id, step from public.purchase_requests where id = p_request),
  has as (
    select h as id from r, public.purchase_head_people(r.id) h where r.step = 'head'
    union select h from r, public.purchase_second_people(r.id) h where r.step = 'second'
    union select h from r, public.named_holders('buy.purchase') h where r.step = 'buying'
  )
  select id from has
  union
  select o.user_id from public.app_owner o, r where r.step in ('head', 'second', 'buying') and not exists (select 1 from has)
$function$;

-- Who somebody may write to about a request: whoever has a part in it and may read it, and what their part is.
-- `asked` and `has_it` are who a question and a message go to unless somebody else is chosen.
create or replace function public.purchase_people(p_request uuid)
returns table(id uuid, name text, part text, asked boolean, has_it boolean)
language sql
stable
security definer
set search_path = public
as $function$
  with r as (select * from public.purchase_requests q where q.id = p_request and public.purchase_readable(auth.uid(), q.id)),
  parts as (
    select v.who, v.n, v.part from r cross join lateral (values
      (r.submitted_by, 1, 'Asked for it'), (r.requested_by, 1, 'Asked for it'), (r.responsible_id, 2, 'Responsible for it'),
      (r.head_by, 5, 'Checked the price'), (r.second_by, 7, 'Approved it')) v(who, n, part)
    union select u.user_id, case when u.role_type = 'department_head' then 3 else 4 end, case when u.role_type = 'department_head' then 'Team Head' else 'Assisting Head' end
      from r join public.user_roles u on u.department_id = r.department_id and u.role_type in ('department_head', 'assisting_head')
    union select h, 6, 'Secondary Approver' from r, public.named_holders('buy.approve') h
    union select h, 8, 'Purchasing Team' from r, public.named_holders('buy.purchase') h
    union select h, 9, 'Has it now' from r, public.purchase_with(r.id) h
  )
  select p.who, public.expense_person_name(p.who),
    -- 'Has it now' is for somebody with no other part to name.
    coalesce(string_agg(p.part, ', ' order by p.n) filter (where p.n < 9), 'Has it now'), bool_or(p.n <= 2), bool_or(p.n = 9)
  from parts p
  where p.who is not null and p.who is distinct from auth.uid() and public.purchase_readable(p.who, p_request)
  group by p.who
  order by min(p.n), 2
$function$;

-- The people chosen, each checked to be one who may be: a request has a price and a shop on it, and is not for everybody.
create or replace function public.purchase_chosen(p_request uuid, p_to uuid[])
returns uuid[]
language plpgsql
stable
security definer
set search_path = public
as $function$
declare
  who uuid[] := array(select distinct x from unnest(p_to) x where x is not null);
begin
  if cardinality(who) = 0 then raise exception 'Choose who it goes to.' using errcode = '22023'; end if;
  if exists (select 1 from unnest(who) x where x not in (select p.id from public.purchase_people(p_request) p)) then
    raise exception 'Somebody you chose cannot open this request now. Choose again.' using errcode = '22023';
  end if;
  return who;
end;
$function$;

create or replace function public.purchase_mail(p_people uuid[], p_request uuid, p_subject text, p_headline text, p_why text, p_said_as text default null, p_said text default null)
returns void
language plpgsql
security definer
set search_path = public
as $function$
declare
  r public.purchase_requests%rowtype;
  label text;
  v_lines jsonb;
  v_files jsonb;
  v_sent uuid[];
begin
  select * into r from public.purchase_requests where id = p_request;
  if not found then return; end if;
  label := 'purchase request ' || r.number || ', ' || r.item_name;
  -- Whatever has not been said yet is left out.
  select jsonb_agg(jsonb_build_array(k, v) order by n) into v_lines
  from (values
    -- A question or an answer, first and in full (0420).
    (0, p_said_as, p_said),
    (1, 'Request', r.number || ', from ' || coalesce((select d.name from public.departments d where d.id = r.department_id), 'a team')),
    (2, 'What', r.item_name || case when r.quantity > 1 then ' × ' || r.quantity else '' end),
    (3, 'Specification', r.specs),
    (4, 'Why', r.reason),
    (5, 'Asked for by', public.expense_person_name(coalesce(r.submitted_by, r.requested_by))),
    (6, 'Responsible for it', r.responsible_name),
    (7, 'Where it will be kept', r.location),
    (8, 'Insurance or protection', r.insurance),
    (9, 'Expected price', case when r.estimated_cost is not null then public.expense_money((r.estimated_cost * 100)::integer) || ' each, '
                               || public.expense_money((r.estimated_cost * r.quantity * 100)::integer) || ' in all' end),
    (10, 'Where to buy', r.supplier),
    (11, 'Link', r.product_url),
    (12, 'Price checked by', public.expense_person_name(r.head_by) || ', ' || public.expense_money((r.head_total * 100)::integer) || ' in all'),
    (13, 'Best place to buy', r.head_url),
    (14, 'Why there', r.head_note),
    (15, 'Approved by', public.expense_person_name(r.second_by) || coalesce(': ' || r.second_note, '')),
    (16, 'Bought by', public.expense_person_name(r.bought_by) || ' on ' || to_char(r.bought_at at time zone public.church_timezone(), 'FMDD FMMonth YYYY')),
    (17, 'Paid', public.expense_money((r.paid_total * 100)::integer)
                 || case when r.paid_total > r.head_total then ', ' || public.expense_money(((r.paid_total - r.head_total) * 100)::integer) || ' more than was approved' else '' end),
    (18, 'Note', r.bought_note)
  ) x(n, k, v)
  where nullif(btrim(v), '') is not null;
  select coalesce(jsonb_agg(jsonb_build_object('bucket', 'purchase-files', 'path', f.path, 'name', f.file_name, 'bytes', f.bytes)
                  -- The receipt first: what does not fit an email is left in the app.
                  order by (f.kind = 'receipt') desc, (f.kind = 'price_check') desc, f.created_at desc), '[]'::jsonb)
    into v_files
  from public.purchase_request_files f where f.request_id = p_request and p_said is null
    -- Proof of the price from before it was sent again is not what is being approved.
    and (f.kind <> 'price_check' or r.submitted_at is null or f.created_at >= r.submitted_at);
  with put as (
  insert into public.staff_mail (kind, to_user, email, purchase_id, facts, files)
  select distinct on (p.id) 'purchase', p.id, p.email, p_request,
    jsonb_build_object('subject', p_subject || ': ' || label, 'headline', p_headline, 'lines', v_lines,
                       'button', 'Open the request', 'path', '/purchases?request=' || r.id, 'why', p_why),
    v_files
  from public.profiles p
  where p.id = any (p_people) and nullif(btrim(p.email), '') is not null and not public.account_is_blocked(p.id)
  returning to_user)
  select array_agg(to_user) into v_sent from put;
  if v_sent is not null then
    insert into public.purchase_request_events (request_id, kind, note) values (p_request, 'emailed', left(public.names_listed(v_sent), 1000));
  end if;
end;
$function$;

-- Each takes one thing more, so the old one goes: two of a name and the app's own call would not know which it meant.
drop function if exists public.purchase_ask(uuid, text);
create or replace function public.purchase_ask(p_request uuid, p_note text, p_to uuid[] default null)
returns void
language plpgsql
security definer
set search_path = public
as $function$
declare
  uid uuid := auth.uid();
  r public.purchase_requests%rowtype;
  v_note text := nullif(btrim(coalesce(p_note, '')), '');
  allowed boolean;
  who uuid[];
begin
  select * into r from public.purchase_requests where id = p_request for update;
  allowed := found and uid is not null and (exists (select 1 from public.app_owner o where o.user_id = uid) or case r.step
    when 'head' then uid in (select h from public.purchase_head_people(p_request) h)
    when 'second' then public.may(uid, 'buy.approve')
    when 'buying' then public.may(uid, 'buy.approve') or public.may(uid, 'buy.purchase')
    else false end);
  if not coalesce(allowed, false) then raise exception 'Asking about this is for whoever it is with.' using errcode = '42501'; end if;
  if r.step is null or r.step not in ('head', 'second', 'buying') then raise exception 'This is settled already.' using errcode = '22023'; end if;
  if v_note is null or char_length(v_note) > 1000 then raise exception 'Write the question, under 1,000 characters.' using errcode = '22023'; end if;
  if p_to is null then
    who := array_remove(array[r.submitted_by, r.requested_by, r.responsible_id], uid);
  else
    who := public.purchase_chosen(p_request, p_to);
  end if;
  update public.purchase_requests set question_at = now(), question_by = uid, question_to = case when p_to is null then null else who end where id = p_request;
  insert into public.purchase_request_events (request_id, kind, by_id, by_name, note, to_names) values (p_request, 'asked', uid, public.expense_person_name(uid), v_note, public.names_each(who));
  perform public.purchase_tell(who, uid, p_request, public.expense_person_name(uid) || ' has a question about purchase request ' || r.number || ', ' || r.item_name || ': ' || left(v_note, 120));
  perform public.purchase_mail(who, p_request, 'Question', public.expense_person_name(uid) || ' has a question about purchase request ' || r.number || '. Answer it on the request.',
    case when p_to is null then 'You are sent this because you asked for it, or are responsible for it.' else 'You are sent this because the question was put to you.' end, 'Question', v_note);
end;
$function$;

drop function if exists public.purchase_answer(uuid, text);
create or replace function public.purchase_answer(p_request uuid, p_note text, p_to uuid[] default null)
returns void
language plpgsql
security definer
set search_path = public
as $function$
declare
  uid uuid := auth.uid();
  r public.purchase_requests%rowtype;
  v_note text := nullif(btrim(coalesce(p_note, '')), '');
  part boolean;
  answers boolean;
  who uuid[];
begin
  select * into r from public.purchase_requests where id = p_request for update;
  part := coalesce(uid = any (array_remove(array[r.submitted_by, r.requested_by, r.responsible_id], null)), false);
  -- A question put to somebody by name is theirs to answer: anybody else writes a message, and it still waits.
  answers := r.question_at is not null and case when r.question_to is null then part else uid = any (r.question_to) end;
  if r.id is null or uid is null or public.account_is_blocked(uid) or not (part or answers) then
    raise exception 'This is for whoever asked for it, is responsible for it, or was asked about it.' using errcode = '42501';
  end if;
  if r.step is null or r.step not in ('head', 'second', 'buying') then raise exception 'This is settled already.' using errcode = '22023'; end if;
  if v_note is null or char_length(v_note) > 1000 then raise exception 'Write something, under 1,000 characters.' using errcode = '22023'; end if;
  who := case
    when answers and r.question_by is not null then array[r.question_by]
    when not answers and p_to is not null then public.purchase_chosen(p_request, p_to)
    else array(select h from public.purchase_with(p_request) h) end;
  who := array_remove(who, uid);
  if answers then
    update public.purchase_requests set question_at = null, question_by = null, question_to = null where id = p_request;
  end if;
  insert into public.purchase_request_events (request_id, kind, by_id, by_name, note, to_names)
  values (p_request, case when answers then 'answered' else 'message' end, uid, public.expense_person_name(uid), v_note, public.names_each(who));
  perform public.purchase_tell(who, uid, p_request, public.expense_person_name(uid) || case when answers then ' answered about' else ' wrote about' end || ' purchase request ' || r.number || ', ' || r.item_name || ': ' || left(v_note, 120));
  perform public.purchase_mail(who, p_request, case when answers then 'Answer' else 'Message' end,
    public.expense_person_name(uid) || case when answers then ' answered the question about' else ' wrote about' end || ' purchase request ' || r.number || '.' || case when answers or p_to is null then ' It waits on you.' else '' end,
    case when answers or p_to is null then 'You are sent this because the request is with you.' else 'You are sent this because the message was sent to you.' end, case when answers then 'Answer' else 'Message' end, v_note);
end;
$function$;

drop function if exists public.purchase_decline(uuid, text);
create or replace function public.purchase_decline(p_request uuid, p_note text, p_to text default 'asked')
returns void
language plpgsql
security definer
set search_path = public
as $function$
declare
  uid uuid := auth.uid();
  r public.purchase_requests%rowtype;
  v_note text := nullif(btrim(coalesce(p_note, '')), '');
  v_to text := coalesce(p_to, 'asked');
  allowed boolean;
  who uuid[];
  said text;
begin
  select * into r from public.purchase_requests where id = p_request for update;
  if not found or uid is null then raise exception 'That is not yours to send back.' using errcode = '42501'; end if;
  allowed := exists (select 1 from public.app_owner o where o.user_id = uid) or case r.step
    when 'head' then uid in (select h from public.purchase_head_people(p_request) h)
    when 'second' then public.may(uid, 'buy.approve')
    when 'buying' then public.may(uid, 'buy.approve') or public.may(uid, 'buy.purchase')
    else false end;
  if not allowed then raise exception 'That is not yours to send back.' using errcode = '42501'; end if;
  if r.step is null or r.step not in ('head', 'second', 'buying') then raise exception 'This is settled already.' using errcode = '22023'; end if;
  if v_note is null or char_length(v_note) > 1000 then raise exception 'Say why, under 1,000 characters.' using errcode = '22023'; end if;
  if not (v_to = 'asked' or (v_to = 'head' and r.step in ('second', 'buying')) or (v_to = 'second' and r.step = 'buying')) then
    raise exception 'It can only go back to somebody who had it before.' using errcode = '22023';
  end if;
  if v_to <> 'asked' then
    update public.purchase_requests set step = v_to, decided_by = null, decided_at = null,
      second_by = null, second_at = null, second_note = null,
      head_by = case when v_to = 'second' then head_by end, head_at = case when v_to = 'second' then head_at end,
      head_total = case when v_to = 'second' then head_total end, head_url = case when v_to = 'second' then head_url end,
      head_note = case when v_to = 'second' then head_note end
    where id = p_request;
    who := array(select h from public.purchase_with(p_request) h);
    insert into public.purchase_request_events (request_id, kind, by_id, by_name, note, to_names)
    values (p_request, 'back_' || v_to, uid, public.expense_person_name(uid), v_note, public.names_each(who));
    said := public.expense_person_name(uid) || ' sent back purchase request ' || r.number || ' for ' || r.item_name
      || case when v_to = 'head' then ', for its price to be checked again: ' else ', to be approved again: ' end || left(v_note, 120);
    perform public.purchase_tell(who || array[r.submitted_by, r.requested_by, r.head_by, r.second_by], uid, p_request, said);
    perform public.purchase_mail(array_remove(who, uid), p_request, case when v_to = 'head' then 'To check again' else 'To approve again' end,
      public.expense_person_name(uid) || ' sent back purchase request ' || r.number || case when v_to = 'head' then '. Check its price again.' else '. It needs your approval again.' end,
      case when v_to = 'head' then 'You are sent this because you check this team''s purchase requests.' else 'You are sent this because you are on the Secondary Approvers'' list.' end,
      'Why it was sent back', v_note);
    return;
  end if;
  update public.purchase_requests set step = 'declined', status = 'declined', decided_by = uid, decided_at = now(), decision_note = v_note where id = p_request;
  insert into public.purchase_request_events (request_id, kind, by_id, by_name, note) values (p_request, 'declined', uid, public.expense_person_name(uid), v_note);
  perform public.purchase_tell(array[r.submitted_by, r.requested_by, r.head_by, r.second_by], uid, p_request,
    'Purchase request ' || r.number || ' for ' || r.item_name || ' was sent back by ' || public.expense_person_name(uid) || ': ' || left(v_note, 120));
  -- It is theirs to change now: emailed, as whoever has it next is at every other step.
  perform public.purchase_mail(array_remove(array[r.submitted_by, r.requested_by], uid), p_request, 'Sent back',
    public.expense_person_name(uid) || ' sent back purchase request ' || r.number || '. Change it and send it again.',
    'You are sent this because you asked for it.', 'Why it was sent back', v_note);
end;
$function$;

-- As 0423 has it, but a question waits on whoever it was put to.
create or replace function public.requests_waiting_on(uid uuid)
returns table (kind text, ref_id uuid, title text, detail text, created_at timestamptz)
language sql
stable
security definer
set search_path to 'public'
as $function$
  with owner_ as (select exists (select 1 from public.app_owner o where o.user_id = uid) as yes),
  finals as materialized (select h as id from public.named_holders('claims.decide') h),
  payers as materialized (select h as id from public.named_holders('claims.handle') h),
  buyers as materialized (select h as id from public.named_holders('buy.purchase') h),
  open_claims as (
    select c.*, c.raised_by is not distinct from uid as own,
      c.status = 'raised' and exists (select 1 from public.expense_claim_first_people(c.id)) as with_team,
      c.status = 'raised' and public.expense_claim_receipt_missing(c.id) as no_receipt,
      c.status in ('raised', 'checked') and c.tax_declared_at is null and public.expense_claim_needs_declaration(c.id) as no_tax
    from public.expense_claims c
    where c.status in ('raised', 'checked', 'approved', 'question')
  ),
  claims as (
    select c.*,
      case
        when c.status = 'question' then case when c.own then 'claim_question' end
        when c.own then case when c.no_receipt or c.no_tax then 'claim_needs' end
        when c.with_team and uid in (select f from public.expense_claim_first_people(c.id) f) then 'claim_first'
        when c.with_team then case when c.stand_in_status = 'asked' and d.decides then 'claim_stand_in' end
        when c.status in ('raised', 'checked') then case when d.decides and (c.no_receipt or not c.no_tax) then 'claim_approve' end
        when c.church_card then case when d.decides then 'claim_close' end
        when (select yes from owner_)
          or (c.owed_to is distinct from uid and c.decided_by is distinct from uid
              and (uid in (select id from payers)
                   or ((public.may(uid, 'claims.handle') or public.may(uid, 'claims.decide'))
                       and not exists (select 1 from payers p where p.id is distinct from c.raised_by and p.id is distinct from c.owed_to and p.id is distinct from c.decided_by))))
          then 'claim_pay'
      end as waits
    from open_claims c
    cross join lateral (
      -- Whoever is on the final approvers' list; with none of them left to ask, whoever else may, as expense_claim_stages() has it.
      select (select yes from owner_)
        or (c.owed_to is distinct from uid and (c.checked_by is distinct from uid or c.status = 'approved')
            and (uid in (select id from finals)
                 or (public.may(uid, 'claims.decide')
                     and not exists (select 1 from finals f where f.id is distinct from c.raised_by and f.id is distinct from c.owed_to and f.id is distinct from c.checked_by)))) as decides
    ) d
  ),
  buys as (
    select r.*,
      case
        when r.step in ('head', 'second', 'buying') and r.question_at is not null
          then case when uid = any (coalesce(r.question_to, array[r.submitted_by, r.requested_by, r.responsible_id])) then 'purchase_question' end
        when r.step = 'head' then case when (select yes from owner_) or uid in (select h from public.purchase_head_people(r.id) h) then 'purchase_check' end
        when r.step = 'second' then case when (select yes from owner_) or uid in (select h from public.purchase_second_people(r.id) h) then 'purchase_approve' end
        when r.step = 'buying' then case when (select yes from owner_) or uid in (select id from buyers) then 'purchase_buy' end
        -- Sent back to whoever asked: a month to put it right, then it is let go of here. It stays on its page.
        when r.step = 'declined' and r.updated_at > now() - interval '30 days' and uid in (r.submitted_by, r.requested_by) then 'purchase_back'
        -- Bought, and not said yet whether it goes in the inventory (0423).
        when r.step = 'bought' then case when uid in (select h from public.purchase_inventory_people(r.id) h) then 'purchase_inventory' end
      end as waits
    from public.purchase_requests r
    where r.step in ('head', 'second', 'buying', 'declined')
       or (r.step = 'bought'
           -- Put in, or left out, by anybody. An item deleted since was put in, and is not asked about again.
           and not exists (select 1 from public.purchase_request_events e where e.request_id = r.id and e.kind in ('in_inventory', 'not_inventory'))
           and not exists (select 1 from public.purchase_inventory_later l where l.request_id = r.id and l.user_id = uid and l.until > now()))
  )
  select c.waits, c.id, public.expense_money(c.amount_pence) || case when c.own then '' else ' · ' || c.raised_by_name end,
    case c.waits
      when 'claim_question' then (select e.by_name || ' asked: ' || left(e.note, 160) from public.expense_claim_events e
                                  where e.claim_id = c.id and e.kind = 'asked' order by e.at desc limit 1)
      when 'claim_needs' then case when c.no_receipt then 'Add the receipt, or say why there is not one' else 'Accept the tax declaration' end
      else left(c.what_for, 160) || case when c.no_receipt then '. No receipt yet' else '' end
    end, c.updated_at
  from claims c
  where c.waits is not null and not public.account_is_blocked(uid)
  union all
  select r.waits, r.id, public.expense_money(round(coalesce(r.paid_total, r.head_total, r.estimated_cost * r.quantity, 0) * 100)::integer) || ' · ' || left(r.item_name, 120),
    case r.waits
      when 'purchase_question' then (select e.by_name || ' asked: ' || left(e.note, 160) from public.purchase_request_events e
                                     where e.request_id = r.id and e.kind = 'asked' order by e.at desc limit 1)
      when 'purchase_back' then 'Change it and send it again'
      else 'For ' || (select d.name from public.departments d where d.id = r.department_id) || ', asked for by ' || public.expense_person_name(coalesce(r.requested_by, r.submitted_by))
    end, r.updated_at
  from buys r
  where r.waits is not null and not public.account_is_blocked(uid)
$function$;

revoke all on function public.names_each(uuid[]) from public, anon, authenticated;
revoke all on function public.purchase_with(uuid) from public, anon, authenticated;
revoke all on function public.purchase_chosen(uuid, uuid[]) from public, anon, authenticated;
revoke all on function public.purchase_mail(uuid[], uuid, text, text, text, text, text) from public, anon, authenticated;
revoke all on function public.requests_waiting_on(uuid) from public, anon, authenticated;
revoke all on function public.purchase_people(uuid) from public, anon;
grant execute on function public.purchase_people(uuid) to authenticated;
revoke all on function public.purchase_ask(uuid, text, uuid[]) from public, anon;
grant execute on function public.purchase_ask(uuid, text, uuid[]) to authenticated;
revoke all on function public.purchase_answer(uuid, text, uuid[]) from public, anon;
grant execute on function public.purchase_answer(uuid, text, uuid[]) to authenticated;
revoke all on function public.purchase_decline(uuid, text, text) from public, anon;
grant execute on function public.purchase_decline(uuid, text, text) to authenticated;

notify pgrst, 'reload schema';
select public.migration_done(426, '0426_who_a_message_or_a_send_back_goes_to', '370ba30f5ada1e60a05d2cef3e5c1262a358e35f474b908ff134ce69b8386955');
