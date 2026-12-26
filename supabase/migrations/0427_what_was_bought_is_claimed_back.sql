-- What was bought for a purchase request can be claimed back, and no email about either is lost.
--
-- 1. Whoever paid for it themselves claims it from the request: the claim keeps which request it is for, belongs to the
--    request's team, and goes along the usual approvals. One request is claimed back once: a claim not approved, or
--    withdrawn, leaves it free.
-- 2. An email the sender never answered for is asked for again, every five minutes for a day.
-- 3. An approved request with nobody to buy it tells the Owner, and a paid claim's email opens that claim.

alter table public.expense_claims add column if not exists purchase_id uuid references public.purchase_requests(id) on delete set null;
create index if not exists expense_claims_purchase_idx on public.expense_claims (purchase_id) where purchase_id is not null;

alter table public.purchase_request_events drop constraint if exists purchase_request_events_kind_check;
alter table public.purchase_request_events add constraint purchase_request_events_kind_check check (kind in ('sent', 'edited', 'head_approved', 'approved', 'declined', 'back_head', 'back_second', 'bought', 'file_added',
                  'asked', 'answered', 'message', 'in_inventory', 'not_inventory', 'emailed', 'email_failed', 'claimed'));

-- Whether somebody may claim a bought request back: they had a part in it, or are the Owner, and may raise claims.
create or replace function public.purchase_claimable(uid uuid, p_request uuid)
returns boolean
language sql
stable
security definer
set search_path to 'public'
as $function$
  select uid is not null and not public.account_is_blocked(uid) and public.may(uid, 'claims.raise') and exists (
    select 1 from public.purchase_requests r
    where r.id = p_request and r.step = 'bought'
      and (uid in (r.bought_by, r.requested_by, r.submitted_by, r.responsible_id)
           or exists (select 1 from public.app_owner o where o.user_id = uid)))
$function$;

-- One claim a request, whether it is raised or put back from Recently deleted. The request is held while it looks, so two
-- people pressing at once are one after the other.
create or replace function public.expense_claim_once_a_purchase()
returns trigger
language plpgsql
security definer
set search_path to 'public'
as $function$
declare
  v_number integer;
begin
  perform 1 from public.purchase_requests r where r.id = new.purchase_id for update;
  if not found then
    -- Deleted since: the claim stands without it.
    new.purchase_id := null;
    return new;
  end if;
  select c.number into v_number from public.expense_claims c where c.purchase_id = new.purchase_id and c.status <> 'rejected' and c.id <> new.id limit 1;
  if v_number is not null and new.status <> 'rejected' then
    raise exception 'This is claimed back already, on expense claim %.', v_number using errcode = '22023';
  end if;
  return new;
end;
$function$;
drop trigger if exists expense_claims_once_a_purchase on public.expense_claims;
create trigger expense_claims_once_a_purchase before insert on public.expense_claims
  for each row when (new.purchase_id is not null) execute function public.expense_claim_once_a_purchase();

