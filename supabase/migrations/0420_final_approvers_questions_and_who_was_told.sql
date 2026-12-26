-- 0420: the final approvers kept on the page, everybody told when it is done, questions on a purchase request, and a
-- history that leaves nothing out.
--
-- The Owner, 26 December 2026: "for expense claim, it first goes to team head right, and only once they approve it goes to
-- second approvers ... Can we make it flexible like in purchase page where we can add the final approvers. And once its done,
-- everyone related to it gets an email (one who raised it, team head, final approvers)." Of purchases: "There could be back
-- and fourth messages as well. Like someone raised a request and then team head sees it and requests some information in
-- return." And: "For expense claims and purchases, everything should be tracked under history".
--
-- The list of final approvers is the right `claims.decide` (0343), which the page now shows and changes as Purchase Requests
-- does with its own (0417): no change here. What is here:
--   1  the history's new lines: who was emailed, whose email failed, a question, an answer, a message, into the inventory
--   2  a claim paid, or closed when the church card paid: its raiser and the team's Heads are emailed as well. A Head is
--      still never told the account, nor sent the proof of payment, which shows it (0416)
--   3  a change to a claim says what changed
--   4  a purchase request: a question from whoever it is with, an answer or a message from whoever asked for it
--   5  a purchase bought: the Purchasing Team, whoever asked and whoever is responsible are emailed as well

-- 1 -- the history --------------------------------------------------------------------------------
alter table public.expense_claim_events drop constraint if exists expense_claim_events_kind_check;
alter table public.expense_claim_events add constraint expense_claim_events_kind_check
  check (kind in ('raised', 'edited', 'file_added', 'checked', 'asked', 'answered', 'approved', 'rejected', 'paid', 'closed', 'bank_wiped',
                  'first_approved', 'proof_added', 'stand_in_asked', 'stand_in_set', 'stand_in_declined', 'emailed', 'email_failed'));
alter table public.purchase_request_events drop constraint if exists purchase_request_events_kind_check;
alter table public.purchase_request_events add constraint purchase_request_events_kind_check
  check (kind in ('sent', 'edited', 'head_approved', 'approved', 'declined', 'bought', 'file_added',
                  'asked', 'answered', 'message', 'in_inventory', 'emailed', 'email_failed'));

create or replace function public.names_listed(p_people uuid[])
returns text
language sql
stable
security definer
set search_path = public
as $function$
  select string_agg(n, ', ' order by n) from (select distinct public.expense_person_name(x) as n from unnest(p_people) x) s
$function$;

-- One that could not be sent is in the history too, by whose it was.
create or replace function public.staff_mail_done(p_id uuid, p_ok boolean, p_detail text default null)
returns void
language plpgsql
security definer
set search_path = public
as $function$
declare
  m public.staff_mail%rowtype;
begin
  update public.staff_mail
     set sent_at = case when p_ok then now() end,
         failed = case when p_ok then null else left(coalesce(p_detail, 'not sent'), 300) end
   where id = p_id
  returning * into m;
  if m.failed is not null then
    insert into public.expense_claim_events (claim_id, kind, note)
    select c.id, 'email_failed', public.expense_person_name(m.to_user) from public.expense_claims c where c.id = m.claim_id;
    insert into public.purchase_request_events (request_id, kind, note)
    select r.id, 'email_failed', public.expense_person_name(m.to_user) from public.purchase_requests r where r.id = m.purchase_id;
  end if;
  -- Kept a month, for looking into; then gone.
  delete from public.staff_mail where created_at < now() - interval '30 days';
end;
$function$;

-- 2 -- a claim that is done -----------------------------------------------------------------------
-- Paid, or closed when the church card paid; and a proof of payment added after. Three sorts of people, each once:
--   the final approvers, the whole record and the proof, as before;
--   whoever raised it, the same: it is their own claim and their own account;
--   the team's Heads, when it went to them first: what it was and who approved it, without the account or the proof. The
--   PDF goes only to whoever may read the claim, which push-notify asks for each of them.
create or replace function public.expense_claim_mail_record(p_claim uuid, p_proof boolean)
returns void
language plpgsql
security definer
set search_path = public
as $function$
declare
  c public.expense_claims%rowtype;
  v_subject text;
  v_headline text;
  v_account text;
  v_files jsonb;
  v_team boolean;
  v_sent uuid[];
