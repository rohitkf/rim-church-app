-- What people were told about their money is what happens (0439).
--
--   * Bank details on a claim. "Wiped 30 days after it is paid" now holds for a claim deleted before its day came, whose copy waits in
--     Recently deleted, and for the sort code a guest confirmed. A claim that was turned down is wiped 30 days after that too: nobody
--     is going to pay it. The night after this is run it goes through every claim that is due, the older ones included.
--   * "Nothing", under Bank details in claim emails, leaves the account out of the PDF emailed to whoever raised the claim as well,
--     and the sort code a guest confirmed is in an emailed PDF only where the full details are.
--   * A receipt is taken out of the store only once its claim is gone for good, and whoever raised a claim changes its category
--     only before its first approval, as the page has it.
--   * Two gifts of the same amount on the same day, for different things or through different links, are two reports.
--   * A declaration made out loud that is cancelled within 30 days of its written record is as if it had never been made, as the
--     record says: no gift is claimed on under it. Whichever way one is cancelled, a claim not sent yet lets go of the gifts it no longer covers.
--
-- Nothing here tells anybody anything, and no row is changed by running it.

-- Every night at 03:15 (0343).
CREATE OR REPLACE FUNCTION public.wipe_paid_claim_bank_details()
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  n integer;
  due timestamptz := now() - interval '30 days';
begin
  with wiped as (
    update public.expense_claims
       set sort_code = null, account_number = null, bank_wiped_at = now()
     where (paid_at < due or (status = 'rejected' and decided_at < due))
       and sort_code is not null
    returning id
  ), said as (
    insert into public.expense_claim_events (claim_id, kind, by_name)
    select id, 'bank_wiped', 'The app' from wiped
    returning 1
  )
  select count(*) into n from said;
  -- A guest's confirmation repeats the sort code, in the words of payeeConfirmationText().
  update public.expense_claims
     set payee_confirmation = regexp_replace(payee_confirmation, E'\nSort code: [0-9-]*', '')
   where bank_wiped_at is not null and payee_confirmation ~ E'\nSort code: ';
  -- And the copy of one deleted before its day came.
  update public.recycle_bin b
     set data = jsonb_set(b.data, '{claim}', b.data->'claim' || jsonb_build_object(
           'sort_code', null, 'account_number', null,
           'bank_wiped_at', coalesce((b.data->'claim'->>'bank_wiped_at')::timestamptz, now()),
           'payee_confirmation', regexp_replace(b.data->'claim'->>'payee_confirmation', E'\nSort code: [0-9-]*', '')))
   where b.kind = 'expense_claim'
     and (b.data->'claim'->>'sort_code' is not null or b.data->'claim'->>'payee_confirmation' ~ E'\nSort code: ')
     and ((b.data->'claim'->>'paid_at')::timestamptz < due
          or (b.data->'claim'->>'status' = 'rejected' and (b.data->'claim'->>'decided_at')::timestamptz < due));
  return n;
end;
$function$;

-- 0348 let whoever may delete a claim take its files; since the bin (0359) the app only clears those of a claim that is gone.
do $buckets$
begin
  if to_regclass('storage.objects') is not null then
    drop policy if exists expense_receipts_delete on storage.objects;
    create policy expense_receipts_delete on storage.objects
      for delete to authenticated using (
        bucket_id = 'expense-receipts'
        and name ~ '^[0-9a-f-]{36}/'
        and public.may(auth.uid(), 'claims.decide')
        and public.expense_receipt_is_orphan(name)
      );
  end if;
end $buckets$;

