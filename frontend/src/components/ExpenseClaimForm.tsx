import { useMemo, useRef, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { ActionButton, Field, inputClasses } from './Surface'
import { Select } from './Select'
import { DateField } from './DateTimeFields'
import { fetchDepartments, fetchMembersForDepartments } from '../lib/queries'
import { guestLabel, pickable, useGuests } from '../lib/guests'
import {
  RECEIPTS_ON_RAISE,
  formatPounds,
  parsePounds,
  receiptKind,
  tidyAccountNumber,
  tidySortCode,
  type ClaimDraft,
  type ExpenseClaim,
} from '../lib/expenses'
import { useErrorText } from '../lib/useErrorText'

const today = () => new Date().toLocaleDateString('en-CA')
/** How a guest is told from an account in the one list of who can be owed. */
const GUEST = 'guest:'

/**
 * Raising a claim, or changing one still waiting (0343).
 *
 * Everything the accounts need to pay it in one go: how much, when, what
 * for, and where to send it — so nobody has to come back and ask. A Head
 * may claim for somebody on their team who spent the money; that person
 * is told at each step.
 */
export function ExpenseClaimForm({
  myId,
  myTeamIds,
  anyTeam,
  editing,
  onDone,
  onCancel,
  submit,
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
}) {
  const errorText = useErrorText()
  const [team, setTeam] = useState(editing?.department_id ?? (myTeamIds.length === 1 ? myTeamIds[0] : ''))
  const [owed, setOwed] = useState(editing?.owed_to && editing.owed_to !== myId ? editing.owed_to : 'me')
  const [amount, setAmount] = useState(editing ? (editing.amount_pence / 100).toFixed(2) : '')
  const [spentOn, setSpentOn] = useState(editing?.spent_on ?? today())
  const [whatFor, setWhatFor] = useState(editing?.what_for ?? '')
  const [accountName, setAccountName] = useState(editing?.account_name ?? '')
  const [sortCode, setSortCode] = useState(editing?.sort_code ?? '')
  const [accountNumber, setAccountNumber] = useState(editing?.account_number ?? '')
  const [files, setFiles] = useState<File[]>([])
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const picker = useRef<HTMLInputElement>(null)

  const departments = useQuery({ queryKey: ['departments'], queryFn: fetchDepartments })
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

  const pence = parsePounds(amount)

  const pick = (list: FileList | null) => {
    if (!list) return
    const taken = [...list].filter((f) => receiptKind(f))
    const refused = [...list].filter((f) => !receiptKind(f))
    setFiles((now) => [...now, ...taken].slice(0, RECEIPTS_ON_RAISE))
    setError(refused.length ? `${refused.map((f) => f.name).join(', ')}: only photos, screenshots and PDFs.` : null)
    if (picker.current) picker.current.value = ''
  }

  const send = async () => {
    const sort = tidySortCode(sortCode)
    const account = tidyAccountNumber(accountNumber)
    const problem = !pence
      ? 'Give the amount, like 12.50.'
      : !whatFor.trim()
        ? 'Say what it was for.'
        : !spentOn || spentOn > today()
          ? 'Give the date it was spent; it cannot be in the future.'
          : !accountName.trim()
            ? 'Give the name on the account to pay into.'
            : !sort
              ? 'A sort code is six digits, like 12-34-56.'
              : !account
                ? 'An account number is eight digits.'
                : owed !== 'me' && !owedGuest && !team
                  ? 'Say which team, to claim for somebody else.'
                  : null
    if (problem) {
      setError(problem)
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
      onSubmit={(e) => {
        e.preventDefault()
        void send()
      }}
    >
      {!editing && (
        <div className="grid gap-4 sm:grid-cols-2">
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
            <Select value={owed} onChange={setOwed} options={owedOptions} aria-label="Who is owed" search={owedCount > 8} />
          </Field>
        </div>
      )}
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Amount" hint={pence ? formatPounds(pence) : 'In pounds, like 12.50'}>
          <input
            className={inputClasses}
            inputMode="decimal"
            autoComplete="off"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="£0.00"
            aria-label="Amount"
          />
        </Field>
        <Field label="Spent on">
          <DateField value={spentOn} onChange={setSpentOn} max={today()} clearable={false} aria-label="Spent on" />
        </Field>
      </div>
      <Field label="What it was for">
        <textarea
          className={`${inputClasses} min-h-20 py-2.5`}
          value={whatFor}
          maxLength={500}
          onChange={(e) => setWhatFor(e.target.value)}
          placeholder="Two HDMI cables for the projector, from Argos"
          aria-label="What it was for"
        />
      </Field>
      <fieldset className="flex flex-col gap-4">
        <legend className="mb-2 text-label-md text-on-surface">Pay it into</legend>
        <Field label="Name on the account">
          <input className={inputClasses} autoComplete="name" value={accountName} maxLength={70} onChange={(e) => setAccountName(e.target.value)} aria-label="Name on the account" />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Sort code">
            <input
              className={inputClasses}
              inputMode="numeric"
              autoComplete="off"
              value={sortCode}
              maxLength={8}
              onChange={(e) => setSortCode(e.target.value)}
              placeholder="12-34-56"
              aria-label="Sort code"
            />
          </Field>
          <Field label="Account number">
            <input
              className={inputClasses}
              inputMode="numeric"
              autoComplete="off"
              value={accountNumber}
              maxLength={9}
              onChange={(e) => setAccountNumber(e.target.value)}
              placeholder="12345678"
              aria-label="Account number"
            />
          </Field>
        </div>
        <p className="text-body-sm text-on-surface-variant">
          Seen only by you and whoever deals with claims. The sort code and account number are wiped 30 days after it is paid.
        </p>
      </fieldset>
      {!editing && (
        <Field label="Receipts or screenshots" hint={`Up to ${RECEIPTS_ON_RAISE}: photos, screenshots or PDFs. Photos are made smaller before they are sent.`}>
          <div className="flex flex-col gap-2">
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
              <label className="tap inline-flex w-fit cursor-pointer items-center rounded-full bg-raised px-4 py-2 text-label-md text-on-surface hairline hover:border-secondary">
                {files.length ? 'Add another' : 'Add a receipt'}
                <input ref={picker} type="file" multiple accept="image/jpeg,image/png,image/webp,application/pdf" className="sr-only" onChange={(e) => pick(e.target.files)} />
              </label>
            )}
          </div>
        </Field>
      )}
      {error && (
        <p role="alert" className="rounded-[var(--radius-chip)] bg-error-container px-3 py-2 text-body-sm text-on-error-container">
          {error}
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        <ActionButton type="submit" disabled={busy}>
          {busy ? 'Sending…' : editing ? 'Save the changes' : 'Send the claim'}
        </ActionButton>
        <ActionButton tone="quiet" onClick={onCancel} disabled={busy}>
          Cancel
        </ActionButton>
      </div>
    </form>
  )
}
