-- The last email reaches everybody who had a part.
--
-- A bought request and a paid claim are emailed to the people on their lists. Somebody who approved without being on one,
-- as the Owner may, was left out of it.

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
    -- Whoever sent it, checked it, approved it or bought it, on a list or not: the Owner may do any of them (0428).
    union select e.by_id from public.purchase_request_events e where e.request_id = p_request and e.kind in ('sent', 'head_approved', 'approved', 'bought')
    union select h from public.named_holders('buy.approve') h
    union select h from public.named_holders('buy.office') h
    -- The Purchasing Team, whoever asked for it and whoever is responsible for it (0420).
    union select h from public.named_holders('buy.purchase') h
    union select r.submitted_by union select r.requested_by union select r.responsible_id
    union select u.user_id from public.user_roles u where u.role_type = 'pastor');
  perform public.purchase_mail(who, p_request, 'Bought', said, 'You are sent this because you asked for it, approved it, are responsible for it, lead the team it is for, or are a Secondary Approver, a Pastor, on the Purchasing Team or in the Church Office.');
  perform public.purchase_tell(who, uid, p_request, said);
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
      -- Whoever gave the final approval, on the list or not (0428).
      union all select c.decided_by, 3 where not p_proof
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

revoke all on function public.purchase_bought(uuid, numeric, text) from public, anon;
grant execute on function public.purchase_bought(uuid, numeric, text) to authenticated;
revoke all on function public.expense_claim_mail_record(uuid, boolean) from public, anon, authenticated;

notify pgrst, 'reload schema';
select public.migration_done(428, '0428_the_last_email_reaches_whoever_approved', '1a7790a8280580165b41a8b5d0f9b7f2ad71c30f6b6c1a4b5673e572f8990f00');