drop function if exists public.expense_claim_raise_items(uuid, uuid, uuid, jsonb, text, text, text, boolean, text, boolean);
CREATE OR REPLACE FUNCTION public.expense_claim_raise_items(p_department uuid, p_owed_to uuid, p_owed_guest uuid, p_items jsonb, p_account_name text, p_sort_code text, p_account_number text, p_hold boolean DEFAULT false, p_certification text DEFAULT NULL::text, p_church_card boolean DEFAULT false, p_purchase uuid DEFAULT NULL::uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  uid uuid := auth.uid();
  -- Who the money goes to: an account (yourself unless said), or nobody's account when it is a guest's.
  -- or nobody at all, when the church's own card paid (0413).
  v_card boolean := coalesce(p_church_card, false);
  owed uuid := case when p_owed_guest is null and not coalesce(p_church_card, false) then coalesce(p_owed_to, auth.uid()) end;
  guest_name text;
  v_sort text := public.expense_digits(p_sort_code);
  v_account text := public.expense_digits(p_account_number);
  team text;
  claim uuid;
  ids uuid[];
  v_words text := nullif(btrim(coalesce(p_certification, '')), '');
begin
  if uid is null then
    raise exception 'Sign in first.' using errcode = '42501';
  end if;
  if not public.may(uid, 'claims.raise') then
    raise exception 'Raising expense claims is not open to you.' using errcode = '42501';
  end if;
  -- For something a purchase request asked for (0427): the claim is the request's team's, whoever bought it.
  if p_purchase is not null then
    if not public.purchase_claimable(uid, p_purchase) then
      raise exception 'Only whoever bought it, asked for it or is responsible for it can claim it back, once it is bought.' using errcode = '42501';
    end if;
    p_department := (select r.department_id from public.purchase_requests r where r.id = p_purchase);
  end if;
  -- Its team is who approves it first (0416), so somebody on a team cannot leave the team out and go past its Head.
  if p_department is null and not public.expense_claims_sees_all(uid)
     and (exists (select 1 from public.department_members m where m.user_id = uid)
          or exists (select 1 from public.user_roles r where r.user_id = uid and r.department_id is not null)) then
    raise exception 'Choose the team it was for: its Head approves it first.' using errcode = '22023';
  end if;
  if p_department is not null then
    select d.name into team from public.departments d where d.id = p_department;
    if team is null then
      raise exception 'That team is not there any more.' using errcode = '22023';
    end if;
    if p_purchase is null and not public.expense_on_team(uid, p_department) and not public.expense_claims_sees_all(uid) then
      raise exception 'You can only claim for a team you are on.' using errcode = '42501';
    end if;
  end if;
  if v_card then
    if p_owed_to is not null or p_owed_guest is not null then
      raise exception 'The church card paid, so nobody is owed it.' using errcode = '22023';
    end if;
  elsif p_owed_guest is not null then
    if p_owed_to is not null then
      raise exception 'A claim is owed to one person: somebody with an account, or a guest.' using errcode = '22023';
    end if;
    select btrim(coalesce(g.title || ' ', '') || g.name) into guest_name
    from public.guests g where g.id = p_owed_guest and g.became_member is null;
    if guest_name is null then
      raise exception 'That guest is not on the guest list, or has an account now: choose them by name instead.' using errcode = '22023';
    end if;
  elsif owed <> uid then
    if p_department is null then
      raise exception 'Say which team it was for, to claim for somebody else.' using errcode = '22023';
    end if;
    if not public.expense_on_team(owed, p_department) then
      raise exception 'They are not on that team.' using errcode = '22023';
    end if;
    -- Named as owed it, a Head no longer approves it: so nobody they lead may name them, and go past them (0416).
    if not public.expense_claims_sees_all(uid)
       and exists (select 1 from public.user_roles r where r.user_id = owed and r.department_id = p_department and r.role_type in ('department_head', 'assisting_head'))
       and not exists (select 1 from public.user_roles r where r.user_id = uid and r.department_id = p_department and r.role_type in ('department_head', 'assisting_head')) then
      raise exception '% leads this team and approves its claims, so they send this one themselves.', public.expense_person_name(owed) using errcode = '22023';
    end if;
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

  -- Its amount, date and words come from its items, a moment later.
  insert into public.expense_claims (
    raised_by, raised_by_name, owed_to, owed_guest, owed_to_name, department_id, team_name,
    amount_pence, spent_on, what_for, account_name, sort_code, account_number, account_last4, church_card, purchase_id, announced_at
  ) values (
    uid, public.expense_person_name(uid), owed, p_owed_guest, case when v_card then 'Church card' else coalesce(guest_name, public.expense_person_name(owed)) end, p_department, team,
    1, public.church_today(), 'Items', case when v_card then '' else btrim(p_account_name) end, case when not v_card then v_sort end,
    case when not v_card then v_account end, case when v_card then '' else right(v_account, 4) end, v_card, p_purchase, null
  )
  returning id into claim;
  ids := public.expense_claim_put_items(claim, p_items, uid);
  if v_card and exists (select 1 from public.expense_claim_items i where i.claim_id = claim and i.kind = 'journey') then
    raise exception 'A journey is paid back by the mile, so it cannot go on a church card claim: send it as a claim of its own.' using errcode = '22023';
  end if;
  -- Its raiser's word that it is true (0404), as they ticked it.
  if v_words is not null then
    update public.expense_claims
       set certification = v_words, certified_at = now(), certified_by_name = public.expense_person_name(uid)
     where id = claim;
  end if;

  insert into public.expense_claim_events (claim_id, kind, by_id, by_name)
  values (claim, 'raised', uid, public.expense_person_name(uid));
  if p_purchase is not null then
    insert into public.purchase_request_events (request_id, kind, by_id, by_name, note)
    select p_purchase, 'claimed', uid, public.expense_person_name(uid), 'Expense claim ' || c.number || ', ' || public.expense_money(c.amount_pence)
    from public.expense_claims c where c.id = claim;
  end if;

  -- Told now, or — when receipts are still to come — once they are on it (expense_claim_announce).
  if not coalesce(p_hold, false) then
    perform public.expense_claim_tell_new(claim);
  end if;
  return jsonb_build_object('claim', claim, 'items', to_jsonb(ids));
end;
$function$;

CREATE OR REPLACE FUNCTION public.expense_claim_route(p_department uuid, p_owed_to uuid DEFAULT NULL::uuid, p_categories uuid[] DEFAULT NULL::uuid[])
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select jsonb_build_object(
    -- Who its categories go to before the raiser's own team (0421).
    'category', coalesce((
      select jsonb_agg(jsonb_build_object('name', t.name, 'people', t.people) order by t.position, t.name) from (
        select k.name, k.position, public.asked_names(null, k.id, array_agg(x.id)) as people
        from public.expense_claim_categories k
        cross join lateral public.expense_category_people(k.id) x(id)
        where k.id = any(p_categories) and x.id is distinct from auth.uid() and x.id is distinct from p_owed_to
        group by k.id, k.name, k.position) t), '[]'::jsonb),
    'first', coalesce((
      select jsonb_agg(n order by n) from (
        select distinct public.expense_person_name(r.user_id) as n
        from public.user_roles r
        where not public.is_head_of(auth.uid(), p_department) and r.department_id = p_department and r.role_type in ('department_head', 'assisting_head')
          and r.user_id is distinct from auth.uid() and r.user_id is distinct from p_owed_to
          and not public.account_is_blocked(r.user_id)) s), '[]'::jsonb),
    'final', to_jsonb(public.asked_names('claims.decide', null, coalesce(
      (select array_agg(h) from public.named_holders('claims.decide') h where h is distinct from auth.uid() and h is distinct from p_owed_to),
      (select array_agg(p.id) from public.profiles p
       where p.id is distinct from auth.uid() and p.id is distinct from p_owed_to and public.may(p.id, 'claims.decide'))))),
    -- Who somebody they lead may not name as owed it: expense_claim_raise() refuses, so the form does not offer them.
    'not_owed', coalesce((
      select jsonb_agg(distinct r.user_id)
      from public.user_roles r
      where r.department_id = p_department and r.role_type in ('department_head', 'assisting_head')
        and not public.expense_claims_sees_all(auth.uid())
        and not exists (select 1 from public.user_roles me where me.user_id = auth.uid() and me.department_id = p_department and me.role_type in ('department_head', 'assisting_head'))), '[]'::jsonb))
  where auth.uid() is not null and public.may(auth.uid(), 'claims.raise')
    and (public.expense_on_team(auth.uid(), p_department) or public.expense_claims_sees_all(auth.uid())
         -- Claiming back what they bought for a team they are not on (0427).
         or exists (select 1 from public.purchase_requests r where r.department_id = p_department and r.step = 'bought' and public.purchase_claimable(auth.uid(), r.id)))
$function$;

drop function if exists public.purchase_stages();
CREATE OR REPLACE FUNCTION public.purchase_stages()
 RETURNS TABLE(request_id uuid, head_people text[], second_people text[], buy_people text[], mine boolean, claim jsonb)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  with owner_ as (select exists (select 1 from public.app_owner o where o.user_id = auth.uid()) as is_owner),
  buyers as materialized (select h as id from public.named_holders('buy.purchase') h),
  approvers as materialized (select h as id from public.named_holders('buy.approve') h)
  select r.id,
    -- Its team's Heads by name; with none to ask it goes to the approvers, as their list says them (0422).
    case when exists (select 1 from public.purchase_head_people(r.id) h join public.user_roles u on u.user_id = h
                      where u.department_id = r.department_id and u.role_type in ('department_head', 'assisting_head'))
      then (select array_agg(public.expense_person_name(h) order by public.expense_person_name(h)) from public.purchase_head_people(r.id) h)
      else public.asked_names('buy.approve', null, array(select h from public.purchase_head_people(r.id) h))
    end,
    public.asked_names('buy.approve', null, array(select a.id from approvers a
      where a.id is distinct from r.requested_by and a.id is distinct from r.submitted_by and a.id is distinct from r.head_by)),
    public.asked_names('buy.purchase', null, array(select b.id from buyers b)),
    case r.step
      when 'head' then auth.uid() in (select h from public.purchase_head_people(r.id) h) or (select is_owner from owner_)
      when 'second' then (select is_owner from owner_)
        or (public.may(auth.uid(), 'buy.approve') and auth.uid() is distinct from r.requested_by and auth.uid() is distinct from r.submitted_by
            and auth.uid() is distinct from r.head_by)
      when 'buying' then public.may(auth.uid(), 'buy.purchase')
      else false
    end,
    -- The claim that asks for it back (0427): one not approved, or withdrawn, leaves it free to be claimed again.
    (select jsonb_build_object('id', c.id, 'number', c.number, 'by', c.raised_by_name, 'status', c.status, 'opens', public.expense_claim_readable(auth.uid(), c.id))
     from public.expense_claims c where c.purchase_id = r.id and c.status <> 'rejected' limit 1)
  from public.purchase_requests r
  where r.step is not null and public.purchase_readable(auth.uid(), r.id)
$function$;

create or replace function public.purchase_approve(p_request uuid, p_note text default null)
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
  if not found or not public.may(uid, 'buy.approve') then
    raise exception 'Approving this is for the Secondary Approvers.' using errcode = '42501';
  end if;
  if r.step is distinct from 'second' then
    raise exception 'This is not waiting for that approval.' using errcode = '22023';
  end if;
  if (uid = r.head_by or uid = r.requested_by or uid = r.submitted_by) and not exists (select 1 from public.app_owner o where o.user_id = uid) then
    raise exception 'You asked for this or checked its price, so somebody else approves it.' using errcode = '42501';
  end if;
  if char_length(v_note) > 1000 then raise exception 'Keep the note under 1,000 characters.' using errcode = '22023'; end if;
  -- `status` stays 'requested' until it is bought: an app from before this puts anything 'approved' in the inventory itself.
  update public.purchase_requests set step = 'buying', second_by = uid, second_at = now(), second_note = v_note, decided_by = uid, decided_at = now() where id = p_request;
  insert into public.purchase_request_events (request_id, kind, by_id, by_name, note) values (p_request, 'approved', uid, public.expense_person_name(uid), v_note);
  who := array(select h from public.named_holders('buy.purchase') h);
  -- With nobody on that list it waits on the Owner, who is told, as at every other step.
  if cardinality(who) = 0 then who := array(select o.user_id from public.app_owner o); end if;
  said := 'Purchase request ' || r.number || ' is approved and ready to buy: ' || r.item_name || case when r.quantity > 1 then ' × ' || r.quantity else '' end || ', ' || public.expense_money((r.head_total * 100)::integer) || '.';
  perform public.purchase_tell(who, uid, p_request, said);
  perform public.purchase_mail(who, p_request, 'To buy', said, 'You are sent this because you are on the Purchasing Team''s list.');
  perform public.purchase_tell(array[r.submitted_by, r.requested_by, r.head_by], uid, p_request, 'Purchase request ' || r.number || ' for ' || r.item_name || ' was approved by ' || public.expense_person_name(uid) || '. The Purchasing Team will buy it.');
end;
$function$;

CREATE OR REPLACE FUNCTION public.expense_claim_mail_record(p_claim uuid, p_proof boolean)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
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
  v_team := not p_proof and exists (select 1 from public.expense_claim_events e where e.claim_id = p_claim and e.kind in ('first_approved', 'category_approved'));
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
      -- Whoever approved it for its categories (0421), and whoever else was asked to.
      union all select e.by_id, 3 from public.expense_claim_events e where v_team and e.claim_id = p_claim and e.kind = 'category_approved'
      union all select p, 3 from unnest(c.category_ok) k cross join lateral public.expense_category_people(k) p where v_team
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
            (10, 'Claim', c.number::text),
            (20, 'Amount', public.expense_money(c.amount_pence)),
            (30, 'Raised by', c.raised_by_name),
            (40, case when c.church_card then 'Paid with' else 'Paid to' end,
                case when c.church_card then 'The church card' else c.owed_to_name || case when p.part < 3 then v_account else '' end end),
            (50, 'Team', coalesce(c.team_name, 'None')),
            (60, 'What for', c.what_for),
            (61, 'Approved for', (select string_agg(distinct e.note || ', by ' || e.by_name, '; ') from public.expense_claim_events e
                                where v_team and e.claim_id = p_claim and e.kind = 'category_approved')),
            (70, 'First approval', coalesce(public.expense_person_name(c.checked_by), 'Not needed: no Team Head for this claim')),
            (80, 'Final approval', coalesce(public.expense_person_name(c.decided_by), 'Unknown')),
            (90, case when c.church_card then 'Closed by' else 'Marked paid by' end,
                coalesce(public.expense_person_name(case when c.church_card then c.closed_by else c.paid_by end), 'Unknown'))
          ) l(n, k, v) where v is not null),
        'button', 'Open the claim',
        'path', '/expenses?claim=' || p_claim,
        'why', case p.part when 1 then 'You are sent this because you are on the final approvers'' list for expense claims.'
                           when 2 then 'You are sent this because you raised this claim.'
                           else 'You are sent this because this claim came to you or your team to approve.' end),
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

