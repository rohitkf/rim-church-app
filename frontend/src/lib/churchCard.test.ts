import { describe, expect, it } from 'vitest'
import { cardCodeOf, cardCodeText, eventWords, inSafeWords, keptWords, linesPast, noteWords, purchasesByStay, staysOf, whoHadIt, type CardEvent, type CardPurchase } from './churchCard'

const LONDON = 'Europe/London'
let seq = 0
const line = (at: string, person: string | null, over: Partial<CardEvent> = {}): CardEvent => {
  seq += 1
  return { id: `e${seq}`, seq, card_id: 'c1', at, kind: 'scan', moves: true, in_safe: person === null, person_id: person, person_name: person ?? 'The office safe', from_id: null, from_name: null, by_name: 'Grace', note: null, ...over }
}
const bought = (id: string, spent_on: string, ...people: string[]): CardPurchase => ({ id, claim_id: id, number: 1, people, spent_on, amount_pence: 100, what_for: 'x', status: 'approved', receipt: true })

describe('somebody’s code', () => {
  it('is read back, and nothing else is', () => {
    const code = '0123456789abcdef0123456789abcdef'
    expect(cardCodeOf(cardCodeText(code))).toBe(code)
    expect(cardCodeOf(` ${cardCodeText(code).toUpperCase()} `)).toBe(code)
    for (const other of ['INV-000042', 'https://example.org', code, 'RIM-CARD-', `RIM-CARD-${code}0`]) expect(cardCodeOf(other), other).toBeNull()
  })
})

describe('who had the card', () => {
  const events = [
    line('2026-12-10T10:00:00Z', 'grace', { kind: 'start' }),
    line('2026-12-12T09:00:00Z', 'daniel'),
    line('2026-12-12T12:00:00Z', 'miriam', { moves: false, kind: 'declined' }),
    line('2026-12-20T18:00:00Z', null, { kind: 'safe_in' }),
    // Written last, about the time before any of it.
    line('2026-11-01T00:00:00Z', 'old', { kind: 'memory' }),
    line('2026-12-11T00:00:00Z', 'elsewhere', { card_id: 'c2' }),
  ]
  const stays = staysOf(events, 'c1')

  it('is in the order it happened, not the order it was written, and one card at a time', () => {
    expect(stays.map((s) => s.event.person_id)).toEqual(['old', 'grace', 'daniel', null])
    expect(stays.map((s) => s.until)).toEqual(['2026-12-10T10:00:00Z', '2026-12-12T09:00:00Z', '2026-12-20T18:00:00Z', null])
  })

  it('answers for a moment, the handover itself counting for whoever took it', () => {
    const at = (iso: string) => whoHadIt(stays, new Date(iso))?.event.person_name
    expect(at('2026-12-12T08:59:59Z')).toBe('grace')
    expect(at('2026-12-12T09:00:00Z')).toBe('daniel')
    expect(at('2027-01-01T00:00:00Z')).toBe('The office safe')
    expect(at('2026-10-01T00:00:00Z')).toBeUndefined()
  })

  it('puts each purchase with whoever had the card, and does not guess on a day it changed hands', () => {
    const { of, loose } = purchasesByStay(stays, [bought('a', '2026-12-15', 'somebody'), bought('b', '2026-12-12', 'grace'), bought('c', '2026-12-12', 'somebody'), bought('d', '2026-12-25', 'grace')], LONDON)
    const by = (person: string) => (of.get(stays.find((s) => s.event.person_id === person)!.event.id) ?? []).map((p) => p.id)
    expect(by('daniel')).toEqual(['a'])
    expect(by('grace')).toEqual(['b'])
    expect(loose.map((p) => p.id)).toEqual(['c', 'd'])
  })

  it('reads the day on the church’s clock', () => {
    // 23:30 UTC in July is already the next day in London.
    const summer = [line('2026-07-01T09:00:00Z', 'grace'), line('2026-07-04T23:30:00Z', 'daniel')]
    const { of } = purchasesByStay(staysOf(summer, 'c1'), [bought('a', '2026-07-04', 'nobody')], LONDON)
    expect([...of.keys()]).toEqual([summer[0].id])
  })
})

it('says how each line of the record came about', () => {
  for (const kind of ['start', 'scan', 'name', 'claim', 'unasked', 'safe_in', 'safe_out', 'correct', 'memory', 'declined', 'disputed', 'lost', 'found', 'details', 'retired', 'back'])
    expect(eventWords(line('2026-12-10T10:00:00Z', 'grace', { kind })), kind).not.toMatch(/^Recorded by/)
})

describe('how long the record is kept (0448)', () => {
  const now = new Date('2026-12-27T12:00:00Z')
  const events = [
    line('2023-01-01T10:00:00Z', 'grace', { kind: 'start' }),
    line('2024-06-01T10:00:00Z', 'daniel'),
    line('2024-07-01T10:00:00Z', 'miriam', { moves: false, kind: 'declined' }),
    line('2025-06-01T10:00:00Z', 'miriam'),
    line('2020-01-01T10:00:00Z', 'quiet', { card_id: 'c2', kind: 'start' }),
  ]
  const going = (months: number | null, at = now) => linesPast(events, months, at).map((e) => e.person_id)

  it('lets nothing go when it is kept for ever', () => expect(going(null)).toEqual([]))

  it('keeps whoever had the card when the kept time starts, and a card that never moved', () => {
    expect(going(24)).toEqual(['grace', 'miriam'])
    expect(going(12)).toEqual(['grace', 'daniel', 'miriam'])
    expect(going(120)).toEqual([])
  })

  it('counts back to the last day of a shorter month', () => {
    const june = [line('2026-06-30T13:00:00Z', 'a'), line('2026-06-30T14:00:00Z', 'b'), line('2026-07-01T09:00:00Z', 'c')]
    expect(linesPast(june, 6, new Date('2026-12-31T12:00:00Z'))).toEqual([])
    expect(linesPast(june, 6, new Date('2026-12-31T20:00:00Z')).map((e) => e.person_id)).toEqual(['a'])
  })

  it('says it in years where it can', () => {
    expect([null, 6, 12, 18, 84].map(keptWords)).toEqual(['ever', '6 months', '1 year', '18 months', '7 years'])
  })
})

it('says what the card was for, and quotes why something was put right', () => {
  const words = (kind: string, moves = true) => noteWords(line('2026-12-10T10:00:00Z', 'grace', { kind, moves, note: 'Milk' }))
  expect([words('scan'), words('safe_out'), words('declined', false), words('correct'), words('details', false)]).toEqual(['For: Milk', 'For: Milk', 'For: Milk', '“Milk”', 'Milk'])
  expect(noteWords(line('2026-12-10T10:00:00Z', 'grace'))).toBeNull()
})

describe('where the card is', () => {
  it('names the safe as a sentence would', () => {
    expect(inSafeWords('The office safe')).toBe('In the office safe')
    expect(inSafeWords('Vestry')).toBe('In the safe: Vestry')
  })
})
