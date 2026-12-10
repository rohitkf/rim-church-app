import { describe, expect, it } from 'vitest'
import { DENOMINATIONS, collectionStanding, countTotal, daysUntil, readCounts, topUpOn } from './smallDonations'

/*
 * The Gift Aid Small Donations Scheme (0391). The database works out what
 * may be claimed on; these are the parts the page does for itself: the
 * count of notes and coins, where a collection stands, and the days left.
 */
describe('counting a collection', () => {
  it('offers the notes and coins a small donation can be made in, and no £50 note', () => {
    expect(DENOMINATIONS.map((d) => d.pence)).toEqual([2000, 1000, 500, 200, 100, 50, 20, 10, 5, 2, 1])
  })

  it('reads the boxes as whole numbers, leaving out the empty and the nonsense', () => {
    expect(readCounts({ '2000': '3', '1000': ' 4 ', '500': '', '100': '0', '50': 'x', '20': '1.5', '5000': '1' })).toEqual({ '2000': 3, '1000': 4 })
  })

  it('adds it up', () => {
    expect(countTotal({ '2000': 3, '1000': 4, '500': 5 })).toBe(12500)
    expect(countTotal({ '100': 14, '50': 3, '1': 7 })).toBe(1557)
    expect(countTotal({})).toBe(0)
  })
})

describe('where a collection stands', () => {
  it('is in a claim, ready for one, or cash still to be paid in', () => {
    expect(collectionStanding({ claim_id: 'k1', kind: 'cash', banked_on: null })).toBe('claimed')
    expect(collectionStanding({ claim_id: null, kind: 'cash', banked_on: null })).toBe('to_bank')
    expect(collectionStanding({ claim_id: null, kind: 'cash', banked_on: '2026-12-08' })).toBe('ready')
    // Nobody pays a card reader's takings in.
    expect(collectionStanding({ claim_id: null, kind: 'contactless', banked_on: null })).toBe('ready')
  })
})

describe('the sums beside it', () => {
  it('is 25p in the pound, rounded down', () => {
    expect(topUpOn(800000)).toBe(200000)
    expect(topUpOn(3000)).toBe(750)
    expect(topUpOn(1001)).toBe(250)
  })

  it('counts the days to the last day to claim', () => {
    expect(daysUntil('2026-12-10', '2029-04-05')).toBe(847)
    expect(daysUntil('2029-04-05', '2029-04-05')).toBe(0)
    expect(daysUntil('2029-04-06', '2029-04-05')).toBe(-1)
  })
})