-- Asked for again: what the sender never said it had sent. Each carries its own id to the email service, so one that did
-- go is not sent twice.
create or replace function public.staff_mail_again()
returns integer
language plpgsql
security definer
set search_path to 'public'
as $function$
declare
  ids uuid[];
  target text;
  key text;
begin
  select array_agg(m.id) into ids from (
    select s.id from public.staff_mail s
    where s.sent_at is null and s.failed is null and s.created_at between now() - interval '1 day' and now() - interval '5 minutes'
    order by s.created_at limit 20) m;
  if ids is null or to_regprocedure('net.http_post(text,jsonb,jsonb,jsonb,integer)') is null or to_regclass('vault.decrypted_secrets') is null then
    return 0;
  end if;
  execute $q$
    select (select decrypted_secret from vault.decrypted_secrets where name = 'push_notify_url'),
           (select decrypted_secret from vault.decrypted_secrets where name = 'push_notify_key')
  $q$ into target, key;
  if coalesce(target, '') = '' or coalesce(key, '') = '' then
    return 0;
  end if;
  execute $q$ select net.http_post(url := $1, body := $2, headers := $3, timeout_milliseconds := 30000) $q$
    using target, jsonb_build_object('mail', to_jsonb(ids)), jsonb_build_object('Content-Type', 'application/json', 'Authorization', 'Bearer ' || key);
  return cardinality(ids);
