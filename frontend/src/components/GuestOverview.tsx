import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { FitFigure, Statistic, Tile } from './Surface'
import { Select } from './Select'
import { MONEY_LABEL, pastorName, visitDays, type GuestDirectory, type GuestLedger } from '../lib/guestPastors'
import { TOTALS_ORDER_LABEL, daysOf, overview, sortTotals, type TimelineEntry, type TotalsOrder } from '../lib/guestTimeline'
import { pounds } from '../lib/money'

const shortDate = (iso: string) => {
  const [y, m, d] = iso.slice(0, 10).split('-').map(Number)
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })
}
const count = (n: number, one: string, many: string) => (n === 1 ? `1 ${one}` : `${n} ${many}`)

/**
 * A magnitude as a line of a list: what it is, a bar as long as its share
 * of the longest, and the figure in words' ink at the end. One colour,
 * because every bar is the same kind of thing; the figure is always
 * written, so nothing is read off the bar alone.
 */
function BarLine({ label, value, share, note }: { label: string; value: string; share: number; note?: string }) {
  return (
    <span className="grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-x-3 gap-y-1.5">
      <span className="min-w-0 break-words text-body-sm text-on-surface">
        {label}
        {note && <span className="text-on-surface-variant"> · {note}</span>}
      </span>
      <span className="font-mono text-label-md text-on-surface tabular">{value}</span>
      <span aria-hidden="true" className="col-span-2 block h-2 overflow-hidden rounded-full bg-raised-strong">
        <span className="block h-full rounded-full bg-accent-blue" style={{ width: share > 0 ? `max(4px, ${share * 100}%)` : 0 }} />
      </span>
    </span>
  )
}

/**
 * The guest pastors in sums (the Owner, 10 December 2026: "a dashboard
 * showing relevant information and total money given to them"): who is
 * here and who is next; how many came, for how long, and what they were
 * given, for all time or one year; what the money was for; the record year
 * by year; and each pastor's own line. For whoever keeps the directory,
 * like the rest of the page.
 */
