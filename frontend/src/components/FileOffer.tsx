import { useEffect, useState, useSyncExternalStore } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useAuth } from '../auth/AuthContext'
import { downloadFile } from '../lib/downloadFile'
import { emailMeant, isEmailAddress } from '../lib/emailAddress'
import { EdgeFunctionRefusal, invokeEdgeFunction } from '../lib/edgeFunction'
import { EMAIL_LIMIT_BYTES, EMAIL_LIMIT_TO, addressesIn, askWhereFilesGo, base64Of, doneWithFile, givenFile, onGivenFile, sizeWords, type GivenFile } from '../lib/giveFile'
import { supabase } from '../lib/supabaseClient'
import { showToast } from '../lib/toast'
import { usePermissions } from '../lib/usePermissions'
import { ActionButton, Field, Overlay, inputClasses } from './Surface'

const BEFORE_KEY = ['export-emails'] as const

/** The addresses this person sent an export to before, the latest first. */
async function fetchSentBefore(): Promise<string[]> {
  const { data, error } = await supabase.from('export_emails').select('sent_to').is('failed', null).order('created_at', { ascending: false }).limit(20)
  if (error) throw error
  return [...new Set((data ?? []).flatMap((r: { sent_to: string[] }) => r.sent_to))].slice(0, 6)
}

/**
 * What to do with an export that is ready: keep it, or email it (0458). The
 * one place every export of the app passes through (lib/giveFile), drawn once
 * in the shell, for whoever may email one; everybody else's just downloads.
 */
export function FileOffer() {
  const { can } = usePermissions()
  const may = can('app.email_exports')
  useEffect(() => {
    askWhereFilesGo(may)
    return () => askWhereFilesGo(false)
  }, [may])
  // Signed out with one still open: it is not the next person's to find.
  useEffect(() => doneWithFile, [])
  const file = useSyncExternalStore(onGivenFile, givenFile)
  return file ? <Offer key={file.name + file.bytes.length} file={file} /> : null
}

/** What to say when it did not go. No answer is not a no: a second press could send it twice, so it says so. */
function whyNot(err: unknown): string {
  if (err instanceof EdgeFunctionRefusal) return err.message
  if (err instanceof Error && err.name === 'FunctionsFetchError') {
    return 'There was no answer, so it may or may not have been sent. Check your connection, and ask whether it came before you send it again.'
  }
  return 'It could not be emailed. Try again, or download it instead.'
}

