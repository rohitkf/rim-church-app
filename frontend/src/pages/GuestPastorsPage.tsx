import { useEffect, useMemo, useState } from 'react'
import { formatPhoneInternational } from '../lib/phone'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { QueryState } from '../components/QueryState'
import { notRead } from '../lib/notRead'
import { ActionButton, ActionLink, Overlay, PageHeader, SegmentedControl, Tile } from '../components/Surface'
import { SearchField } from '../components/SearchField'
import { GuestAvatar } from '../components/GuestAvatar'
import { PastorSheet } from '../components/GuestPastorSheets'
import { GuestTimeline } from '../components/GuestTimeline'
import { GuestOverview } from '../components/GuestOverview'
import { supabase } from '../lib/supabaseClient'
import { matchScore } from '../lib/searchMatch'
import { showToast } from '../lib/toast'
import { RecentlyDeleted } from '../components/RecentlyDeleted'
import { ActionMenu } from '../components/ActionMenu'
import { daysWords, useBinDays, useRecentlyDeleted } from '../lib/recycleBin'
import { useAuth } from '../auth/AuthContext'
import {
  GUEST_BUCKET,
  GUEST_OPEN_LINK_KEY,
  GUEST_PASTORS_KEY,
  approvePastor,
  clearGuestOrphans,
  fetchDirectory,
  fetchGuestLedger,
  fetchOpenLink,
  openUrl,
  pastorName,
  setOpenLink,
  summarise,
  todayIso,
  visitDays,
  type PastorSummary,
} from '../lib/guestPastors'
import { useConfirmAction } from '../components/ConfirmAction'
import { useErrorText } from '../lib/useErrorText'
import { copyText } from '../lib/useCopied'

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

type Tab = 'directory' | 'timeline' | 'overview'
const TABS: Tab[] = ['directory', 'timeline', 'overview']

/**
 * Guest Pastors (0366): everybody who has come to minister, or is to, for
 * whoever keeps the directory — a Pastor and an Admin out of the box, and
 * the Owner. Whoever is here or coming is first; then everybody else, most
 * recent visit first. Each opens to their own page: who they are, and a
 * card a visit.
 *
 * Three ways to read it (the Owner, 10 December 2026): the directory; a
 * timeline of when they came, for everybody or the pastors picked; and an
 * overview that adds it up, what was given included. All three are behind
 * the page's one right, so nobody sees the sums who could not already open
 * a pastor's own page and read them there.
 */