CREATE OR REPLACE FUNCTION public.expense_claim_item_set_category(p_item uuid, p_category uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  uid uuid := auth.uid();
  i public.expense_claim_items%rowtype;
  c public.expense_claims%rowtype;
  k public.expense_claim_categories%rowtype;
  v_own boolean;
  v_deals boolean;
  many boolean;
  v_cat uuid;
begin
  if uid is null or public.account_is_blocked(uid) then
    raise exception 'Sign in first.' using errcode = '42501';
  end if;
  select * into i from public.expense_claim_items where id = p_item;
  if not found then
    raise exception 'That item is not there.' using errcode = '22023';
  end if;
  select * into c from public.expense_claims where id = i.claim_id for update;
  v_own := c.raised_by = uid or c.owed_to = uid;
  v_deals := (public.may(uid, 'claims.handle') or public.may(uid, 'claims.decide'))
             and (not v_own or exists (select 1 from public.app_owner o where o.user_id = uid));
  if not (
       (c.raised_by = uid and (c.status = 'raised' or (c.status = 'question' and c.held_status = 'raised')))
    or (v_deals and c.status not in ('closed', 'rejected'))
  ) then
    raise exception 'The category of this claim is not yours to change now.' using errcode = '42501';
  end if;
  if p_category is not distinct from i.category_id then
    return;
  end if;
  if p_category is not null then
    select * into k from public.expense_claim_categories where id = p_category;
    if not found or k.hidden then
      raise exception 'Choose one of the categories in the list.' using errcode = '22023';
    end if;
  end if;
  v_cat := public.expense_claim_category_now(c.id);
  update public.expense_claim_items set category_id = p_category where id = p_item;
  perform public.expense_claim_sync(c.id);
  many := (select count(*) from public.expense_claim_items where claim_id = c.id) > 1;
  insert into public.expense_claim_events (claim_id, kind, by_id, by_name, note)
  values (c.id, 'edited', uid, public.expense_person_name(uid),
          case when many then 'Item ' || i.position || ', ' else '' end
          || coalesce('Category: ' || k.name, case when many then 'its category was taken off.' else 'The category was taken off.' end));
  perform public.expense_claim_stage_moved(c.id, v_cat, uid, true);
end;
$function$;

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
    when c.raised_by = p_for and coalesce(setting, 'last4') <> 'none' then jsonb_build_object('name', c.account_name, 'last4', c.account_last4)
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
    'church_card', c.church_card, 'self_sponsored', c.self_sponsored,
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
    -- The guest's confirmation names their account and its sort code, so an emailed one shows no more than `bank` above does.
    'confirmation', case
      when guest then c.payee_confirmation
      when not public.expense_claim_reads_bank(p_for, c.id) or (p_mode = 'email' and coalesce(setting, 'last4') = 'none') then null
      when p_mode = 'email' and bank->>'sort_code' is null then regexp_replace(c.payee_confirmation, E'\nSort code: [0-9-]*', '')
      else c.payee_confirmation end,
    'paid_at', c.paid_at,
    'link', case when c.owed_guest is not null then c.status_token end,
    'history', coalesce((
      select jsonb_agg(jsonb_build_object(
               -- Said as the team's approval, which its note names the category of: the PDF knows the one word for both (0421).
               'at', e.at, 'kind', case when e.kind = 'category_approved' then 'first_approved' else e.kind end,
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

CREATE OR REPLACE FUNCTION public.gift_report_mine(p_amount_pence integer, p_given_on date, p_method text, p_fund text DEFAULT NULL::text, p_via text DEFAULT NULL::text, p_note text DEFAULT NULL::text)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  uid uuid := auth.uid();
  v_giver uuid;
  v_fund text := coalesce(nullif(btrim(coalesce(p_fund, '')), ''), 'General');
  v_via text := nullif(left(btrim(coalesce(p_via, '')), 60), '');
  v_note text := nullif(btrim(coalesce(p_note, '')), '');
  made uuid;
begin
  if uid is null or public.account_is_blocked(uid) then
    raise exception 'Sign in first.' using errcode = '42501';
  end if;
  if not public.can_open_page(uid, 'giving') then
    raise exception 'Giving is not open to you.' using errcode = '42501';
  end if;
  if p_amount_pence is null or p_amount_pence <= 0 then
    raise exception 'Say how much you gave.' using errcode = '22023';
  end if;
  if p_amount_pence > 10000000 then
    raise exception 'That is more than one gift is recorded as here. Ask whoever keeps the giving records to add it.' using errcode = '22023';
  end if;
  if p_given_on is null or p_given_on > current_date then
    raise exception 'A gift is given on a day that has come.' using errcode = '22023';
  end if;
  if p_given_on < (current_date - interval '1 year')::date then
    raise exception 'That is more than a year ago. Ask whoever keeps the giving records to add it.' using errcode = '22023';
  end if;
  if p_method is null or p_method not in ('bank', 'standing_order', 'card', 'cash', 'cheque', 'other') then
    raise exception 'Say how you gave it.' using errcode = '22023';
  end if;
  if char_length(v_fund) > 40 then
    raise exception 'Keep what it was for to 40 letters.' using errcode = '22023';
  end if;
  if char_length(coalesce(v_note, '')) > 300 then
    raise exception 'Keep the note to 300 letters.' using errcode = '22023';
  end if;
  v_giver := public.giving_me();

  -- Said twice (a second press, the page opened in two places): the one report. For something else, or through another link, it is another gift.
  select r.id into made from public.gift_reports r
   where r.giver_id = v_giver and r.status = 'waiting' and r.amount_pence = p_amount_pence
     and r.given_on = p_given_on and r.method = p_method and r.fund = v_fund and r.via is not distinct from v_via
   order by r.created_at limit 1;
  if made is not null then
    return made;
  end if;
  if (select count(*) from public.gift_reports r where r.giver_id = v_giver and r.status = 'waiting') >= 10 then
    raise exception 'You have ten gifts waiting to be confirmed already. Give the church time to catch up.' using errcode = '22023';
  end if;
  insert into public.gift_reports (giver_id, amount_pence, given_on, method, fund, via, note)
  values (v_giver, p_amount_pence, p_given_on, p_method, v_fund, v_via, v_note)
  returning id into made;
  return made;
end;
$function$;

alter table public.gift_aid_declarations add column voided boolean not null default false;
comment on column public.gift_aid_declarations.voided is 'Cancelled within 30 days of its written record: as if it had never been made, so it covers no gift.';

CREATE OR REPLACE FUNCTION public.gift_aid_standing(g gifts)
 RETURNS text
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select case
    when g.claim_id is not null then 'claimed'
    when not g.aidable then 'not_aidable'
    when g.giver_id is null then 'no_giver'
    when not exists (
      select 1 from public.gift_aid_declarations d
       where d.giver_id = g.giver_id and not d.voided
         and d.covers_from <= g.given_on
         and (d.cancelled_on is null or g.given_on < d.cancelled_on)
    ) then 'no_declaration'
    -- Every declaration that covers it was made out loud and has had no written record sent.
    when not exists (
      select 1 from public.gift_aid_declarations d
       where d.giver_id = g.giver_id and not d.voided
         and d.covers_from <= g.given_on
         and (d.cancelled_on is null or g.given_on < d.cancelled_on)
         and (d.how <> 'spoken' or d.written_sent_on is not null)
    ) then 'no_written_record'
    when exists (
      select 1 from public.givers v where v.id = g.giver_id and public.giver_address_gap(v) is not null
    ) then 'no_address'
    else 'claimable'
  end
$function$;

-- How a declaration is cancelled, whoever does it. `cancelVoids()` in the app says beforehand which of the two it will be.
create function public.gift_aid_cancel_one(p_declaration uuid, p_on date)
 returns boolean
 language plpgsql
 security definer
 set search_path to 'public'
as $function$
declare
  d public.gift_aid_declarations%rowtype;
  v_on date;
  v_void boolean;
  held uuid[];
begin
  select * into d from public.gift_aid_declarations where id = p_declaration and cancelled_on is null for update;
  if not found then
    return false;
  end if;
  v_on := greatest(coalesce(p_on, current_date), d.made_on);
  -- One made out loud counts for nothing until its record has gone, and may be taken back for 30 days after (HMRC, 3.10.1).
  v_void := d.how = 'spoken' and (d.written_sent_on is null or least(v_on, current_date) <= d.written_sent_on + 30);
  update public.gift_aid_declarations set cancelled_on = v_on, cancelled_by = auth.uid(), voided = v_void where id = d.id;
  -- A claim not sent yet lets go of the gifts no declaration stands behind now (one may be cancelled from an earlier day); with none left it goes.
  perform pg_advisory_xact_lock(hashtext('gift_aid_claim_make'));
  with taken as (
    update public.gifts g set claim_id = null, updated_at = now()
      from public.gift_aid_claims c
     where c.id = g.claim_id and c.sent_on is null and g.giver_id = d.giver_id and g.given_on >= d.covers_from
       and not exists (
         select 1 from public.gift_aid_declarations o
          where o.giver_id = g.giver_id and not o.voided and o.covers_from <= g.given_on
            and (o.cancelled_on is null or g.given_on < o.cancelled_on)
            and (o.how <> 'spoken' or o.written_sent_on is not null))
    returning c.id
  )
  select array_agg(distinct id) into held from taken;
  delete from public.gift_aid_claims c where c.id = any (held) and not exists (select 1 from public.gifts g where g.claim_id = c.id);
  update public.gift_aid_claims c set gifts = s.n, total_pence = s.total, aid_pence = s.total / 4
    from (select g.claim_id, count(*) as n, sum(g.amount_pence) as total from public.gifts g where g.claim_id = any (held) group by g.claim_id) s
   where c.id = s.claim_id;
  return true;
end;
$function$;
revoke all on function public.gift_aid_cancel_one(uuid, date) from public, anon, authenticated;

CREATE OR REPLACE FUNCTION public.gift_aid_cancel(p_declaration uuid, p_on date)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  perform public.giving_keeper();
  if not public.gift_aid_cancel_one(p_declaration, p_on) then
    raise exception 'That declaration is already cancelled.';
  end if;
end;
$function$;

CREATE OR REPLACE FUNCTION public.gift_aid_cancel_mine()
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  -- One open declaration a giver; with none there is nothing to find.
  if not public.gift_aid_cancel_one(
    (select d.id from public.gift_aid_declarations d join public.givers g on g.id = d.giver_id
      where g.user_id = auth.uid() and d.cancelled_on is null), current_date) then
    raise exception 'You have no Gift Aid declaration to cancel.';
  end if;
end;
$function$;

notify pgrst, 'reload schema';
select public.migration_done(439, '0439_money_promises_kept', '39582ed474a2d3ec52fd501bbab3427a13fa8c841d7a821163b0e0d5986e66cb');
