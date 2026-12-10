import { MONEY_KINDS, visitWhen, type GuestDirectory, type GuestLedger, type GuestPastor, type GuestTalk, type GuestVisit, type MoneyKind, type VisitWhen } from './guestPastors'

/**
 * The guest pastors' visits as a timeline and as sums (the Owner, 10
 * December 2026): when each pastor came, what they spoke at and what they
 * were given, for one pastor, for a few, or for everybody; and the totals
 * across the directory. Read from what the directory already holds and its
 * ledger: nothing here is kept.
 *
 * Somebody who registered through the open link and has not been approved
 * (0384) is in neither: they are not in the directory yet.
 */

/** One visit on the timeline. */
export interface TimelineEntry {
  visit: GuestVisit
  pastor: GuestPastor
  when: VisitWhen
  /** How many days the visit runs, both ends counted. Null while its days are still the pastor's to say. */
  days: number | null
  /** The services they spoke at, in order. */
  talks: GuestTalk[]
  /** What the church wrote down as given for this visit, in pence. */
  given: number
  /** The same, by what it was for: only what has something in it. */
  kinds: { kind: MoneyKind; pence: number }[]
}
export type TimelineOrder = 'newest' | 'oldest'

const dayNumber = (iso: string) => {
  const [y, m, d] = iso.slice(0, 10).split('-').map(Number)
  return Date.UTC(y, m - 1, d) / 86_400_000
}
/** Both ends counted: Friday to Sunday is three days. */
export function daysOf(from: string | null, to: string | null): number | null {
  if (!from || !to) return null
  return Math.max(1, dayNumber(to) - dayNumber(from) + 1)
}

/** Sums by what they were for, in the order the app lists them, leaving out nothing-at-all. */
function byKind(money: { kind: MoneyKind; amount_pence: number }[]): { kind: MoneyKind; pence: number }[] {
  return MONEY_KINDS.map((kind) => ({ kind, pence: money.filter((m) => m.kind === kind).reduce((n, m) => n + m.amount_pence, 0) })).filter((k) => k.pence !== 0)
}

/**
 * Every visit of the pastors chosen (`who` empty: everybody's), newest
 * first or oldest first. A visit with no days yet is still to come, so it
 * sits at the coming end: the top of newest-first, the bottom of
 * oldest-first.
 */
export function timeline(d: GuestDirectory, ledger: GuestLedger, today: string, who: string[] = [], order: TimelineOrder = 'newest'): TimelineEntry[] {
  const pastors = new Map(d.pastors.filter((p) => !p.pending).map((p) => [p.id, p]))
  const entries = d.visits.flatMap((visit): TimelineEntry[] => {
    const pastor = pastors.get(visit.pastor_id)
    if (!pastor || (who.length > 0 && !who.includes(pastor.id))) return []
    const money = ledger.money.filter((m) => m.visit_id === visit.id)
    return [
      {
        visit,
        pastor,
        when: visitWhen(visit, today),
        days: daysOf(visit.from_date, visit.to_date),
        talks: ledger.talks.filter((t) => t.visit_id === visit.id).sort((a, b) => a.on_date.localeCompare(b.on_date)),
        given: money.reduce((n, m) => n + m.amount_pence, 0),
        kinds: byKind(money),
      },
    ]
  })
  const key = (e: TimelineEntry) => e.visit.from_date ?? '9999-12-31'
  entries.sort((a, b) => key(a).localeCompare(key(b)) || a.pastor.name.localeCompare(b.pastor.name) || a.visit.id.localeCompare(b.visit.id))
  return order === 'newest' ? entries.reverse() : entries
}

/**
 * Where "today" falls in a timeline: the index of the first entry on the
 * far side of it, so a marker can be drawn between what is still to come
 * and what is over. Null when everything is on one side, where a marker
 * would say nothing.
 */
export function todayIndex(entries: TimelineEntry[], order: TimelineOrder): number | null {
  const at = order === 'newest' ? entries.findIndex((e) => e.when === 'past') : entries.findIndex((e) => e.when === 'coming')
  return at > 0 ? at : null
}

/** "all", or one year: "2026". */
export type Period = string

export interface PastorTotals {
  pastor: GuestPastor
  /** Visits that have begun, in the period. */
  visits: number
  /** The first and the last day they were here in the period; null when they have not been yet. */
  first: string | null
  last: string | null
  /** Visits still to come, and the day the nearest begins (null while its days are to be said). Only under "all": a visit to come is in no year's sums. */
  coming: number
  next: string | null
  talks: number
  given: number
  /** Paid to them through expense claims, as far as this person may read claims: beside what was given, never inside it. */
  claimed: number
}
export interface GuestOverview {
  /** The years anything happened in, newest first: what the period can be narrowed to. */
  years: string[]
  /** Pastors with a visit in the period. */
  pastors: number
  /** Visits that have begun: over, or on now. One still to come is in `toCome`, not in any sum here. */
  visits: number
  /** Days hosted: every visit's days added up. */
  days: number
  talks: number
  given: number
  kinds: { kind: MoneyKind; pence: number }[]
  /** Year by year, oldest first, whatever the period: the shape of the whole record. */
  byYear: { year: string; visits: number; pence: number }[]
  /** Paid through expense claims in the period, and how many claims that was. */
  claimed: number
  claims: number
  here: TimelineEntry[]
  next: TimelineEntry | null
  /** Visits still to come, and what is already written down as given for them: said beside the sums, not in them. */
  toCome: { visits: number; pence: number }
  /** Visits still to come whose form is not back. */
  formsWaiting: number
  /** Everybody with a visit in the period (under "all", somebody who is only coming too), whoever was given most first. */
  rows: PastorTotals[]
}

