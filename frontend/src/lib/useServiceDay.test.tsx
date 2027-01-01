import { beforeEach, describe, expect, it, vi } from 'vitest'
import { renderHook, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import type { ReactNode } from 'react'

/* The day a list of services counts as today, which a service that is still on holds open. */

const state = vi.hoisted(() => ({
  now: new Date(2027, 0, 1, 0, 4).getTime(),
  services: [] as { id: string; date: string; ended_at?: string | null; end_held_at?: string | null }[],
  sessions: [] as { id: string; service_id: string; start_time: string; duration_minutes: number; added_minutes?: number | null; skipped_at?: string | null; held_at?: string | null }[],
  asked: [] as { table: string; from?: string; before?: string }[],
  fails: false,
}))

vi.mock('./supabaseClient', () => ({
  supabase: {
    from: (table: string) => {
      const q: { table: string; from?: string; before?: string; ids?: string[]; col?: string } = { table }
      const chain = {
        select: () => chain,
        gte: (_c: string, v: string) => ((q.from = v), chain),
        lt: (_c: string, v: string) => ((q.before = v), chain),
        in: (c: string, v: string[]) => ((q.col = c), (q.ids = v), chain),
        then: (ok: (v: unknown) => unknown, no?: (e: unknown) => unknown) => {
          state.asked.push({ table, from: q.from, before: q.before })
          if (state.fails) return Promise.resolve({ data: null, error: { message: 'No signal' } }).then(ok, no)
          const rows =
            table === 'services'
              ? state.services.filter((s) => (q.ids ? q.ids.includes(s.id) : (!q.from || s.date >= q.from) && (!q.before || s.date < q.before)))
              : state.sessions.filter((s) => !q.ids || q.ids.includes(s.service_id))
          return Promise.resolve({ data: rows, error: null }).then(ok, no)
        },
      }
      return chain
    },
  },
}))

import { STILL_ON_LOOKS_BACK_DAYS, daysBefore, endedOn, serviceDayFrom, useEndedToday, useServiceDay } from './useServiceDay'

const at = (y: number, m: number, d: number, h: number, min = 0) => new Date(y, m - 1, d, h, min).toISOString()
/** The watchnight service of 31 December 2026: 20:32 until 02:03 on New Year's Day. */
const watchnight = () => {
  state.services = [{ id: 'ny', date: '2026-12-31', ended_at: null, end_held_at: null }]
  state.sessions = [
    { id: 's1', service_id: 'ny', start_time: at(2026, 12, 31, 20, 32), duration_minutes: 120 },
    { id: 's2', service_id: 'ny', start_time: at(2026, 12, 31, 23, 30), duration_minutes: 153 },
  ]
}
const asked = async <T,>(when: Date, ask: () => T): Promise<T> => {
  vi.setSystemTime(when)
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  const wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>
  const hook = renderHook(ask, { wrapper })
  // The first read has come back, and then whatever it led to: the sessions and ends of any service dated before the day.
  await waitFor(() => expect(state.asked.length).toBeGreaterThanOrEqual(1))
  await new Promise((r) => setTimeout(r, 80))
  return hook.result.current
}
const day = (when: Date) => asked(when, () => useServiceDay())
const ended = (when: Date) => asked(when, () => useEndedToday())

beforeEach(() => {
  vi.useFakeTimers({ shouldAdvanceTime: true })
  Object.assign(state, { services: [], sessions: [], asked: [], fails: false })
})

describe('the day a service that is still on holds open', () => {
  it('works the days out plainly', () => {
    expect(daysBefore('2027-01-01', 2)).toBe('2026-12-30')
    expect(daysBefore('2027-03-01', 1)).toBe('2027-02-28')
    expect(STILL_ON_LOOKS_BACK_DAYS).toBe(2)
    const earlier = [{ id: 'a', date: '2026-12-30' }, { id: 'b', date: '2026-12-31' }]
    expect(serviceDayFrom('2027-01-01', earlier, () => false)).toBe('2027-01-01')
    expect(serviceDayFrom('2027-01-01', earlier, (id) => id === 'b')).toBe('2026-12-31')
    expect(serviceDayFrom('2027-01-01', earlier, () => true)).toBe('2026-12-30')
    // It only ever makes the day earlier.
    expect(serviceDayFrom('2027-01-01', [{ id: 'c', date: '2027-01-03' }], () => true)).toBe('2027-01-01')
  })

  it('is the service’s own day while it is on, at midnight and at five in the morning alike', async () => {
    watchnight()
    expect(await day(new Date(2027, 0, 1, 0, 4))).toBe('2026-12-31')
    // Overrunning and marked "Not ended": still on at five, past where the four o'clock rule alone would drop it.
    state.services[0].end_held_at = at(2027, 1, 1, 2, 0)
    state.asked = []
    expect(await day(new Date(2027, 0, 1, 5, 0))).toBe('2026-12-31')
    expect(state.asked[0]).toMatchObject({ table: 'services', from: '2026-12-30', before: '2027-01-01' })
  })

  it('lets go of it once End service was pressed', async () => {
    watchnight()
    state.services[0].ended_at = at(2027, 1, 1, 4, 30)
    expect(await day(new Date(2027, 0, 1, 5, 0))).toBe('2027-01-01')
  })

  it('lets go of it once its running order has run out and nobody has said it is not ended', async () => {
    watchnight()
    expect(await day(new Date(2027, 0, 1, 4, 30))).toBe('2027-01-01')
  })

  it('keeps the four o’clock day for a service with no running order, which has no end to wait for', async () => {
    state.services = [{ id: 'bare', date: '2026-12-31' }]
    expect(await day(new Date(2027, 0, 1, 1, 0))).toBe('2026-12-31')
    state.asked = []
    expect(await day(new Date(2027, 0, 1, 4, 30))).toBe('2027-01-01')
  })

  it('takes no notice of a service that has not begun, or one that finished yesterday', async () => {
    state.services = [{ id: 'morning', date: '2026-12-31', ended_at: null }]
    state.sessions = [{ id: 'm1', service_id: 'morning', start_time: at(2026, 12, 31, 10, 0), duration_minutes: 90 }]
    expect(await day(new Date(2027, 0, 1, 9, 0))).toBe('2027-01-01')
  })

  it('is the plain service day when the list cannot be read', async () => {
    watchnight()
    state.fails = true
    expect(await day(new Date(2027, 0, 1, 5, 0))).toBe('2027-01-01')
    state.asked = []
    expect(await day(new Date(2027, 0, 1, 1, 0))).toBe('2026-12-31')
  })
})

describe('what ended today though it is dated yesterday', () => {
  it('is picked by where its end fell, the latest date first', () => {
    const rows = [{ id: 'a', date: '2026-12-30' }, { id: 'b', date: '2026-12-31' }, { id: 'c', date: '2026-12-31' }]
    const ends: Record<string, number | null> = { a: new Date(2027, 0, 1, 0, 30).getTime(), b: new Date(2027, 0, 1, 2, 7).getTime(), c: new Date(2026, 11, 31, 12, 0).getTime() }
    const pick = (finished: (id: string) => boolean) => endedOn('2027-01-01', '2027-01-01', rows, finished, (id) => ends[id])
    expect(pick(() => true)).toEqual(['b', 'a'])
    // One still going is not finished, whenever its plan says it ends.
    expect(pick((id) => id !== 'b')).toEqual(['a'])
    expect(pick(() => false)).toEqual([])
    // One with no end to speak of is not picked.
    expect(endedOn('2027-01-01', '2027-01-01', rows, () => true, () => null)).toEqual([])
  })

  it('is the watchnight service on New Year’s afternoon, once End service was pressed at seven past two', async () => {
    watchnight()
    state.services[0].ended_at = at(2027, 1, 1, 2, 7)
    expect(await ended(new Date(2027, 0, 1, 15, 19))).toEqual(['ny'])
    // And the day itself has moved on: it is not still on.
    state.asked = []
    expect(await day(new Date(2027, 0, 1, 15, 19))).toBe('2027-01-01')
  })

  it('is not there the day after, nor while it is still going, nor for a service that ended before midnight', async () => {
    watchnight()
    state.services[0].ended_at = at(2027, 1, 1, 2, 7)
    expect(await ended(new Date(2027, 0, 2, 10, 0))).toEqual([])
    state.asked = []
    state.services[0].ended_at = null
    expect(await ended(new Date(2027, 0, 1, 1, 0))).toEqual([])
    state.asked = []
    state.services = [{ id: 'morning', date: '2026-12-31', ended_at: at(2026, 12, 31, 11, 45) }]
    state.sessions = [{ id: 'm1', service_id: 'morning', start_time: at(2026, 12, 31, 10, 0), duration_minutes: 90 }]
    expect(await ended(new Date(2027, 0, 1, 9, 0))).toEqual([])
  })
})
