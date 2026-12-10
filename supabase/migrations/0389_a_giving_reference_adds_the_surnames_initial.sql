/*
 * 0389 -- a giving reference adds the surname's initial
 *
 * 0388 made the reference the giver's first name and number,
 * RIM-GRACE-0042. The Owner, 10 December 2026: "But what if there's
 * people with same guest names". Two givers of one first name were never
 * given one reference, the number sees to that. But the name on a
 * statement line is there to catch a mistyped number, and it cannot tell
 * one Grace from another: a number typed wrong that happened to be the
 * other Grace's was put with her and nothing said so. Offered the
 * surname's initial as well, the Owner: "Yes, add the surname's initial".
 *
 * It is RIM-GRACEF-0042 now: the first name's first word, up to seven
 * letters, then the first letter of the surname's last word, and the
 * giver's number. Eight letters at most, as before, so the whole
 * reference still fits the eighteen characters a bank allows.
 *
 * Where the surname has no letter a bank reference can carry, the first
 * name stands alone; where the first name has under two, the surname's
 * last word is used, as it was; where neither has any, the number alone.
 *
 * Every giver already on the records is remade the same way here, once.
 * The reference each had goes into reference_was (0387), and a statement
 * line carrying it still finds them: RIM-GRACE-0042, RIM-FRANCIS-0042 and
 * RIM-0042 before them all keep matching.
 *
 * Nothing else changes: the trigger makes a reference once and keeps it,
 * giver_reference_remake() makes it again, gifts_import() reads
 * statements as 0387 left it.
 */

create or replace function public.giving_reference_for(p_number integer, p_first text, p_last text)
returns text
language plpgsql
immutable
set search_path = public
as $function$
declare
  first_word text;
  last_word text;
  word text;
begin
  -- The first name's first word, or the whole first name where that leaves under two letters.
  first_word := public.giving_name_letters((regexp_match(btrim(coalesce(p_first, '')), '^(\S+)'))[1]);
  if char_length(first_word) < 2 then
    first_word := public.giving_name_letters(p_first);
  end if;
  -- The surname's last word, or the whole surname where that has no letters.
  last_word := public.giving_name_letters((regexp_match(btrim(coalesce(p_last, '')), '(\S+)$'))[1]);
  if char_length(last_word) < 1 then
    last_word := public.giving_name_letters(p_last);
  end if;

  if char_length(first_word) >= 2 then
    word := case when char_length(last_word) >= 1 then left(first_word, 7) || left(last_word, 1) else left(first_word, 8) end;
  elsif char_length(last_word) >= 2 then
    word := left(last_word, 8);
  else
    return 'RIM-' || lpad(p_number::text, 4, '0');
  end if;
  return 'RIM-' || word || '-' || lpad(p_number::text, 4, '0');
end;
$function$;
revoke all on function public.giving_reference_for(integer, text, text) from public, anon, authenticated;

comment on column public.givers.reference is
  'What the giver puts on a bank transfer: RIM-GRACEF-0042, the first name, the surname''s initial and the giver''s number (0389; the first name alone in 0388, the surname in 0386, RIM-0042 before, GIVE0042 before that). Made once by givers_reference_is_set; giver_reference_remake() makes it again. gifts_import() finds any form on a statement line.';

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
select public.migration_done(389, '0389_a_giving_reference_adds_the_surnames_initial', 'bf983b669f7dfcc9c1bd6b1aeed5f7effb770852dfa378d21a8afa6a8e808140');
