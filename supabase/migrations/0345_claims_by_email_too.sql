/*
 * Expense claims by email as well (0343).
 *
 * The Owner, 29 November 2026: "Pastor also mentioned that he should be
 * notified via email to all the emails he has listed or entered". So
 * whoever opens Expense Claims keeps a short list of addresses of their
 * own, on that page, and every `expense_claim` notification they are sent
 * goes to each of them too — a new claim, one checked and ready to
 * approve, an answer to their question, one paid and ready to close.
 *
 * Nobody else's list can be read or changed: a person reads their own
 * rows, and writes them only through set_expense_claim_emails(), which
 * holds them to five well-formed addresses and to somebody who may open
 * the page. An email carries what the bell says and a link, never bank
 * details.
 *
 * It travels with the push (0291): push-notify is already handed every
 * notification a transaction writes, and asks expense_claim_emails_for()
 * — the service role's alone — which of them go to an address. A test
 * from the page is an ordinary notification to yourself, so it proves the
 * whole way, bell, phone and inbox.
 */

create table if not exists public.expense_claim_email_to (
  user_id uuid not null references public.profiles(id) on delete cascade,
  email text not null check (email = lower(email) and email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' and char_length(email) <= 254),
  created_at timestamptz not null default now(),
  primary key (user_id, email)
);
comment on table public.expense_claim_email_to is
  'The addresses a person has asked their expense claim notifications to be emailed to (0345). Their own to read; written through set_expense_claim_emails().';

alter table public.expense_claim_email_to enable row level security;
revoke all on public.expense_claim_email_to from anon, authenticated;
grant select on public.expense_claim_email_to to authenticated;
drop policy if exists expense_claim_email_to_read on public.expense_claim_email_to;
create policy expense_claim_email_to_read on public.expense_claim_email_to for select to authenticated
  using (user_id = auth.uid());

drop trigger if exists expense_claim_email_to_live on public.expense_claim_email_to;
create trigger expense_claim_email_to_live after insert or update or delete on public.expense_claim_email_to
  for each statement execute function public.live_table_changed();

-- Your own list, all at once: what is given replaces what was there.
create or replace function public.set_expense_claim_emails(p_emails text[])
returns integer
language plpgsql
security definer
set search_path = public
as $function$
declare
  uid uuid := auth.uid();
  cleaned text[];
  bad text;
begin
  if uid is null then
    raise exception 'Sign in first.' using errcode = '42501';
  end if;
  if not (public.may(uid, 'claims.raise') or public.expense_claims_sees_all(uid)) then
    raise exception 'Expense claims are not open to you.' using errcode = '42501';
  end if;
  select coalesce(array_agg(distinct lower(btrim(e))), '{}') into cleaned
  from unnest(coalesce(p_emails, '{}')) e where btrim(e) <> '';
  if cardinality(cleaned) > 5 then
    raise exception 'Five addresses at most.' using errcode = '22023';
  end if;
  select e into bad from unnest(cleaned) e where e !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' or char_length(e) > 254 limit 1;
  if bad is not null then
    raise exception '% is not an email address.', bad using errcode = '22023';
  end if;
  delete from public.expense_claim_email_to where user_id = uid and email <> all (cleaned);
  insert into public.expense_claim_email_to (user_id, email)
  select uid, e from unnest(cleaned) e
  on conflict do nothing;
  return cardinality(cleaned);
end;
$function$;

-- A test: an ordinary claims notification to yourself, so it goes the whole way.
create or replace function public.expense_claim_email_test()
returns integer
language plpgsql
security definer
set search_path = public
as $function$
declare
  uid uuid := auth.uid();
  n integer;
begin
  if uid is null then
    raise exception 'Sign in first.' using errcode = '42501';
  end if;
  select count(*) into n from public.expense_claim_email_to where user_id = uid;
  if n = 0 then
    raise exception 'Add an address first.' using errcode = '22023';
  end if;
  if exists (select 1 from public.notifications x where x.user_id = uid and x.type = 'expense_claim'
             and x.reference_id is null and x.created_at > now() - interval '2 minutes') then
    raise exception 'A test went a moment ago; give it a minute to arrive.' using errcode = '22023';
  end if;
  insert into public.notifications (user_id, type, reference_id, body)
  values (uid, 'expense_claim', null, 'A test of expense claim emails. If this reached your inbox, claims will too.');
  return n;
end;
$function$;

-- For push-notify only: of these notifications, the claims ones that go to an address, and where.
create or replace function public.expense_claim_emails_for(p_ids uuid[])
returns table (notification_id uuid, emails text[], body text, reference_id uuid, claim_number integer)
language sql
stable
security definer
set search_path = public
as $function$
  select n.id, array_agg(t.email order by t.email), n.body, n.reference_id, c.number
  from public.notifications n
  join public.expense_claim_email_to t on t.user_id = n.user_id
  left join public.expense_claims c on c.id = n.reference_id
  where n.id = any (p_ids)
    and n.type = 'expense_claim'
    and not exists (select 1 from public.account_blocks k where k.user_id = n.user_id)
  group by n.id, n.body, n.reference_id, c.number
$function$;

revoke all on function public.set_expense_claim_emails(text[]) from public, anon;
grant execute on function public.set_expense_claim_emails(text[]) to authenticated;
revoke all on function public.expense_claim_email_test() from public, anon;
grant execute on function public.expense_claim_email_test() to authenticated;
revoke all on function public.expense_claim_emails_for(uuid[]) from public, anon, authenticated;
do $grant$
begin
  if exists (select 1 from pg_roles where rolname = 'service_role') then
    grant execute on function public.expense_claim_emails_for(uuid[]) to service_role;
  end if;
end
$grant$;

notify pgrst, 'reload schema';
select public.migration_done(345, '0345_claims_by_email_too', 'cb8b5d3f8332dc2ab11ff72459b21295d81c8672c2e39ba8b7e3da8bcb33d2fa');