function Offer({ file }: { file: GivenFile }) {
  const { session } = useAuth()
  const queryClient = useQueryClient()
  const before = useQuery({ queryKey: BEFORE_KEY, queryFn: fetchSentBefore })
  const [typed, setTyped] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const tooBig = file.bytes.length > EMAIL_LIMIT_BYTES
  const to = addressesIn(typed)
  const mine = session?.user.email?.toLowerCase()
  const offered = [...new Set([...(mine ? [mine] : []), ...(before.data ?? [])])].filter((a) => !to.includes(a))
  const meant = to.map((a) => ({ a, meant: emailMeant(a) })).find((x) => x.meant)
  const close = () => {
    if (!busy) doneWithFile()
  }

  const download = () => {
    downloadFile(file.bytes, file.name, file.type)
    doneWithFile()
  }
  const send = async () => {
    const wrong = to.filter((a) => !isEmailAddress(a))
    if (to.length === 0) return setError('Add an email address to send it to.')
    if (wrong.length > 0) return setError(`${wrong.join(', ')} ${wrong.length === 1 ? 'is not an email address' : 'are not email addresses'}.`)
    if (to.length > EMAIL_LIMIT_TO) return setError(`Send it to ${EMAIL_LIMIT_TO} addresses at most.`)
    setBusy(true)
    setError(null)
    try {
      await invokeEdgeFunction('export-email', { to, name: file.name, content: base64Of(file.bytes) })
      void queryClient.invalidateQueries({ queryKey: BEFORE_KEY })
      doneWithFile()
      showToast(to.length === 1 ? `Emailed to ${to[0]}` : `Emailed to ${to.length} addresses`)
    } catch (err) {
      setError(whyNot(err))
      setBusy(false)
    }
  }

  return (
    <Overlay label="Your file is ready" align="sheet" onDismiss={close}>
      <form
        noValidate
        onSubmit={(e) => {
          e.preventDefault()
          if (!tooBig && !busy) void send()
        }}
        className="flex max-h-[92dvh] w-full flex-col gap-4 overflow-y-auto rounded-t-[var(--radius-card)] bg-surface-lowest p-6 shadow-[inset_0_0_0_1px_var(--color-outline-variant),var(--shadow-lifted)] sm:max-w-md sm:rounded-[var(--radius-card)]"
      >
        <div>
          <h2 className="text-headline-md">Your file is ready</h2>
          <p className="mt-1 text-body-sm text-on-surface-variant [overflow-wrap:anywhere]">
            {file.name}, {sizeWords(file.bytes.length)}
          </p>
        </div>

        <ActionButton type="button" tone={tooBig ? undefined : 'quiet'} disabled={busy} onClick={download} className="w-full justify-center">
          Download
        </ActionButton>

        {tooBig ? (
          <p role="note" className="rounded-[var(--radius-chip)] bg-raised px-3 py-2.5 text-body-sm text-on-surface-variant">
            This file is too big to email: the most is {sizeWords(EMAIL_LIMIT_BYTES)}. Download it instead.
          </p>
        ) : (
          <div className="flex flex-col gap-3 border-t border-border-subtle pt-4">
            <Field required label="Email it to">
              <textarea
                value={typed}
                onChange={(e) => {
                  setTyped(e.target.value)
                  setError(null)
                }}
                rows={2}
                inputMode="email"
                autoComplete="off"
                autoCapitalize="off"
                autoCorrect="off"
                spellCheck={false}
                placeholder="name@example.com, another@example.com"
                aria-describedby="file-offer-hint"
                className={inputClasses}
              />
            </Field>
            {meant?.meant && (
              <p className="text-body-sm text-on-surface-variant">
                Did you mean{' '}
                <button type="button" className="text-accent-blue-soft underline" onClick={() => setTyped(to.map((a) => (a === meant.a ? meant.meant : a)).join(', '))}>
                  {meant.meant}
                </button>
                ?
              </p>
            )}
            {offered.length > 0 && (
              <ul aria-label="Add an address" className="flex flex-wrap gap-2">
                {offered.map((a) => (
                  <li key={a} className="min-w-0 max-w-full">
                    <button
                      type="button"
                      aria-label={`Add ${a}`}
                      onClick={() => {
                        setTyped([...to, a].join(', '))
                        setError(null)
                      }}
                      className="tap max-w-full rounded-full px-3 py-1.5 text-left text-label-md text-on-surface-variant hairline [overflow-wrap:anywhere] hover:bg-raised hover:text-on-surface"
                    >
                      + {a === mine ? 'Me' : a}
                    </button>
                  </li>
                ))}
              </ul>
            )}
            <p id="file-offer-hint" className="text-label-md text-on-surface-variant">
              Up to {EMAIL_LIMIT_TO}, with a comma between them. They see each other’s addresses, and a reply comes to you. Send it only to people who should have what is in it.
            </p>
            {error && (
              <p role="alert" className="rounded-[var(--radius-chip)] bg-error-container px-3 py-2 text-body-sm text-on-error-container [overflow-wrap:anywhere]">
                {error}
              </p>
            )}
            <div className="flex flex-wrap gap-2">
              <ActionButton type="submit" disabled={busy}>
                {busy ? 'Sending…' : 'Email it'}
              </ActionButton>
              <ActionButton type="button" tone="quiet" disabled={busy} onClick={close}>
                Close
              </ActionButton>
            </div>
          </div>
        )}
        {tooBig && (
          <ActionButton type="button" tone="quiet" onClick={close} className="self-start">
            Close
          </ActionButton>
        )}
      </form>
    </Overlay>
  )
}
