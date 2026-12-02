-- 0359: deleted, but not gone — a recycle bin for thirty days.
--
-- The Owner, 2 December 2026: "in case we delete things accidentally".
-- An expense claim, a call request or a diary entry that is deleted goes
-- into `recycle_bin` — the row and everything that hangs off it, as it was
-- — and can be put back, number, history and all, for thirty days; then a
-- nightly job empties what is older. Deleting still says what it did
-- (whoever is told is told), and putting back says so too.
--
--   * Nothing else reads the bin: every function, job and page that reads
--     claims, requests or diaries goes on seeing only what is there. The
--     bin is closed to everybody; recycle_bin_list() and
--     recycle_bin_restore() are the way in, each asking who may.
--   * Who may put one back: whoever deleted it; whoever it is about (a
--     claim's raiser, a request's asker, a diary's keeper); and, for a
--     claim, whoever decides claims, for a diary, whoever may open others'
--     (diary.others); the Owner always.
--   * A claim's receipts stay in the bucket, under the claim's id, while it
--     is in the bin: so it comes back with them. Once the bin lets go of it,
--     expense_receipt_orphans() names the files nothing points at, and the
--     app removes them through storage (a file is removed through storage,
--     not SQL: 0287) the next time somebody who decides claims opens the page.
--   * A diary entry is deleted straight from the table, so a trigger puts it
--     in the bin; a claim and a request through their functions, restated
--     here. A request cleared after ninety days (0353) is not binned.

-- 1 -- the bin ---------------------------------------------------------------------------------
create table if not exists public.recycle_bin (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('expense_claim', 'call_request', 'diary_entry')),
  item_id uuid not null,
  label text not null,
  about uuid[] not null default '{}',
  data jsonb not null,
  deleted_at timestamptz not null default now(),
  deleted_by uuid,
  deleted_by_name text
);
create index if not exists recycle_bin_item on public.recycle_bin (kind, item_id, deleted_at desc);
alter table public.recycle_bin enable row level security;
revoke all on public.recycle_bin from anon, authenticated;

-- Whether this person may see, and put back, this row.
create or replace function public.recycle_bin_may(uid uuid, b public.recycle_bin)
returns boolean
language sql
stable
security definer
set search_path = public
as $function$
  select uid is not null
     and not public.account_is_blocked(uid)
     and (
       exists (select 1 from public.app_owner o where o.user_id = uid)
       or b.deleted_by = uid
       or uid = any (b.about)
       or (b.kind = 'expense_claim' and public.may(uid, 'claims.decide'))
       or (b.kind = 'diary_entry' and public.may(uid, 'diary.others')
           and not exists (select 1 from public.app_owner o where o.user_id = (b.data->>'owner_id')::uuid))
     )
$function$;
revoke all on function public.recycle_bin_may(uuid, public.recycle_bin) from public, anon, authenticated;

-- What this person may put back, of one kind, newest first.
create or replace function public.recycle_bin_list(p_kind text)
returns table (id uuid, kind text, item_id uuid, label text, deleted_at timestamptz, deleted_by_name text, kept_until timestamptz)
language sql
stable
security definer
set search_path = public
as $function$
  select b.id, b.kind, b.item_id, b.label, b.deleted_at, b.deleted_by_name, b.deleted_at + interval '30 days'
  from public.recycle_bin b
  where b.kind = p_kind and public.recycle_bin_may(auth.uid(), b)
  order by b.deleted_at desc
  limit 100
$function$;
revoke all on function public.recycle_bin_list(text) from public, anon;
grant execute on function public.recycle_bin_list(text) to authenticated;

-- 2 -- deleting a claim puts it in the bin ------------------------------------------------------
-- Restated whole from 0348: its receipts are no longer removed first (they wait with it), and it is
-- copied into the bin, with its receipts' rows, its history and who has been emailed which receipt.
create or replace function public.expense_claim_delete(p_claim uuid)
returns void
language plpgsql
security definer
set search_path = public
as $function$
declare
  uid uuid := auth.uid();
  c public.expense_claims%rowtype;
  me text;
