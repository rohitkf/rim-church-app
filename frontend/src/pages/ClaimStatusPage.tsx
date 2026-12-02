import { useParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { PublicNothing, PublicShell } from '../components/PublicShell'
import { Steps } from '../components/Surface'
import { claimStatusSteps, fetchClaimStatus, formatPounds, type ClaimStatusView } from '../lib/expenses'

const longDate = (iso: string) => new Date(`${iso.slice(0, 10)}T12:00:00`).toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' })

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
 * Where a guest's expense claim stands (0358): the page the link in their
 * emails opens, for somebody who is not in the app — a visiting preacher, a
 * guest musician. No account, no menus: the church's name, the claim in a
 * few plain facts, and three steps. Nothing more than the emails say.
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
  if (status.error || !status.data) {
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
        <p className="text-body-sm text-on-surface-faint">You are emailed as it moves on. Keep this link: it is how you look it up, and you need no account.</p>
      </article>
    </PublicShell>
  )
}
