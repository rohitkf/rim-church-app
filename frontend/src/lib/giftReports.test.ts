import { describe, expect, it } from 'vitest'
import { NEAR_DAYS, PRESSED_AFTER_MS, PRESSED_FOR_MS, PRESSED_KEY, forgetPress, likelyGifts, pressToAskAbout, rememberPress } from './giftReports'

/*
 * The Owner, 10 December 2026: "What if someone clicks PayPal and when they
 * come back they're asked if they paid and how much etc ?"
 */
const store = () => {
  const kept = new Map<string, string>()
  return { kept, getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => void kept.set(k, v), removeItem: (k: string) => void kept.delete(k) }
}

describe('a giving link that was pressed', () => {
  const T = 1_800_000_000_000

  it('is asked about once there has been time to pay, and not the moment it is pressed', () => {
    const s = store()
    rememberPress('PayPal', T, s)
    expect(pressToAskAbout(T + 1_000, s)).toBeNull()
    expect(pressToAskAbout(T + PRESSED_AFTER_MS, s)).toEqual({ label: 'PayPal', at: T })
  })

  it('is forgotten after an hour, so nobody is asked out of the blue', () => {
    const s = store()
    rememberPress('PayPal', T, s)
    expect(pressToAskAbout(T + PRESSED_FOR_MS, s)?.label).toBe('PayPal')
    expect(pressToAskAbout(T + PRESSED_FOR_MS + 1, s)).toBeNull()
  })

  it('is asked about once: answered either way, it is gone', () => {
    const s = store()
    rememberPress('PayPal', T, s)
    forgetPress(s)
    expect(pressToAskAbout(T + 60_000, s)).toBeNull()
  })

  it('keeps only the last link pressed', () => {
    const s = store()
    rememberPress('PayPal', T, s)
    rememberPress('Stewardship', T + 5_000, s)
    expect(pressToAskAbout(T + 30_000, s)?.label).toBe('Stewardship')
  })

  it('reads nothing from what is not a press, or from no storage at all', () => {
    const s = store()
    for (const bad of ['', 'not json', '{"label":"","at":1}', '{"label":"PayPal"}', '{"at":5}']) {
      s.kept.set(PRESSED_KEY, bad)
      expect(pressToAskAbout(T, s), bad).toBeNull()
    }
    expect(pressToAskAbout(T, null)).toBeNull()
    expect(() => rememberPress('PayPal', T, null)).not.toThrow()
    expect(() => rememberPress('PayPal', T, { setItem: () => { throw new Error('full') } })).not.toThrow()
  })
})

describe('a report that may already be on the records', () => {
  const report = { giver_id: 'v1', amount_pence: 5000, given_on: '2026-12-08' }
  const gift = (id: string, over: Partial<{ giver_id: string | null; amount_pence: number; given_on: string }> = {}) => ({ id, giver_id: 'v1', amount_pence: 5000, given_on: '2026-12-08', method: 'bank' as const, fund: 'Tithe', ...over })

  it('is the same giver’s gift of the same amount within a few days, the nearest day first', () => {
    const near = [gift('far', { given_on: '2026-12-12' }), gift('same'), gift('close', { given_on: '2026-12-09' })]
    expect(likelyGifts(report, { near, tied: [] }).map((g) => g.id)).toEqual(['same', 'close', 'far'])
  })

  it('is never somebody else’s, a different amount, too far off, or one another report has', () => {
    expect(NEAR_DAYS).toBe(5)
    const near = [
      gift('other', { giver_id: 'v2' }),
      gift('nobody', { giver_id: null }),
      gift('less', { amount_pence: 4800 }),
      gift('late', { given_on: '2026-12-14' }),
      gift('early', { given_on: '2026-12-02' }),
      gift('edge', { given_on: '2026-12-13' }),
      gift('taken'),
    ]
    expect(likelyGifts(report, { near, tied: ['taken'] }).map((g) => g.id)).toEqual(['edge'])
  })
})
