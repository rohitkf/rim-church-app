-- 0414: the Owner chooses how the app looks.
--
-- The Owner, 25 December 2026: "Also want to choose UI themes so that i can choose how the UI looks
-- (only ffor owner)".
--
-- app_settings.ui_look is that choice, for the whole church: 'classic' is the app as it has always
-- looked, and three more are drawn by the app itself (frontend/src/looks.css). Nothing changes for
-- anybody until the Owner picks one.
--
-- The Owner's alone, and not a row in Access & Privileges. Every other room of Settings is a right the
-- Owner may give (0277), and an Admin starts with every such right (0361). This one was asked for as
-- the Owner's only, so the guard on the settings row asks who the Owner is and nothing else. The rest
-- of the guard is as production has it.
--
-- church_look() is the one fact for whoever asks, signed in or not, as church_logo_path() is (0398):
-- the sign-in page and the pages opened from a link wear the same look as the app behind them.

alter table public.app_settings
  add column if not exists ui_look text not null default 'classic'
  check (ui_look in ('classic', 'glass', 'expressive', 'crisp'));
comment on column public.app_settings.ui_look is
  'How the app is drawn for everybody (0414): classic, glass, expressive or crisp. The Owner''s alone to change.';

create or replace function public.app_settings_guard_rooms()
returns trigger
language plpgsql
security definer
set search_path = public
as $function$
declare
  me uuid := auth.uid();
  was jsonb := to_jsonb(old);
  now_ jsonb := to_jsonb(new);
  col text;
  rooms text[];
  room text;
  held boolean;
begin
  if me is null then
    return new;
  end if;
  for col in select key from jsonb_object_keys(now_) as key loop
    if (now_ -> col) is not distinct from (was -> col) then
      continue;
    end if;
    -- The Owner's alone, whatever Access & Privileges says (0414).
    if col = 'ui_look' then
      if public.is_super_admin(me) then
        continue;
      end if;
      raise exception 'Only the Owner can change how the app looks.'
        using errcode = '42501', detail = col;
    end if;
    rooms := public.app_setting_rooms(col);
    if col = 'call_time_notice_sent_on' then
      raise exception 'Changing that setting is not open to you.'
        using errcode = '42501', detail = col;
    end if;
    if rooms is null then
      continue;
    end if;
    held := false;
    foreach room in array rooms loop
      if public.may(me, room) then
        held := true;
        exit;
      end if;
    end loop;
    if not held then
      raise exception 'Changing that setting is not open to you.'
        using errcode = '42501', detail = col;
    end if;
  end loop;
  return new;
end;
$function$;
revoke all on function public.app_settings_guard_rooms() from public, anon, authenticated;

create or replace function public.church_look()
returns text
language sql
stable
security definer
set search_path = public
as $function$
  select s.ui_look from public.app_settings s limit 1
$function$;
revoke all on function public.church_look() from public;
grant execute on function public.church_look() to anon, authenticated;
comment on function public.church_look() is
  'How the Owner has chosen the app to look (0414). For anybody: the signed-out pages wear it too.';

notify pgrst, 'reload schema';
select public.migration_done(414, '0414_the_owner_chooses_how_the_app_looks', 'bda8b6b28a11fe6b02c93b7344a3b94c7bf79fd2c33943c1ea1da5b8600be595');
