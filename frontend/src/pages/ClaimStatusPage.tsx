import { useState } from 'react'
import { useParams } from 'react-router-dom'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { PublicNothing, PublicShell } from '../components/PublicShell'
import { ActionButton, Steps, inputClasses } from '../components/Surface'
import { CheckIcon } from '../components/icons'
import {
  claimStatusSteps,
  confirmPayeeDetails,
  fetchClaimStatus,
  flagPayeeDetails,
  formatPounds,
  payeeConfirmationText,
  showSortCode,
  taxDeclarationLines,
  type ClaimStatusView,
} from '../lib/expenses'
import { humanError } from '../lib/humanError'
import { READER_LOCALE } from '../lib/readerLocale'

const longDate = (iso: string) => new Date(`${iso.slice(0, 10)}T12:00:00`).toLocaleDateString(READER_LOCALE, { day: 'numeric', month: 'long', year: 'numeric' })

/** What the guest is told, step by step: where it stands, and what happens next. */
function standing(v: ClaimStatusView): { headline: string; next: string } {
  const first = v.raised_by.split(' ')[0] || v.raised_by
  switch (v.stage) {
    case 'waiting':
      return { headline: 'Sent, and waiting to be approved', next: 'The church checks and approves claims. You will be emailed when it is approved.' }
    case 'question':
      return { headline: 'Waiting on a question', next: `The church has asked ${first} something about it. It moves on once they answer.` }
    case 'approved':
      return { headline: 'Approved', next: 'It will be paid soon. You will be emailed when it is.' }
    case 'paid':
      return {
        headline: 'Paid',
        next: `${formatPounds(v.amount_pence)} was paid${v.paid_on ? ` on ${longDate(v.paid_on)}` : ''}${v.account_last4 ? ` into the account ending ${v.account_last4}` : ''}. It can take a working day or two to show.`,
      }
    case 'not_approved':
      return { headline: 'Not approved', next: `${first} can tell you more.` }
  }
}

/**
 * The guest checks what the church will pay, and into which account, and
 * agrees the tax declaration as theirs (0360) — or says something is wrong.
 * Neither holds the claim up: the church pays on its own checks.
 */
function CheckDetails({ token, v }: { token: string; v: ClaimStatusView }) {
  const queryClient = useQueryClient()
  const [agreed, setAgreed] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [flagging, setFlagging] = useState(false)
  const [note, setNote] = useState('')
  const [flagged, setFlagged] = useState(false)
  const first = v.raised_by.split(' ')[0] || v.raised_by
  const { opening, points } = taxDeclarationLines(null)

  if (v.confirmed_at) {
    return (
      <p className="flex items-start gap-2 rounded-[var(--radius-row)] bg-raised p-4 text-body-md text-on-surface">
        <CheckIcon aria-hidden="true" width={18} height={18} className="mt-0.5 shrink-0 text-accent-green-soft" />
        <span>You confirmed these details on {longDate(v.confirmed_at)}. Thank you.</span>
      </p>
    )
  }
  if (!v.may_confirm) return null

  const act = async (work: () => Promise<unknown>, fallback: string, after: () => void) => {
    setBusy(true)
    setError(null)
    try {
      await work()
      after()
      await queryClient.invalidateQueries({ queryKey: ['claim-status', token] })
    } catch (err) {
      setError(humanError(err, fallback, false))
    } finally {
      setBusy(false)
    }
  }

  const account: [string, string][] = v.check
    ? [
        ['Name on account', v.check.account_name ?? '—'],
        ...(v.check.sort_code ? ([['Sort code', showSortCode(v.check.sort_code)]] as [string, string][]) : []),
        ...(v.check.account_last4 ? ([['Account', `Ending ${v.check.account_last4}`]] as [string, string][]) : []),
      ]
    : []

  return (
    <section aria-labelledby="check-details" className="flex flex-col gap-4 rounded-[var(--radius-row)] bg-raised p-4 sm:p-5">
      <div className="flex flex-col gap-1">
        <h2 id="check-details" className="text-headline-sm text-on-surface">
          Check your details
        </h2>
        <p className="text-body-sm text-on-surface-variant">
          Please check the name, the amount and the account it will be paid into, and read the declaration. Confirming helps the church get it right; it
          doesn’t hold up the payment.
        </p>
      </div>
      {account.length > 0 && (
        <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-body-md">
          {account.map(([k, val]) => (
            <div key={k} className="contents">
              <dt className="text-on-surface-variant">{k}</dt>
              <dd className="min-w-0 break-words font-mono tabular text-on-surface">{val}</dd>
            </div>
          ))}
        </dl>
      )}
      <div className="text-body-sm text-on-surface">
        <p className="font-medium">Tax declaration</p>
        <p className="mt-1">{opening}</p>
        <ul className="mt-1 list-disc space-y-1 pl-5">
          {points.map((p) => (
            <li key={p}>{p}</li>
          ))}
        </ul>
      </div>
      <label className="flex items-start gap-3 text-body-md text-on-surface">
        <input type="checkbox" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} className="mt-0.5 h-5 w-5 shrink-0 accent-[var(--color-primary)]" />
        <span className="required-mark">These details are right, and I agree to the declaration</span>
      </label>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <ActionButton
          disabled={busy || !agreed}
          onClick={() => void act(() => confirmPayeeDetails(token, payeeConfirmationText(v)), 'That could not be confirmed. Try again in a moment.', () => undefined)}
        >
          {busy && !flagging ? 'Confirming…' : 'Confirm my details'}
        </ActionButton>
        {!flagging && !flagged && (
          <button type="button" className="tap text-label-md text-accent-blue-soft hover:underline" onClick={() => setFlagging(true)}>
            Something’s not right?
          </button>
        )}
      </div>
      {flagging && (
        <div className="flex flex-col gap-2">
          <label htmlFor="flag-note" className="required-mark text-body-sm font-medium text-on-surface">
            What isn’t right?
          </label>
          <textarea
            id="flag-note"
            rows={3}
            maxLength={500}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="The sort code is wrong, for example"
            className={inputClasses}
          />
          <div className="flex flex-wrap gap-2">
            <ActionButton
              size="sm"
              disabled={busy || note.trim() === ''}
              onClick={() =>
                void act(() => flagPayeeDetails(token, note.trim()), 'That could not be sent. Try again in a moment.', () => {
                  setFlagging(false)
                  setFlagged(true)
                  setNote('')
                })
              }
            >
              {busy ? 'Sending…' : 'Send'}
            </ActionButton>
            <ActionButton size="sm" tone="quiet" disabled={busy} onClick={() => setFlagging(false)}>
              Cancel
            </ActionButton>
          </div>
        </div>
      )}
      {flagged && (
        <p role="status" className="text-body-sm text-on-surface-variant">
          Sent. {first} and the church have been told, and will be in touch.
        </p>
      )}
      {error && (
        <p role="alert" className="rounded-[var(--radius-chip)] bg-error-container px-3 py-2 text-body-sm text-on-error-container">
          {error}
        </p>
      )}
    </section>
  )
}