end;
$function$;

do $cron$
begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.unschedule(jobid) from cron.job where jobname = 'staff-mail-again';
    perform cron.schedule('staff-mail-again', '*/5 * * * *', 'select public.staff_mail_again()');
  end if;
end;
$cron$;

revoke all on function public.purchase_claimable(uuid, uuid) from public, anon, authenticated;
revoke all on function public.expense_claim_once_a_purchase() from public, anon, authenticated;
revoke all on function public.staff_mail_again() from public, anon, authenticated;
revoke all on function public.expense_claim_mail_record(uuid, boolean) from public, anon, authenticated;
revoke all on function public.expense_claim_raise_items(uuid, uuid, uuid, jsonb, text, text, text, boolean, text, boolean, uuid) from public, anon;
grant execute on function public.expense_claim_raise_items(uuid, uuid, uuid, jsonb, text, text, text, boolean, text, boolean, uuid) to authenticated;
revoke all on function public.expense_claim_route(uuid, uuid, uuid[]) from public, anon;
grant execute on function public.expense_claim_route(uuid, uuid, uuid[]) to authenticated;
revoke all on function public.purchase_stages() from public, anon;
grant execute on function public.purchase_stages() to authenticated;
revoke all on function public.purchase_approve(uuid, text) from public, anon;
grant execute on function public.purchase_approve(uuid, text) to authenticated;

notify pgrst, 'reload schema';
select public.migration_done(427, '0427_what_was_bought_is_claimed_back', '5fd393155c031de2d2f82f711c216803f9139ffe84296be70faa88a6d2e7f254');