begin
  if uid is null then
    raise exception 'Sign in first.' using errcode = '42501';
  end if;
  select * into c from public.expense_claims where id = p_claim for update;
  if not found then
    raise exception 'That claim is not there.' using errcode = '22023';
  end if;
  if not public.expense_claim_may_delete(uid, p_claim) then
    raise exception 'This claim is not yours to remove.' using errcode = '42501';
  end if;

  me := public.expense_person_name(uid);
  if c.raised_by = uid then
    perform public.expense_tell_reviewers('any', uid, p_claim,
      me || ' withdrew expense claim ' || c.number || ' (' || public.expense_money(c.amount_pence) || ').');
  else
    perform public.expense_tell(c.raised_by, uid, p_claim,
      'Your expense claim ' || c.number || ' (' || public.expense_money(c.amount_pence) || ') was removed by ' || me || '.');
  end if;

  insert into public.recycle_bin (kind, item_id, label, about, data, deleted_by, deleted_by_name)
  values (
    'expense_claim', c.id,
    'Claim ' || c.number || ' · ' || public.expense_money(c.amount_pence) || ' · ' || left(c.what_for, 80)
      || case when c.owed_to_name is distinct from c.raised_by_name then ' · for ' || c.owed_to_name else '' end,
    array_remove(array[c.raised_by], null),
    jsonb_build_object(
      'claim', to_jsonb(c),
      'files', coalesce((select jsonb_agg(to_jsonb(f)) from public.expense_claim_files f where f.claim_id = c.id), '[]'::jsonb),
      'events', coalesce((select jsonb_agg(to_jsonb(e)) from public.expense_claim_events e where e.claim_id = c.id), '[]'::jsonb),
      'file_emails', coalesce((select jsonb_agg(to_jsonb(m)) from public.expense_claim_file_emails m
                               join public.expense_claim_files f on f.id = m.file_id where f.claim_id = c.id), '[]'::jsonb)),
    uid, me);

  delete from public.expense_claims where id = p_claim;
end;
$function$;

-- 3 -- deleting a call request puts it in the bin ---------------------------------------------
-- Restated whole from 0357, with the copy into the bin.
create or replace function public.call_request_delete(p_request uuid)
returns void
language plpgsql
security definer
set search_path = public
as $function$
declare
  uid uuid := auth.uid();
  r public.call_requests%rowtype;
  said text;
begin
  if uid is null then
    raise exception 'Sign in first.' using errcode = '42501';
  end if;
  select * into r from public.call_requests where id = p_request for update;
  if not found then
    raise exception 'That request is not there.' using errcode = '22023';
  end if;
  if r.asked_by is distinct from uid and not exists (select 1 from public.app_owner o where o.user_id = uid) then
    raise exception 'Only whoever asked can delete a call request.' using errcode = '42501';
  end if;
  -- Still open: whoever said they would call, or everybody it went to, need not call now.
  if r.status in ('waiting', 'taken') then
    said := r.asked_by_name || ' deleted their call request: no need to call.';
    if r.taken_by is not null then
      perform public.call_tell(r.taken_by, uid, p_request, said);
    else
      insert into public.notifications (user_id, type, reference_id, body)
      select t, 'call_request', p_request, said
      from public.call_takers() t where t is distinct from uid;
    end if;
  end if;
  insert into public.recycle_bin (kind, item_id, label, about, data, deleted_by, deleted_by_name)
  values (
    'call_request', r.id,
    'Request ' || r.number || ' · ' || left(r.about, 80),
    array_remove(array[r.asked_by], null),
    jsonb_build_object(
      'request', to_jsonb(r),
      'events', coalesce((select jsonb_agg(to_jsonb(e)) from public.call_request_events e where e.request_id = r.id), '[]'::jsonb)),
    uid, public.expense_person_name(uid));
  delete from public.call_requests where id = p_request;
end;
$function$;

