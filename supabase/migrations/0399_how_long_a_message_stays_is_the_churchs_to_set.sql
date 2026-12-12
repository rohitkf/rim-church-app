-- 0399: how long a message stays on screen is the church's to set.
--
-- The Owner, 12 December 2026: "can we control how long the toaster should be visible for ? If not add
-- that in settings".
--
-- It could not be controlled. The short messages that come up at the bottom of the screen ("Saved",
-- "Put back") stayed 2.6 seconds, a number written in the app. app_settings.toast_seconds is that
-- number now: three seconds out of the box, two to twenty, in Settings, General, for whoever holds
-- that room. It is a floor, not the whole story: a message with something to press on it (Undo, ten
-- seconds) or one that says something went wrong keeps its own longer time when that is longer, so
-- nobody can set Undo out of reach by choosing a short number.
--
-- A column, not a key of `display`: the settings that belong to no one page are General's, and
-- app_setting_rooms() is what the guard on the row reads to say whose a column is.

alter table public.app_settings
  add column if not exists toast_seconds integer not null default 3
  check (toast_seconds between 2 and 20);
comment on column public.app_settings.toast_seconds is
  'How many seconds a message at the bottom of the screen stays, at the least (0399). One with Undo on it, or an error, keeps its own time when that is longer.';

-- Whose each column is to change. Restated from 0373 with toast_seconds in General.
create or replace function public.app_setting_rooms(col text)
returns text[]
language sql
immutable
set search_path = public
as $function$
  select case
    when col in ('id', 'updated_at', 'updated_by', 'call_time_notice_sent_on') then null
    when col = 'logo_url' then array['settings.logo']
    when col = 'video_tutorial_url' then array['settings.video']
    when col = 'feedback_retention_days' then array['settings.feedback']
    when col in ('timezone', 'notification_keep_count', 'notification_retention_days', 'privacy_details', 'recycle_bin_days', 'toast_seconds') then array['settings.general']
    when col = 'nav_layout' then array['settings.menu']
    when col = 'overwatch_pages' then array['settings.overwatch']
    when col = 'coordinator_color' then array['settings.rota']
    when col in ('stage_clear_dow', 'stage_clear_hour') then array['settings.stage', 'settings.pages']
    when col like 'clock\_in\_%' then array['settings.clockin', 'settings.pages']
    when col like 'prayer\_%' then array['settings.prayer', 'settings.pages']
    else array['settings.pages']
  end;
$function$;

select public.migration_done(399, '0399_how_long_a_message_stays_is_the_churchs_to_set', 'b44474705a1857f7677c3a1babb411fb243c140e83f5dcad31ea8706415c288e');
