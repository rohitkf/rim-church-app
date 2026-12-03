/*
 * Two things the Owner asked for on 3 December 2026.
 *
 * "The reference generated with Giving seems bit awkward. Make it more
 * professional." A giver's reference was GIVE0042. It is RIM-0042 now: the
 * church's initials and the giver's number, as a membership number reads.
 * The number is the same, so nobody's changes but in how it is written, and a
 * statement line carrying the old form still finds its giver. A line is
 * matched when the reference stands on its own in the bank's words — RIM-0042,
 * RIM 0042 or RIM0042, banks keep or drop the hyphen as they like — and not
 * when the letters are the tail of another word.
 *
 * "The QR code generated in inventory should be robust. Not relying on the
 * URL or anything which could change anytime." A label's code held a web
 * address with the item's id on the end, so it leaned on that address lasting.
 * Every item now has a label number of its own, INV-000042: given once by the
 * database, never changed, never used again. The code on a new label says
 * that and nothing else, the label prints it in letters too, and the app's
 * scanner and the Inventory search both find the item by it. It is also a
 * tenth of the length, so the code is coarser and survives a scuffed sticker.
 * Labels already printed keep working: the scanner still reads them.
 */

-- 1 -- the giving reference ----------------------------------------------------------------
alter table public.givers alter column reference set expression as ('RIM-' || lpad(number::text, 4, '0'));
comment on column public.givers.reference is
  'What the giver puts on a bank transfer: RIM-0042 (0365; GIVE0042 before). gifts_import() finds either on a statement line.';

create or replace function public.gifts_import(p_rows jsonb, p_method text, p_fund text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $function$
declare
  added integer;
  matched integer;
  total integer;
begin
  perform public.giving_keeper();
  if jsonb_typeof(p_rows) <> 'array' or jsonb_array_length(p_rows) = 0 then
    raise exception 'There are no lines to bring in.';
  end if;
  if jsonb_array_length(p_rows) > 5000 then
    raise exception 'Bring in at most 5,000 lines at a time.';
  end if;
  if p_method not in ('bank', 'standing_order', 'card', 'cash', 'cheque', 'other') then
    raise exception 'Say how these gifts came.';
  end if;

  with lines as (
    select (r ->> 'on')::date as on_day,
           (r ->> 'pence')::integer as pence,
           left(btrim(coalesce(r ->> 'text', '')), 200) as words
      from jsonb_array_elements(p_rows) r
  ),
  keyed as (
    select l.*,
           md5(l.on_day::text || '|' || l.pence || '|' || upper(regexp_replace(l.words, '\s+', ' ', 'g')) || '|' ||
               row_number() over (partition by l.on_day, l.pence, upper(regexp_replace(l.words, '\s+', ' ', 'g')))) as k,
           (regexp_match(upper(l.words), '(?:^|[^A-Z0-9])(?:RIM|GIVE)[^A-Z0-9]{0,3}([0-9]{4})(?:$|[^0-9])'))[1] as num
      from lines l
     where l.pence > 0 and l.pence <= 10000000 and l.on_day <= current_date
  ),
  ins as (
    insert into public.gifts (giver_id, amount_pence, given_on, method, fund, bank_text, import_key, created_by)
    select (select v.id from public.givers v where v.number = k.num::integer),
           k.pence, k.on_day, p_method, coalesce(nullif(btrim(p_fund), ''), 'General'), nullif(k.words, ''), k.k, auth.uid()
      from keyed k
    on conflict (import_key) do nothing
    returning giver_id
  )
  select count(*), count(giver_id) into added, matched from ins;

  total := jsonb_array_length(p_rows);
  return jsonb_build_object('lines', total, 'added', added, 'matched', matched, 'skipped', total - added);
end;
$function$;

-- 2 -- an item's label number --------------------------------------------------------------
alter table public.inventory_items add column if not exists label_no integer generated always as identity;
alter table public.inventory_items
  add column if not exists label_code text generated always as ('INV-' || lpad(label_no::text, 6, '0')) stored;
create unique index if not exists inventory_items_label_code on public.inventory_items (label_code);
comment on column public.inventory_items.label_code is
  'What the item''s QR label says (0365): given once, never changed. Not the asset tag, which somebody can edit.';

notify pgrst, 'reload schema';
select public.migration_done(365, '0365_a_giving_reference_that_reads_well_and_labels_that_carry_a_number', 'b364b3f5f8d8278ef2f3ff47afed5c2d7a4577570434aecb593a9e28042715cd');
