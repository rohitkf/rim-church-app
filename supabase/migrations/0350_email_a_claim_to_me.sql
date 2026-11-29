/*
 * Email a claim to me (0345, 0347).
 *
 * The Owner, 29 November 2026: "Do we have resend email option in case
 * email didn't go through?" There was none. A receipt an email failed to
 * carry is not marked sent, so it rides the next email about the claim,
 * but nothing goes until the claim moves. The Owner chose a button that
 * sends a claim to the presser's own addresses only: nobody can fill
 * somebody else's inbox.
 *
 * expense_claim_email_me() writes an ordinary claims notification to the
 * caller, which push-notify already turns into an email (0291, 0345), and
 * notes it in expense_claim_copies, so expense_claim_emails_for() attaches
 * every receipt, not only those not sent before. The bank details follow
 * the church's setting and the caller's standing, as in any claim email.
 * Once a claim per person per two minutes; addresses first.
 */

create table if not exists public.expense_claim_copies (
  notification_id uuid primary key references public.notifications(id) on delete cascade,
  created_at timestamptz not null default now()
);
comment on table public.expense_claim_copies is
  'Claims notifications that are a copy somebody asked for (0350): their email carries every receipt. Written by expense_claim_email_me(); nobody reads it directly.';
alter table public.expense_claim_copies enable row level security;
revoke all on public.expense_claim_copies from anon, authenticated;

create or replace function public.expense_claim_email_me(p_claim uuid)
returns integer
language plpgsql
security definer
set search_path = public
as $function$
declare
  uid uuid := auth.uid();
  c public.expense_claims%rowtype;
  n integer;
  note uuid;
begin
  if uid is null then
    raise exception 'Sign in first.' using errcode = '42501';
  end if;
  select * into c from public.expense_claims where id = p_claim;
  if not found or not public.expense_claim_readable(uid, p_claim) then
    raise exception 'That claim is not there.' using errcode = 'P0002';
  end if;
  select count(*) into n from public.expense_claim_email_to where user_id = uid;
  if n = 0 then
    raise exception 'Add an address under Email me about claims first.' using errcode = '22023';
  end if;
  if exists (select 1 from public.expense_claim_copies k join public.notifications x on x.id = k.notification_id
             where x.user_id = uid and x.reference_id = p_claim and k.created_at > now() - interval '2 minutes') then
    raise exception 'It went a moment ago; give it a minute to arrive.' using errcode = '22023';
  end if;
  insert into public.notifications (user_id, type, reference_id, body)
  values (uid, 'expense_claim', p_claim, format('A copy of expense claim %s (%s), as you asked.', c.number, public.expense_money(c.amount_pence)))
  returning id into note;
  insert into public.expense_claim_copies (notification_id) values (note);
  return n;
end;
$function$;

revoke all on function public.expense_claim_email_me(uuid) from public, anon;
grant execute on function public.expense_claim_email_me(uuid) to authenticated;

-- Every receipt for a copy somebody asked for; otherwise as 0347.
create or replace function public.expense_claim_emails_for(p_ids uuid[])
returns table (notification_id uuid, emails text[], body text, reference_id uuid, claim_number integer, user_id uuid, files jsonb, claim jsonb)
language sql
stable
security definer
set search_path = public
as $function$
  select n.id, array_agg(t.email order by t.email), n.body, n.reference_id, c.number, n.user_id,
    -- The claim's receipts this person has not been emailed yet, oldest first; every one for a copy they asked
    -- for (0350). Only for somebody who may read the claim.
    coalesce((
      select jsonb_agg(jsonb_build_object('id', f.id, 'path', f.path, 'name', f.file_name, 'mime', f.mime, 'bytes', f.bytes) order by f.created_at)
      from public.expense_claim_files f
      where f.claim_id = c.id
        and public.expense_claim_readable(n.user_id, c.id)
        and (exists (select 1 from public.expense_claim_copies k where k.notification_id = n.id)
             or not exists (select 1 from public.expense_claim_file_emails s where s.file_id = f.id and s.user_id = n.user_id))
    ), '[]'::jsonb),
    -- What the email is about, for whoever may read the claim. Never the sort code or account number.
    case when c.id is not null and public.expense_claim_readable(n.user_id, c.id) then jsonb_build_object(
      'number', c.number, 'status', c.status, 'amount', public.expense_money(c.amount_pence),
      'raised_by', c.raised_by_name, 'owed_to', c.owed_to_name, 'owed_is_guest', c.owed_guest is not null,
      'for_somebody', c.owed_to is distinct from c.raised_by,
      'team', c.team_name, 'spent_on', c.spent_on, 'what_for', c.what_for, 'raised_on', (c.created_at at time zone public.church_timezone())::date,
      'receipts', (select count(*) from public.expense_claim_files f where f.claim_id = c.id),
      'reject_reason', c.reject_reason,
      -- The account to pay into, as much as the church has said an email may show, and only to whoever deals with claims.
      'bank', case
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
  join public.expense_claim_email_to t on t.user_id = n.user_id
  left join public.expense_claims c on c.id = n.reference_id
  where n.id = any (p_ids)
    and n.type = 'expense_claim'
    and not exists (select 1 from public.account_blocks k where k.user_id = n.user_id)
  -- Each is its table's key, so every other column of the two may be read beside them.
  group by n.id, c.id
$function$;

notify pgrst, 'reload schema';
select public.migration_done(350, '0350_email_a_claim_to_me', '1fa2357513b3f597e0988e962c6fb58018865190a67bdc62e174f23ff29a12d5');
