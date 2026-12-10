/*
 * 0388 -- a giving reference carries the first name
 *
 * 0386 put the giver's surname in their reference: RIM-FRANCIS-0042. The
 * Owner, 10 December 2026: "Let's make the reference the first name". It
 * is RIM-GRACE-0042 now: the church's initials, the giver's first name
 * (its first word, up to eight letters), and the giver's number.
 *
 * A family gives under one surname, so the surname told a treasurer which
 * household and not which person. The first name says who.
 *
 * Where the first name has no letters a bank reference can carry, the
 * surname's last word is used, as it was; where neither has any, the
 * number stands alone.
 *
 * Every giver already on the records is remade the same way here, once,
 * so nobody is left with the old form and a button to press. The
 * reference each had goes into reference_was (0387), and a statement line
 * carrying it still finds them: a standing order set up with
 * RIM-FRANCIS-0042, or RIM-0042 before it, keeps matching.
 *
 * Nothing else changes. The trigger still makes a reference once and
 * keeps it, giver_reference_remake() is still the one way it is made
 * again, and gifts_import() reads statements as 0387 left it.
 */

create or replace function public.giving_reference_for(p_number integer, p_first text, p_last text)
returns text
language plpgsql
immutable
set search_path = public
as $function$
declare
  word text;
begin
  -- The first name's first word; the whole first name where that leaves under two letters;
  -- the surname's last word where the first name has none.
  word := public.giving_name_letters((regexp_match(btrim(coalesce(p_first, '')), '^(\S+)'))[1]);
  if char_length(word) < 2 then
    word := public.giving_name_letters(p_first);
  end if;
  if char_length(word) < 2 then
    word := public.giving_name_letters((regexp_match(btrim(coalesce(p_last, '')), '(\S+)$'))[1]);
  end if;
  if char_length(word) < 2 then
    return 'RIM-' || lpad(p_number::text, 4, '0');
  end if;
  return 'RIM-' || left(word, 8) || '-' || lpad(p_number::text, 4, '0');
end;
$function$;
revoke all on function public.giving_reference_for(integer, text, text) from public, anon, authenticated;

comment on column public.givers.reference is
  'What the giver puts on a bank transfer: RIM-GRACE-0042, the first name and the giver''s number (0388; the surname in 0386, RIM-0042 before, GIVE0042 before that). Made once by givers_reference_is_set; giver_reference_remake() makes it again. gifts_import() finds any form on a statement line.';

-- Everybody already on the records, once. The trigger lets it through as it does the remake function.
do $remake$
begin
  perform set_config('rim.giver_reference_remake', 'on', true);
  update public.givers v
     set reference = public.giving_reference_for(v.number, v.first_name, v.last_name),
         reference_was = array_append(
           array_remove(array_remove(v.reference_was, public.giving_reference_for(v.number, v.first_name, v.last_name)), v.reference),
           v.reference)
   where v.reference is distinct from public.giving_reference_for(v.number, v.first_name, v.last_name);
  perform set_config('rim.giver_reference_remake', 'off', true);
end
$remake$;

notify pgrst, 'reload schema';
select public.migration_done(388, '0388_a_giving_reference_carries_the_first_name', '4943e33eacdbfa6c82ad6229a587ca176c4be74b7c3ca5edfaee1fab3d30eb58');
