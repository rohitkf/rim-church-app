/*
 * 0387 -- a giving reference remade from a corrected name
 *
 * 0386 put the giver's surname in their reference (RIM-FRANCIS-0042) and
 * made it once, never to change, so a standing order keeps finding its
 * giver. That left a name typed wrong, or changed since, in the reference
 * for good. The Owner, 10 December 2026: "Add a button to remake the
 * reference from a corrected name".
 *
 * giver_reference_remake() makes the reference again from the name the
 * record holds now. It is whoever keeps the giving records who may, as
 * every other change to a giver is. Nothing else changes a reference: the
 * trigger from 0386 still keeps it on every update, and lets this one
 * function through by a setting only the function makes.
 *
 * The old reference is not forgotten. It goes into givers.reference_was,
 * and a statement line carrying the old name with the giver's number still
 * finds them: somebody's standing order does not have to change because
 * the church corrected a spelling. The number never changes, so no two
 * givers can come to share a reference, now or by an earlier one.
 *
 * reference_from_name(givers) is what the name would give today, read
 * beside a giver's row. The page offers the button only where it differs
 * from the reference, and says what it will become, without a second copy
 * of the rule in the app.
 * lib/givingRecords.ts `giverIn()` reads reference_was as gifts_import()
 * does: one rule written twice, change both or neither.
 */

alter table public.givers add column if not exists reference_was text[] not null default '{}';
comment on column public.givers.reference_was is
  'References this giver had before (0387), oldest first. gifts_import() still takes the name in any of them, so a standing order set up with one keeps matching.';

-- What the name the record holds now would give. Read beside a row: givers?select=...,reference_from_name
create or replace function public.reference_from_name(v public.givers)
returns text
language sql
stable
security definer
set search_path = public
as $function$
  select public.giving_reference_for(v.number, v.first_name, v.last_name)
$function$;
revoke all on function public.reference_from_name(public.givers) from public, anon;
grant execute on function public.reference_from_name(public.givers) to authenticated;

create or replace function public.givers_reference_is_set()
returns trigger
language plpgsql
set search_path = public
as $function$
begin
  if tg_op = 'INSERT' then
    new.reference := public.giving_reference_for(new.number, new.first_name, new.last_name);
    new.reference_was := '{}';
  elsif current_setting('rim.giver_reference_remake', true) is distinct from 'on' then
    -- Made once. A name put right later does not change what is already on somebody's standing
    -- order; giver_reference_remake() is the one way it is made again (0387).
    new.reference := old.reference;
    new.reference_was := old.reference_was;
  end if;
  return new;
end;
$function$;
revoke all on function public.givers_reference_is_set() from public, anon, authenticated;
drop trigger if exists givers_reference_is_set on public.givers;
create trigger givers_reference_is_set
  before insert or update of reference, reference_was on public.givers
  for each row execute function public.givers_reference_is_set();

create or replace function public.giver_reference_remake(p_giver uuid)
returns text
language plpgsql
security definer
set search_path = public
as $function$
declare
  v public.givers%rowtype;
  made text;
begin
  perform public.giving_keeper();
  select * into v from public.givers where id = p_giver for update;
  if not found then
    raise exception 'That giver is no longer on the records.' using errcode = '22023';
  end if;
  made := public.giving_reference_for(v.number, v.first_name, v.last_name);
  if made = v.reference then
    return made;
  end if;
  perform set_config('rim.giver_reference_remake', 'on', true);
  update public.givers
     set reference = made,
         -- The one it had goes on the end; the one it is going back to, if it had it before, comes off.
         reference_was = array_append(array_remove(array_remove(v.reference_was, made), v.reference), v.reference),
         updated_at = now()
   where id = p_giver;
  perform set_config('rim.giver_reference_remake', 'off', true);
  return made;
end;
$function$;
revoke all on function public.giver_reference_remake(uuid) from public, anon;
grant execute on function public.giver_reference_remake(uuid) to authenticated;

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
           -- [1] the name between RIM and the number, where there is one; [2] the number.
           regexp_match(upper(l.words),
             '(?:^|[^A-Z0-9])(?:RIM|GIVE)[^A-Z0-9]{0,3}(?:([A-Z]{1,8})[^A-Z0-9]{0,3})?([0-9]{4})(?:$|[^0-9])') as ref
      from lines l
     where l.pence > 0 and l.pence <= 10000000 and l.on_day <= current_date
  ),
  ins as (
    insert into public.gifts (giver_id, amount_pence, given_on, method, fund, bank_text, import_key, created_by)
    select (select v.id from public.givers v
             where v.number = (k.ref)[2]::integer
               and ((k.ref)[1] is null
                    -- The name in the reference they have, or in one they had before (0387).
                    or (k.ref)[1] = substring(v.reference from '^RIM-([A-Z]+)-')
                    or exists (select 1 from unnest(v.reference_was) w where substring(w from '^RIM-([A-Z]+)-') = (k.ref)[1]))),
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

notify pgrst, 'reload schema';
select public.migration_done(387, '0387_a_giving_reference_remade_from_a_corrected_name', '071a0969b095f66fe6ceca684090533bdfafaa154c1a09ca3c0fe0e5448f2a35');
