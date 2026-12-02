-- 0358: a guest is emailed where their claim stands, and can look it up.
--
-- The Owner, 2 December 2026: a claim raised for somebody who is not in the
-- app — a visiting preacher, a guest musician — may carry their email
-- address, optional. They are emailed as it moves (sent, approved, paid, not
-- approved, withdrawn), each email with a link to a plain status page that
-- needs no account, the way a registration's ticket page works.
--
--   * expense_claims.payee_email: a guest's claims only, set by whoever
--     raised it (or the Owner) through expense_claim_set_payee_email().
--   * expense_claims.status_token: thirty-two hex characters from
--     gen_random_uuid(), the only thing in the link. Made for every claim;
--     the page answers for a guest's claim only.
--   * expense_claim_status_view(token): anon's, a few plain facts — the
--     claim's number, who it is for, how much, what for, where it stands and
--     when it was paid. No bank details but the last four digits once paid,
--     no reasons, no receipts, nobody's notes.
--   * expense_claim_payee_news: one row an email to send, written by
--     triggers on the claim (so every way a claim moves is covered, today's
--     functions and tomorrow's), with what the email says copied in, so a
--     deleted claim can still say it was withdrawn. Its insert hands the
--     ids to push-notify, as notifications do (0291); pg_net only sends
--     once the transaction commits. Nobody reads it but the service role.

-- 1 -- the address and the link ------------------------------------------------------------
alter table public.expense_claims
  add column if not exists payee_email text check (payee_email is null or (char_length(payee_email) <= 254 and payee_email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$')),
  add column if not exists status_token text default replace(gen_random_uuid()::text, '-', '');
update public.expense_claims set status_token = replace(gen_random_uuid()::text, '-', '') where status_token is null;
alter table public.expense_claims alter column status_token set not null;
create unique index if not exists expense_claims_status_token on public.expense_claims (status_token);

create or replace function public.expense_claim_set_payee_email(p_claim uuid, p_email text)
returns void
language plpgsql
security definer
set search_path = public
as $function$
declare
  uid uuid := auth.uid();
  c public.expense_claims%rowtype;
  address text := nullif(lower(btrim(coalesce(p_email, ''))), '');
begin
  if uid is null then
    raise exception 'Sign in first.' using errcode = '42501';
  end if;
  select * into c from public.expense_claims where id = p_claim for update;
  if not found then
    raise exception 'That claim is not there.' using errcode = '22023';
  end if;
  if c.raised_by is distinct from uid and not exists (select 1 from public.app_owner o where o.user_id = uid) then
    raise exception 'Only whoever raised the claim gives the guest''s email.' using errcode = '42501';
  end if;
  if c.owed_guest is null then
    raise exception 'Only a claim for a guest takes their email: anybody in the app is told there.' using errcode = '22023';
  end if;
  if c.status in ('closed', 'rejected') then
    raise exception 'This claim is finished.' using errcode = '22023';
  end if;
  if address is not null and (char_length(address) > 254 or address !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$') then
    raise exception 'That is not an email address.' using errcode = '22023';
  end if;
  if address is not distinct from c.payee_email then
    return;
  end if;
  update public.expense_claims set payee_email = address, updated_at = now() where id = p_claim;
  insert into public.expense_claim_events (claim_id, kind, by_id, by_name, note)
  values (p_claim, 'edited', uid, public.expense_person_name(uid),
          case when address is null then 'The guest''s email was taken off.' else 'The guest''s email: ' || address end);
end;
$function$;
revoke all on function public.expense_claim_set_payee_email(uuid, text) from public, anon;
grant execute on function public.expense_claim_set_payee_email(uuid, text) to authenticated;

-- 2 -- the status page --------------------------------------------------------------------------
create or replace function public.expense_claim_status_view(p_token text)
returns jsonb
language sql
stable
security definer
set search_path = public
as $function$
  select jsonb_build_object(
    'number', c.number,
    'payee', c.owed_to_name,
    'raised_by', c.raised_by_name,
    'amount_pence', c.amount_pence,
    'what_for', c.what_for,
    'category', k.name,
    'spent_on', c.spent_on,
    'raised_on', (c.created_at at time zone 'Europe/London')::date,
    'stage', case
      when c.status in ('paid', 'closed') then 'paid'
      when c.status = 'approved' then 'approved'
      when c.status = 'rejected' then 'not_approved'
      when c.status = 'question' then 'question'
      else 'waiting' end,
    'paid_on', (c.paid_at at time zone 'Europe/London')::date,
    'account_last4', case when c.status in ('paid', 'closed') then c.account_last4 end)
  from public.expense_claims c
  left join public.expense_claim_categories k on k.id = c.category_id
  where p_token ~ '^[0-9a-f]{32}$'
    and c.status_token = p_token
    and c.owed_guest is not null
    and c.announced_at is not null
$function$;
revoke all on function public.expense_claim_status_view(text) from public;
grant execute on function public.expense_claim_status_view(text) to anon, authenticated;

-- 3 -- the emails to send -------------------------------------------------------------------------
create table if not exists public.expense_claim_payee_news (
  id uuid primary key default gen_random_uuid(),
  claim_id uuid,
  kind text not null check (kind in ('sent', 'approved', 'paid', 'not_approved', 'withdrawn')),
  email text not null,
  facts jsonb not null,
  created_at timestamptz not null default now(),
  sent_at timestamptz,
  failed text
);
alter table public.expense_claim_payee_news enable row level security;
revoke all on public.expense_claim_payee_news from anon, authenticated;

-- What an email says, from the claim as it is now.
create or replace function public.expense_claim_payee_facts(c public.expense_claims)
returns jsonb
language sql
stable
security definer
set search_path = public
as $function$
  select jsonb_build_object(
    'number', c.number,
    'payee', c.owed_to_name,
    'raised_by', c.raised_by_name,
    'amount', public.expense_money(c.amount_pence),
    'what_for', c.what_for,
    'token', c.status_token,
    'account_last4', c.account_last4)
$function$;
revoke all on function public.expense_claim_payee_facts(public.expense_claims) from public, anon, authenticated;

create or replace function public.expense_claim_payee_news_on_change()
returns trigger
language plpgsql
security definer
set search_path = public
as $function$
declare
  kind text;
begin
  if tg_op = 'DELETE' then
    -- Removed before it was paid: they are told it was withdrawn.
    if old.payee_email is not null and old.announced_at is not null and old.status not in ('paid', 'closed', 'rejected') then
      insert into public.expense_claim_payee_news (claim_id, kind, email, facts)
      values (old.id, 'withdrawn', old.payee_email, public.expense_claim_payee_facts(old));
    end if;
    return old;
  end if;

  if new.payee_email is null or new.announced_at is null then
    return new;
  end if;
  if old.announced_at is null or new.payee_email is distinct from old.payee_email then
    kind := 'sent';                  -- told now, or given a new address: where it stands, and the link
  elsif new.status is distinct from old.status then
    kind := case
      when new.status = 'approved' and old.status <> 'question' then 'approved'   -- not an answered question
      when new.status = 'paid' then 'paid'
      when new.status = 'rejected' then 'not_approved'
    end;
  end if;
  if kind is not null then
    insert into public.expense_claim_payee_news (claim_id, kind, email, facts)
    values (new.id, kind, new.payee_email, public.expense_claim_payee_facts(new));
  end if;
  return new;
end;
$function$;

drop trigger if exists expense_claims_payee_news on public.expense_claims;
create trigger expense_claims_payee_news
  after update of status, payee_email, announced_at on public.expense_claims
  for each row execute function public.expense_claim_payee_news_on_change();
drop trigger if exists expense_claims_payee_news_gone on public.expense_claims;
create trigger expense_claims_payee_news_gone
  before delete on public.expense_claims
  for each row execute function public.expense_claim_payee_news_on_change();

-- Hand the new rows to push-notify, as push_send() hands it notifications (0291).
create or replace function public.expense_claim_payee_news_send()
returns trigger
language plpgsql
security definer
set search_path = public
as $function$
declare
  ids uuid[];
  target text;
  key text;
begin
  select array_agg(n.id) into ids from added n;
  if coalesce(cardinality(ids), 0) = 0 then return null; end if;
  if to_regprocedure('net.http_post(text,jsonb,jsonb,jsonb,integer)') is null then return null; end if;
  if to_regclass('vault.decrypted_secrets') is not null then
    execute $q$
      select (select decrypted_secret from vault.decrypted_secrets where name = 'push_notify_url'),
             (select decrypted_secret from vault.decrypted_secrets where name = 'push_notify_key')
    $q$ into target, key;
  end if;
  if coalesce(target, '') = '' or coalesce(key, '') = '' then
    perform public.push_note_failures('A guest''s claim email could not go: Vault has no push_notify_url or push_notify_key.');
    return null;
  end if;
  execute $q$ select net.http_post(url := $1, body := $2, headers := $3, timeout_milliseconds := 30000) $q$
    using target,
          jsonb_build_object('payee', to_jsonb(ids)),
          jsonb_build_object('Content-Type', 'application/json', 'Authorization', 'Bearer ' || key);
  return null;
end;
$function$;
revoke all on function public.expense_claim_payee_news_send() from public, anon, authenticated;

drop trigger if exists expense_claim_payee_news_send on public.expense_claim_payee_news;
create trigger expense_claim_payee_news_send
  after insert on public.expense_claim_payee_news
  referencing new table as added
  for each statement execute function public.expense_claim_payee_news_send();

-- push-notify's two questions: what to send, and how it went.
create or replace function public.expense_claim_payee_news_for(p_ids uuid[])
returns table (id uuid, kind text, email text, facts jsonb)
language sql
stable
security definer
set search_path = public
as $function$
  select n.id, n.kind, n.email, n.facts
  from public.expense_claim_payee_news n
  where n.id = any (p_ids) and n.sent_at is null and n.failed is null
  order by n.created_at
$function$;

create or replace function public.expense_claim_payee_news_done(p_id uuid, p_ok boolean, p_detail text default null)
returns void
language sql
security definer
set search_path = public
as $function$
  update public.expense_claim_payee_news
     set sent_at = case when p_ok then now() end,
         failed = case when p_ok then null else left(coalesce(p_detail, 'not sent'), 300) end
   where id = p_id;
  -- Kept a month, for looking into; then gone.
  delete from public.expense_claim_payee_news where created_at < now() - interval '30 days';
$function$;

revoke all on function public.expense_claim_payee_news_for(uuid[]) from public, anon, authenticated;
revoke all on function public.expense_claim_payee_news_done(uuid, boolean, text) from public, anon, authenticated;
do $grant$
begin
  if exists (select 1 from pg_roles where rolname = 'service_role') then
    grant execute on function public.expense_claim_payee_news_for(uuid[]) to service_role;
    grant execute on function public.expense_claim_payee_news_done(uuid, boolean, text) to service_role;
  end if;
end
$grant$;

notify pgrst, 'reload schema';
select public.migration_done(358, '0358_a_guest_is_emailed_where_their_claim_stands', '394f9c743e84fccc399ff7fe077cb6c7b010216bb2165287bb3e388ee8340d86');
