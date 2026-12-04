import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { QueryState } from '../components/QueryState'
import { ActionButton, PageHeader, Tile } from '../components/Surface'
import { SearchField } from '../components/SearchField'
import { GuestAvatar } from '../components/GuestAvatar'
import { PastorSheet } from '../components/GuestPastorSheets'
import { supabase } from '../lib/supabaseClient'
import { matchScore } from '../lib/searchMatch'
import { showToast } from '../lib/toast'
import { RecentlyDeleted } from '../components/RecentlyDeleted'
import { useAuth } from '../auth/AuthContext'
import { GUEST_BUCKET, GUEST_PASTORS_KEY, clearGuestOrphans, fetchDirectory, pastorName, summarise, todayIso, visitDays, type PastorSummary } from '../lib/guestPastors'

/** What the list says about somebody's nearest visit. */
function visitLine(s: PastorSummary): string {
  if (!s.nearest) return 'No visits written down yet'
  const what = s.nearest.occasion ? ` · ${s.nearest.occasion}` : ''
  // Asked for the days, and not said yet (0368).
  if (!s.nearest.from_date) return `Coming, days to be said${what}`
  const days = visitDays(s.nearest.from_date, s.nearest.to_date)
  if (s.when === 'now') return `Here now · ${days}${what}`
  if (s.when === 'coming') return `Coming ${days}${what}`
  return `Last here ${days}${what}`
}

/**
 * Guest Pastors (0366): everybody who has come to minister, or is to, for
 * whoever keeps the directory — a Pastor and an Admin out of the box, and
 * the Owner. Whoever is here or coming is first; then everybody else, most
 * recent visit first. Each opens to their own page: who they are, and a
 * card a visit.
 */
export function GuestPastorsPage() {
  const [today] = useState(() => todayIso())
  const [query, setQuery] = useState('')
  const [adding, setAdding] = useState(false)
  const navigate = useNavigate()
  const qc = useQueryClient()
  const directory = useQuery({ queryKey: [...GUEST_PASTORS_KEY, 'directory'], queryFn: fetchDirectory })
  const { viewAs } = useAuth()
  // Files of pastors and visits gone for good, out of the bin as well (0373): whoever keeps the directory clears them, quietly, once a visit. Not a preview's to do.
  useEffect(() => {
    if (!viewAs) void clearGuestOrphans().catch(() => 0)
  }, [viewAs])
  const putBack = async () => void (await qc.invalidateQueries({ queryKey: GUEST_PASTORS_KEY }))
  const rows = useMemo(() => (directory.data ? summarise(directory.data, today) : []), [directory.data, today])
  const shown = rows.filter((s) => !query.trim() || matchScore(query, [{ text: pastorName(s.pastor), weight: 3 }, { text: `${s.pastor.home_church ?? ''} ${s.pastor.place ?? ''}` }, { text: `${s.pastor.email ?? ''} ${s.pastor.phone ?? ''}` }]) !== null)

  // Every photo's address in one question, good for an hour.
  const paths = (directory.data?.pastors ?? []).flatMap((p) => (p.photo_path ? [p.photo_path] : []))
  const photos = useQuery({
    queryKey: [...GUEST_PASTORS_KEY, 'photos', paths.join('|')],
    queryFn: async () => {
      const { data } = await supabase.storage.from(GUEST_BUCKET).createSignedUrls(paths, 3600)
      return Object.fromEntries((data ?? []).flatMap((d) => (d.path && d.signedUrl ? [[d.path, d.signedUrl]] : [])))
    },
    enabled: paths.length > 0,
    staleTime: 30 * 60_000,
  })

  return (
    <div>
      <PageHeader title="Guest Pastors" description="Everybody who has come to minister, or is coming: who they are, and a record of each visit. Only the people who keep this directory see it." />
      <div className="mb-4 flex flex-wrap gap-2">
        <ActionButton glyph="+" onClick={() => setAdding(true)}>
          Add a guest pastor
        </ActionButton>
      </div>
      <QueryState isLoading={directory.isLoading} error={directory.error}>
        {directory.data && (
          <div className="flex flex-col gap-4">
            {rows.length > 0 && <SearchField value={query} onChange={setQuery} label="Search the guest pastors" placeholder="Search by name, church, place…" status={query.trim() ? `${shown.length} found` : null} />}
            {rows.length === 0 ? (
              <Tile>
                <p className="text-body-md text-on-surface">Nobody is in the directory yet.</p>
                <p className="mt-1 text-body-sm text-on-surface-variant">
                  Add a guest pastor, then a visit. A visit that is still to come gets a link to send them: they fill in the church’s guest form without an account, and it lands on their
                  visit here.
                </p>
              </Tile>
            ) : shown.length === 0 ? (
              <Tile>
                <p className="text-body-md text-on-surface">Nobody matches that.</p>
              </Tile>
            ) : (
              <ul className="flex flex-col gap-2">
                {shown.map((s) => (
                  <li key={s.pastor.id}>
                    <Link
                      to={`/guest-pastors/${s.pastor.id}`}
                      className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-4 rounded-[var(--radius-card)] bg-surface-lowest px-4 py-3 hairline hover:bg-raised"
                    >
                      <GuestAvatar url={s.pastor.photo_path ? photos.data?.[s.pastor.photo_path] : null} name={s.pastor.name} />
                      <span className="min-w-0">
                        <span className="block break-words text-body-md font-semibold text-on-surface">{pastorName(s.pastor)}</span>
                        <span className="block break-words text-body-sm text-on-surface-variant">{[s.pastor.home_church, s.pastor.place].filter(Boolean).join(', ') || 'Home church not written down'}</span>
                        <span className="mt-1 block break-words text-body-sm text-on-surface">
                          {visitLine(s)}
                          {s.visits > 1 && <span className="text-on-surface-variant"> · {s.visits} visits</span>}
                        </span>
                        {s.needs && (
                          <span className="mt-1.5 inline-block rounded-full bg-accent-orange/15 px-2.5 py-1 font-mono text-label-sm text-accent-orange-soft">
                            {s.needs === 'merge' ? 'May be in here twice' : 'Form not back yet'}
                          </span>
                        )}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
            {/* Removed, and still to be had back (0373): a pastor whole, or one visit. */}
            <RecentlyDeleted kind="guest_pastor" noun="pastor" title="Recently removed pastors" onPutBack={putBack} />
            <RecentlyDeleted kind="guest_visit" noun="visit" title="Recently removed visits" onPutBack={putBack} />
          </div>
        )}
      </QueryState>
      {adding && (
        <PastorSheet
          pastor={null}
          everybody={directory.data?.pastors ?? []}
          onClose={() => setAdding(false)}
          onSaved={(id, found) => {
            setAdding(false)
            void qc.invalidateQueries({ queryKey: GUEST_PASTORS_KEY })
            if (found) showToast(`Already in the directory with that ${found}: here they are.`)
            navigate(`/guest-pastors/${id}`)
          }}
        />
      )}
    </div>
  )
}