begin
  select * into c from public.expense_claims where id = p_claim;
  if not found then return; end if;
  v_subject := case when p_proof then 'Proof of payment for expense claim ' when c.church_card then 'Closed: expense claim ' else 'Paid: expense claim ' end
    || c.number || ', ' || public.expense_money(c.amount_pence) || ' from ' || c.raised_by_name;
  v_headline := case when p_proof then 'Proof of payment was added to expense claim ' || c.number || '.'
                     when c.church_card then 'Expense claim ' || c.number || ' is closed. The church card paid for it.'
                     else 'Expense claim ' || c.number || ' has been paid.' end;
  v_account := case when c.church_card or (select s.expense_claim_email_bank from public.app_settings s limit 1) = 'none' then ''
                    else ', account ending ' || c.account_last4 end;
  -- A claim from before the team approved first (0416) was never shown to its Heads, and is not now.
  v_team := not p_proof and exists (select 1 from public.expense_claim_events e where e.claim_id = p_claim and e.kind = 'first_approved');
  select coalesce(jsonb_agg(jsonb_build_object('bucket', 'expense-receipts', 'path', f.path, 'name', f.file_name, 'bytes', f.bytes) order by f.created_at), '[]'::jsonb)
    into v_files
  from public.expense_claim_files f where f.claim_id = p_claim and f.kind = 'payment_proof';

  with people as (
    select x.id, min(x.part) as part
    from (
      select h as id, 1 as part from public.named_holders('claims.decide') h
      union all select c.raised_by, 2
      union all select f, 3 from public.expense_claim_first_people(p_claim) f where v_team
      union all select c.checked_by, 3 where v_team
    ) x
    where x.id is not null and not public.account_is_blocked(x.id)
    group by x.id
  ),
  put as (
    insert into public.staff_mail (kind, to_user, email, claim_id, facts, files)
    select 'claim_paid', p.id, a.email, p_claim,
      jsonb_build_object(
        'subject', v_subject, 'headline', v_headline,
        'lines', (
          select jsonb_agg(jsonb_build_array(k, v) order by n)
          from (values
            (1, 'Claim', c.number::text),
            (2, 'Amount', public.expense_money(c.amount_pence)),
            (3, 'Raised by', c.raised_by_name),
            (4, case when c.church_card then 'Paid with' else 'Paid to' end,
                case when c.church_card then 'The church card' else c.owed_to_name || case when p.part < 3 then v_account else '' end end),
            (5, 'Team', coalesce(c.team_name, 'None')),
            (6, 'What for', c.what_for),
            (7, 'First approval', coalesce(public.expense_person_name(c.checked_by), 'Not needed: no Team Head for this claim')),
            (8, 'Final approval', coalesce(public.expense_person_name(c.decided_by), 'Unknown')),
            (9, case when c.church_card then 'Closed by' else 'Marked paid by' end,
                coalesce(public.expense_person_name(case when c.church_card then c.closed_by else c.paid_by end), 'Unknown'))
          ) l(n, k, v)),
        'button', 'Open Expense Claims',
        'path', '/expenses',
        'why', case p.part when 1 then 'You are sent this because you are on the final approvers'' list for expense claims.'
                           when 2 then 'You are sent this because you raised this claim.'
                           else 'You are sent this because this claim went to its Team Head first.' end),
      case when p.part < 3 then v_files else '[]'::jsonb end
    from people p
    cross join lateral (
      -- To the addresses they listed on the page (0345), else the one on their account.
      select t.email from public.expense_claim_email_to t where t.user_id = p.id
      union
      select q.email from public.profiles q
      where q.id = p.id and nullif(btrim(q.email), '') is not null
        and not exists (select 1 from public.expense_claim_email_to t where t.user_id = p.id)) a
    returning to_user
  )
  select array_agg(to_user) into v_sent from put;
  if v_sent is not null then
    -- A moment on: the step that sends this writes its own line just after.
    insert into public.expense_claim_events (claim_id, kind, note, at)
    values (p_claim, 'emailed', left(public.names_listed(v_sent), 1000), clock_timestamp() + interval '20 milliseconds');
  end if;
end;
$function$;

