/*
 * Who a claim's receipts have been emailed to (0347).
 *
 * The Owner, 29 November 2026: once a claim has gone by email with its
 * receipts attached, "we could even delete that claim altogether safely".
 * Safe only if the receipts really went, and until now the app kept that
 * to itself: push-notify notes each receipt it attaches, per person, in
 * expense_claim_file_emails, which nobody could read. So a claim now says
 * it on its card: "Receipts emailed to Pastor John and you", or "2 of 3".
 *
 * expense_claims_emailed() gives, for every claim the caller may read
 * already, each person its receipts went to, how many, and when last.
 * A name and a count, never an address. "Emailed" here means Resend took
 * the email for delivery; whether it reached the inbox is Resend's to say.
 *
 * The table is now live too, so the line appears as the email goes.
 */

create or replace function public.expense_claims_emailed()
returns table (claim_id uuid, user_id uuid, name text, receipts integer, last_sent timestamptz)
language sql
stable
security definer
set search_path = public
as $function$
  select f.claim_id, s.user_id, public.expense_person_name(s.user_id), count(*)::integer, max(s.sent_at)
  from public.expense_claim_file_emails s
  join public.expense_claim_files f on f.id = s.file_id
  where public.expense_claim_readable(auth.uid(), f.claim_id)
  group by f.claim_id, s.user_id
$function$;

revoke all on function public.expense_claims_emailed() from public, anon;
grant execute on function public.expense_claims_emailed() to authenticated;

drop trigger if exists expense_claim_file_emails_live on public.expense_claim_file_emails;
create trigger expense_claim_file_emails_live after insert or update or delete on public.expense_claim_file_emails
  for each statement execute function public.live_table_changed();

notify pgrst, 'reload schema';
select public.migration_done(349, '0349_who_a_claims_receipts_went_to', 'f662cc68e180b11e97d2b30975db2758ccd44c80c45ce14dc116ff891732aba2');
