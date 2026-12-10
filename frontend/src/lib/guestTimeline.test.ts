import { describe, expect, it } from 'vitest'
import { daysOf, overview, sortTotals, timeline, todayIndex } from './guestTimeline'
import type { GuestDirectory, GuestLedger, GuestPastor, GuestVisit } from './guestPastors'

/*
 * The Owner, 10 December 2026: "a timeline view (for a single pastor or all
 * pastors or selected ones) ... when all those pastors came to our church",
 * and "a dashboard showing relevant information and total money given to
 * them".
 */
const TODAY = '2026-12-10'
const pastor = (id: string, name: string, over: Partial<GuestPastor> = {}): GuestPastor => ({
  id, number: 1, title: 'Pastor', name, email: null, phone: null, more_phones: [], home_church: null, place: null, photo_path: null, notes: null, guest_id: null, created_at: '2026-01-01T00:00:00Z', pending: false, ...over,
})
const visit = (id: string, pastorId: string, from: string | null, to: string | null, over: Partial<GuestVisit> = {}): GuestVisit => ({
  id, pastor_id: pastorId, occasion: null, from_date: from, to_date: to, days_theirs: false, token: 't'.repeat(32), answers: null, answers_by: null, submitted_at: null, answered_at: null, notes: null, maybe_same_as: null, plan: null, created_at: '2026-01-01T00:00:00Z', ...over,
})

const directory: GuestDirectory = {
  pastors: [pastor('a', 'Abel Mensah', { guest_id: 'g1' }), pastor('b', 'Bola Ade'), pastor('c', 'Chidi Okoro'), pastor('w', 'Waiting Person', { pending: true })],
  visits: [
    visit('a25', 'a', '2025-06-06', '2025-06-08'),
    visit('a26', 'a', '2026-03-13', '2026-03-15'),
    visit('b26', 'b', '2026-12-09', '2026-12-11'),
    visit('c27', 'c', '2027-02-05', '2027-02-07'),
    visit('bq', 'b', null, null),
    visit('w26', 'w', '2026-05-01', '2026-05-01'),
  ],
}
const ledger: GuestLedger = {
  talks: [
    { id: 't2', visit_id: 'a26', service_id: null, on_date: '2026-03-15', service_name: 'Sunday Service', topic: 'Hope' },
    { id: 't1', visit_id: 'a26', service_id: null, on_date: '2026-03-13', service_name: 'Friday Prayer', topic: null },
    { id: 't3', visit_id: 'a25', service_id: null, on_date: '2025-06-08', service_name: 'Sunday Service', topic: null },
  ],
  money: [
    { id: 'm1', visit_id: 'a26', kind: 'honorarium', amount_pence: 15000, note: null, paid_on: '2026-03-15' },
    { id: 'm2', visit_id: 'a26', kind: 'travel', amount_pence: 4250, note: null, paid_on: null },
    { id: 'm3', visit_id: 'a25', kind: 'honorarium', amount_pence: 10000, note: null, paid_on: '2025-06-08' },
    { id: 'm4', visit_id: 'b26', kind: 'gift', amount_pence: 5000, note: null, paid_on: null },
    { id: 'm5', visit_id: 'w26', kind: 'gift', amount_pence: 99900, note: null, paid_on: null },
  ],
  claims: [
    { id: 'c1', owed_guest: 'g1', amount_pence: 8800, spent_on: '2026-03-10' },
    { id: 'c2', owed_guest: 'somebody-else', amount_pence: 100, spent_on: '2026-03-10' },
  ],
}

describe('a visit’s days', () => {
  it('counts both ends, and is nothing while the days are still to be said', () => {
    expect(daysOf('2026-03-13', '2026-03-15')).toBe(3)
    expect(daysOf('2026-03-15', '2026-03-15')).toBe(1)
    expect(daysOf('2026-02-27', '2026-03-01')).toBe(3)
    expect(daysOf(null, null)).toBeNull()
  })
})

describe('the timeline', () => {
  it('is everybody’s visits newest first, one with no days yet at the coming end, and nobody who is not approved', () => {
    const all = timeline(directory, ledger, TODAY)
    expect(all.map((e) => e.visit.id)).toEqual(['bq', 'c27', 'b26', 'a26', 'a25'])
    expect(all.map((e) => e.when)).toEqual(['coming', 'coming', 'now', 'past', 'past'])
  })

  it('runs the other way when asked', () => {
    expect(timeline(directory, ledger, TODAY, [], 'oldest').map((e) => e.visit.id)).toEqual(['a25', 'a26', 'b26', 'c27', 'bq'])
  })

  it('narrows to one pastor, or to the ones chosen', () => {
    expect(timeline(directory, ledger, TODAY, ['a']).map((e) => e.visit.id)).toEqual(['a26', 'a25'])
    expect(timeline(directory, ledger, TODAY, ['a', 'c']).map((e) => e.visit.id)).toEqual(['c27', 'a26', 'a25'])
  })

  it('carries what each visit was: its days, the services in order, and what was given by what it was for', () => {
    const a26 = timeline(directory, ledger, TODAY, ['a'])[0]
    expect(a26.days).toBe(3)
    expect(a26.talks.map((t) => t.service_name)).toEqual(['Friday Prayer', 'Sunday Service'])
    expect(a26.given).toBe(19250)
    expect(a26.kinds).toEqual([
      { kind: 'honorarium', pence: 15000 },
      { kind: 'travel', pence: 4250 },
    ])
  })

  it('marks today between what is to come and what is over, and not at all when everything is on one side', () => {
    expect(todayIndex(timeline(directory, ledger, TODAY), 'newest')).toBe(3)
    expect(todayIndex(timeline(directory, ledger, TODAY, [], 'oldest'), 'oldest')).toBe(3)
    expect(todayIndex(timeline(directory, ledger, TODAY, ['a']), 'newest')).toBeNull()
    expect(todayIndex(timeline(directory, ledger, TODAY, ['c']), 'newest')).toBeNull()
  })
})