export function GuestPastorsPage() {
  const [today] = useState(() => todayIso())
  const [query, setQuery] = useState('')
  const [adding, setAdding] = useState(false)
  // Removed pastors and visits, behind the page's menu and not at its foot (the Owner, 11 December 2026:
  // "let's hide these 2 cards somewhere. Maybe in a 3 dot menu or something").
  const [binOpen, setBinOpen] = useState(false)
  const removed = useRecentlyDeleted('guest_pastor').length + useRecentlyDeleted('guest_visit').length
  const navigate = useNavigate()
  const qc = useQueryClient()
  const directory = useQuery({ queryKey: [...GUEST_PASTORS_KEY, 'directory'], queryFn: fetchDirectory })
  // Which of the three is open, and for the timeline whose visits, are in the address: a pastor's page links straight to their own timeline.
  const [params, setParams] = useSearchParams()
  const wanted = params.get('tab') as Tab | null
  const tab: Tab = wanted && TABS.includes(wanted) ? wanted : 'directory'
  const who = useMemo(() => (params.get('who') ?? '').split(',').filter(Boolean), [params])
  const show = (next: Tab, pastors: string[] = []) =>
    setParams({ ...(next === 'directory' ? {} : { tab: next }), ...(next === 'timeline' && pastors.length > 0 ? { who: pastors.join(',') } : {}) }, { replace: true })
  // The services and the money, read only once one of the two that need them is opened.
  const ledger = useQuery({ queryKey: [...GUEST_PASTORS_KEY, 'ledger'], queryFn: fetchGuestLedger, enabled: tab !== 'directory' })
  const { viewAs } = useAuth()
  // Files of pastors and visits gone for good, out of the bin as well (0373): whoever keeps the directory clears them, quietly, once a visit. Not a preview's to do.
  useEffect(() => {
    if (!viewAs) void clearGuestOrphans().catch(() => 0)
  }, [viewAs])
  const putBack = async () => void (await qc.invalidateQueries({ queryKey: GUEST_PASTORS_KEY }))
  const all = useMemo(() => (directory.data ? summarise(directory.data, today) : []), [directory.data, today])
  // Registered through the open link and not yet approved (0384): their own list, above the directory.
  const waiting = all.filter((s) => s.pastor.pending)
  const rows = all.filter((s) => !s.pastor.pending)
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
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <ActionButton glyph="+" onClick={() => setAdding(true)}>
          Add a guest pastor
        </ActionButton>
        <ActionMenu
          label="Guest Pastors"
          className="ml-auto"
          actions={[
            {
              label: 'Recently removed',
              hint: removed === 0 ? 'Nothing waiting' : 'Put back, or delete for good',
              badge: removed > 0 ? <span className="tabular rounded-full bg-raised-strong px-2 py-0.5 font-mono text-label-sm text-on-surface-variant">{removed}</span> : undefined,
              onSelect: () => setBinOpen(true),
            },
          ]}
        />
      </div>
      <SegmentedControl
        kind="tab"
        label="Guest pastors, shown as"
        value={tab}
        onChange={(next) => show(next, next === 'timeline' ? who : [])}
        options={[
          { value: 'directory', label: 'Directory' },
          { value: 'timeline', label: 'Timeline' },
          { value: 'overview', label: 'Overview' },
        ]}
        className="mb-5 sm:w-fit"
      />
      {tab !== 'directory' && (
        <QueryState isLoading={notRead(directory, ledger)} error={directory.error ?? ledger.error}>
          {directory.data &&
            ledger.data &&
            (tab === 'timeline' ? (
              <GuestTimeline directory={directory.data} ledger={ledger.data} today={today} photos={photos.data} who={who} onWho={(ids) => show('timeline', ids)} />
            ) : (
              <GuestOverview directory={directory.data} ledger={ledger.data} today={today} onTimeline={(id) => show('timeline', [id])} />
            ))}
        </QueryState>
      )}
      {tab === 'directory' && (
      <QueryState isLoading={notRead(directory)} error={directory.error}>
        {directory.data && (
          <div className="flex flex-col gap-4">
            {waiting.length > 0 && <WaitingList waiting={waiting} onChanged={putBack} />}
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
            <OpenLinkCard />
          </div>
        )}
      </QueryState>
      )}
      {binOpen && <RecentlyRemovedSheet empty={removed === 0} onClose={() => setBinOpen(false)} onChanged={putBack} />}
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

/** Who registered through the open link and waits to be looked at (0384): open each, approve it, or remove it from its own page. */
function WaitingList({ waiting, onChanged }: { waiting: PastorSummary[]; onChanged: () => Promise<void> }) {
  const errorText = useErrorText()
  const [busy, setBusy] = useState<string | null>(null)
  return (
    <Tile as="section" aria-label="Waiting for approval" tone="warning" className="flex flex-col gap-3">
      <h2 className="text-headline-sm text-on-surface">
        {waiting.length === 1 ? 'One registration is waiting for you' : `${waiting.length} registrations are waiting for you`}
      </h2>
      <p className="-mt-2 text-body-sm text-on-surface-variant">They came through the open link. Open one to see what they sent; approve it into the directory, or remove it from its page.</p>
      <ul className="flex flex-col divide-y divide-outline-variant">
        {waiting.map((s) => (
          <li key={s.pastor.id} className="flex flex-wrap items-center gap-x-3 gap-y-2 py-2.5">
            <div className="min-w-0 flex-1 basis-full sm:basis-56">
              <Link to={`/guest-pastors/${s.pastor.id}`} className="break-words text-body-md font-semibold text-on-surface underline-offset-2 hover:underline">
                {pastorName(s.pastor)}
              </Link>
              <p className="break-words text-body-sm text-on-surface-variant">
                {[s.pastor.home_church, s.pastor.place, s.pastor.email, formatPhoneInternational(s.pastor.phone)].filter(Boolean).join(' · ') || 'No details given'}
              </p>
              <p className="break-words text-body-sm text-on-surface">{visitLine(s)}</p>
            </div>
            <ActionButton
              size="sm"
              disabled={busy !== null}
              aria-label={`Approve ${pastorName(s.pastor)}`}
              onClick={() => {
                setBusy(s.pastor.id)
                approvePastor(s.pastor.id)
                  .then(() => onChanged())
                  .then(() => showToast(`${pastorName(s.pastor)} is in the directory.`))
                  .catch((err: unknown) => showToast(errorText(err, 'That did not go through.'), 'error'))
                  .finally(() => setBusy(null))
              }}
            >
              Approve
            </ActionButton>
          </li>
        ))}
      </ul>
    </Tile>
  )
}

/**
 * Recently removed, in a sheet (0373, 0397): a pastor whole, or one visit, each to put back or to
 * delete for good. It was two cards at the foot of the directory; the Owner asked for them out of the
 * way, so they are behind the page's menu, which says how many are waiting.
 */
function RecentlyRemovedSheet({ empty, onClose, onChanged }: { empty: boolean; onClose: () => void; onChanged: () => Promise<unknown> }) {
  const days = useBinDays()
  return (
    <Overlay label="Recently removed" align="sheet" onDismiss={onClose}>
      <div className="flex max-h-[92dvh] w-full flex-col rounded-t-[var(--radius-card)] bg-surface-lowest shadow-[inset_0_0_0_1px_var(--color-outline-variant),var(--shadow-lifted)] sm:max-w-lg sm:rounded-[var(--radius-card)]">
        <h2 className="px-6 pt-6 text-headline-md">Recently removed</h2>
        <p className="mt-1 px-6 text-body-sm text-on-surface-variant">
          A removed pastor or visit is kept for {daysWords(days)}, then gone for good. Put back anything removed by mistake, or delete it for good now.
        </p>
        <div className="mt-4 flex min-h-0 flex-1 flex-col gap-6 overflow-y-auto px-6 pb-2">
          {empty && <p className="text-body-md text-on-surface">Nothing has been removed in the last {daysWords(days)}.</p>}
          <RecentlyDeleted plain kind="guest_pastor" noun="pastor" title="Pastors" onPutBack={onChanged} />
          <RecentlyDeleted plain kind="guest_visit" noun="visit" title="Visits" onPutBack={onChanged} />
        </div>
        <div className="flex flex-wrap items-center gap-2 px-6 py-5">
          <ActionButton tone="quiet" onClick={onClose}>
            Done
          </ActionButton>
        </div>
      </div>
    </Overlay>
  )
}

/**
 * The church's open link (0384): one link a guest pastor the church has not
 * added can register through. On, it is shown to copy; replacing it stops
 * the old one at once; off, there is none. What comes through it waits in
 * the list above until somebody approves it.
 */
function OpenLinkCard() {
  const qc = useQueryClient()
  const errorText = useErrorText()
  const { ask, dialog } = useConfirmAction()
  const link = useQuery({ queryKey: GUEST_OPEN_LINK_KEY, queryFn: fetchOpenLink })
  const [busy, setBusy] = useState(false)
  const set = (on: boolean, said: string) => {
    setBusy(true)
    setOpenLink(on)
      .then(() => qc.invalidateQueries({ queryKey: GUEST_OPEN_LINK_KEY }))
      .then(() => showToast(said))
      .catch((err: unknown) => showToast(errorText(err, 'That did not go through.'), 'error'))
      .finally(() => setBusy(false))
  }
  if (link.isLoading || link.error) return null
  const url = link.data ? openUrl(link.data) : null
  return (
    <Tile as="section" aria-label="Open registration link" className="flex flex-col gap-3">
      <h2 className="text-headline-sm text-on-surface">Open registration link</h2>
      {url ? (
        <>
          <p className="text-body-sm text-on-surface-variant">
            One link for a pastor you have not added: they fill in the guest form themselves, and wait here until you approve them. For somebody already in the directory, send the link on their visit
            instead.
          </p>
          <p className="break-all rounded-[var(--radius-chip)] bg-raised px-3 py-2 font-mono text-label-sm text-on-surface-variant">{url}</p>
          <div className="flex flex-wrap gap-2">
            <ActionButton
              size="sm"
              onClick={() =>
                void copyText(url).then((ok) =>
                  ok ? showToast('The open link is copied.') : showToast('This browser would not copy it. Select the link above and copy it by hand.', 'error'),
                )
              }
            >
              Copy the link
            </ActionButton>
            {/* The Owner, 12 December 2026: "add button OPEN LINK to open that registration link". A new tab: the page it opens has no way back. */}
            <ActionLink href={url} newTab size="sm">
              Open the link
            </ActionLink>
            <ActionButton
              tone="quiet"
              size="sm"
              disabled={busy}
              onClick={() =>
                ask({
                  title: 'Replace the open link?',
                  body: 'The link you have shared stops working at once, and a new one takes its place. Anybody already waiting stays in the list.',
                  confirmLabel: 'Replace it',
                  onConfirm: () => set(true, 'A new open link is ready. The old one no longer works.'),
                })
              }
            >
              Replace it
            </ActionButton>
            <ActionButton
              tone="ghost"
              size="sm"
              disabled={busy}
              onClick={() =>
                ask({
                  title: 'Turn the open link off?',
                  body: 'Nobody can register through it until you turn it on again, which makes a new link. Anybody already waiting stays in the list.',
                  confirmLabel: 'Turn it off',
                  onConfirm: () => set(false, 'The open link is off.'),
                })
              }
            >
              Turn it off
            </ActionButton>
          </div>
        </>
      ) : (
        <>
          <p className="text-body-sm text-on-surface-variant">
            Off. Turn it on for one link a pastor you have not added can register through: they fill in the guest form themselves, and nothing joins the directory until you approve it.
          </p>
          <div>
            <ActionButton tone="quiet" size="sm" disabled={busy} onClick={() => set(true, 'The open link is on.')}>
              Turn it on
            </ActionButton>
          </div>
        </>
      )}
      {dialog}
    </Tile>
  )
}

