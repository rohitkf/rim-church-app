import { useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { ActionButton, SectionTile } from './Surface'
import { RECYCLE_BIN_KEY, daysWords, fetchRecentlyDeleted, putBack, useBinDays, type BinKind, type BinRow } from '../lib/recycleBin'
import { useErrorText } from '../lib/useErrorText'
import { showToast } from '../lib/toast'

const day = (iso: string) => new Date(iso).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })

/**
 * Recently deleted (0359), at the foot of a page: what this person may put
 * back, each with when it was deleted, by whom, and until when it is kept.
 * Nothing at all when there is nothing — a page does not carry an empty bin.
 */
export function RecentlyDeleted({
  kind,
  noun,
  plural,
  title = 'Recently deleted',
  only,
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
  onPutBack: () => Promise<unknown>
}) {
  const errorText = useErrorText()
  const queryClient = useQueryClient()
  const list = useQuery({ queryKey: [...RECYCLE_BIN_KEY, kind], queryFn: () => fetchRecentlyDeleted(kind) })
  const [busy, setBusy] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const days = useBinDays()
  const rows = (list.data ?? []).filter((r) => !only || only(r))
  if (rows.length === 0) return null

  return (
    <SectionTile
      title={title}
      hint={`${rows.length === 1 ? `One ${noun}` : `${rows.length} ${plural ?? `${noun}s`}`}. Kept for ${daysWords(days)}, then gone for good: put back anything deleted by mistake.`}
      collapsible
      defaultOpen={false}
    >
      <ul className="mt-3 flex flex-col divide-y divide-outline-variant">
        {rows.map((r) => (
          <li key={r.id} className="flex flex-wrap items-center gap-x-3 gap-y-2 py-3">
            <div className="min-w-0 flex-1 basis-56">
              <p className="break-words text-body-md text-on-surface">{r.label}</p>
              <p className="text-label-md text-on-surface-variant">
                Deleted {day(r.deleted_at)}
                {r.deleted_by_name ? ` by ${r.deleted_by_name}` : ''} · kept until {day(r.kept_until)}
              </p>
            </div>
            <ActionButton
              tone="quiet"
              size="sm"
              disabled={busy !== null}
              aria-label={`Put back ${r.label}`}
              onClick={() => {
                setBusy(r.id)
                setError(null)
                putBack(r.id)
                  .then(async () => {
                    await Promise.all([queryClient.invalidateQueries({ queryKey: RECYCLE_BIN_KEY }), onPutBack()])
                    showToast('Put back')
                  })
                  .catch((err: unknown) => setError(errorText(err, 'It could not be put back.')))
                  .finally(() => setBusy(null))
              }}
            >
              {busy === r.id ? 'Putting back…' : 'Put back'}
            </ActionButton>
          </li>
        ))}
      </ul>
      {error && (
        <p role="alert" className="mt-2 rounded-[var(--radius-chip)] bg-error-container px-3 py-2 text-body-sm text-on-error-container">
          {error}
        </p>
      )}
    </SectionTile>
  )
}
