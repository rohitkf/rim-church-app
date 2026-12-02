import { useId, useMemo, useRef, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { ActionButton, Field, FieldGroup, inputClasses } from './Surface'
import { FileButton } from './FileButton'
import { Select } from './Select'
import { DateField } from './DateTimeFields'
import { fetchDepartments, fetchMembersForDepartments } from '../lib/queries'
import { guestLabel, pickable, useGuests } from '../lib/guests'
import {
  RECEIPTS_ON_RAISE,
  CLAIM_CATEGORIES_KEY,
  RECEIPT_ACCEPT,
  categoryOptions,
  editSendsBack,
  fetchClaimCategories,
  formatPounds,
  looksLikeEmail,
  parsePounds,
  needsTaxDeclaration,
  receiptKind,
  showSortCode,
  taxDeclarationLines,
  taxDeclarationText,
  tidyAccountNumber,
  tidySortCode,
  type ClaimDraft,
  type ExpenseClaim,
} from '../lib/expenses'
import { nextSortCode } from '../lib/sortCode'
import { useErrorText } from '../lib/useErrorText'

const today = () => new Date().toLocaleDateString('en-CA')
/** How a guest is told from an account in the one list of who can be owed. */
const GUEST = 'guest:'

type Spot = 'team' | 'category' | 'payeeEmail' | 'amount' | 'spentOn' | 'whatFor' | 'accountName' | 'sortCode' | 'accountNumber' | 'reason' | 'declaration'

/**
 * Raising a claim, or changing one still waiting (0343).
 *
 * Everything the accounts need to pay it in one go: how much, when, what
 * for, and where to send it — so nobody has to come back and ask. A Head
 * may claim for somebody on their team who spent the money; that person
 * is told at each step. With no receipt, it asks why (0351): a claim needs
 * one or the other before it is approved. A claim that pays somebody — a
 * guest, or an honorarium — is not sent until the tax declaration is
 * accepted (0355).
 *
 * Pressed with something missing, it says every problem by name, rings
 * each field with its reason under it, and goes to the first (AGENTS §5).
 */
export function ExpenseClaimForm({
  myId,
  myTeamIds,
  anyTeam,
  editing,
  onDone,
  onCancel,
  submit,
  guestEmails = {},
}: {
  myId: string
  /** The teams this person is on, heads or leads. */
  myTeamIds: string[]
  /** Whoever deals with claims may claim for any team. */
  anyTeam: boolean
  editing?: ExpenseClaim
  onDone: () => void
  onCancel: () => void
  submit: (draft: ClaimDraft, files: File[]) => Promise<void>
  /** The address each guest was last emailed at (0358), offered again when they are chosen. */
  guestEmails?: Record<string, string>
}) {
  const errorText = useErrorText()
  const ids = useId()
  const [team, setTeam] = useState(editing?.department_id ?? (myTeamIds.length === 1 ? myTeamIds[0] : ''))
  const [owed, setOwed] = useState(editing?.owed_to && editing.owed_to !== myId ? editing.owed_to : 'me')
  const [amount, setAmount] = useState(editing ? (editing.amount_pence / 100).toFixed(2) : '')
  const [spentOn, setSpentOn] = useState(editing?.spent_on ?? today())
  const [whatFor, setWhatFor] = useState(editing?.what_for ?? '')
  const [accountName, setAccountName] = useState(editing?.account_name ?? '')
  const [sortCode, setSortCode] = useState(editing?.sort_code ? showSortCode(editing.sort_code) : '')
  const [accountNumber, setAccountNumber] = useState(editing?.account_number ?? '')
  const [reason, setReason] = useState(editing?.no_receipt_reason ?? '')
  const [categoryId, setCategoryId] = useState(editing?.category_id ?? '')
  const [declared, setDeclared] = useState(false)
  // A guest's email, optional (0358): they are emailed where the claim stands, with a link to look it up.
  const [payeeEmail, setPayeeEmail] = useState(editing?.payee_email ?? '')
  const [files, setFiles] = useState<File[]>([])
  const [fileNote, setFileNote] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [tried, setTried] = useState(false)
  const [busy, setBusy] = useState(false)
  const spots = useRef<Partial<Record<Spot, HTMLDivElement | null>>>({})

  const departments = useQuery({ queryKey: ['departments'], queryFn: fetchDepartments })
  // The church's categories (0352): gifts, honorarium, travel… Each says whether a receipt is expected.
  const categories = useQuery({ queryKey: CLAIM_CATEGORIES_KEY, queryFn: fetchClaimCategories })
  const categoryList = categoryOptions(categories.data ?? [], editing?.category_id)
  const category = (categories.data ?? []).find((c) => c.id === categoryId)
  const teamOptions = useMemo(
    () =>
      (departments.data ?? [])
        .filter((d) => anyTeam || myTeamIds.includes(d.id))
        .map((d) => ({ value: d.id, label: d.name })),
    [departments.data, anyTeam, myTeamIds],
  )
  const members = useQuery({
    queryKey: ['expense-claim-members', team],
    queryFn: () => fetchMembersForDepartments([team]),
    enabled: !!team && !editing,
  })
  // The guest list (0346): a visiting worship leader or preacher has no account to be owed through.
  const guestRoll = useGuests()
  const owedOptions = useMemo(() => {
    const team = (members.data ?? [])
      .filter((m) => m.user_id !== myId && m.profiles)
      .map((m) => ({ value: m.user_id, label: `${m.profiles!.first_name} ${m.profiles!.last_name}`.trim() }))
      .sort((a, b) => a.label.localeCompare(b.label))
    const guests = pickable(guestRoll.data ?? [])
      .map((g) => ({ value: `${GUEST}${g.id}`, label: guestLabel(g) }))
      .sort((a, b) => a.label.localeCompare(b.label))
    return [
      { value: 'me', label: 'Me' },
      ...(team.length ? [{ label: 'On the team', options: team }] : []),
      ...(guests.length ? [{ label: 'Guests', options: guests }] : []),
    ]
  }, [members.data, myId, guestRoll.data])
  const owedGuest = owed.startsWith(GUEST) ? owed.slice(GUEST.length) : null
  const owedCount = (members.data?.length ?? 0) + (guestRoll.data?.length ?? 0)
  // Who is paid, by name, for the declaration's words: null when it is the raiser.
  const owedGuestRow = owedGuest ? (guestRoll.data ?? []).find((g) => g.id === owedGuest) : undefined
  const owedMember = !owedGuest && owed !== 'me' ? (members.data ?? []).find((m) => m.user_id === owed)?.profiles : undefined
  const payee = editing
    ? (editing.owed_guest || (editing.owed_to && editing.owed_to !== myId) ? editing.owed_to_name : null)
    : owedGuestRow
      ? guestLabel(owedGuestRow)
      : owedMember
        ? `${owedMember.first_name} ${owedMember.last_name}`.trim()
        : null
  const forGuest = editing ? !!editing.owed_guest : !!owedGuest
  // A guest is paid, or the category pays for somebody's time (0355); once accepted on a claim, it is not asked again.
  const declaring = needsTaxDeclaration({ owedGuest: forGuest ? 'guest' : null, category }) && !editing?.tax_declared_at
  const declaration = taxDeclarationLines(payee)

  const pence = parsePounds(amount)
  const sort = tidySortCode(sortCode)
  const account = tidyAccountNumber(accountNumber)
  // No receipt on the claim, and none being sent with it, where its category expects one: then it says why (0351, 0352).
  const noReceipt = (editing ? editing.files.length === 0 : files.length === 0) && (category?.receipt_expected ?? true)
  const sendsBack = !!editing && editSendsBack(editing)

  const problems: { spot: Spot; text: string }[] = []
  if (!editing && owed !== 'me' && !owedGuest && !team) problems.push({ spot: 'team', text: 'Choose the team, to claim for somebody on it.' })
  if (categoryList.length > 0 && !categoryId) problems.push({ spot: 'category', text: 'Choose what kind of claim it is.' })
  if (!pence) problems.push({ spot: 'amount', text: amount.trim() ? 'That is not an amount the app can read: write it like 12.50, up to £100,000.' : 'The amount is missing.' })
  if (!spentOn) problems.push({ spot: 'spentOn', text: 'The date it was spent is missing.' })
  else if (spentOn > today()) problems.push({ spot: 'spentOn', text: 'The date it was spent cannot be in the future.' })
  if (!whatFor.trim()) problems.push({ spot: 'whatFor', text: 'Say what it was for.' })
  if (!accountName.trim()) problems.push({ spot: 'accountName', text: 'The name on the account to pay into is missing.' })
  if (!sort) problems.push({ spot: 'sortCode', text: sortCode.trim() ? 'A sort code is six digits, like 12-34-56.' : 'The sort code is missing.' })
  if (!account) problems.push({ spot: 'accountNumber', text: accountNumber.trim() ? 'An account number is eight digits.' : 'The account number is missing.' })
  if (noReceipt && !reason.trim()) problems.push({ spot: 'reason', text: 'There is no receipt: add one, or say why there isn’t one.' })
  if (forGuest && payeeEmail.trim() && !looksLikeEmail(payeeEmail)) problems.push({ spot: 'payeeEmail', text: 'That email address doesn’t look right: like name@example.com.' })
  if (declaring && !declared) problems.push({ spot: 'declaration', text: 'Accept the tax declaration: whoever is paid looks after their own tax.' })

  const of = (spot: Spot) => (tried ? (problems.find((p) => p.spot === spot) ?? null) : null)
  const errorId = (spot: Spot) => `${ids}-${spot}-error`
  const marked = (spot: Spot) => (of(spot) ? { 'aria-invalid': true as const, 'aria-describedby': errorId(spot) } : {})
  const ring = (spot: Spot) => (of(spot) ? 'field-error' : '')
  // The reason sits outside the field's <label>: inside it, it would become part of the field's name.
  const under = (spot: Spot) => {
    const p = of(spot)
    return p ? (
      <p id={errorId(spot)} className="text-label-md font-medium text-accent-red-soft">
        {p.text}
      </p>
    ) : null
  }
  const at = (spot: Spot) => (el: HTMLDivElement | null) => void (spots.current[spot] = el)
  const goTo = (spot: Spot) => {
    const box = spots.current[spot]
    box?.querySelector<HTMLElement>('input:not([type=file]), textarea, button')?.focus({ preventScroll: true })
    box?.scrollIntoView?.({ block: 'center', behavior: 'smooth' })
  }

  const pick = (list: File[]) => {
    const taken = list.filter((f) => receiptKind(f))
    const refused = list.filter((f) => !receiptKind(f))
    setFiles((now) => [...now, ...taken].slice(0, RECEIPTS_ON_RAISE))
    setFileNote(refused.length ? `${refused.map((f) => f.name).join(', ')}: only photos, screenshots and PDFs.` : null)
  }

  const send = async () => {
    setTried(true)
    if (problems.length > 0) {
      goTo(problems[0].spot)
      return
    }
    setBusy(true)
    setError(null)
    try {
      await submit(
        {
          departmentId: team || null,
          owedTo: owed === 'me' || owedGuest ? null : owed,
          owedGuest,
          amountPence: pence!,
          spentOn,
          whatFor: whatFor.trim(),
          accountName: accountName.trim(),
          sortCode: sort!,
          accountNumber: account!,
          noReceiptReason: noReceipt ? reason.trim() : null,
          categoryId: categoryId || null,
          taxDeclaration: declaring ? taxDeclarationText(payee) : null,
          payeeEmail: forGuest ? payeeEmail.trim() || null : null,
        },
        files,
      )
      onDone()
    } catch (err) {
      setError(errorText(err, 'The claim could not be sent.'))
    } finally {
      setBusy(false)
    }
  }

  return (
    <form
      className="flex flex-col gap-4"
      noValidate
      onSubmit={(e) => {
        e.preventDefault()
        void send()
      }}
    >
      {!editing && (
        <div className="grid gap-4 sm:grid-cols-2">
          <div ref={at('team')} className="flex flex-col gap-2">
            <Field label="Team">
              <Select
                value={team}
                onChange={(v) => {
                  setTeam(v)
                  // Somebody on the last team is not on this one; a guest is on neither, and stays.
                  if (!owedGuest) setOwed('me')
                }}
                options={teamOptions}
                placeholder={teamOptions.length ? 'Choose the team' : 'No team'}
                aria-label="Team"
              />
            </Field>
            {under('team')}
          </div>
          <Field
            label="Who is owed"
            hint={
              owed === 'me'
                ? 'You spent it. Or choose somebody on the team, or a guest.'
                : owedGuest
                  ? 'A guest has no account: you are told at each step, to pass it on.'
                  : 'They are told at each step.'
            }
          >
            <Select
              value={owed}
              onChange={(v) => {
                setOwed(v)
                // The address this guest was last emailed at, if the field is empty.
                const guest = v.startsWith(GUEST) ? v.slice(GUEST.length) : null
                if (guest && !payeeEmail.trim() && guestEmails[guest]) setPayeeEmail(guestEmails[guest])
              }}
              options={owedOptions}
              aria-label="Who is owed"
              search={owedCount > 8}
            />
          </Field>
        </div>
      )}
      {forGuest && (
        <div ref={at('payeeEmail')} className="flex flex-col gap-2">
          <Field
            label="Their email (optional)"
            hint="They are emailed when it is sent, approved and paid, with a link to see where it stands. They don’t need an account."
          >
            <input
              className={`${inputClasses} ${ring('payeeEmail')}`}
              type="email"
              inputMode="email"
              autoComplete="off"
              value={payeeEmail}
              maxLength={254}
              onChange={(e) => setPayeeEmail(e.target.value)}
              placeholder="name@example.com"
              aria-label="Their email (optional)"
              {...marked('payeeEmail')}
            />
          </Field>
          {under('payeeEmail')}
        </div>
      )}
      {categoryList.length > 0 && (
        <div ref={at('category')} className="flex flex-col gap-2">
          <Field
            label="Category"
            hint={category && !category.receipt_expected ? 'No receipt is expected for this kind of claim.' : 'What kind of claim it is, so the accounts can sort the church’s spending.'}
          >
            <Select value={categoryId} onChange={setCategoryId} options={categoryList} placeholder="Choose the category" aria-label="Category" />
          </Field>
          {under('category')}
        </div>
      )}
      <div className="grid gap-4 sm:grid-cols-2">
        <div ref={at('amount')} className="flex flex-col gap-2">
          <Field label="Amount" hint={pence ? formatPounds(pence) : 'In pounds, like 12.50'}>
            <input
              className={`${inputClasses} ${ring('amount')}`}
              inputMode="decimal"
              autoComplete="off"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              onBlur={() => pence && setAmount((pence / 100).toFixed(2))}
              placeholder="£0.00"
              aria-label="Amount"
              {...marked('amount')}
            />
          </Field>
          {under('amount')}
        </div>
        <div ref={at('spentOn')} className="flex flex-col gap-2">
          <Field label="Spent on">
            <DateField value={spentOn} onChange={setSpentOn} max={today()} clearable={false} aria-label="Spent on" />
          </Field>
          {under('spentOn')}
        </div>
      </div>
      <div ref={at('whatFor')} className="flex flex-col gap-2">
        <Field label="What it was for">
          <textarea
            className={`${inputClasses} min-h-20 py-2.5 ${ring('whatFor')}`}
            value={whatFor}
            maxLength={500}
            onChange={(e) => setWhatFor(e.target.value)}
            placeholder="Two HDMI cables for the projector, from Argos"
            aria-label="What it was for"
            {...marked('whatFor')}
          />
        </Field>
        {under('whatFor')}
      </div>
      <fieldset className="flex flex-col gap-4">
        <legend className="mb-2 text-label-md text-on-surface">Pay it into</legend>
        <div ref={at('accountName')} className="flex flex-col gap-2">
          <Field label="Name on the account">
            <input
              className={`${inputClasses} ${ring('accountName')}`}
              autoComplete="name"
              value={accountName}
              maxLength={70}
              onChange={(e) => setAccountName(e.target.value)}
              aria-label="Name on the account"
              {...marked('accountName')}
            />
          </Field>
          {under('accountName')}
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div ref={at('sortCode')} className="flex flex-col gap-2">
            <Field label="Sort code">
              <input
                className={`${inputClasses} ${ring('sortCode')}`}
                inputMode="numeric"
                autoComplete="off"
                value={sortCode}
                onChange={(e) => {
                  const raw = e.target.value
                  setSortCode((prev) => nextSortCode(prev, raw))
                }}
                placeholder="12-34-56"
                aria-label="Sort code"
                {...marked('sortCode')}
              />
            </Field>
            {under('sortCode')}
          </div>
          <div ref={at('accountNumber')} className="flex flex-col gap-2">
            <Field label="Account number">
              <input
                className={`${inputClasses} ${ring('accountNumber')}`}
                inputMode="numeric"
                autoComplete="off"
                value={accountNumber}
                maxLength={9}
                onChange={(e) => setAccountNumber(e.target.value)}
                onBlur={() => account && setAccountNumber(account)}
                placeholder="12345678"
                aria-label="Account number"
                {...marked('accountNumber')}
              />
            </Field>
            {under('accountNumber')}
          </div>
        </div>
        <p className="text-body-sm text-on-surface-variant">
          Seen only by you and whoever deals with claims. The sort code and account number are wiped 30 days after it is paid.
        </p>
      </fieldset>
      {!editing && (
        // A group, not a <label>: a label round these buttons would press the first of them.
        <FieldGroup label="Receipts or screenshots">
          {files.length > 0 && (
            <ul className="flex flex-wrap gap-2">
              {files.map((f, i) => (
                <li key={`${f.name}-${i}`} className="flex max-w-full items-center gap-1 rounded-full bg-raised py-1 pl-3 pr-1 text-body-sm text-on-surface">
                  <span className="min-w-0 truncate">{f.name}</span>
                  <button
                    type="button"
                    className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-on-surface-variant hover:bg-raised-strong"
                    aria-label={`Take off ${f.name}`}
                    onClick={() => setFiles((now) => now.filter((_, j) => j !== i))}
                  >
                    ×
                  </button>
                </li>
              ))}
            </ul>
          )}
          {files.length < RECEIPTS_ON_RAISE && (
            <FileButton accept={RECEIPT_ACCEPT} multiple onFiles={pick} label={files.length ? 'Add another' : 'Add a receipt'} />
          )}
          <span className="text-label-sm text-on-surface-faint">
            Up to {RECEIPTS_ON_RAISE}: photos, screenshots or PDFs. Photos are made smaller before they are sent.
          </span>
          {fileNote && <p className="text-label-md font-medium text-accent-red-soft">{fileNote}</p>}
        </FieldGroup>
      )}
      {noReceipt && (
        <div ref={at('reason')} className="flex flex-col gap-2">
          <Field
            label="Why there is no receipt"
            hint="A claim needs a receipt, or a reason there isn’t one, before it can be approved. Like: paid cash at a market stall."
          >
            <textarea
              className={`${inputClasses} min-h-16 py-2.5 ${ring('reason')}`}
              value={reason}
              maxLength={500}
              onChange={(e) => setReason(e.target.value)}
              aria-label="Why there is no receipt"
              {...marked('reason')}
            />
          </Field>
          {under('reason')}
        </div>
      )}
      {declaring && (
        <div ref={at('declaration')} className="flex flex-col gap-2">
          <section aria-labelledby={`${ids}-tax`} className={`rounded-[var(--radius-row)] bg-raised p-4 ${ring('declaration')}`}>
            <h3 id={`${ids}-tax`} className="text-body-lg font-semibold text-on-surface">
              Tax declaration
            </h3>
            <p className="mt-1 text-body-sm text-on-surface-variant">
              {forGuest
                ? 'A guest is being paid, so they look after their own tax. They have no account here: show them these words, and tick once they agree.'
                : payee
                  ? `${category?.name ?? 'This'} pays for somebody’s time, so they look after their own tax. Show ${payee} these words, and tick once they agree.`
                  : `${category?.name ?? 'This'} pays for your time, so you look after your own tax.`}
            </p>
            <p className="mt-3 text-body-sm text-on-surface">{declaration.opening}</p>
            <ul className="mt-1 list-disc space-y-1 pl-5 text-body-sm text-on-surface">
              {declaration.points.map((p) => (
                <li key={p}>{p}</li>
              ))}
            </ul>
            <label className="mt-4 flex items-start gap-3 text-body-md text-on-surface">
              <input
                type="checkbox"
                checked={declared}
                onChange={(e) => setDeclared(e.target.checked)}
                className="mt-0.5 h-5 w-5 shrink-0 accent-[var(--color-primary)]"
                {...marked('declaration')}
              />
              <span>{payee ? `${payee} agrees, and I accept this declaration` : 'I accept this declaration'}</span>
            </label>
          </section>
          {under('declaration')}
        </div>
      )}
      {sendsBack && (
        <p className="rounded-[var(--radius-chip)] bg-accent-orange/10 px-3 py-2 text-body-sm text-on-surface">
          It was {editing!.held_status === 'approved' ? 'approved' : 'checked'} before the question. Saving a change sends it back to wait to be approved again.
        </p>
      )}
      {tried && problems.length > 0 && (
        <div role="alert" aria-label="What to put right" className="rounded-[var(--radius-chip)] bg-error-container px-3.5 py-3 text-body-sm text-on-error-container">
          <p className="font-semibold">{editing ? 'Not saved yet:' : 'Not sent yet:'}</p>
          <ul className="mt-1 list-disc space-y-0.5 pl-5">
            {problems.map((p) => (
              <li key={p.spot}>
                {/* A block, so a reason that runs to two lines keeps its bullet on the first. */}
                <button type="button" onClick={() => goTo(p.spot)} className="block text-left font-medium underline underline-offset-2">
                  {p.text}
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
      {error && (
        <p role="alert" className="rounded-[var(--radius-chip)] bg-error-container px-3 py-2 text-body-sm text-on-error-container">
          {error}
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        <ActionButton type="submit" disabled={busy}>
          {busy ? (editing ? 'Saving…' : 'Sending…') : editing ? 'Save the changes' : 'Send the claim'}
        </ActionButton>
        <ActionButton tone="quiet" onClick={onCancel} disabled={busy}>
          Cancel
        </ActionButton>
      </div>
    </form>
  )
}
