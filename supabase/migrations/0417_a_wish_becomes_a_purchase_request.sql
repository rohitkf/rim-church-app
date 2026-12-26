-- 0417: a wish on a team's list becomes a purchase request, checked by the team, approved by others, then bought.
--
-- The Owner, 25 December 2026: anybody on a team may turn a wish into a purchase request, with what is wanted, why,
-- who is responsible for it, where it will be kept and any insurance or protection. The Team Head or an Assisting
-- Head checks the price and the link, says why it is the best and cheapest place and gives proof. One of the
-- Secondary Approvers approves it. The Purchasing Team is emailed, buys it and adds the receipt; then the Heads,
-- the Secondary Approvers, the Church Office and the Pastors are emailed the lot.
--
-- `step` is where a purchase request is; none, and the row is a wish, as every row before this was. `status` stays
-- as the app before this reads it, and moves with `step`: what used to be approved and marked bought by one person
-- no longer is, so nothing goes round the two approvals.

-- 1 -- the three lists ----------------------------------------------------------------------------
insert into public.permission_catalog (capability, role_key, reaches, default_reach) values
  ('buy.approve', 'admin', '{none,all}', 'all'),
  ('buy.approve', 'pastor', '{none,all}', 'all'),
  ('buy.approve', 'overwatch', '{none,all}', 'none'),
  ('buy.approve', 'head', '{none,all}', 'none'),
  ('buy.approve', 'assistant', '{none,all}', 'none'),
  ('buy.approve', 'coordinator', '{none,all}', 'none'),
  ('buy.approve', 'member', '{none,all}', 'none'),
  ('buy.approve', 'newcomer', '{none,all}', 'none'),
  ('buy.purchase', 'admin', '{none,all}', 'all'),
  ('buy.purchase', 'pastor', '{none,all}', 'none'),
  ('buy.purchase', 'overwatch', '{none,all}', 'none'),
  ('buy.purchase', 'head', '{none,all}', 'none'),
  ('buy.purchase', 'assistant', '{none,all}', 'none'),
  ('buy.purchase', 'coordinator', '{none,all}', 'none'),
  ('buy.purchase', 'member', '{none,all}', 'none'),
  ('buy.purchase', 'newcomer', '{none,all}', 'none'),
  ('buy.office', 'admin', '{none,all}', 'all'),
  ('buy.office', 'pastor', '{none,all}', 'none'),
  ('buy.office', 'overwatch', '{none,all}', 'none'),
  ('buy.office', 'head', '{none,all}', 'none'),
  ('buy.office', 'assistant', '{none,all}', 'none'),
  ('buy.office', 'coordinator', '{none,all}', 'none'),
  ('buy.office', 'member', '{none,all}', 'none'),
  ('buy.office', 'newcomer', '{none,all}', 'none')
on conflict (capability, role_key) do update set reaches = excluded.reaches, default_reach = excluded.default_reach;

-- 2 -- what a purchase request says ---------------------------------------------------------------
create sequence if not exists public.purchase_request_number;
revoke all on sequence public.purchase_request_number from anon, authenticated;

alter table public.purchase_requests
  add column if not exists step text check (step in ('head', 'second', 'buying', 'bought', 'declined')),
  add column if not exists number integer unique,
  add column if not exists specs text check (char_length(specs) <= 3000),
  add column if not exists supplier text check (char_length(supplier) <= 200),
  add column if not exists insurance text check (char_length(insurance) <= 1000),
  add column if not exists responsible_id uuid references public.profiles(id) on delete set null,
  add column if not exists responsible_name text,
  add column if not exists submitted_by uuid references public.profiles(id) on delete set null,
  add column if not exists submitted_at timestamptz,
  add column if not exists head_by uuid references public.profiles(id) on delete set null,
  add column if not exists head_at timestamptz,
  add column if not exists head_total numeric(12, 2) check (head_total > 0),
  add column if not exists head_url text check (head_url ~* '^https?://'),
  add column if not exists head_note text check (char_length(head_note) <= 2000),
  add column if not exists second_by uuid references public.profiles(id) on delete set null,
  add column if not exists second_at timestamptz,
  add column if not exists second_note text check (char_length(second_note) <= 1000),
  add column if not exists bought_by uuid references public.profiles(id) on delete set null,
  add column if not exists bought_at timestamptz,
  add column if not exists paid_total numeric(12, 2) check (paid_total > 0),
  add column if not exists bought_note text check (char_length(bought_note) <= 1000);
create index if not exists purchase_requests_responsible_idx on public.purchase_requests (responsible_id) where responsible_id is not null;
create index if not exists purchase_requests_submitted_idx on public.purchase_requests (submitted_by) where submitted_by is not null;
create index if not exists purchase_requests_head_idx on public.purchase_requests (head_by) where head_by is not null;
create index if not exists purchase_requests_second_idx on public.purchase_requests (second_by) where second_by is not null;
create index if not exists purchase_requests_bought_idx on public.purchase_requests (bought_by) where bought_by is not null;

