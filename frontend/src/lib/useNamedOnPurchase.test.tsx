import { beforeEach, describe, expect, it, vi } from 'vitest'
import { renderHook, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { useNamedOnPurchase } from './useNamedOnPurchase'

/* Purchase Requests opens to whoever is named on one (0417): the responsible person may be on no team, and may be asked about it. */

const state = vi.hoisted(() => ({ rows: [] as { id: string }[], asked: [] as string[], viewAs: null as string | null }))
vi.mock('../auth/AuthContext', () => ({ useAuth: () => ({ session: { user: { id: 'me' } }, viewAs: state.viewAs }) }))
vi.mock('./supabaseClient', () => ({
  supabase: {
    from: () => {
      const q = {
        select: () => q,
        not: () => q,
        or: (which: string) => {
          state.asked.push(which)
          return q
        },
        limit: () => Promise.resolve({ data: state.rows, error: null }),
      }
      return q
    },
  },
}))

const run = (ask: boolean) => {
  const client = new QueryClient()
  return renderHook(() => useNamedOnPurchase(ask), { wrapper: ({ children }) => <QueryClientProvider client={client}>{children}</QueryClientProvider> }).result
}

beforeEach(() => {
  state.rows = [{ id: 'p1' }]
  state.asked = []
  state.viewAs = null
})

describe('being named on a purchase', () => {
  it('is found by any of the three parts, and is not settled until it is known', async () => {
    const r = run(true)
    expect(r.current).toEqual({ named: false, settled: false })
    await waitFor(() => expect(r.current).toEqual({ named: true, settled: true }))
    expect(state.asked).toEqual(['responsible_id.eq.me,requested_by.eq.me,submitted_by.eq.me'])
  })

  it('is no for somebody on none', async () => {
    state.rows = []
    const r = run(true)
    await waitFor(() => expect(r.current).toEqual({ named: false, settled: true }))
  })

  it('is not asked where the page is open anyway, nor under View as', () => {
    expect(run(false).current).toEqual({ named: false, settled: true })
    state.viewAs = 'member'
    expect(run(true).current).toEqual({ named: false, settled: true })
    expect(state.asked).toEqual([])
  })
})