-- What the church card paid is never marked paid: it is done when it is closed.
create or replace function public.expense_claim_card_closed()
returns trigger
language plpgsql
security definer
set search_path = public
as $function$
begin
  perform public.expense_tell(new.raised_by, new.closed_by, new.id,
    'Claim ' || new.number || ' (' || public.expense_money(new.amount_pence) || ') is closed. The church card paid for it.');
  perform public.expense_claim_mail_record(new.id, false);
  return null;
end;
$function$;
drop trigger if exists expense_claims_card_closed on public.expense_claims;
create trigger expense_claims_card_closed after update of status on public.expense_claims
  for each row when (new.church_card and new.status = 'closed' and old.status is distinct from 'closed')
  execute function public.expense_claim_card_closed();

CREATE OR REPLACE FUNCTION public.expense_claim_pdf_facts(p_claim uuid, p_for uuid, p_mode text)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  c public.expense_claims%rowtype;
  guest boolean := p_mode = 'guest';
  setting text;
  full_bank jsonb;
  bank jsonb;
begin
  select * into c from public.expense_claims where id = p_claim;
  if not found or p_mode not in ('download', 'email', 'guest') then
    return null;
  end if;
  if guest then
    if c.owed_guest is null then return null; end if;
  elsif p_for is null or not public.expense_claim_readable(p_for, c.id) then
    return null;
  end if;
  select s.expense_claim_email_bank into setting from public.app_settings s limit 1;
  full_bank := jsonb_build_object('name', c.account_name, 'sort_code', c.sort_code, 'account_number', c.account_number, 'last4', c.account_last4);
  bank := case
    when c.church_card then null
    when guest then jsonb_build_object('name', c.account_name, 'sort_code', c.sort_code, 'last4', c.account_last4)
    when p_mode = 'download' and (c.raised_by = p_for or public.expense_claims_sees_all(p_for)) then full_bank
    when p_mode = 'email' and public.expense_claims_sees_all(p_for) then
      case coalesce(setting, 'last4') when 'none' then null when 'full' then full_bank
        else jsonb_build_object('name', c.account_name, 'last4', c.account_last4) end
    -- Whoever only gives the first approval sees nothing of the account (0416).
    when c.raised_by = p_for then jsonb_build_object('name', c.account_name, 'last4', c.account_last4)
    else null
  end;
  return jsonb_build_object(
    'number', c.number,
    'status', c.status,
    'held_status', c.held_status,
    'raised_by', c.raised_by_name,
    'raised_on', (c.created_at at time zone public.church_timezone())::date,
    'owed_to', c.owed_to_name,
    'guest', c.owed_guest is not null,
    'for_somebody', not c.church_card and c.owed_to is distinct from c.raised_by,
    'church_card', c.church_card,
    'team', c.team_name,
    'category', (select k.name from public.expense_claim_categories k where k.id = c.category_id),
    'amount', public.expense_money(c.amount_pence),
    'spent_on', c.spent_on,
    'what_for', c.what_for,
    'bank', bank,
    'bank_wiped', c.bank_wiped_at is not null,
    'receipts', coalesce((select jsonb_agg(f.file_name order by f.created_at) from public.expense_claim_files f where f.claim_id = c.id and f.kind is distinct from 'payment_proof'), '[]'::jsonb),
    -- Item by item (0403): what each was, its receipts by name, and how a journey's amount was reached.
    'items', coalesce((
      select jsonb_agg(jsonb_build_object(
               'kind', i.kind, 'label', public.expense_item_label(i), 'what_for', i.what_for, 'spent_on', i.spent_on,
               'category', (select k.name from public.expense_claim_categories k where k.id = i.category_id),
               'team', i.team_name, 'amount', public.expense_money(i.amount_pence),
               'miles', i.miles, 'return_trip', i.return_trip, 'vehicle', i.vehicle, 'passengers', i.passengers, 'rate_note', i.rate_note,
               'no_receipt_reason', i.no_receipt_reason,
               'receipts', coalesce((select jsonb_agg(f.file_name order by f.created_at) from public.expense_claim_files f where f.item_id = i.id), '[]'::jsonb))
             order by i.position, i.created_at)
      from public.expense_claim_items i where i.claim_id = c.id
    ), '[]'::jsonb),
    'no_receipt_reason', c.no_receipt_reason,
    'reject_reason', case when guest then null else c.reject_reason end,
    'certification', c.certification,
    'certified_by', c.certified_by_name,
    'certified_at', c.certified_at,
    'declaration', c.tax_declaration,
    'declared_by', c.tax_declared_by_name,
    'declared_at', c.tax_declared_at,
    'confirmed_at', c.payee_confirmed_at,
    -- The guest's confirmation names their account.
    'confirmation', case when guest or public.expense_claim_reads_bank(p_for, c.id) then c.payee_confirmation end,
    'paid_at', c.paid_at,
    'link', case when c.owed_guest is not null then c.status_token end,
    'history', coalesce((
      select jsonb_agg(jsonb_build_object(
               'at', e.at, 'kind', e.kind,
               'by', case when guest then null else e.by_name end,
               'note', case when guest then null else e.note end) order by e.at)
      from public.expense_claim_events e
      where e.claim_id = c.id
        -- Who was emailed is the app's own note, not the claim's record (0420).
        and e.kind not in ('emailed', 'email_failed')
        and (not guest or e.kind in ('raised', 'approved', 'paid', 'rejected'))
    ), '[]'::jsonb)
  );