-- 4 -- a diary entry deleted goes into the bin -------------------------------------------------
create or replace function public.diary_entry_to_bin()
returns trigger
language plpgsql
security definer
set search_path = public
as $function$
begin
  -- Only what somebody deletes: a keeper's account going takes its diary with it, and that is not binned.
  if auth.uid() is not null then
    insert into public.recycle_bin (kind, item_id, label, about, data, deleted_by, deleted_by_name)
    values (
      'diary_entry', old.id,
      old.title || ' · ' || to_char(old.starts_at at time zone 'Europe/London', 'FMDy FMDD FMMon YYYY'),
      array[old.owner_id],
      to_jsonb(old),
      auth.uid(), public.expense_person_name(auth.uid()));
  end if;
  return old;
end;
$function$;
drop trigger if exists diary_entries_to_bin on public.diary_entries;
create trigger diary_entries_to_bin before delete on public.diary_entries
  for each row execute function public.diary_entry_to_bin();

-- 5 -- putting one back -------------------------------------------------------------------------
-- By its bin row (the Recently deleted list) or by what it was (Undo, just after deleting).
create or replace function public.recycle_bin_restore(p_id uuid)
returns text
language plpgsql
security definer
set search_path = public
as $function$
declare
  uid uuid := auth.uid();
  b public.recycle_bin%rowtype;
  c public.expense_claims%rowtype;
  r public.call_requests%rowtype;
  me text;
begin
  if uid is null then
    raise exception 'Sign in first.' using errcode = '42501';
  end if;
  select * into b from public.recycle_bin where id = p_id for update;
  if not found then
    raise exception 'That is no longer in Recently deleted.' using errcode = '22023';
  end if;
  if not public.recycle_bin_may(uid, b) then
    raise exception 'That is not yours to put back.' using errcode = '42501';
  end if;
  me := public.expense_person_name(uid);

  begin
    case b.kind
      when 'expense_claim' then
        c := jsonb_populate_record(null::public.expense_claims, b.data->'claim');
        insert into public.expense_claims overriding system value select (c).*;
        insert into public.expense_claim_files select * from jsonb_populate_recordset(null::public.expense_claim_files, b.data->'files');
        insert into public.expense_claim_events overriding system value
          select * from jsonb_populate_recordset(null::public.expense_claim_events, b.data->'events');
        insert into public.expense_claim_file_emails
          select m.* from jsonb_populate_recordset(null::public.expense_claim_file_emails, b.data->'file_emails') m
          where exists (select 1 from public.profiles p where p.id = m.user_id);
        insert into public.expense_claim_events (claim_id, kind, by_id, by_name, note)
        values (c.id, 'edited', uid, me, 'Put back after being deleted.');
        if c.raised_by is distinct from uid then
          perform public.expense_tell(c.raised_by, uid, c.id,
            'Your expense claim ' || c.number || ' (' || public.expense_money(c.amount_pence) || ') was put back by ' || me || '.');
        else
          perform public.expense_tell_reviewers('any', uid, c.id,
            me || ' put back expense claim ' || c.number || ' (' || public.expense_money(c.amount_pence) || ').');
        end if;
        -- A guest who was told it was withdrawn is told it is back.
        if c.payee_email is not null and c.announced_at is not null and c.status not in ('paid', 'closed', 'rejected') then
          insert into public.expense_claim_payee_news (claim_id, kind, email, facts)
          values (c.id, 'sent', c.payee_email, public.expense_claim_payee_facts(c));
        end if;
      when 'call_request' then
        r := jsonb_populate_record(null::public.call_requests, b.data->'request');
        insert into public.call_requests overriding system value select (r).*;
        insert into public.call_request_events overriding system value
          select * from jsonb_populate_recordset(null::public.call_request_events, b.data->'events');
        if r.status in ('waiting', 'taken') then
          if r.taken_by is not null then
            perform public.call_tell(r.taken_by, uid, r.id, r.asked_by_name || ' put back their call request: it still needs a call.');
          else
            insert into public.notifications (user_id, type, reference_id, body)
            select t, 'call_request', r.id, r.asked_by_name || ' put back their call request: it still needs a call.'
            from public.call_takers() t where t is distinct from uid;
          end if;
        end if;
      when 'diary_entry' then
        insert into public.diary_entries select * from jsonb_populate_record(null::public.diary_entries, b.data);
    end case;
  exception
    when unique_violation then
      raise exception 'It is already back.' using errcode = '22023';
    when foreign_key_violation then
      raise exception 'It can’t be put back: somebody or something it names is no longer in the app.' using errcode = '22023';
  end;

  delete from public.recycle_bin where id = p_id;
  return b.kind;
