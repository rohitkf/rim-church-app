-- 0419: five more looks, and anybody may wear any of them.
--
-- The Owner, 26 December 2026, of five more looks drawn after well-known products: "People can choose from any of these
-- as well". Each person's own look is kept in their own browser, as their colour and season are, so nothing here holds it.
-- app_settings.ui_look (0414) stays the church's: what everybody wears until they choose, and the Owner's alone to set.
-- It may now be any of the nine.

alter table public.app_settings drop constraint if exists app_settings_ui_look_check;
alter table public.app_settings add constraint app_settings_ui_look_check
  check (ui_look in ('classic', 'glass', 'expressive', 'crisp', 'focus', 'hearth', 'aurora', 'paper', 'studio'));
comment on column public.app_settings.ui_look is
  'How the app is drawn for whoever has not chosen a look of their own (0414, 0419). The Owner''s alone to change.';

notify pgrst, 'reload schema';
select public.migration_done(419, '0419_five_more_looks_and_each_persons_own', 'cd9ff4e97fa1c6c8c84728fe240429e3655a4a202af6ea28eb84ce9fe551fecf');