end;
$function$;

-- 3 -- a change to a claim says what changed ------------------------------------------------------
create or replace function public.expense_claim_items_said(p_claim uuid)
returns text
language sql
stable
security definer
set search_path = public
as $function$
  select string_agg(concat_ws(', ', public.expense_item_label(i), public.expense_money(i.amount_pence), to_char(i.spent_on, 'FMDD Mon YYYY'), k.name), '; '
                    order by i.position, i.created_at)
  from public.expense_claim_items i
  left join public.expense_claim_categories k on k.id = i.category_id
  where i.claim_id = p_claim
$function$;

CREATE OR REPLACE FUNCTION public.expense_claim_edit_items(p_claim uuid, p_items jsonb, p_account_name text, p_sort_code text, p_account_number text, p_certification text DEFAULT NULL::text, p_church_card boolean DEFAULT NULL::boolean)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  uid uuid := auth.uid();
  c public.expense_claims%rowtype;
  -- Changed while a question is open on a checked or approved claim: it is no longer what was checked or approved.
  v_back boolean;
  v_sort text := public.expense_digits(p_sort_code);
  v_account text := public.expense_digits(p_account_number);
  -- Whether the church's card paid (0413): not said, it is as it was.
  v_card boolean;
  ids uuid[];
  v_words text := nullif(btrim(coalesce(p_certification, '')), '');
  -- What its items said before, and what the change comes to, for its history (0420).
  v_was text;
  v_now text;
  v_changed text;
