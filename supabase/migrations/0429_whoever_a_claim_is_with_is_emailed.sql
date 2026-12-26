-- Whoever a claim is with is emailed.
--
-- A purchase request is emailed to everybody on its next step. A claim was emailed only to people who had listed an
-- address on the Expense Claims page: one of the two final approvers, and one Team Head in thirteen. The Owner,
-- 26 December 2026: "Every approver. Like purchases: whoever the claim is with now gets an email."

-- Who a claim is with now: whoever has the next thing to do on it. The same people expense_claim_stages() names.
create or replace function public.expense_claim_with(p_claim uuid)
returns setof uuid
language sql
stable
security definer
set search_path = public
as $function$
  with c as (
    select x.*, x.status = 'raised' and exists (select 1 from public.expense_claim_first_people(x.id)) as with_team
    from public.expense_claims x where x.id = p_claim
  ),
  finals as materialized (
    select h as id from c cross join lateral public.named_holders('claims.decide') h
    where h is distinct from c.raised_by and h is distinct from c.owed_to and h is distinct from c.checked_by
  ),
  payers as materialized (
    select h as id from c cross join lateral public.named_holders('claims.handle') h
    where h is distinct from c.raised_by and h is distinct from c.owed_to and h is distinct from c.decided_by
  )
  -- A question, with whoever raised it.
  select c.raised_by from c where c.status = 'question' and c.raised_by is not null
  union
  select f from c cross join lateral public.expense_claim_first_people(c.id) f where c.with_team
  union
  -- The final approvers; also while a Team Head has asked them to choose a stand-in.
  select p.id from c cross join public.profiles p
  where ((c.status in ('raised', 'checked') and not c.with_team) or (c.with_team and c.stand_in_status = 'asked'))
    and (p.id in (select id from finals)
         -- With nobody on the list left to ask, whoever else may.
         or (not exists (select 1 from finals) and public.may(p.id, 'claims.decide')
             and p.id is distinct from c.raised_by and p.id is distinct from c.owed_to and p.id is distinct from c.checked_by))
  union
  select p.id from c cross join public.profiles p
  where c.status = 'approved' and not c.church_card
    and (p.id in (select id from payers)
         or (not exists (select 1 from payers) and (public.may(p.id, 'claims.handle') or public.may(p.id, 'claims.decide'))
             and p.id is distinct from c.raised_by and p.id is distinct from c.owed_to and p.id is distinct from c.decided_by))
$function$;

CREATE OR REPLACE FUNCTION public.expense_claim_emails_for(p_ids uuid[])
 RETURNS TABLE(notification_id uuid, emails text[], body text, reference_id uuid, claim_number integer, user_id uuid, files jsonb, claim jsonb)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select n.id, array_agg(t.email order by t.email), n.body, n.reference_id, c.number, n.user_id,
    -- The claim's receipts this person has not been emailed yet, oldest first; every one for a copy they asked
    -- for (0350). Only for somebody who may read the claim.
    coalesce((
      select jsonb_agg(jsonb_build_object('id', f.id, 'path', f.path, 'name', f.file_name, 'mime', f.mime, 'bytes', f.bytes) order by f.created_at)
      from public.expense_claim_files f
      where f.claim_id = c.id
        and public.expense_claim_readable(n.user_id, c.id)
        -- A proof of payment shows the account it went to, so it is not for whoever only approves first.
        and (f.kind is distinct from 'payment_proof' or public.expense_claim_reads_bank(n.user_id, c.id))
        and (exists (select 1 from public.expense_claim_copies k where k.notification_id = n.id)
             or not exists (select 1 from public.expense_claim_file_emails s where s.file_id = f.id and s.user_id = n.user_id))
    ), '[]'::jsonb),
    -- What the email is about, for whoever may read the claim. Never the sort code or account number.
    case when c.id is not null and public.expense_claim_readable(n.user_id, c.id) then jsonb_build_object(
      'number', c.number, 'status', c.status, 'amount', public.expense_money(c.amount_pence),
      'raised_by', c.raised_by_name, 'owed_to', c.owed_to_name, 'owed_is_guest', c.owed_guest is not null,
      'for_somebody', not c.church_card and c.owed_to is distinct from c.raised_by,
      'church_card', c.church_card,
      'team', c.team_name, 'spent_on', c.spent_on, 'what_for', c.what_for, 'raised_on', (c.created_at at time zone public.church_timezone())::date,
      'receipts', (select count(*) from public.expense_claim_files f where f.claim_id = c.id and f.kind is distinct from 'payment_proof'),
      -- Item by item (0403), when there is more than one or it is a journey.
      'items', coalesce((
        select jsonb_agg(jsonb_build_object('kind', i.kind, 'label', public.expense_item_label(i), 'spent_on', i.spent_on,
                                            'amount', public.expense_money(i.amount_pence), 'rate_note', i.rate_note)
               order by i.position, i.created_at)
        from public.expense_claim_items i where i.claim_id = c.id
      ), '[]'::jsonb),
      'reject_reason', c.reject_reason,
      -- The account to pay into, as much as the church has said an email may show, and only to whoever deals with claims.
      'bank', case
        when c.church_card then null
        when not public.expense_claims_sees_all(n.user_id) then null
        else (select case s.expense_claim_email_bank
                when 'none' then null
                when 'full' then jsonb_build_object('name', c.account_name, 'last4', c.account_last4, 'sort_code', c.sort_code, 'account_number', c.account_number)
                else jsonb_build_object('name', c.account_name, 'last4', c.account_last4)
              end
              from public.app_settings s limit 1)
      end
    ) end
  from public.notifications n
  left join public.expense_claims c on c.id = n.reference_id
  cross join lateral (
    -- To the addresses they listed on the page (0345), which get everything.
    select l.email from public.expense_claim_email_to l where l.user_id = n.user_id
    union
    -- Else, when the claim is with them now, to the one on their account (0429). A change to a claim they have been
    -- told of already is the bell's alone, as on a purchase request.
    select p.email from public.profiles p
    where p.id = n.user_id and nullif(btrim(p.email), '') is not null
      and not exists (select 1 from public.expense_claim_email_to l where l.user_id = n.user_id)
      and not (c.update_told_at is not distinct from n.created_at and n.body like 'Claim % was updated: %')
      and n.user_id in (select w from public.expense_claim_with(c.id) w)) t
  where n.id = any (p_ids)
    and n.type = 'expense_claim'
    and not exists (select 1 from public.account_blocks k where k.user_id = n.user_id)
    -- Sent the whole record in the same moment (0416): one email, not two.
    and not exists (select 1 from public.staff_mail m
                    where m.to_user = n.user_id and m.claim_id = c.id and m.created_at = n.created_at)
  -- Each is its table's key, so every other column of the two may be read beside them.
  group by n.id, c.id
$function$;

revoke all on function public.expense_claim_with(uuid) from public, anon, authenticated;
revoke all on function public.expense_claim_emails_for(uuid[]) from public, anon, authenticated;
do $$
begin
  if exists (select 1 from pg_roles where rolname = 'service_role') then
    grant execute on function public.expense_claim_emails_for(uuid[]) to service_role;
  end if;
end $$;

notify pgrst, 'reload schema';
select public.migration_done(429, '0429_whoever_a_claim_is_with_is_emailed', '02a255faff3006fb7f8fc268059fa6309c8f20f8e692636fa608dac761ddfebc');