/**
 * Where a guest's expense claim stands (0358): the page the link in their
 * emails opens, for somebody who is not in the app — a visiting preacher, a
 * guest musician. No account, no menus: the church's name, the claim in a
 * few plain facts, and three steps; and, since 0360, their details to
 * check and confirm.
 */
export function ClaimStatusPage() {
  const { token = '' } = useParams()
  const status = useQuery({ queryKey: ['claim-status', token], queryFn: () => fetchClaimStatus(token), retry: false })

  if (status.isLoading) {
    return (
      <PublicShell title="Your expense claim" logoPath={null}>
        <p className="mt-10 text-center text-body-sm text-on-surface-variant">Loading…</p>
      </PublicShell>
    )
  }
  // Nothing came back, or nothing could be asked: not the same as a link that leads nowhere.
  if (status.data === undefined) {
    return (
      <PublicShell title="Your expense claim" logoPath={null}>
        <div className="mt-10 rounded-[var(--radius-card)] bg-surface-lowest p-6 text-center hairline">
          <h1 className="text-headline-md text-on-surface">Your claim could not be loaded</h1>
          <p className="mt-2 text-body-md text-on-surface-variant">Nothing has happened to it. Check your connection and try again.</p>
          <ActionButton className="mt-4" onClick={() => void status.refetch()}>
            Try again
          </ActionButton>
        </div>
      </PublicShell>
    )
  }
  if (!status.data) {
    return (
      <PublicNothing
        title="No such claim"
        body="This link doesn’t lead to an expense claim. It may have been withdrawn — whoever raised it for you can tell you more."
      />
    )
  }
  const v = status.data
  const { headline, next } = standing(v)
  const facts: [string, string][] = [
    ['Claim', `${v.number}`],
    ['For', v.payee],
    ['Amount', formatPounds(v.amount_pence)],
    ['What for', v.what_for],
    ...(v.category ? ([['Kind', v.category]] as [string, string][]) : []),
    ['Spent on', longDate(v.spent_on)],
    ['Sent by', `${v.raised_by}, ${longDate(v.raised_on)}`],
  ]
  return (
    <PublicShell title="Your expense claim" logoPath={null}>
      <article className="mt-4 flex flex-col gap-6 rounded-[var(--radius-card)] bg-surface-lowest p-5 hairline sm:p-6">
        <header className="flex flex-col gap-1">
          <p className="font-mono text-label-sm text-on-surface-faint">Expense claim {v.number}</p>
          <h1 className="text-headline-md text-on-surface">{headline}</h1>
          <p className="text-body-md text-on-surface-variant">{next}</p>
        </header>
        <Steps steps={claimStatusSteps(v.stage)} label="Where your claim stands" />
        <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-body-md">
          {facts.map(([k, val]) => (
            <div key={k} className="contents">
              <dt className="text-on-surface-variant">{k}</dt>
              <dd className="min-w-0 break-words text-on-surface">{val}</dd>
            </div>
          ))}
        </dl>
        <CheckDetails token={token} v={v} />
        <p className="text-body-sm text-on-surface-faint">You are emailed as it moves on. Keep this link: it is how you look it up, and you need no account.</p>
      </article>
    </PublicShell>
  )
}