/**
 * The directory in sums. The sums are of visits that have begun: one still
 * to come is not a visit made or a day hosted yet, so it is counted beside
 * them (`toCome`) and not in them. Money is counted in the year of the
 * visit it was for, so a year's visits and a year's money are the same
 * visits.
 */
export function overview(d: GuestDirectory, ledger: GuestLedger, today: string, period: Period = 'all'): GuestOverview {
  const every = timeline(d, ledger, today, [], 'oldest')
  const yearOf = (e: TimelineEntry) => e.visit.from_date?.slice(0, 4) ?? null
  const inPeriod = (year: string | null) => period === 'all' || year === period
  const coming = every.filter((e) => e.when === 'coming')
  const begun = every.filter((e) => e.when !== 'coming')
  const entries = begun.filter((e) => inPeriod(yearOf(e)))

  // A claim is for a guest on the guest list; the pastor linked to that entry is whose it is.
  const byGuest = new Map(d.pastors.filter((p) => !p.pending && p.guest_id).map((p) => [p.guest_id!, p.id]))
  const claims = ledger.claims.filter((c) => byGuest.has(c.owed_guest))
  const claimsIn = claims.filter((c) => inPeriod(c.spent_on.slice(0, 4)))

  const years = new Set<string>()
  for (const e of begun) if (yearOf(e)) years.add(yearOf(e)!)
  for (const c of claims) years.add(c.spent_on.slice(0, 4))

  const rows = new Map<string, PastorTotals>()
  const row = (pastor: GuestPastor) => {
    if (!rows.has(pastor.id)) rows.set(pastor.id, { pastor, visits: 0, first: null, last: null, coming: 0, next: null, talks: 0, given: 0, claimed: 0 })
    return rows.get(pastor.id)!
  }
  for (const e of entries) {
    const r = row(e.pastor)
    r.visits += 1
    r.talks += e.talks.length
    r.given += e.given
    if (e.visit.from_date && e.visit.to_date) {
      if (!r.first || e.visit.from_date < r.first) r.first = e.visit.from_date
      if (!r.last || e.visit.to_date > r.last) r.last = e.visit.to_date
    }
  }
  // Somebody who is only coming has a line under "all", so the list is the whole directory that has a visit.
  if (period === 'all')
    for (const e of coming) {
      const r = row(e.pastor)
      r.coming += 1
      if (e.visit.from_date && (!r.next || e.visit.from_date < r.next)) r.next = e.visit.from_date
    }
  const pastorsById = new Map(d.pastors.map((p) => [p.id, p]))
  for (const c of claimsIn) row(pastorsById.get(byGuest.get(c.owed_guest)!)!).claimed += c.amount_pence

  return {
    years: [...years].sort().reverse(),
    pastors: new Set(entries.map((e) => e.pastor.id)).size,
    visits: entries.length,
    days: entries.reduce((n, e) => n + (e.days ?? 0), 0),
    talks: entries.reduce((n, e) => n + e.talks.length, 0),
    given: entries.reduce((n, e) => n + e.given, 0),
    kinds: byKind(entries.flatMap((e) => e.kinds.map((k) => ({ kind: k.kind, amount_pence: k.pence })))),
    byYear: [...years].sort().map((year) => {
      const of = begun.filter((e) => yearOf(e) === year)
      return { year, visits: of.length, pence: of.reduce((n, e) => n + e.given, 0) }
    }),
    claimed: claimsIn.reduce((n, c) => n + c.amount_pence, 0),
    claims: claimsIn.length,
    here: every.filter((e) => e.when === 'now'),
    toCome: { visits: coming.length, pence: coming.reduce((n, e) => n + e.given, 0) },
    // Oldest first, so the first one still to come with days is the next; one with no days yet only when there is no other.
    next: coming.find((e) => e.visit.from_date) ?? coming[0] ?? null,
    formsWaiting: coming.filter((e) => !e.visit.answers).length,
    rows: [...rows.values()].sort((a, b) => b.given - a.given || b.visits - a.visits || a.pastor.name.localeCompare(b.pastor.name)),
  }
}

export type TotalsOrder = 'given' | 'visits' | 'latest' | 'name'
export const TOTALS_ORDER_LABEL: Record<TotalsOrder, string> = { given: 'Most given', visits: 'Most visits', latest: 'Latest visit', name: 'Name' }
/** The per-pastor rows in the order asked for; ties fall to the name. */
export function sortTotals(rows: PastorTotals[], order: TotalsOrder): PastorTotals[] {
  const name = (a: PastorTotals, b: PastorTotals) => a.pastor.name.localeCompare(b.pastor.name)
  const by: Record<TotalsOrder, (a: PastorTotals, b: PastorTotals) => number> = {
    given: (a, b) => b.given - a.given || name(a, b),
    visits: (a, b) => b.visits - a.visits || name(a, b),
    latest: (a, b) => (b.last ?? '').localeCompare(a.last ?? '') || name(a, b),
    name,
  }
  return [...rows].sort(by[order])
}