begin
  select * into c from public.expense_claims where id = p_claim for update;
  if not found or c.raised_by is distinct from uid or public.account_is_blocked(uid) then
    raise exception 'That claim is not yours to change.' using errcode = '42501';
  end if;
  if c.status not in ('raised', 'question') then
    raise exception 'This claim is being dealt with; ask the Pastor or the accounts to change it.' using errcode = '22023';
  end if;
  v_card := coalesce(p_church_card, c.church_card);
  if v_card and c.owed_guest is not null then
    raise exception 'This claim is owed to a guest, so it was not paid with the church card.' using errcode = '22023';
  end if;
  -- Where to pay it, asked only when somebody is owed it.
  if not v_card then
    if nullif(btrim(coalesce(p_account_name, '')), '') is null or char_length(btrim(p_account_name)) > 70 then
      raise exception 'Give the name on the account.' using errcode = '22023';
    end if;
    if v_sort !~ '^[0-9]{6}$' then
      raise exception 'A sort code is six digits.' using errcode = '22023';
    end if;
    if v_account !~ '^[0-9]{8}$' then
      raise exception 'An account number is eight digits.' using errcode = '22023';
    end if;
  end if;
  if v_words is not null and char_length(v_words) not between 40 and 1000 then
    raise exception 'That is not the confirmation.' using errcode = '22023';
  end if;
  v_was := public.expense_claim_items_said(p_claim);
  v_back := c.status = 'question' and c.held_status in ('checked', 'approved');
  update public.expense_claims set
    held_status = case when v_back then 'raised' else held_status end,
    checked_by = case when v_back then null else checked_by end,
    checked_at = case when v_back then null else checked_at end,
    decided_by = case when v_back then null else decided_by end,
    decided_at = case when v_back then null else decided_at end,
    church_card = v_card,
    -- Nobody is owed what the card paid. Put back to somebody's own money, it is whoever raised it who is owed.
    owed_to = case when v_card then null when c.church_card then c.raised_by else owed_to end,
    owed_to_name = case when v_card then 'Church card' when c.church_card then c.raised_by_name else owed_to_name end,
    account_name = case when v_card then '' else btrim(p_account_name) end,
    sort_code = case when not v_card then v_sort end,
    account_number = case when not v_card then v_account end,
    account_last4 = case when v_card then '' else right(v_account, 4) end,
    -- Confirmed again as changed (0404); a change from the app before that keeps the first.
    certification = coalesce(v_words, certification),
    certified_at = case when v_words is not null then now() else certified_at end,
    certified_by_name = case when v_words is not null then public.expense_person_name(uid) else certified_by_name end,
    updated_at = now()
  where id = p_claim;
  ids := public.expense_claim_put_items(p_claim, p_items, uid);
  if v_card and exists (select 1 from public.expense_claim_items i where i.claim_id = p_claim and i.kind = 'journey') then
    raise exception 'A journey is paid back by the mile, so it cannot go on a church card claim: send it as a claim of its own.' using errcode = '22023';
  end if;
  v_now := public.expense_claim_items_said(p_claim);
  -- Never the account itself: only that it was changed.
  v_changed := concat_ws(' ',
    (select 'Amount: ' || public.expense_money(c.amount_pence) || ', now ' || public.expense_money(n.amount_pence) || '.'
     from public.expense_claims n where n.id = p_claim and n.amount_pence is distinct from c.amount_pence),
    case when v_was is distinct from v_now then 'Items: ' || left(v_was, 350) || '. Now: ' || left(v_now, 350) || '.' end,
    case when v_card and not c.church_card then 'Now paid with the church card.' when c.church_card and not v_card then 'No longer paid with the church card.' end,
    case when not v_card and not c.church_card and (btrim(p_account_name), v_sort, v_account) is distinct from (c.account_name, c.sort_code, c.account_number)
         then 'Where to pay it was changed.' end);
  insert into public.expense_claim_events (claim_id, kind, by_id, by_name, note)
  values (p_claim, 'edited', uid, public.expense_person_name(uid),
          nullif(concat_ws(' ', case when v_back then 'Changed after it was ' || c.held_status || ', so it waits to be approved again.' end, nullif(v_changed, '')), ''));
  if v_back then
    perform public.expense_tell_reviewers('any', uid, p_claim,
      'Claim ' || c.number || ' was changed by ' || c.raised_by_name || ' after it was ' || c.held_status
      || ': it needs approving again once the question is answered.');
  end if;
  return jsonb_build_object('items', to_jsonb(ids));
end;
$function$;

-- 4 -- questions on a purchase request ------------------------------------------------------------
-- A question waiting for an answer: when it was asked and by whom. Its words are in the history.
alter table public.purchase_requests
  add column if not exists question_at timestamptz,
  add column if not exists question_by uuid references public.profiles(id) on delete set null;
create index if not exists purchase_requests_question_by_idx on public.purchase_requests (question_by) where question_by is not null;

-- It is over when the request moves on, answered or not; and no request is written with one already on it. Whoever writes
-- the row by hand cannot touch it: guard_purchase_request() refuses any column it does not know.
create or replace function public.purchase_question_over()
returns trigger
language plpgsql
set search_path = public
as $function$
begin
  if tg_op = 'INSERT' or new.step is distinct from old.step then
    new.question_at := null;
    new.question_by := null;
  end if;
  return new;
end;
$function$;
drop trigger if exists purchase_requests_question on public.purchase_requests;
create trigger purchase_requests_question before insert or update on public.purchase_requests
  for each row execute function public.purchase_question_over();

drop function if exists public.purchase_mail(uuid[], uuid, text, text, text);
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
  from public.purchase_request_files f where f.request_id = p_request and p_said is null;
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

-- Whoever it is with asks: the same people who may send it back.
create or replace function public.purchase_ask(p_request uuid, p_note text)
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
  update public.purchase_requests set question_at = now(), question_by = uid where id = p_request;
  insert into public.purchase_request_events (request_id, kind, by_id, by_name, note) values (p_request, 'asked', uid, public.expense_person_name(uid), v_note);
  who := array_remove(array[r.submitted_by, r.requested_by, r.responsible_id], uid);
  perform public.purchase_tell(who, uid, p_request, public.expense_person_name(uid) || ' has a question about purchase request ' || r.number || ', ' || r.item_name || ': ' || left(v_note, 120));
  perform public.purchase_mail(who, p_request, 'Question', public.expense_person_name(uid) || ' has a question about purchase request ' || r.number || '. Answer it on the request.',
    'You are sent this because you asked for it, or are responsible for it.', 'Question', v_note);
