import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { GuestAvatar } from './GuestAvatar'
import { SearchField } from './SearchField'
import { Pill, SegmentedControl, Tile } from './Surface'
import { TimelineCard, TimelineRow } from './Timeline'
import { MONEY_LABEL, pastorName, visitDays, type GuestDirectory, type GuestLedger } from '../lib/guestPastors'
import { timeline, todayIndex, type TimelineEntry, type TimelineOrder } from '../lib/guestTimeline'
import { matchScore } from '../lib/searchMatch'
import { pounds } from '../lib/money'

const utc = (iso: string) => {
  const [y, m, d] = iso.slice(0, 10).split('-').map(Number)
  return new Date(Date.UTC(y, m - 1, d))
}
/** "13 Mar": the day a visit began, for the rail. */
const railDay = (iso: string) => utc(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' })
/** "Fri 13 Mar": the day of a service they spoke at. */
const talkDay = (iso: string) => utc(iso).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' }).replace(',', '')
const longDay = (iso: string) => utc(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })

/** More pastors than this, and the chips get a box to find one in. */
const FIND_FROM = 10

/**
 * When the guest pastors came, as a timeline (the Owner, 10 December 2026:
 * "like we see in service planner"): the day each visit began is on a rail
 * down the left and the visit hangs off it, with what they spoke at and
 * what they were given. The rail is green as far as today, as a running
 * order's is as far as now. For everybody, for one pastor, or for the ones
 * picked; whichever is picked is in the address, so it can be linked to.
 */
export function GuestTimeline({
  directory,
  ledger,
  today,
  photos,
  who,
  onWho,
}: {
  directory: GuestDirectory
  ledger: GuestLedger
  today: string
  photos: Record<string, string> | undefined
  /** The pastors picked; none is everybody. */
  who: string[]
  onWho: (ids: string[]) => void
}) {
  const [order, setOrder] = useState<TimelineOrder>('newest')
  const [find, setFind] = useState('')
  // Only somebody with a visit has anything to show here.
  const pastors = useMemo(() => {
    const visited = new Set(directory.visits.map((v) => v.pastor_id))
    return directory.pastors.filter((p) => !p.pending && visited.has(p.id)).sort((a, b) => a.name.localeCompare(b.name))
  }, [directory])
  const picked = who.filter((id) => pastors.some((p) => p.id === id))
  const entries = useMemo(() => timeline(directory, ledger, today, picked, order), [directory, ledger, today, picked, order])
  const marker = todayIndex(entries, order)
  const given = entries.reduce((n, e) => n + e.given, 0)
  const people = new Set(entries.map((e) => e.pastor.id)).size
  // The chips: the ones picked always, the rest as far as the box narrows them.
  const chips = pastors.filter((p) => picked.includes(p.id) || !find.trim() || matchScore(find, [{ text: pastorName(p), weight: 3 }, { text: `${p.home_church ?? ''} ${p.place ?? ''}` }]) !== null)
  const toggle = (id: string) => onWho(picked.includes(id) ? picked.filter((p) => p !== id) : [...picked, id])
  const chip = (on: boolean) =>
    `tap rounded-full px-3.5 py-1.5 text-left text-label-md font-medium transition-[background-color,color] duration-200 ease-[var(--ease-glide)] ${on ? 'bg-primary text-on-primary' : 'hairline text-on-surface'}`

  if (pastors.length === 0)
    return (
      <Tile>
        <p className="text-body-md text-on-surface">No visits are written down yet.</p>
        <p className="mt-1 text-body-sm text-on-surface-variant">Add a visit on a pastor’s page, and it is on the timeline from then on: past visits as well as ones still to come.</p>
      </Tile>
    )

  return (
    <div className="flex flex-col gap-5">
      <Tile as="section" aria-label="Whose visits" className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
          <h2 className="text-headline-sm text-on-surface">Whose visits</h2>
          <SegmentedControl
            label="Order"
            value={order}
            onChange={setOrder}
            options={[
              { value: 'newest', label: 'Newest first' },
              { value: 'oldest', label: 'Oldest first' },
            ]}
            className="sm:w-fit"
          />
        </div>
        {pastors.length > FIND_FROM && <SearchField value={find} onChange={setFind} label="Find a pastor to pick" placeholder="Find a pastor…" status={find.trim() ? `${chips.length} shown` : null} />}
        <div role="group" aria-label="Pick pastors" className="flex flex-wrap gap-2">
          <button type="button" aria-pressed={picked.length === 0} onClick={() => onWho([])} className={chip(picked.length === 0)}>
            Everybody
          </button>
          {chips.map((p) => (
            <button key={p.id} type="button" aria-pressed={picked.includes(p.id)} onClick={() => toggle(p.id)} className={chip(picked.includes(p.id))}>
              {pastorName(p)}
            </button>
          ))}
        </div>
        <p className="text-body-sm text-on-surface-variant" role="status">
          {entries.length === 1 ? 'One visit' : `${entries.length} visits`}
          {picked.length !== 1 && ` by ${people === 1 ? 'one pastor' : `${people} pastors`}`}
          {given > 0 && ` · ${pounds(given)} given`}
        </p>
      </Tile>

      <ol aria-label="Visits" className="flex flex-col">
        {entries.map((e, i) => (
          <VisitRow key={e.visit.id} entry={e} today={today} photos={photos} last={i === entries.length - 1} markToday={marker === i} />
        ))}
      </ol>
    </div>
  )
}

