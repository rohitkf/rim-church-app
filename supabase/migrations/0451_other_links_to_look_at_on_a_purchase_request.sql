-- Other links to look at, on a purchase request (0451).
--
-- The Owner, 28 December 2026: "add ability to add multiple other suggested links for purchase so that the people who verify it
-- can take look at those as well. Max 10 links allowed for now. Can change it later in settings."
--
--   * purchase_requests.other_links: links beside the one it is asked to be bought from. Whoever may correct the request may
--     change them, for as long as it may be corrected. They are in its emails, and its history says which came and which went.
--   * app_settings.purchase_links_max: how many, 10 to start with (Settings > Page by Page > Purchase Requests).
--
-- An app from before this says nothing of them, and they stay as they were. Nobody is told anything by running it.

alter table public.purchase_requests add column if not exists other_links text[] not null default '{}';
alter table public.app_settings add column if not exists purchase_links_max integer not null default 10
  check (purchase_links_max between 1 and 30);
comment on column public.app_settings.purchase_links_max is
  'How many other links a purchase request may carry, beside the one it is asked to be bought from (0451).';

-- The links as they are kept: trimmed, each once, in the order given. A request that already has more than the church now
-- allows keeps what it has, and may lose some; it may not gain any.
create or replace function public.purchase_links_kept(p_links text[], p_had text[])
returns text[]
language plpgsql
stable
security definer
set search_path = public
as $function$
declare
  v_links text[];
  v_most integer := coalesce((select s.purchase_links_max from public.app_settings s limit 1), 10);
begin
  select coalesce(array_agg(l order by n), '{}') into v_links
  from (select btrim(u.l) as l, min(u.n) as n from unnest(p_links) with ordinality u(l, n) where nullif(btrim(u.l), '') is not null group by btrim(u.l)) x;
  -- A link runs what it is given, so it is a web address or it is not kept.
  if exists (select 1 from unnest(v_links) l where l !~* '^https?://') then
    raise exception 'A link starts with https://' using errcode = '22023';
  end if;
  if exists (select 1 from unnest(v_links) l where char_length(l) > 2000) then
    raise exception 'One of those links is too long. Copy the address of the page itself.' using errcode = '22023';
  end if;
  if cardinality(v_links) > greatest(v_most, coalesce(cardinality(p_had), 0)) then
    raise exception 'Add % other % at most.', v_most, case when v_most = 1 then 'link' else 'links' end using errcode = '22023';
  end if;
  return v_links;
end;
$function$;
-- The guard on the table runs as whoever is writing.
revoke all on function public.purchase_links_kept(text[], text[]) from public, anon;
grant execute on function public.purchase_links_kept(text[], text[]) to authenticated, service_role;

CREATE OR REPLACE FUNCTION public.guard_purchase_request()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'public'
AS $function$
declare
  by_hand boolean := current_user in ('authenticated', 'anon');
  -- What may be corrected; everything else on the row is the flow's.
  details text[] := array['item_name', 'quantity', 'estimated_cost', 'product_url', 'reason', 'unit', 'kind', 'brand', 'model', 'serial_number',
                          'location', 'category', 'category_id', 'reorder_level', 'specs', 'supplier', 'insurance', 'responsible_id',
                          'responsible_name', 'self_sponsored', 'other_links', 'updated_at'];
begin
  if tg_op = 'INSERT' then
    if by_hand then
      new.step := null; new.number := null; new.submitted_by := null; new.submitted_at := null;
      new.head_by := null; new.head_at := null; new.head_total := null; new.head_url := null; new.head_note := null;
      new.second_by := null; new.second_at := null; new.second_note := null;
      new.bought_by := null; new.bought_at := null; new.paid_total := null; new.bought_note := null;
    end if;
    new.responsible_name := public.expense_person_name(new.responsible_id);
    new.other_links := public.purchase_links_kept(new.other_links, '{}');
    return new;
  end if;

  if new.other_links is distinct from old.other_links then
    new.other_links := public.purchase_links_kept(new.other_links, old.other_links);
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

CREATE OR REPLACE FUNCTION public.purchase_request_note_edit()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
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
      (10, 'Where to buy', old.supplier, new.supplier),
      (11, 'Who is paying', case when old.self_sponsored then 'self sponsored' else 'the church' end, case when new.self_sponsored then 'self sponsored' else 'the church' end)
    ) x(n, k, was, is_now)
    where coalesce(btrim(was), '') is distinct from coalesce(btrim(is_now), '');
    -- Ten links side by side cannot be read against ten others: which came and which went (0451).
    select concat_ws(E'\n', v_changed,
        'Other links added: ' || left(string_agg(l, ', ' order by l) filter (where not l = any (old.other_links)), 600) || '.',
        'Other links taken out: ' || left(string_agg(l, ', ' order by l) filter (where not l = any (new.other_links)), 600) || '.')
      into v_changed
    from (select unnest(new.other_links) union select unnest(old.other_links)) x(l);
    if nullif(v_changed, '') is not null then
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

CREATE OR REPLACE FUNCTION public.purchase_mail(p_people uuid[], p_request uuid, p_subject text, p_headline text, p_why text, p_said_as text DEFAULT NULL::text, p_said text DEFAULT NULL::text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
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
    (9.5, 'Who is paying', case when r.self_sponsored then 'Self sponsored by ' || public.expense_person_name(coalesce(r.submitted_by, r.requested_by)) || ': nothing for the church to pay' end),
    (10, 'Where to buy', r.supplier),
    (11, 'Link', r.product_url),
    (11.5, 'Other links to look at', array_to_string(r.other_links, E'\n')),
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

CREATE OR REPLACE FUNCTION public.purchase_send(p_request uuid, p_details jsonb)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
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
    -- Not said, by an app from before 0434: as it was.
    self_sponsored = coalesce((p_details->>'self_sponsored')::boolean, self_sponsored),
    -- Nor these, by an app from before 0451.
    other_links = case when jsonb_typeof(p_details->'other_links') = 'array'
                       then array(select l from jsonb_array_elements_text(p_details->'other_links') with ordinality x(l, n) order by n)
                       else other_links end,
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
  -- Not to a Head who has just sent it themselves (0424).
  perform public.purchase_mail(array_remove(who, uid), p_request, 'To check', said, 'You are sent this because you check this team''s purchase requests.');
end;
$function$;

notify pgrst, 'reload schema';
select public.migration_done(451, '0451_other_links_to_look_at_on_a_purchase_request', '314e36b45f78f77204a5704ec98cbc24cc19e82f274604dd8a0079ade4f3819b');