end;
$function$;

-- Whoever asked for it, sent it or is responsible for it answers; with no question waiting, it is a message to whoever
-- the request is with.
create or replace function public.purchase_answer(p_request uuid, p_note text)
returns void
language plpgsql
security definer
set search_path = public
as $function$
declare
  uid uuid := auth.uid();
  r public.purchase_requests%rowtype;
  v_note text := nullif(btrim(coalesce(p_note, '')), '');
  answers boolean;
  who uuid[];
begin
  select * into r from public.purchase_requests where id = p_request for update;
  if not found or uid is null or public.account_is_blocked(uid) or not coalesce(uid = any (array_remove(array[r.submitted_by, r.requested_by, r.responsible_id], null)), false) then
    raise exception 'This is for whoever asked for it, or is responsible for it.' using errcode = '42501';
  end if;
  if r.step is null or r.step not in ('head', 'second', 'buying') then raise exception 'This is settled already.' using errcode = '22023'; end if;
  if v_note is null or char_length(v_note) > 1000 then raise exception 'Write something, under 1,000 characters.' using errcode = '22023'; end if;
  answers := r.question_at is not null;
  who := case
    when answers and r.question_by is not null then array[r.question_by]
    when r.step = 'head' then array(select h from public.purchase_head_people(p_request) h)
    when r.step = 'second' then array(select h from public.purchase_second_people(p_request) h)
    else array(select h from public.named_holders('buy.purchase') h) end;
  if cardinality(who) = 0 then who := array(select o.user_id from public.app_owner o); end if;
  who := array_remove(who, uid);
  update public.purchase_requests set question_at = null, question_by = null where id = p_request;
  insert into public.purchase_request_events (request_id, kind, by_id, by_name, note)
  values (p_request, case when answers then 'answered' else 'message' end, uid, public.expense_person_name(uid), v_note);
  perform public.purchase_tell(who, uid, p_request, public.expense_person_name(uid) || case when answers then ' answered about' else ' wrote about' end || ' purchase request ' || r.number || ', ' || r.item_name || ': ' || left(v_note, 120));
  perform public.purchase_mail(who, p_request, case when answers then 'Answer' else 'Message' end,
    public.expense_person_name(uid) || case when answers then ' answered the question about' else ' wrote about' end || ' purchase request ' || r.number || '. It waits on you.',
    'You are sent this because the request is with you.', case when answers then 'Answer' else 'Message' end, v_note);
end;
$function$;

-- What a change changed, while the Head has it or as one sent back is sent again; and into the inventory.
create or replace function public.purchase_request_note_edit()
returns trigger
language plpgsql
security definer
set search_path = public
as $function$
declare
  v_changed text;
begin
  -- The database's own changes, like an account that goes, are nobody's.
  if not exists (select 1 from public.profiles p where p.id = auth.uid()) then return null; end if;
  if new.step = 'head' and old.step in ('head', 'declined') then
    select string_agg(k || ': ' || coalesce(left(nullif(btrim(was), ''), 150), 'nothing') || ', now ' || coalesce(left(nullif(btrim(is_now), ''), 150), 'nothing') || '.', E'\n' order by n)
      into v_changed
    from (values
      (1, 'What', old.item_name, new.item_name),
      (2, 'How many', old.quantity::text, new.quantity::text),
      (3, 'Price of one', public.expense_money((old.estimated_cost * 100)::integer), public.expense_money((new.estimated_cost * 100)::integer)),
      (4, 'Specification', old.specs, new.specs),
      (5, 'Why', old.reason, new.reason),
      (6, 'Responsible', old.responsible_name, new.responsible_name),
      (7, 'Where it will be kept', old.location, new.location),
      (8, 'Insurance or protection', old.insurance, new.insurance),
      (9, 'Link', old.product_url, new.product_url),
      (10, 'Where to buy', old.supplier, new.supplier)
    ) x(n, k, was, is_now)
    where coalesce(btrim(was), '') is distinct from coalesce(btrim(is_now), '');
    if v_changed is not null then
      insert into public.purchase_request_events (request_id, kind, by_id, by_name, note)
      values (new.id, 'edited', auth.uid(), public.expense_person_name(auth.uid()), v_changed);
    end if;
  end if;
  if new.step = 'bought' and new.inventory_item_id is not null and old.inventory_item_id is null then
    insert into public.purchase_request_events (request_id, kind, by_id, by_name)
    values (new.id, 'in_inventory', auth.uid(), public.expense_person_name(auth.uid()));
  end if;
  return null;
