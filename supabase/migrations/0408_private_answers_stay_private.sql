/*
 * 0408 -- answers written for the asker stay the asker's
 *
 * 0407 lets whoever asks a written poll say who reads the answers: the
 * asker, or everybody it is for. Somebody who answered a poll read only by
 * the asker wrote for the asker. So once anybody has answered, the poll
 * cannot be opened up to everybody: the database refuses it, as it refuses
 * a change of anonymity after the first answer. Closing it up again, from
 * everybody to the asker, is always allowed: it shows nobody anything more.
 */

create or replace function public.poll_anonymity_is_settled_by_the_first_answer()
returns trigger
language plpgsql
security definer
set search_path = public
as $function$
declare
  answered boolean := exists (select 1 from public.team_poll_votes v where v.poll_id = old.id)
                      or exists (select 1 from public.team_poll_answers a where a.poll_id = old.id);
begin
  if new.anonymous is distinct from old.anonymous and answered then
    raise exception 'Whether a poll is anonymous cannot change once somebody has answered it.'
      using errcode = '42501';
  end if;
  if new.answer_kind is distinct from old.answer_kind and answered then
    raise exception 'How a poll is answered cannot change once somebody has answered it.'
      using errcode = '42501';
  end if;
  if old.answers_seen_by = 'asker' and new.answers_seen_by = 'everyone' and answered then
    raise exception 'Somebody has answered for the asker alone, so the answers cannot be opened up to everybody.'
      using errcode = '42501';
  end if;
  return new;
end;
$function$;
drop trigger if exists team_polls_anonymity_is_settled on public.team_polls;
create trigger team_polls_anonymity_is_settled before update of anonymous, answer_kind, answers_seen_by on public.team_polls
  for each row execute function public.poll_anonymity_is_settled_by_the_first_answer();

notify pgrst, 'reload schema';
select public.migration_done(408, '0408_private_answers_stay_private', '1387689d259a8fdce692b8a76d60973b69f537c3e5bd73c517bcdfafaea196a2');