export function GuestOverview({ directory, ledger, today, onTimeline }: { directory: GuestDirectory; ledger: GuestLedger; today: string; onTimeline: (pastorId: string) => void }) {
  const [period, setPeriod] = useState('all')
  const [order, setOrder] = useState<TotalsOrder>('given')
  const o = useMemo(() => overview(directory, ledger, today, period), [directory, ledger, today, period])
  const rows = useMemo(() => sortTotals(o.rows, order), [o.rows, order])
  const topKind = Math.max(0, ...o.kinds.map((k) => k.pence))
  const topYear = Math.max(0, ...o.byYear.map((y) => y.pence))
  const topGiven = Math.max(0, ...o.rows.map((r) => r.given))
  const periodWords = period === 'all' ? 'all time' : period
  const figures: { label: string; value: string; unit?: string }[] = [
    { label: 'Given', value: pounds(o.given), unit: o.visits > 0 && o.given > 0 ? `${pounds(Math.round(o.given / o.visits))} a visit` : undefined },
    { label: 'Visits', value: String(o.visits) },
    { label: 'Pastors', value: String(o.pastors) },
    { label: 'Services spoken at', value: String(o.talks) },
    { label: 'Days hosted', value: String(o.days) },
  ]

  if (directory.visits.length === 0)
    return (
      <Tile>
        <p className="text-body-md text-on-surface">Nothing to add up yet.</p>
        <p className="mt-1 text-body-sm text-on-surface-variant">Once a visit is written down, with what was given on it, the sums are here.</p>
      </Tile>
    )

  return (
    <div className="flex flex-col gap-5">
      <Tile as="section" aria-label="Now and next" className="flex flex-col gap-2">
        <h2 className="text-headline-sm text-on-surface">Now and next</h2>
        {o.here.map((e) => (
          <NowLine key={e.visit.id} lead="Here now" entry={e} today={today} />
        ))}
        {o.next ? <NowLine lead="Next" entry={o.next} today={today} /> : o.here.length === 0 && <p className="text-body-md text-on-surface-variant">Nobody is here, and nobody is booked to come.</p>}
        {o.formsWaiting > 0 && <p className="text-body-sm text-accent-orange-soft">{count(o.formsWaiting, 'visit still to come has', 'visits still to come have')} no form back yet.</p>}
      </Tile>

      <section aria-label="Totals" className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
          <h2 className="text-headline-sm text-on-surface">Totals</h2>
          <Select
            aria-label="Period"
            value={period}
            onChange={setPeriod}
            options={[{ value: 'all', label: 'All time' }, ...o.years.map((y) => ({ value: y, label: y }))]}
            className="tap inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-label-md font-medium text-on-surface hairline"
          />
        </div>
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {figures.map((f, i) => (
            <li key={f.label} className={i === 0 ? 'col-span-2 sm:col-span-1' : ''}>
              <Tile className="@container h-full min-w-0">
                <p className="font-mono text-label-sm text-on-surface-variant">{f.label}</p>
                <Statistic className="mt-1" value={<FitFigure>{f.value}</FitFigure>} unit={f.unit} />
              </Tile>
            </li>
          ))}
        </ul>
        <p className="text-body-sm text-on-surface-variant">
          These add up the visits that have begun; money is counted in the year of the visit it was for.
          {o.toCome.visits > 0 && ` ${count(o.toCome.visits, 'visit still to come is', 'visits still to come are')} not in them${o.toCome.pence > 0 ? `, nor the ${pounds(o.toCome.pence)} already written on ${o.toCome.visits === 1 ? 'it' : 'them'}` : ''}.`}
          {o.claims > 0 && ` Besides what is written on visits, ${pounds(o.claimed)} was paid to them through ${count(o.claims, 'expense claim', 'expense claims')} in ${periodWords}: counted apart, never twice.`}
        </p>
      </section>

      <div className="grid gap-5 lg:grid-cols-2">
        <Tile as="section" aria-label="What it was for" className="flex flex-col gap-3">
          <h2 className="text-headline-sm text-on-surface">What it was for</h2>
          {o.kinds.length === 0 ? (
            <p className="text-body-md text-on-surface-variant">Nothing given is written down for {periodWords}.</p>
          ) : (
            <ul className="flex flex-col gap-3">
              {o.kinds.map((k) => (
                <li key={k.kind}>
                  <BarLine label={MONEY_LABEL[k.kind]} value={pounds(k.pence)} share={topKind > 0 ? k.pence / topKind : 0} note={o.given > 0 ? `${Math.round((k.pence / o.given) * 100)}%` : undefined} />
                </li>
              ))}
            </ul>
          )}
        </Tile>

        <Tile as="section" aria-label="Year by year" className="flex flex-col gap-3">
          <h2 className="text-headline-sm text-on-surface">Year by year</h2>
          <p className="-mt-2 text-body-sm text-on-surface-variant">Pick a year to see its totals; pick it again for all time.</p>
          {/* Pulled out by its own padding, so a year's words start on the heading's line and the fill of the one picked reaches past them. */}
          <ul className="-mx-3 flex flex-col gap-1">
            {o.byYear.map((y) => (
              <li key={y.year}>
                <button
                  type="button"
                  aria-pressed={period === y.year}
                  onClick={() => setPeriod(period === y.year ? 'all' : y.year)}
                  className={`tap block w-full rounded-[var(--radius-row)] px-3 py-2 text-left ${period === y.year ? 'bg-raised hairline' : 'hover:bg-raised'}`}
                >
                  <BarLine label={y.year} note={count(y.visits, 'visit', 'visits')} value={pounds(y.pence)} share={topYear > 0 ? y.pence / topYear : 0} />
                </button>
              </li>
            ))}
          </ul>
        </Tile>
      </div>

      <Tile as="section" aria-label="Pastor by pastor" className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
          <h2 className="text-headline-sm text-on-surface">Pastor by pastor</h2>
          <Select
            aria-label="Sort the pastors by"
            value={order}
            onChange={(v) => setOrder(v as TotalsOrder)}
            options={(Object.keys(TOTALS_ORDER_LABEL) as TotalsOrder[]).map((k) => ({ value: k, label: TOTALS_ORDER_LABEL[k] }))}
            className="tap inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-label-md font-medium text-on-surface hairline"
          />
        </div>
        {rows.length === 0 ? (
          <p className="text-body-md text-on-surface-variant">Nobody came in {periodWords}.</p>
        ) : (
          <ul className="flex flex-col divide-y divide-outline-variant">
            {rows.map((r) => (
              <li key={r.pastor.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-x-4 gap-y-1 py-3">
                <Link to={`/guest-pastors/${r.pastor.id}`} className="min-w-0 break-words text-body-md font-semibold text-on-surface underline-offset-2 hover:underline">
                  {pastorName(r.pastor)}
                </Link>
                <span className="font-mono text-body-md font-medium text-on-surface tabular">{pounds(r.given)}</span>
                <span className="min-w-0 text-body-sm text-on-surface-variant">
                  {[
                    r.visits > 0 ? count(r.visits, 'visit', 'visits') : null,
                    r.talks > 0 ? count(r.talks, 'service', 'services') : null,
                    r.first && r.last ? (r.visits > 1 ? `first here ${shortDate(r.first)}, last ${shortDate(r.last)}` : `here ${visitDays(r.first, r.last)}`) : null,
                    r.coming > 0 ? (r.next ? `coming ${shortDate(r.next)}` : 'coming, days to be said') : null,
                    r.claimed > 0 ? `${pounds(r.claimed)} more through claims` : null,
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </span>
                <button type="button" onClick={() => onTimeline(r.pastor.id)} className="tap justify-self-end text-label-md font-medium text-primary underline-offset-2 hover:underline">
                  Timeline
                </button>
                <span aria-hidden="true" className="col-span-2 block h-1.5 overflow-hidden rounded-full bg-raised-strong">
                  <span className="block h-full rounded-full bg-accent-blue" style={{ width: topGiven > 0 && r.given > 0 ? `max(4px, ${(r.given / topGiven) * 100}%)` : 0 }} />
                </span>
              </li>
            ))}
          </ul>
        )}
      </Tile>
    </div>
  )
}

/** "Here now · Pastor Bola Ade · 9 to 11 Dec 2026", or "Next · … · in 57 days". */
function NowLine({ lead, entry: e, today }: { lead: string; entry: TimelineEntry; today: string }) {
  const away = e.visit.from_date && e.when === 'coming' ? (daysOf(today, e.visit.from_date) ?? 1) - 1 : null
  return (
    <p className="text-body-md text-on-surface">
      <span className="font-mono text-label-md text-on-surface-variant">{lead}</span>{' '}
      <Link to={`/guest-pastors/${e.pastor.id}`} className="font-semibold underline-offset-2 hover:underline">
        {pastorName(e.pastor)}
      </Link>
      <span className="text-on-surface-variant">
        {' '}
        · {visitDays(e.visit.from_date, e.visit.to_date)}
        {away !== null && ` · ${away === 0 ? 'today' : away === 1 ? 'tomorrow' : `in ${away} days`}`}
        {e.visit.occasion && ` · ${e.visit.occasion}`}
      </span>
    </p>
  )
}