end;
$function$;

-- 5 -- everybody who had a part in it is emailed once it is bought ---------------------------------
create or replace function public.purchase_bought(p_request uuid, p_paid numeric, p_note text default null)
returns void
language plpgsql
security definer
set search_path = public
as $function$
declare
  uid uuid := auth.uid();
  r public.purchase_requests%rowtype;
  who uuid[];
  v_note text := nullif(btrim(coalesce(p_note, '')), '');
  said text;
begin
  select * into r from public.purchase_requests where id = p_request for update;
  if not found or not public.may(uid, 'buy.purchase') then
    raise exception 'Buying this is for the Purchasing Team.' using errcode = '42501';
  end if;
  if r.step is distinct from 'buying' then raise exception 'This is not waiting to be bought.' using errcode = '22023'; end if;
  if p_paid is null or p_paid <= 0 or p_paid > 1000000 then raise exception 'Say what was paid.' using errcode = '22023'; end if;
  if char_length(v_note) > 1000 then raise exception 'Keep the note under 1,000 characters.' using errcode = '22023'; end if;
  if v_note is null and round(p_paid, 2) > r.head_total then
    raise exception 'That is more than the % approved. Say why in the note.', public.expense_money((r.head_total * 100)::integer) using errcode = '22023';
  end if;
  if not exists (select 1 from public.purchase_request_files f where f.request_id = p_request and f.kind = 'receipt') then
    raise exception 'Add the receipt first.' using errcode = '22023';
  end if;
  update public.purchase_requests set step = 'bought', status = 'purchased', bought_by = uid, bought_at = now(), paid_total = round(p_paid, 2), bought_note = v_note where id = p_request;
  insert into public.purchase_request_events (request_id, kind, by_id, by_name, note) values (p_request, 'bought', uid, public.expense_person_name(uid), v_note);
  said := public.expense_person_name(uid) || ' bought ' || r.item_name || case when r.quantity > 1 then ' × ' || r.quantity else '' end || ' for ' || public.expense_money((p_paid * 100)::integer) || ' (purchase request ' || r.number || ').';
  who := array(
    select u.user_id from public.user_roles u where u.department_id = r.department_id and u.role_type in ('department_head', 'assisting_head')
    union select r.head_by
    union select h from public.named_holders('buy.approve') h
    union select h from public.named_holders('buy.office') h
    -- The Purchasing Team, whoever asked for it and whoever is responsible for it (0420).
    union select h from public.named_holders('buy.purchase') h
    union select r.submitted_by union select r.requested_by union select r.responsible_id
    union select u.user_id from public.user_roles u where u.role_type = 'pastor');
  perform public.purchase_mail(who, p_request, 'Bought', said, 'You are sent this because you asked for it, are responsible for it, lead the team it is for, or are a Secondary Approver, a Pastor, on the Purchasing Team or in the Church Office.');
  perform public.purchase_tell(who, uid, p_request, said);
end;
$function$;

-- 6 -- who may call what --------------------------------------------------------------------------
revoke all on function public.names_listed(uuid[]) from public, anon, authenticated;
revoke all on function public.expense_claim_items_said(uuid) from public, anon, authenticated;
revoke all on function public.expense_claim_card_closed() from public, anon, authenticated;
revoke all on function public.purchase_mail(uuid[], uuid, text, text, text, text, text) from public, anon, authenticated;
revoke all on function public.purchase_ask(uuid, text) from public, anon;
grant execute on function public.purchase_ask(uuid, text) to authenticated;
revoke all on function public.purchase_answer(uuid, text) from public, anon;
grant execute on function public.purchase_answer(uuid, text) to authenticated;

notify pgrst, 'reload schema';
select public.migration_done(420, '0420_final_approvers_questions_and_who_was_told', '99eaae82ec43c0c07e9bb1b8379bdb56af41e631675a38a9fa5a1c373cac629c');