function VisitRow({ entry: e, today, photos, last, markToday }: { entry: TimelineEntry; today: string; photos: Record<string, string> | undefined; last: boolean; markToday: boolean }) {
  const from = e.visit.from_date
  return (
    <>
      {markToday && (
        <TimelineRow time="Today" fill={1}>
          <TimelineCard tone="end" className="py-2.5">
            <p className="text-label-md text-on-surface-variant">{longDay(today)}</p>
          </TimelineCard>
        </TimelineRow>
      )}
      <TimelineRow
        time={from ? railDay(from) : '…'}
        meta={from ? from.slice(0, 4) : 'no days yet'}
        last={last}
        fill={e.when === 'coming' ? 0 : 1}
        running={e.when === 'now'}
        tone={e.when === 'coming' && !e.visit.answers ? 'warning' : 'plain'}
      >
        <TimelineCard tone={e.when === 'now' ? 'running' : 'plain'}>
          <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-2">
            <Link to={`/guest-pastors/${e.pastor.id}`} className="flex min-w-0 items-center gap-3 underline-offset-2 hover:underline">
              <GuestAvatar url={e.pastor.photo_path ? photos?.[e.pastor.photo_path] : null} name={e.pastor.name} size={36} />
              <span className="min-w-0 break-words text-body-md font-semibold text-on-surface">{pastorName(e.pastor)}</span>
            </Link>
            {e.when === 'now' ? (
              <Pill tone="green" dot>
                Here now
              </Pill>
            ) : e.when === 'coming' ? (
              <Pill tone="blue">Coming</Pill>
            ) : null}
          </div>
          {e.visit.occasion && <p className="mt-2 break-words text-body-md text-on-surface">{e.visit.occasion}</p>}
          <p className="mt-1 text-body-sm text-on-surface-variant">
            {visitDays(e.visit.from_date, e.visit.to_date)}
            {e.days && e.days > 1 ? ` · ${e.days} days` : ''}
            {[e.pastor.home_church, e.pastor.place].filter(Boolean).length > 0 && ` · ${[e.pastor.home_church, e.pastor.place].filter(Boolean).join(', ')}`}
          </p>
          {e.talks.length > 0 && (
            <ul aria-label="Spoke at" className="mt-3 flex flex-col gap-1">
              {e.talks.map((t) => (
                <li key={t.id} className="grid grid-cols-[5.5rem_minmax(0,1fr)] gap-x-3 text-body-sm">
                  <span className="font-mono text-label-md text-on-surface-variant tabular">{talkDay(t.on_date)}</span>
                  <span className="min-w-0 break-words text-on-surface">
                    {t.service_name}
                    {t.topic && <span className="text-on-surface-variant"> · {t.topic}</span>}
                  </span>
                </li>
              ))}
            </ul>
          )}
          {e.given > 0 && (
            <p className="mt-3 text-body-sm text-on-surface">
              <span className="font-mono font-medium tabular">{pounds(e.given)}</span> given
              {e.kinds.length > 0 && <span className="text-on-surface-variant"> · {e.kinds.map((k) => `${MONEY_LABEL[k.kind]} ${pounds(k.pence)}`).join(', ')}</span>}
            </p>
          )}
          {e.when !== 'past' && !e.visit.answers && <p className="mt-2 text-label-md text-accent-orange-soft">Form not back yet</p>}
        </TimelineCard>
      </TimelineRow>
    </>
  )
}
