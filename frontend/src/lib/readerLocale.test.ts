import { afterEach, describe, expect, it, vi } from 'vitest'

describe('the reader’s own way of writing a date', () => {
  afterEach(() => {
    vi.restoreAllMocks()
    vi.resetModules()
  })

  it('is the language they asked for, not the one the browser’s menus are in', async () => {
    vi.spyOn(navigator, 'language', 'get').mockReturnValue('en-GB')
    vi.resetModules()
    const { formatDateValue, formatTimeValue } = await import('./dateTimeFormat')
    expect(formatDateValue('2026-12-27')).toBe('Sun, 27 Dec 2026')
    expect(formatTimeValue('14:30')).toBe('14:30')
  })

  it('is asked for by name everywhere: no date is written in the browser’s default', () => {
    const files = import.meta.glob<string>('../**/*.{ts,tsx}', { query: '?raw', import: 'default', eager: true })
    const bare = Object.entries(files)
      .filter(([f, text]) => !/\.test\./.test(f) && /toLocale(Date|Time)?String\((undefined|\[\])|toLocale(Date|Time)String\(\)|DateTimeFormat\((undefined|\[\])?[,)]/.test(text))
      .map(([f]) => f)
    expect(bare).toEqual([])
  })
})
