import { useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { ActionButton, SectionTile, inputClasses } from './Surface'
import { APPROVALS_KEY } from '../lib/approvals'
import { CLAIM_EMAILS_KEY, CLAIM_EMAILS_MAX, fetchClaimEmails, saveClaimEmails, sendClaimEmailTest, tidyEmail } from '../lib/expenses'
import { showToast } from '../lib/toast'
import { useErrorText } from '../lib/useErrorText'

/**
 * Where your claims notifications are emailed (0345): up to five
 * addresses of your own. With none listed, only a claim that is with you
 * now (0429) and the answer to one you raised (0430) are emailed, to the address on your account. "Pastor … should be notified via email to all
 * the emails he has listed or entered." Each one gets what the bell says
 * and a link; bank details only as the church's setting allows (0347). A test goes the whole way: bell, phone
 * and every address here.
 */
export function ClaimEmailsCard() {
  const errorText = useErrorText()
  const queryClient = useQueryClient()
  const query = useQuery({ queryKey: CLAIM_EMAILS_KEY, queryFn: fetchClaimEmails })
  const emails = query.data ?? []
  const [typed, setTyped] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const save = async (next: string[], said: string) => {
    setBusy(true)
    setError(null)
    try {
      await saveClaimEmails(next)
      await Promise.all([CLAIM_EMAILS_KEY, APPROVALS_KEY].map((queryKey) => queryClient.invalidateQueries({ queryKey })))
      showToast(said)
      return true
    } catch (err) {
      setError(errorText(err, 'The addresses could not be saved.'))
      return false
    } finally {
      setBusy(false)
    }
  }

  const add = async () => {
    const email = tidyEmail(typed)
    if (!email) {
      setError('That is not an email address.')
      return
    }
    if (emails.includes(email)) {
      setTyped('')
      return
    }
    if (await save([...emails, email], 'Address added')) setTyped('')
  }

  const test = async () => {
    setBusy(true)
    setError(null)
    try {
      await sendClaimEmailTest()
      showToast(emails.length === 1 ? 'Test sent to that address' : `Test sent to all ${emails.length} addresses`)
    } catch (err) {
      setError(errorText(err, 'The test could not be sent.'))
    } finally {
      setBusy(false)
    }
  }

  return (
    <SectionTile
      title="Email me about claims"
      hint="A claim waiting for you, and the answer to one you raised, are emailed to you already. List an address to be emailed every claims notification."
      collapsible
      defaultOpen={false}
    >
      <p className="mb-3 text-body-sm text-on-surface-variant">
        Up to {CLAIM_EMAILS_MAX} addresses, used in place of the one on your account. Each email has what the notification says, a link, and the claim’s receipts, each receipt once. Bank details only as far as Settings allows, and only to whoever deals with claims. Only you see this list.
      </p>
      {emails.length > 0 && (
        <ul className="mb-3 flex flex-wrap gap-2" aria-label="Addresses">
          {emails.map((e) => (
            <li key={e} className="flex max-w-full items-center gap-1 rounded-full bg-raised py-1 pl-3 pr-1 text-body-sm text-on-surface">
              <span className="min-w-0 break-all">{e}</span>
              <button
                type="button"
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-on-surface-variant hover:bg-raised-strong"
                aria-label={`Stop emailing ${e}`}
                disabled={busy}
                onClick={() => void save(emails.filter((x) => x !== e), 'Address taken off')}
              >
                ×
              </button>
            </li>
          ))}
        </ul>
      )}
      {emails.length < CLAIM_EMAILS_MAX && (
        <form
          className="flex flex-col gap-2 min-[420px]:flex-row"
          onSubmit={(e) => {
            e.preventDefault()
            void add()
          }}
        >
          <input
            className={`${inputClasses} min-[420px]:flex-1`}
            type="email"
            inputMode="email"
            autoComplete="email"
            value={typed}
            onChange={(e) => setTyped(e.target.value)}
            placeholder="name@example.com"
            aria-label="An address to email claims to"
          />
          <ActionButton type="submit" tone="quiet" disabled={busy || !typed.trim()}>
            Add
          </ActionButton>
        </form>
      )}
      {emails.length > 0 && (
        <div className="mt-3">
          <ActionButton tone="ghost" size="sm" disabled={busy} onClick={() => void test()}>
            Send a test
          </ActionButton>
        </div>
      )}
      {error && (
        <p role="alert" className="mt-3 rounded-[var(--radius-chip)] bg-error-container px-3 py-2 text-body-sm text-on-error-container">
          {error}
        </p>
      )}
    </SectionTile>
  )
}
