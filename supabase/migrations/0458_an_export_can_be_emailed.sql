-- An export can be emailed, to an address or several (0458).
--
-- The Owner, 29 December 2026: "add extra option in EXPORT & EMAIL where we can choose an email or emails to export and send
-- it to ... if the export file size is too big, ask to download instead".
--
--   app.email_exports  may send an export from the app to any address.
--
-- The file is made in the browser and sent by the edge function export-email, from the church's own address. That is a way
-- to email anybody anything, so it is a right of its own (the Owner, and an Admin out of the box), it is counted, and what
-- was sent is kept: who, to whom, the file's name and size. Never the file itself.

insert into public.permission_catalog (capability, role_key, reaches, default_reach) values
  ('app.email_exports', 'admin', '{none,all}', 'all'),
  ('app.email_exports', 'pastor', '{none,all}', 'none'),
  ('app.email_exports', 'overwatch', '{none,all}', 'none'),
  ('app.email_exports', 'head', '{none,all}', 'none'),
  ('app.email_exports', 'assistant', '{none,all}', 'none'),
  ('app.email_exports', 'coordinator', '{none,all}', 'none'),
  ('app.email_exports', 'member', '{none,all}', 'none'),
  ('app.email_exports', 'newcomer', '{none,all}', 'none')
on conflict (capability, role_key) do update set reaches = excluded.reaches, default_reach = excluded.default_reach;

create table if not exists public.export_emails (
  id uuid primary key default gen_random_uuid(),
  sent_by uuid not null references public.profiles(id) on delete cascade,
  sent_to text[] not null,
  file_name text not null,
  bytes integer not null,
  created_at timestamptz not null default now(),
  -- When the email service took it; or why it did not.
  sent_at timestamptz,
  failed text
);
create index if not exists export_emails_sent_by_idx on public.export_emails (sent_by, created_at desc);
alter table public.export_emails enable row level security;
revoke all on public.export_emails from anon, authenticated;
grant select on public.export_emails to authenticated;
-- Their own: the addresses they sent to before are offered again.
drop policy if exists export_emails_own on public.export_emails;
create policy export_emails_own on public.export_emails for select to authenticated using (sent_by = (select auth.uid()));

-- Asked by the function as the person sending: may they, and is it an email that can go. Answers what the email says of them.
create or replace function public.export_email_begin(p_to text[], p_file text, p_bytes integer)
returns jsonb
language plpgsql
security definer
set search_path to 'public'
as $function$
declare
  me uuid := auth.uid();
  v_to text[];
  v_id uuid;
begin
  if me is null or not coalesce(public.may(me, 'app.email_exports'), false) then
    raise exception 'Emailing an export is not open to you.' using errcode = '42501';
  end if;
  -- Two at once are counted one after the other.
  perform pg_advisory_xact_lock(hashtextextended('export_email:' || me::text, 0));

  select array_agg(distinct lower(btrim(a))) into v_to from unnest(p_to) a where btrim(coalesce(a, '')) <> '';
  if v_to is null then
    raise exception 'Add an email address to send it to.' using errcode = '22023';
  end if;
  if cardinality(v_to) > 10 then
    raise exception 'Send it to 10 addresses at most.' using errcode = '22023';
  end if;
  if exists (select 1 from unnest(v_to) a where char_length(a) > 254 or a !~ '^[^\s@,;<>"]+@[^\s@,;<>"]+\.[^\s@,;<>"]+$') then
    raise exception 'One of those is not an email address.' using errcode = '22023';
  end if;
  if char_length(btrim(coalesce(p_file, ''))) not between 1 and 160 then
    raise exception 'The file has no name.' using errcode = '22023';
  end if;
  if coalesce(p_bytes, 0) <= 0 or p_bytes > 10485760 then
    raise exception 'That file is too big to email. Download it instead.' using errcode = '22023';
  end if;
  if (select count(*) from public.export_emails e where e.sent_by = me and e.failed is null and e.created_at > now() - interval '1 day') >= 30 then
    raise exception 'You have emailed 30 exports in a day, which is the most. Download this one instead.' using errcode = '22023';
  end if;

  -- The record is kept for six months.
  delete from public.export_emails where created_at < now() - interval '180 days';

  insert into public.export_emails (sent_by, sent_to, file_name, bytes) values (me, v_to, btrim(p_file), p_bytes) returning id into v_id;
  return (select jsonb_build_object('id', v_id, 'to', v_to, 'name', nullif(btrim(concat_ws(' ', p.first_name, p.last_name)), ''), 'email', p.email)
          from public.profiles p where p.id = me);
end;
$function$;
revoke all on function public.export_email_begin(text[], text, integer) from public, anon;
grant execute on function public.export_email_begin(text[], text, integer) to authenticated;

-- Written by the function with the service key: it went, or why it did not.
create or replace function public.export_email_end(p_id uuid, p_failed text default null)
returns void
language sql
security definer
set search_path to 'public'
as $function$
  update public.export_emails set sent_at = case when p_failed is null then now() end, failed = left(p_failed, 300) where id = p_id;
$function$;
revoke all on function public.export_email_end(uuid, text) from public, anon, authenticated;
grant execute on function public.export_email_end(uuid, text) to service_role;
select public.migration_done(458, '0458_an_export_can_be_emailed', 'c90a6de8ef270366551548c8c9230cb91de793d38c46ac862dc9a5ff56fae88b');