end;
$function$;
revoke all on function public.recycle_bin_restore(uuid) from public, anon;
grant execute on function public.recycle_bin_restore(uuid) to authenticated;

-- Undo: the newest bin row for what was just deleted.
create or replace function public.recycle_bin_restore_item(p_kind text, p_item uuid)
returns text
language sql
security definer
set search_path = public
as $function$
  select public.recycle_bin_restore(
    (select b.id from public.recycle_bin b where b.kind = p_kind and b.item_id = p_item order by b.deleted_at desc limit 1))
$function$;
revoke all on function public.recycle_bin_restore_item(text, uuid) from public, anon;
grant execute on function public.recycle_bin_restore_item(text, uuid) to authenticated;

-- 6 -- emptied after thirty days ------------------------------------------------------------------
create or replace function public.empty_recycle_bin()
returns integer
language sql
security definer
set search_path = public
as $function$
  with gone as (
    delete from public.recycle_bin where deleted_at < now() - interval '30 days' returning 1
  )
  select count(*)::integer from gone
$function$;
revoke all on function public.empty_recycle_bin() from public, anon, authenticated;

do $cron$
begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.unschedule(jobid) from cron.job where jobname = 'empty-recycle-bin';
    perform cron.schedule('empty-recycle-bin', '50 3 * * *', 'select public.empty_recycle_bin()');
  end if;
end
$cron$;

-- 7 -- receipts nothing points at -------------------------------------------------------------------
-- A claim gone from the table and the bin leaves its files; whoever decides claims may remove them.
create or replace function public.expense_receipt_orphans()
returns setof text
language plpgsql
stable
security definer
set search_path = public
as $function$
begin
  if not public.may(auth.uid(), 'claims.decide') or to_regclass('storage.objects') is null then
    return;
  end if;
  return query execute $q$
    select o.name from storage.objects o
    where o.bucket_id = 'expense-receipts'
      and o.name ~ '^[0-9a-f-]{36}/'
      and o.created_at < now() - interval '1 hour'
      and not exists (select 1 from public.expense_claims c where c.id = split_part(o.name, '/', 1)::uuid)
      and not exists (select 1 from public.recycle_bin b where b.kind = 'expense_claim' and b.item_id = split_part(o.name, '/', 1)::uuid)
    limit 200
  $q$;
end;
$function$;
revoke all on function public.expense_receipt_orphans() from public, anon;
grant execute on function public.expense_receipt_orphans() to authenticated;

create or replace function public.expense_receipt_is_orphan(p_name text)
returns boolean
language sql
stable
security definer
set search_path = public
as $function$
  select p_name ~ '^[0-9a-f-]{36}/'
     and not exists (select 1 from public.expense_claims c where c.id = split_part(p_name, '/', 1)::uuid)
     and not exists (select 1 from public.recycle_bin b where b.kind = 'expense_claim' and b.item_id = split_part(p_name, '/', 1)::uuid)
$function$;
revoke all on function public.expense_receipt_is_orphan(text) from public, anon;
grant execute on function public.expense_receipt_is_orphan(text) to authenticated;

do $buckets$
begin
  if to_regclass('storage.buckets') is not null then
    drop policy if exists expense_receipts_delete on storage.objects;
    create policy expense_receipts_delete on storage.objects
      for delete to authenticated using (
        bucket_id = 'expense-receipts'
        and name ~ '^[0-9a-f-]{36}/'
        and (
          public.expense_claim_may_delete(auth.uid(), split_part(name, '/', 1)::uuid)
          or (public.may(auth.uid(), 'claims.decide') and public.expense_receipt_is_orphan(name))
        )
      );
  end if;
end $buckets$;

notify pgrst, 'reload schema';
select public.migration_done(359, '0359_a_recycle_bin_for_thirty_days', '6a59a1e193c2d0ada9e086b2212cfdd7eca30a04fea10434b319f5745ef02ddf');
