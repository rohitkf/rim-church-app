/*
 * Three helpers 0343 added — the claims' money and digits, and the free
 * plan's file storage — without a fixed search path. They call nothing but
 * Postgres's own functions, so nothing could be swapped under them; the
 * security advisor flags any function without one all the same, and every
 * other function here has one. So they have one too.
 */
alter function public.expense_money(integer) set search_path = public;
alter function public.expense_digits(text) set search_path = public;
alter function public.storage_limit_bytes() set search_path = public;
select public.migration_done(344, '0344_three_helpers_keep_their_own_path', '9327bf33c1b5fd919e9a910f3312902debba7cd20cff1dabc54f0624494badca');
