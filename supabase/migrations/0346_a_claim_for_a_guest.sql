/*
 * A claim for somebody on the guest list (0343).
 *
 * The Owner, 29 November 2026: "In case anyone in guest list is what we
 * raise claim for. Like a guest who came for worship". A visiting worship
 * leader or preacher spends on the day and has no account, so a Head could
 * not name them as who is owed: that was themselves, or somebody on their
 * team with an account.
 *
 * A claim can now be owed to a guest on the church's roll (`owed_guest`).
 * The guest's name is copied onto the claim as every name is, so taking
 * them off the roll later leaves the record whole. A guest has no bell, so
 * nobody is told for them: the Head who raised it is told at each step, as
 * they already are, and passes it on. A guest who has since joined is
 * chosen as the account they now have. No team is needed for a guest —
 * they are on none — though one can be given.
 *
 * expense_claim_raise() takes one argument more, last and optional, so the
 * app already in production, which sends eight, is answered as before. It
 * is dropped and made again rather than added beside the old one: two
 * functions of one name that both fit eight arguments is a call the API
 * cannot choose between.
 */

alter table public.expense_claims
  add column if not exists owed_guest uuid references public.guests(id) on delete set null;
comment on column public.expense_claims.owed_guest is
  'Who is owed, when it is somebody on the guest list and not an account (0346). owed_to is null then; owed_to_name has their name either way.';
create index if not exists expense_claims_owed_guest on public.expense_claims (owed_guest);
alter table public.expense_claims drop constraint if exists expense_claims_owed_to_one;
alter table public.expense_claims add constraint expense_claims_owed_to_one check (owed_to is null or owed_guest is null);

drop function if exists public.expense_claim_raise(uuid, uuid, integer, date, text, text, text, text);

create or replace function public.expense_claim_raise(
  p_department uuid,
  p_owed_to uuid,
  p_amount_pence integer,
  p_spent_on date,
  p_what_for text,
  p_account_name text,
  p_sort_code text,
  p_account_number text,
  p_owed_guest uuid default null
)
returns uuid
language plpgsql
security definer
set search_path = public
as $function$
declare
  uid uuid := auth.uid();
  -- Who the money goes to: an account (yourself unless said), or nobody's account when it is a guest's.
  owed uuid := case when p_owed_guest is null then coalesce(p_owed_to, auth.uid()) end;
  guest_name text;
  v_sort text := public.expense_digits(p_sort_code);
  v_account text := public.expense_digits(p_account_number);
  team text;
  claim uuid;
  n integer;
begin
  if uid is null then
    raise exception 'Sign in first.' using errcode = '42501';
  end if;
  if not public.may(uid, 'claims.raise') then
    raise exception 'Raising expense claims is not open to you.' using errcode = '42501';
  end if;
  if p_department is not null then
    select d.name into team from public.departments d where d.id = p_department;
    if team is null then
      raise exception 'That team is not there any more.' using errcode = '22023';
    end if;
    if not public.expense_on_team(uid, p_department) and not public.expense_claims_sees_all(uid) then
      raise exception 'You can only claim for a team you are on.' using errcode = '42501';
    end if;
  end if;
  if p_owed_guest is not null then
    if p_owed_to is not null then
      raise exception 'A claim is owed to one person: somebody with an account, or a guest.' using errcode = '22023';
    end if;
    -- Somebody on the guest list who has not since joined: once they have an account, the claim is the account's.
    select btrim(coalesce(g.title || ' ', '') || g.name) into guest_name
    from public.guests g where g.id = p_owed_guest and g.became_member is null;
    if guest_name is null then
      raise exception 'That guest is not on the guest list, or has an account now: choose them by name instead.' using errcode = '22023';
    end if;
  elsif owed <> uid then
    if p_department is null then
      raise exception 'Say which team it was for, to claim for somebody else.' using errcode = '22023';
    end if;
    if not public.expense_on_team(owed, p_department) then
      raise exception 'They are not on that team.' using errcode = '22023';
    end if;
  end if;
  if p_amount_pence is null or p_amount_pence < 1 or p_amount_pence > 10000000 then
    raise exception 'Give the amount, between 1p and £100,000.' using errcode = '22023';
  end if;
  if nullif(btrim(coalesce(p_what_for, '')), '') is null or char_length(btrim(p_what_for)) > 500 then
    raise exception 'Say what it was for, in under 500 characters.' using errcode = '22023';
  end if;
  if nullif(btrim(coalesce(p_account_name, '')), '') is null or char_length(btrim(p_account_name)) > 70 then
    raise exception 'Give the name on the account.' using errcode = '22023';
  end if;
  if p_spent_on is null or p_spent_on > public.church_today() then
    raise exception 'The date it was spent cannot be in the future.' using errcode = '22023';
  end if;
  if v_sort !~ '^[0-9]{6}$' then
    raise exception 'A sort code is six digits.' using errcode = '22023';
  end if;
  if v_account !~ '^[0-9]{8}$' then
    raise exception 'An account number is eight digits.' using errcode = '22023';
  end if;

  insert into public.expense_claims (
    raised_by, raised_by_name, owed_to, owed_guest, owed_to_name, department_id, team_name,
    amount_pence, spent_on, what_for, account_name, sort_code, account_number, account_last4
  ) values (
    uid, public.expense_person_name(uid), owed, p_owed_guest, coalesce(guest_name, public.expense_person_name(owed)), p_department, team,
    p_amount_pence, p_spent_on, btrim(p_what_for), btrim(p_account_name), v_sort, v_account, right(v_account, 4)
  )
  returning id, number into claim, n;

  insert into public.expense_claim_events (claim_id, kind, by_id, by_name)
  values (claim, 'raised', uid, public.expense_person_name(uid));

  perform public.expense_tell_reviewers('any', uid, claim,
    'New expense claim ' || n || ': ' || public.expense_money(p_amount_pence) || ' from ' || public.expense_person_name(uid)
    || case when guest_name is not null then ' for ' || guest_name || ' (a guest)' else '' end
    || ' — ' || left(btrim(p_what_for), 80));
  if owed is not null and owed <> uid then
    perform public.expense_tell(owed, uid, claim,
      public.expense_person_name(uid) || ' claimed ' || public.expense_money(p_amount_pence) || ' back for you — ' || left(btrim(p_what_for), 80));
  end if;
  return claim;
end;
$function$;

revoke all on function public.expense_claim_raise(uuid, uuid, integer, date, text, text, text, text, uuid) from public, anon;
grant execute on function public.expense_claim_raise(uuid, uuid, integer, date, text, text, text, text, uuid) to authenticated;

notify pgrst, 'reload schema';
select public.migration_done(346, '0346_a_claim_for_a_guest', 'c63795fcd2fadb0f50238a1e7de06eee7c3ba8f51fcab8a85b524f4e81476a31');