describe('the overview', () => {
  it('adds up the whole record', () => {
    const o = overview(directory, ledger, TODAY)
    expect(o.years).toEqual(['2026', '2025'])
    // Visits that have begun: Abel's two and Bola's, on now. Chidi's and the one with no days are still to come.
    expect(o).toMatchObject({ pastors: 2, visits: 3, days: 9, talks: 3, given: 34250, claimed: 8800, claims: 1, formsWaiting: 2, toCome: { visits: 2, pence: 0 } })
    expect(o.kinds).toEqual([
      { kind: 'honorarium', pence: 25000 },
      { kind: 'travel', pence: 4250 },
      { kind: 'gift', pence: 5000 },
    ])
    expect(o.byYear).toEqual([
      { year: '2025', visits: 1, pence: 10000 },
      { year: '2026', visits: 2, pence: 24250 },
    ])
  })

  it('says who is here and who is next', () => {
    const o = overview(directory, ledger, TODAY)
    expect(o.here.map((e) => e.pastor.name)).toEqual(['Bola Ade'])
    expect(o.next?.visit.id).toBe('c27')
  })

  it('narrows to a year: its visits and the money for those visits; a visit with no days has no year', () => {
    const o = overview(directory, ledger, TODAY, '2026')
    expect(o).toMatchObject({ pastors: 2, visits: 2, days: 6, talks: 2, given: 24250, claimed: 8800 })
    expect(o.rows.map((r) => [r.pastor.name, r.visits, r.given, r.claimed])).toEqual([
      ['Abel Mensah', 1, 19250, 8800],
      ['Bola Ade', 1, 5000, 0],
    ])
    // The shape of the whole record stays, whatever the year.
    expect(o.byYear).toHaveLength(2)
    expect(overview(directory, ledger, TODAY, '2025')).toMatchObject({ visits: 1, given: 10000, claimed: 0, claims: 0 })
  })

  it('gives each pastor their first and last day here, and sorts as asked', () => {
    const o = overview(directory, ledger, TODAY)
    const abel = o.rows.find((r) => r.pastor.id === 'a')!
    expect(abel).toMatchObject({ visits: 2, first: '2025-06-06', last: '2026-03-15', coming: 0, next: null, talks: 3, given: 29250 })
    expect(o.rows.map((r) => r.pastor.name)).toEqual(['Abel Mensah', 'Bola Ade', 'Chidi Okoro'])
    // Somebody who is only coming has a line, with nothing in it but that; a year has no such line.
    expect(o.rows.find((r) => r.pastor.id === 'c')).toMatchObject({ visits: 0, first: null, last: null, coming: 1, next: '2027-02-05', given: 0 })
    expect(o.rows.find((r) => r.pastor.id === 'b')).toMatchObject({ visits: 1, coming: 1, next: null, last: '2026-12-11' })
    expect(overview(directory, ledger, TODAY, '2026').rows.some((r) => r.pastor.id === 'c')).toBe(false)
    expect(sortTotals(o.rows, 'latest').map((r) => r.pastor.name)).toEqual(['Bola Ade', 'Abel Mensah', 'Chidi Okoro'])
    expect(sortTotals(o.rows, 'visits').map((r) => r.pastor.name)).toEqual(['Abel Mensah', 'Bola Ade', 'Chidi Okoro'])
    expect(sortTotals([...o.rows].reverse(), 'name').map((r) => r.pastor.name)).toEqual(['Abel Mensah', 'Bola Ade', 'Chidi Okoro'])
  })

  it('keeps money already written on a visit still to come beside the sums, not in them', () => {
    const ahead: GuestLedger = { ...ledger, money: [...ledger.money, { id: 'm9', visit_id: 'c27', kind: 'travel', amount_pence: 40000, note: 'Flights', paid_on: '2026-11-01' }] }
    const o = overview(directory, ahead, TODAY)
    expect(o.given).toBe(34250)
    expect(o.toCome).toEqual({ visits: 2, pence: 40000 })
  })

  it('counts nothing of somebody who is not approved yet', () => {
    expect(overview(directory, ledger, TODAY).given).not.toBeGreaterThan(34250)
    expect(overview(directory, ledger, TODAY).rows.some((r) => r.pastor.id === 'w')).toBe(false)
  })
})
