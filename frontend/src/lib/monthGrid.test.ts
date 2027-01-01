import { describe, expect, it } from 'vitest'
import { monthGrid, monthTitle } from './monthGrid'

describe('monthGrid', () => {
  // August 2026: the 1st is a Saturday, the 31st a Monday.
  const grid = monthGrid(2026, 7)

  it('always renders full Monday-first weeks', () => {
    for (const week of grid) expect(week).toHaveLength(7)
    // First row starts on Monday July 27.
    expect(grid[0][0]).toEqual({ iso: '2026-07-27', day: 27, inMonth: false })
    expect(grid[0][5]).toEqual({ iso: '2026-08-01', day: 1, inMonth: true })
  })

  it('covers the whole month and pads the last week', () => {
    const last = grid[grid.length - 1]
    expect(last.some((c) => c.iso === '2026-08-31')).toBe(true)
    expect(last[6]).toEqual({ iso: '2026-09-06', day: 6, inMonth: false })
  })

  it('puts Sundays in the last column', () => {
    for (const week of grid) {
      expect(new Date(week[6].iso + 'T12:00:00').getDay()).toBe(0)
    }
  })
})

describe('monthTitle', () => {
  it('formats month and year', () => {
    expect(monthTitle(2026, 7)).toMatch(/August/)
    expect(monthTitle(2026, 7)).toMatch(/2026/)
  })
})

describe('the day a service list counts as today', () => {
  it('is yesterday until four in the morning, so a service running past midnight is still on', async () => {
    const { serviceDayIso, SERVICE_DAY_TURNS_AT } = await import('./monthGrid')
    expect(SERVICE_DAY_TURNS_AT).toBe(4)
    // The watchnight service of 31 December 2026, which ran until two on New Year's Day.
    expect(serviceDayIso(new Date(2026, 11, 31, 20, 32))).toBe('2026-12-31')
    expect(serviceDayIso(new Date(2026, 11, 31, 23, 59))).toBe('2026-12-31')
    expect(serviceDayIso(new Date(2027, 0, 1, 0, 0))).toBe('2026-12-31')
    expect(serviceDayIso(new Date(2027, 0, 1, 2, 3))).toBe('2026-12-31')
    expect(serviceDayIso(new Date(2027, 0, 1, 3, 59))).toBe('2026-12-31')
    // From four it is the new day.
    expect(serviceDayIso(new Date(2027, 0, 1, 4, 0))).toBe('2027-01-01')
    expect(serviceDayIso(new Date(2027, 0, 1, 10, 30))).toBe('2027-01-01')
    // Across a month's end, and a leap day.
    expect(serviceDayIso(new Date(2027, 2, 1, 1, 0))).toBe('2027-02-28')
    expect(serviceDayIso(new Date(2028, 2, 1, 1, 0))).toBe('2028-02-29')
  })
})
