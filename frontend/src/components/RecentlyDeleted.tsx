import { useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { ActionButton, SectionTile } from './Surface'
import { useConfirmAction } from './ConfirmAction'
import {
  PAID_CLAIM_KEPT,
  RECYCLE_BIN_KEY,
  daysWords,
  deleteForGood,
  isPaidClaimKept,
  putBack,
  useBinDays,
  useRecentlyDeleted,
  type BinKind,
  type BinRow,
} from '../lib/recycleBin'
import { useErrorText } from '../lib/useErrorText'
import { showToast } from '../lib/toast'
import { READER_LOCALE } from '../lib/readerLocale'
import { Named } from './Named'

const day = (iso: string) => new Date(iso).toLocaleDateString(READER_LOCALE, { day: 'numeric', month: 'short' })

/** What goes with it, said before the word is given. */
const FOR_GOOD_WORDS: Record<BinKind, string> = {
  expense_claim: 'The claim, its history and its receipts go. It cannot be put back after this.',
  call_request: 'The request and everything that was done about it go. It cannot be put back after this.',
  diary_entry: 'The entry goes. It cannot be put back after this.',
  guest_pastor:
    'Their record, every visit, what they spoke at, what they were given and their files go with them, and so do any of their visits removed on their own. It cannot be put back after this.',
  guest_visit: 'The visit, the form they sent for it and its files go. It cannot be put back after this.',
  newcomer: 'Everything they gave when they registered goes, with what they said about photographs. It cannot be put back after this.',
}

/**
 * Recently deleted (0359), at the foot of a page: what this person may put
 * back, each with when it was deleted, by whom, and until when it is kept.
 * Nothing at all when there is nothing — a page does not carry an empty bin.
 *
 * Anything in it can also be deleted for good from here (0397, every kind
 * since 0400), after being asked once. `plain` is the same list without a
 * card of its own, for a sheet that holds two of them (Guest Pastors).
 */
export function RecentlyDeleted({
  kind,
  noun,
  plural,
  title = 'Recently deleted',
  only,
  plain = false,
  onPutBack,
}: {
  kind: BinKind
  /** "claim", "request", "entry" */
  noun: string
  /** Where adding an s is not it: "entries". */
  plural?: string
  /** Where a page has two of these: "Recently removed visits". */
  title?: string
  /** Some of the kind only: one pastor's visits, on that pastor's page. */
  only?: (row: BinRow) => boolean
  /** A heading and the rows, with no card round them and nothing to fold. */
  plain?: boolean
  onPutBack: () => Promise<unknown>
}) {
  const errorText = useErrorText()
  const queryClient = useQueryClient()
  const rows = useRecentlyDeleted(kind, only)
  const [busy, setBusy] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const days = useBinDays()
  const { ask, dialog } = useConfirmAction()
  if (rows.length === 0) return null

  /** Either button: do it, refresh the bin and the page, say so; or say what went wrong. */
  const act = (r: BinRow, what: () => Promise<string>, failed: string) => {
    setBusy(r.id)
    setError(null)
    what()
      .then(async (said) => {
        await Promise.all([queryClient.invalidateQueries({ queryKey: RECYCLE_BIN_KEY }), onPutBack()])
        showToast(said)
      })
      // A paid claim is kept for the Owner: say so, in the database's own words.
      .catch((err: unknown) => setError(isPaidClaimKept(err) ? PAID_CLAIM_KEPT : errorText(err, failed)))
      .finally(() => setBusy(null))
  }

  const count = rows.length === 1 ? `One ${noun}` : `${rows.length} ${plural ?? `${noun}s`}`
  const list = (
    <>
      <ul className={`${plain ? 'mt-1' : 'mt-3'} flex flex-col divide-y divide-outline-variant`}>
        {rows.map((r) => (
          <li key={r.id} className="flex flex-wrap items-center gap-x-3 gap-y-2 py-3">
            <div className="min-w-0 flex-1 basis-56">
              <p className="break-words text-body-md text-on-surface">{r.label}</p>
              <p className="text-label-md text-on-surface-variant">
                Deleted {day(r.deleted_at)}
                {r.deleted_by_name && <Named text={` by ${r.deleted_by_name}`} />} · kept until {day(r.kept_until)}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <ActionButton
                tone="quiet"
                size="sm"
                disabled={busy !== null}
                aria-label={`Put back ${r.label}`}
                onClick={() => act(r, () => putBack(r.id).then(() => 'Put back'), 'It could not be put back.')}
              >
                {busy === r.id ? 'Working…' : 'Put back'}
              </ActionButton>
              <ActionButton
                tone="danger-quiet"
                size="sm"
                disabled={busy !== null}
                aria-label={`Delete ${r.label} for good`}
                onClick={() =>
                  ask({
                    title: `Delete ${r.label} for good?`,
                    body: FOR_GOOD_WORDS[kind],
                    confirmLabel: 'Delete for good',
                    onConfirm: () =>
                      act(
                        r,
                        () => deleteForGood(r.id).then((n) => (n > 1 ? `Deleted for good, with ${n - 1} removed ${n - 1 === 1 ? 'visit' : 'visits'} of theirs` : 'Deleted for good')),
                        'It could not be deleted.',
                      ),
                  })
                }
              >
                Delete for good
              </ActionButton>
            </div>
          </li>
        ))}
      </ul>
      {error && (
        <p role="alert" className="mt-2 rounded-[var(--radius-chip)] bg-error-container px-3 py-2 text-body-sm text-on-error-container">
          {error}
        </p>
      )}
      {dialog}
    </>
  )

  if (plain) {
    return (
      <section>
        <h3 className="text-body-md font-semibold text-on-surface">{title}</h3>
        <p className="text-body-sm text-on-surface-variant">{count}.</p>
        {list}
      </section>
    )
  }

  return (
    <SectionTile
      title={title}
      hint={`${count}. Kept for ${daysWords(days)}, then gone for good: put back anything deleted by mistake, or delete it for good now.`}
      collapsible
      defaultOpen={false}
    >
      {list}
    </SectionTile>
  )
}