create table if not exists public.purchase_request_files (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null references public.purchase_requests(id) on delete cascade,
  -- detail: about the thing itself. price_check: the Head's proof. receipt: from buying it.
  kind text not null check (kind in ('detail', 'price_check', 'receipt')),
  path text not null unique,
  file_name text not null,
  mime text not null,
  bytes integer not null,
  added_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);
create index if not exists purchase_request_files_request_idx on public.purchase_request_files (request_id);
create index if not exists purchase_request_files_added_by_idx on public.purchase_request_files (added_by);

create table if not exists public.purchase_request_events (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null references public.purchase_requests(id) on delete cascade,
  kind text not null check (kind in ('sent', 'edited', 'head_approved', 'approved', 'declined', 'bought', 'file_added')),
  by_id uuid references public.profiles(id) on delete set null,
  by_name text,
  note text,
  at timestamptz not null default clock_timestamp()
);
create index if not exists purchase_request_events_request_idx on public.purchase_request_events (request_id);
create index if not exists purchase_request_events_by_idx on public.purchase_request_events (by_id);

-- 3 -- who may read one ---------------------------------------------------------------------------
-- The team, as before. A purchase request, besides: whoever is responsible for it, the Secondary Approvers once it is
-- sent, the Purchasing Team once it is approved, and the Church Office once it is bought.
create or replace function public.purchase_readable(uid uuid, p_request uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $function$
  select uid is not null and not public.account_is_blocked(uid) and exists (
    select 1 from public.purchase_requests r
    where r.id = p_request
      and (uid in (r.requested_by, r.submitted_by, r.responsible_id)
           or public.may(uid, 'inv.purchase_ask', r.department_id)
           or public.may(uid, 'inv.purchase_decide', r.department_id)
           or (r.step is not null and public.may(uid, 'buy.approve'))
           or (r.step in ('buying', 'bought') and public.may(uid, 'buy.purchase'))
           or (r.step = 'bought' and public.may(uid, 'buy.office'))))
$function$;

drop policy if exists purchase_requests_flow_read on public.purchase_requests;
create policy purchase_requests_flow_read on public.purchase_requests for select to authenticated
  using (step is not null and public.purchase_readable((select auth.uid()), id));

alter table public.purchase_request_files enable row level security;
alter table public.purchase_request_events enable row level security;
revoke insert, update, delete, truncate on public.purchase_request_files, public.purchase_request_events from anon, authenticated;
revoke all on public.purchase_request_files, public.purchase_request_events from anon;
drop policy if exists purchase_request_files_read on public.purchase_request_files;
create policy purchase_request_files_read on public.purchase_request_files for select to authenticated
  using (public.purchase_readable((select auth.uid()), request_id));
drop policy if exists purchase_request_events_read on public.purchase_request_events;
create policy purchase_request_events_read on public.purchase_request_events for select to authenticated
  using (public.purchase_readable((select auth.uid()), request_id));

drop trigger if exists purchase_request_files_live on public.purchase_request_files;
create trigger purchase_request_files_live after insert or update or delete on public.purchase_request_files
  for each statement execute function public.live_table_changed();
drop trigger if exists purchase_request_events_live on public.purchase_request_events;
create trigger purchase_request_events_live after insert or update or delete on public.purchase_request_events
  for each statement execute function public.live_table_changed();

-- 4 -- what somebody may write straight onto the row ----------------------------------------------
-- Correcting one: a wish as before; a purchase request by whoever wrote or sent it, or the team's Head, until the Head has
-- approved it or once it has come back. What was approved is what is bought. Once bought, only the item it became.
drop policy if exists purchase_requests_update on public.purchase_requests;
create policy purchase_requests_update on public.purchase_requests for update to authenticated
  using (public.may(auth.uid(), 'inv.purchase_decide', department_id)
         or (requested_by = auth.uid() and status = 'requested' and step is null)
         or (auth.uid() in (requested_by, submitted_by) and step in ('head', 'declined')))
  with check (public.may(auth.uid(), 'inv.purchase_decide', department_id)
         or (requested_by = auth.uid() and status = 'requested' and step is null)
         or (auth.uid() in (requested_by, submitted_by) and step in ('head', 'declined')));

-- Removing one: a wish as before; a purchase request by whoever wrote or sent it, until the Head has approved it. After that
-- it is the church's record of what was agreed and spent, and only the Owner removes it: one approved and then sent back too.
create or replace function public.purchase_may_delete(uid uuid, p_request uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $function$
  select uid is not null and not public.account_is_blocked(uid) and exists (
    select 1 from public.purchase_requests r
    where r.id = p_request
      and ((r.step is null and (public.may(uid, 'inv.purchase_decide', r.department_id) or (r.requested_by = uid and r.status = 'requested')))
           or (r.step in ('head', 'declined') and uid in (r.requested_by, r.submitted_by)
               and not exists (select 1 from public.purchase_request_events e where e.request_id = r.id and e.kind = 'approved'))
           or exists (select 1 from public.app_owner o where o.user_id = uid)))
$function$;
drop policy if exists purchase_requests_delete on public.purchase_requests;
create policy purchase_requests_delete on public.purchase_requests for delete to authenticated
  using (public.purchase_may_delete((select auth.uid()), id));

-- A team that goes takes its wishes with it, not the church's record of what was approved and spent.
create or replace function public.purchase_request_kept()
returns trigger
language plpgsql
security definer
set search_path = public
as $function$
begin
  if old.step in ('second', 'buying', 'bought') and auth.uid() is not null and not exists (select 1 from public.app_owner o where o.user_id = auth.uid()) then
    raise exception 'Purchase request % for % is the church''s record of what was approved. Only the Owner removes it, or the team it is for.', old.number, old.item_name using errcode = '42501';
  end if;
  return old;
end;
$function$;
revoke all on function public.purchase_request_kept() from public, anon, authenticated;
drop trigger if exists purchase_requests_kept on public.purchase_requests;
create trigger purchase_requests_kept before delete on public.purchase_requests for each row execute function public.purchase_request_kept();

-- Not security definer, on purpose: it has to see who is writing. A person writing the row is `authenticated`; the
-- functions below, which are the only way a purchase request moves, are not.
create or replace function public.guard_purchase_request()
returns trigger
language plpgsql
set search_path = public
as $function$
declare
  by_hand boolean := current_user in ('authenticated', 'anon');
  -- What may be corrected; everything else on the row is the flow's.
  details text[] := array['item_name', 'quantity', 'estimated_cost', 'product_url', 'reason', 'unit', 'kind', 'brand', 'model', 'serial_number',
                          'location', 'category', 'category_id', 'reorder_level', 'specs', 'supplier', 'insurance', 'responsible_id',
                          'responsible_name', 'updated_at'];
begin
  if tg_op = 'INSERT' then
    if by_hand then
      new.step := null; new.number := null; new.submitted_by := null; new.submitted_at := null;
      new.head_by := null; new.head_at := null; new.head_total := null; new.head_url := null; new.head_note := null;
      new.second_by := null; new.second_at := null; new.second_note := null;
      new.bought_by := null; new.bought_at := null; new.paid_total := null; new.bought_note := null;
    end if;
    new.responsible_name := public.expense_person_name(new.responsible_id);
    return new;
  end if;

  new.updated_at := now();
  -- Who asked, and when, are not the sort of thing an edit changes.
  new.department_id := old.department_id;
  new.created_at := old.created_at;
  -- An account that goes takes its name off (the foreign key's own update), never puts another on.
  if new.requested_by is not null then new.requested_by := old.requested_by; end if;
  if new.responsible_id is distinct from old.responsible_id and new.responsible_id is not null then
    new.responsible_name := public.expense_person_name(new.responsible_id);
  else
    new.responsible_name := old.responsible_name;
  end if;
  if not by_hand then return new; end if;
  -- An app from before this offers Approve, Decline and Bought on any row: it is told, rather than nothing happening.
  if old.step is not null and new.status is distinct from old.status then
    raise exception 'This has been sent as a purchase request, and is approved in steps now. Reload the app to see them.' using errcode = '22023';
  end if;
  -- Corrected while the Head has it, it still says everything it had to say to be sent.
  if old.step = 'head' and (nullif(btrim(new.item_name), '') is null or nullif(btrim(new.specs), '') is null or nullif(btrim(new.reason), '') is null
     or nullif(btrim(new.location), '') is null or nullif(btrim(new.insurance), '') is null or new.responsible_id is null
     or (nullif(btrim(new.product_url), '') is null and nullif(btrim(new.supplier), '') is null)
     or coalesce(new.estimated_cost, 0) <= 0 or new.estimated_cost * new.quantity > 1000000) then
    raise exception 'It has to keep what it needed to be sent: what, why, where, who is responsible, the price and where to buy it.' using errcode = '22023';
  end if;

  if old.step is null and new.status is distinct from old.status then
    if not public.may(auth.uid(), 'inv.purchase_decide', old.department_id) then
      raise exception 'Deciding this team''s purchase requests is not yours to do';
    end if;
    if new.status in ('approved', 'purchased') then
      raise exception 'A wish is turned into a purchase request first, so its price is checked and two people approve it. Reload the app to see how.' using errcode = '22023';
    end if;
    -- The decision is stamped here rather than trusted to the form.
    new.decided_by := auth.uid();
    new.decided_at := now();
  else
    new.status := old.status;
    new.decided_by := old.decided_by;
    new.decided_at := old.decided_at;
  end if;

  if (to_jsonb(new) - details - array['status', 'decided_by', 'decided_at', 'decision_note', 'inventory_item_id'])
     is distinct from (to_jsonb(old) - details - array['status', 'decided_by', 'decided_at', 'decision_note', 'inventory_item_id']) then
    raise exception 'That part of a purchase request is not changed by hand.' using errcode = '42501';
  end if;
  if old.step is not null and new.decision_note is distinct from old.decision_note then
    raise exception 'That part of a purchase request is not changed by hand.' using errcode = '42501';
  end if;
  if new.inventory_item_id is distinct from old.inventory_item_id and old.step is distinct from 'bought' then
    raise exception 'It goes in the inventory once it is bought.' using errcode = '22023';
  end if;
  if old.step in ('second', 'buying', 'bought')
     and (to_jsonb(new) - array['updated_at', 'inventory_item_id']) is distinct from (to_jsonb(old) - array['updated_at', 'inventory_item_id']) then
    raise exception 'It has been approved as it is. Ask for it to be sent back to change it.' using errcode = '22023';
  end if;
  return new;
end;
$function$;
drop trigger if exists purchase_requests_guard on public.purchase_requests;
create trigger purchase_requests_guard before insert or update on public.purchase_requests
  for each row execute function public.guard_purchase_request();

-- A change made while it is with the Head is in its history.
create or replace function public.purchase_request_note_edit()
returns trigger
language plpgsql
security definer
set search_path = public
as $function$
begin
  if old.step = 'head' and new.step = 'head' and exists (select 1 from public.profiles p where p.id = auth.uid()) and new.submitted_at is not distinct from old.submitted_at
     and (new.item_name, new.quantity, new.estimated_cost, new.product_url, new.reason, new.specs, new.supplier, new.insurance, new.location, new.responsible_id)
         is distinct from
         (old.item_name, old.quantity, old.estimated_cost, old.product_url, old.reason, old.specs, old.supplier, old.insurance, old.location, old.responsible_id) then
    insert into public.purchase_request_events (request_id, kind, by_id, by_name)
    values (new.id, 'edited', auth.uid(), public.expense_person_name(auth.uid()));
  end if;
  return null;
end;
$function$;
drop trigger if exists purchase_requests_note_edit on public.purchase_requests;
create trigger purchase_requests_note_edit after update on public.purchase_requests
  for each row execute function public.purchase_request_note_edit();

-- 5 -- who a stage goes to ------------------------------------------------------------------------
-- Who checks the price: the team's Head and Assisting Heads who may decide its requests, never whoever asked for it or
-- sent it. With none, the Secondary Approvers check it, and another of them approves it; with nobody there either, the Owner.
create or replace function public.purchase_head_people(p_request uuid)
returns setof uuid
language sql
stable
security definer
set search_path = public
as $function$
  with r as (select * from public.purchase_requests where id = p_request),
  heads as (
    select distinct u.user_id as id
    from r join public.user_roles u on u.department_id = r.department_id and u.role_type in ('department_head', 'assisting_head')
    where u.user_id is distinct from r.requested_by and u.user_id is distinct from r.submitted_by
      and public.may(u.user_id, 'inv.purchase_decide', r.department_id)
  ),
  others as (
    select h as id from public.named_holders('buy.approve') h, r
    where h is distinct from r.requested_by and h is distinct from r.submitted_by
  )
  select id from heads
  union
  select id from others where not exists (select 1 from heads)
  union
  select o.user_id from public.app_owner o, r where not exists (select 1 from heads) and not exists (select 1 from others)
$function$;

create or replace function public.purchase_second_people(p_request uuid)
returns setof uuid
language sql
stable
security definer
set search_path = public
as $function$
  select h from public.named_holders('buy.approve') h, public.purchase_requests r
  where r.id = p_request and h is distinct from r.requested_by and h is distinct from r.submitted_by and h is distinct from r.head_by
$function$;

-- Who each stage of a purchase request goes to, by name, and whether it waits on whoever is asking.
create or replace function public.purchase_stages()
returns table (request_id uuid, head_people text[], second_people text[], buy_people text[], mine boolean)
language sql
stable
security definer
set search_path = public
as $function$
  with owner_ as (select exists (select 1 from public.app_owner o where o.user_id = auth.uid()) as is_owner),
  buyers as materialized (select h as id from public.named_holders('buy.purchase') h),
  approvers as materialized (select h as id, public.expense_person_name(h) as name from public.named_holders('buy.approve') h)
  select r.id,
    coalesce((select array_agg(public.expense_person_name(h) order by public.expense_person_name(h)) from public.purchase_head_people(r.id) h), '{}'),
    coalesce((select array_agg(a.name order by a.name) from approvers a
              where a.id is distinct from r.requested_by and a.id is distinct from r.submitted_by and a.id is distinct from r.head_by), '{}'),
    coalesce((select array_agg(public.expense_person_name(b.id) order by public.expense_person_name(b.id)) from buyers b), '{}'),
    case r.step
      when 'head' then auth.uid() in (select h from public.purchase_head_people(r.id) h) or (select is_owner from owner_)
      when 'second' then (select is_owner from owner_)
        or (public.may(auth.uid(), 'buy.approve') and auth.uid() is distinct from r.requested_by and auth.uid() is distinct from r.submitted_by
            and auth.uid() is distinct from r.head_by)
      when 'buying' then public.may(auth.uid(), 'buy.purchase')
      else false
    end
  from public.purchase_requests r
  where r.step is not null and public.purchase_readable(auth.uid(), r.id)
$function$;

-- 6 -- files --------------------------------------------------------------------------------------
-- What somebody may put on one now: something about it, until the Head approves; the Head's proof, while it is with
-- them; the receipt, from whoever buys, while it is being bought and after.
create or replace function public.purchase_file_may_add(uid uuid, p_name text, p_kind text default null)
returns boolean
language plpgsql
stable
security definer
set search_path = public
as $function$
declare
  r public.purchase_requests%rowtype;
begin
  if uid is null or p_name !~ '^[0-9a-f-]{36}/[0-9a-f-]{36}\.(png|jpg|jpeg|webp|pdf)$' or public.account_is_blocked(uid) then
    return false;
  end if;
  select * into r from public.purchase_requests where id = split_part(p_name, '/', 1)::uuid;
  if not found or (select count(*) from public.purchase_request_files f where f.request_id = r.id) >= 20 then
    return false;
  end if;
  -- A file on a request is what was checked and approved: nothing else goes up in its place.
  if exists (select 1 from public.purchase_request_files f where f.path = p_name) then
    return false;
  end if;
  -- A wish has no step, and a comparison with nothing is neither yes nor no: it is a no here.
  return coalesce((coalesce(p_kind, 'detail') = 'detail' and (r.step is null and r.status = 'requested' or r.step in ('head', 'declined'))
            and public.may(uid, 'inv.purchase_ask', r.department_id))
      or (coalesce(p_kind, 'price_check') = 'price_check' and r.step = 'head'
            and (uid in (select h from public.purchase_head_people(r.id) h) or exists (select 1 from public.app_owner o where o.user_id = uid)))
      or (coalesce(p_kind, 'receipt') = 'receipt' and r.step in ('buying', 'bought') and public.may(uid, 'buy.purchase')), false);
end;
$function$;

create or replace function public.purchase_add_file(p_request uuid, p_path text, p_name text, p_kind text)
returns uuid
language plpgsql
security definer
set search_path = public
as $function$
declare
  uid uuid := auth.uid();
  size integer;
  type text;
  owner_ uuid;
  file uuid;
  v_name text := left(coalesce(nullif(btrim(p_name), ''), 'File'), 120);
begin
  perform 1 from public.purchase_requests where id = p_request for update;
  if p_kind is null or p_kind not in ('detail', 'price_check', 'receipt')
     or split_part(p_path, '/', 1) <> p_request::text or not public.purchase_file_may_add(uid, p_path, p_kind) then
    raise exception 'That file cannot go on this purchase request now.' using errcode = '42501';
  end if;
  if to_regclass('storage.objects') is not null then
    execute $q$
      select (o.metadata->>'size')::integer, o.metadata->>'mimetype', o.owner
      from storage.objects o where o.bucket_id = 'purchase-files' and o.name = $1
    $q$ into size, type, owner_ using p_path;
    if size is null or owner_ is distinct from uid then
      raise exception 'That file has not been uploaded.' using errcode = '22023';
    end if;
  end if;
  insert into public.purchase_request_files (request_id, kind, path, file_name, mime, bytes, added_by)
  values (p_request, p_kind, p_path, v_name, coalesce(type, 'application/octet-stream'), coalesce(size, 0), uid)
  returning id into file;
  insert into public.purchase_request_events (request_id, kind, by_id, by_name, note)
  values (p_request, 'file_added', uid, public.expense_person_name(uid), v_name);
  return file;
end;
$function$;

-- 7 -- telling people -----------------------------------------------------------------------------
create or replace function public.purchase_tell(p_people uuid[], p_actor uuid, p_request uuid, p_said text)
returns void
language sql
security definer
set search_path = public
as $function$
  insert into public.notifications (user_id, type, reference_id, body)
  select distinct x, 'purchase_request', p_request, p_said
  from unnest(p_people) x
  where x is not null and x is distinct from p_actor and not public.account_is_blocked(x)
$function$;

-- One email to each of these people, with everything there is to say about it and every file on it.
create or replace function public.purchase_mail(p_people uuid[], p_request uuid, p_subject text, p_headline text, p_why text)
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
begin
  select * into r from public.purchase_requests where id = p_request;
  if not found then return; end if;
  label := 'purchase request ' || r.number || ', ' || r.item_name;
  -- Whatever has not been said yet is left out.
  select jsonb_agg(jsonb_build_array(k, v) order by n) into v_lines
  from (values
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
  from public.purchase_request_files f where f.request_id = p_request;
  insert into public.staff_mail (kind, to_user, email, purchase_id, facts, files)
  select distinct on (p.id) 'purchase', p.id, p.email, p_request,
    jsonb_build_object('subject', p_subject || ': ' || label, 'headline', p_headline, 'lines', v_lines,
                       'button', 'Open the request', 'path', '/purchases?request=' || r.id, 'why', p_why),
    v_files
  from public.profiles p
  where p.id = any (p_people) and nullif(btrim(p.email), '') is not null and not public.account_is_blocked(p.id);
end;
$function$;

-- 8 -- the steps ----------------------------------------------------------------------------------
-- A wish becomes a purchase request, or one that came back is sent again: anybody who may ask for the team. p_details is
-- the form, checked here; the row holds what was sent.
create or replace function public.purchase_send(p_request uuid, p_details jsonb)
returns void
language plpgsql
security definer
set search_path = public
as $function$
declare
  uid uuid := auth.uid();
  r public.purchase_requests%rowtype;
  who uuid[];
  v_responsible uuid := nullif(p_details->>'responsible_id', '')::uuid;
  v_cost numeric := nullif(p_details->>'estimated_cost', '')::numeric;
  v_count integer := nullif(p_details->>'quantity', '')::integer;
  v_url text := nullif(btrim(p_details->>'product_url'), '');
  v_supplier text := nullif(btrim(p_details->>'supplier'), '');
  said text;
begin
  select * into r from public.purchase_requests where id = p_request for update;
  if not found or not public.may(uid, 'inv.purchase_ask', r.department_id) then
    raise exception 'Only somebody on the team may send its purchase requests.' using errcode = '42501';
  end if;
  if not ((r.step is null and r.status in ('requested', 'declined')) or r.step = 'declined') then
    raise exception 'This has been sent already.' using errcode = '22023';
  end if;
  if nullif(btrim(p_details->>'item_name'), '') is null then raise exception 'Say what is needed.' using errcode = '22023'; end if;
  if char_length(btrim(p_details->>'item_name')) > 160 then raise exception 'Keep what is needed under 160 characters; the detail goes below it.' using errcode = '22023'; end if;
  if v_count is null or v_count not between 1 and 999 then raise exception 'Say how many, up to 999.' using errcode = '22023'; end if;
  if v_cost is null or v_cost <= 0 or v_cost * v_count > 1000000 then raise exception 'Say roughly what one costs.' using errcode = '22023'; end if;
  if nullif(btrim(p_details->>'specs'), '') is null then raise exception 'Describe exactly what is needed: size, model, colour, what it must do.' using errcode = '22023'; end if;
  if nullif(btrim(p_details->>'reason'), '') is null then raise exception 'Say why it is needed.' using errcode = '22023'; end if;
  if char_length(btrim(p_details->>'reason')) > 1000 then raise exception 'Keep why it is needed under 1,000 characters.' using errcode = '22023'; end if;
  if nullif(btrim(p_details->>'location'), '') is null then raise exception 'Say where it will be kept.' using errcode = '22023'; end if;
  if nullif(btrim(p_details->>'insurance'), '') is null then raise exception 'Say what insurance or protection it needs, or that it needs none.' using errcode = '22023'; end if;
  if v_url is null and v_supplier is null then raise exception 'Give a link to it, or the name of the shop.' using errcode = '22023'; end if;
  if v_url is not null and v_url !~* '^https?://' then raise exception 'A link starts with https://' using errcode = '22023'; end if;
  if v_responsible is null or not exists (select 1 from public.profiles p where p.id = v_responsible) or public.account_is_blocked(v_responsible) then
    raise exception 'Choose who will be responsible for it.' using errcode = '22023';
  end if;
  update public.purchase_requests set
    item_name = btrim(p_details->>'item_name'), quantity = v_count, estimated_cost = v_cost, product_url = v_url, supplier = v_supplier,
    specs = btrim(p_details->>'specs'), reason = btrim(p_details->>'reason'), location = btrim(p_details->>'location'), insurance = btrim(p_details->>'insurance'),
    responsible_id = v_responsible,
    step = 'head', status = 'requested', number = coalesce(number, nextval('public.purchase_request_number')::integer),
    submitted_by = uid, submitted_at = now(),
    decided_by = null, decided_at = null, decision_note = null,
    head_by = null, head_at = null, head_total = null, head_url = null, head_note = null,
    second_by = null, second_at = null, second_note = null
  where id = p_request
  returning * into r;
  insert into public.purchase_request_events (request_id, kind, by_id, by_name) values (p_request, 'sent', uid, public.expense_person_name(uid));
  who := array(select h from public.purchase_head_people(p_request) h);
  if cardinality(who) = 0 then
    raise exception 'There is nobody to check this request yet. Ask the Owner to add Secondary Approvers.' using errcode = '22023';
  end if;
  said := public.expense_person_name(uid) || ' sent purchase request ' || r.number || ' for ' || r.item_name || '. Check its price and link.';
  perform public.purchase_tell(who, uid, p_request, said);
  perform public.purchase_tell(array[r.responsible_id], uid, p_request, public.expense_person_name(uid) || ' named you as responsible for ' || r.item_name || ', on purchase request ' || r.number || '.');
  perform public.purchase_mail(who, p_request, 'To check', said, 'You are sent this because you check this team''s purchase requests.');
end;
$function$;

-- The Head has checked the price and the link: what it comes to, where, why that is the best place, and proof of it.
-- p_seen is the updated_at of what they read, so what is approved is what they checked and not a later correction.
create or replace function public.purchase_head_approve(p_request uuid, p_total numeric, p_url text, p_note text, p_seen timestamptz)
returns void
language plpgsql
security definer
set search_path = public
as $function$
declare
  uid uuid := auth.uid();
  r public.purchase_requests%rowtype;
  who uuid[];
  v_url text := nullif(btrim(coalesce(p_url, '')), '');
  v_note text := nullif(btrim(coalesce(p_note, '')), '');
  said text;
  proof boolean;
begin
  select * into r from public.purchase_requests where id = p_request for update;
  if not found or r.step is distinct from 'head' then
    raise exception 'This is not waiting for its price to be checked.' using errcode = '22023';
  end if;
  if uid is null or not (uid in (select h from public.purchase_head_people(p_request) h) or exists (select 1 from public.app_owner o where o.user_id = uid)) then
    raise exception 'Checking this is for %.', public.expense_claim_names(array(select h from public.purchase_head_people(p_request) h)) using errcode = '42501';
  end if;
  if p_seen is distinct from r.updated_at then
    raise exception 'This was changed while you were checking it. Read it again, then approve it.' using errcode = '22023';
  end if;
  if p_total is null or p_total <= 0 or p_total > 1000000 then raise exception 'Give the total price you found, with delivery.' using errcode = '22023'; end if;
  if v_url is not null and v_url !~* '^https?://' then raise exception 'A link starts with https://' using errcode = '22023'; end if;
  if v_url is null and r.supplier is null then raise exception 'Give the link to buy it from.' using errcode = '22023'; end if;
  if v_note is null or char_length(v_note) not between 10 and 2000 then raise exception 'Say why this is the best and cheapest place to buy it.' using errcode = '22023'; end if;
  -- The file itself as well as its row: whoever asked may take files out of the bucket until this is approved.
  proof := exists (select 1 from public.purchase_request_files f where f.request_id = p_request and f.kind = 'price_check' and f.created_at >= r.submitted_at);
  if proof and to_regclass('storage.objects') is not null then
    execute $q$
      select exists (select 1 from public.purchase_request_files f join storage.objects o on o.bucket_id = 'purchase-files' and o.name = f.path
                     where f.request_id = $1 and f.kind = 'price_check' and f.created_at >= $2)
    $q$ into proof using p_request, r.submitted_at;
  end if;
  if not proof then
    raise exception 'Add proof of the price: a screenshot of the prices you compared, or a quote.' using errcode = '22023';
  end if;
  update public.purchase_requests set step = 'second', head_by = uid, head_at = now(), head_total = round(p_total, 2), head_url = v_url, head_note = v_note where id = p_request;
  insert into public.purchase_request_events (request_id, kind, by_id, by_name, note) values (p_request, 'head_approved', uid, public.expense_person_name(uid), v_note);
  who := array(select h from public.purchase_second_people(p_request) h);
  if cardinality(who) = 0 then who := array(select o.user_id from public.app_owner o); end if;
  said := public.expense_person_name(uid) || ' checked the price of purchase request ' || r.number || ', ' || r.item_name || ' (' || public.expense_money((p_total * 100)::integer) || '). It needs your approval.';
  perform public.purchase_tell(who, uid, p_request, said);
  perform public.purchase_mail(who, p_request, 'To approve', said, 'You are sent this because you are on the Secondary Approvers'' list.');
  perform public.purchase_tell(array[r.submitted_by, r.requested_by], uid, p_request, 'Purchase request ' || r.number || ' for ' || r.item_name || ' was approved by ' || public.expense_person_name(uid) || '. It is now with the Secondary Approvers.');
end;
$function$;

-- One of the Secondary Approvers approves it, never whoever asked for it or checked its price (the Owner aside).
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
  said := 'Purchase request ' || r.number || ' is approved and ready to buy: ' || r.item_name || case when r.quantity > 1 then ' × ' || r.quantity else '' end || ', ' || public.expense_money((r.head_total * 100)::integer) || '.';
  perform public.purchase_tell(who, uid, p_request, said);
  perform public.purchase_mail(who, p_request, 'To buy', said, 'You are sent this because you are on the Purchasing Team''s list.');
  perform public.purchase_tell(array[r.submitted_by, r.requested_by, r.head_by], uid, p_request, 'Purchase request ' || r.number || ' for ' || r.item_name || ' was approved by ' || public.expense_person_name(uid) || '. The Purchasing Team will buy it.');
end;
$function$;

-- Sent back, with why, by whoever it is with. Whoever asked can put it right and send it again, from the start.
create or replace function public.purchase_decline(p_request uuid, p_note text)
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
  update public.purchase_requests set step = 'declined', status = 'declined', decided_by = uid, decided_at = now(), decision_note = v_note where id = p_request;
  insert into public.purchase_request_events (request_id, kind, by_id, by_name, note) values (p_request, 'declined', uid, public.expense_person_name(uid), v_note);
  perform public.purchase_tell(array[r.submitted_by, r.requested_by, r.head_by, r.second_by], uid, p_request,
    'Purchase request ' || r.number || ' for ' || r.item_name || ' was sent back by ' || public.expense_person_name(uid) || ': ' || left(v_note, 120));
end;
$function$;

-- Bought: what was paid, and the receipt. Everybody who had a part in it, the Church Office and the Pastors are emailed.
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
    union select u.user_id from public.user_roles u where u.role_type = 'pastor');
  perform public.purchase_mail(who, p_request, 'Bought', said, 'You are sent this because you are a Head of the team, a Secondary Approver, a Pastor or on the Church Office list.');
  perform public.purchase_tell(who || array[r.submitted_by, r.requested_by, r.responsible_id], uid, p_request, said);
end;
$function$;

-- 9 -- the files' bucket --------------------------------------------------------------------------
do $buckets$
begin
  if to_regclass('storage.buckets') is not null then
    insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
    values ('purchase-files', 'purchase-files', false, 5242880, array['image/png', 'image/jpeg', 'image/webp', 'application/pdf'])
    on conflict (id) do update
      set public = excluded.public, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;
    drop policy if exists purchase_files_insert on storage.objects;
    create policy purchase_files_insert on storage.objects
      for insert to authenticated with check (bucket_id = 'purchase-files' and public.purchase_file_may_add(auth.uid(), name));
    drop policy if exists purchase_files_select on storage.objects;
    create policy purchase_files_select on storage.objects
      for select to authenticated using (bucket_id = 'purchase-files' and name ~ '^[0-9a-f-]{36}/' and public.purchase_readable(auth.uid(), split_part(name, '/', 1)::uuid));
    -- The files go with the request, taken out of the bucket just before it by whoever removes it.
    drop policy if exists purchase_files_delete on storage.objects;
    create policy purchase_files_delete on storage.objects
      for delete to authenticated using (bucket_id = 'purchase-files' and name ~ '^[0-9a-f-]{36}/' and public.purchase_may_delete(auth.uid(), split_part(name, '/', 1)::uuid));
  end if;
end $buckets$;

-- 10 -- who may call what -------------------------------------------------------------------------
revoke all on function public.purchase_head_people(uuid) from public, anon, authenticated;
revoke all on function public.purchase_second_people(uuid) from public, anon, authenticated;
revoke all on function public.purchase_tell(uuid[], uuid, uuid, text) from public, anon, authenticated;
revoke all on function public.purchase_mail(uuid[], uuid, text, text, text) from public, anon, authenticated;
revoke all on function public.purchase_request_note_edit() from public, anon, authenticated;
revoke all on function public.purchase_readable(uuid, uuid) from public, anon;
grant execute on function public.purchase_readable(uuid, uuid) to authenticated;
revoke all on function public.purchase_may_delete(uuid, uuid) from public, anon;
grant execute on function public.purchase_may_delete(uuid, uuid) to authenticated;
revoke all on function public.purchase_file_may_add(uuid, text, text) from public, anon;
grant execute on function public.purchase_file_may_add(uuid, text, text) to authenticated;
revoke all on function public.purchase_stages() from public, anon;
grant execute on function public.purchase_stages() to authenticated;
revoke all on function public.purchase_add_file(uuid, text, text, text) from public, anon;
grant execute on function public.purchase_add_file(uuid, text, text, text) to authenticated;
revoke all on function public.purchase_send(uuid, jsonb) from public, anon;
grant execute on function public.purchase_send(uuid, jsonb) to authenticated;
revoke all on function public.purchase_head_approve(uuid, numeric, text, text, timestamptz) from public, anon;
grant execute on function public.purchase_head_approve(uuid, numeric, text, text, timestamptz) to authenticated;
revoke all on function public.purchase_approve(uuid, text) from public, anon;
grant execute on function public.purchase_approve(uuid, text) to authenticated;
revoke all on function public.purchase_decline(uuid, text) from public, anon;
grant execute on function public.purchase_decline(uuid, text) to authenticated;
revoke all on function public.purchase_bought(uuid, numeric, text) from public, anon;
grant execute on function public.purchase_bought(uuid, numeric, text) to authenticated;
-- The guard runs as whoever writes the row, and reads a name for it.
grant execute on function public.expense_person_name(uuid) to authenticated;

notify pgrst, 'reload schema';
select public.migration_done(417, '0417_a_wish_becomes_a_purchase_request', '3c97230aff36361d22a5c80087560e9ad516a76f1707b10191ebeff8318077fd');
