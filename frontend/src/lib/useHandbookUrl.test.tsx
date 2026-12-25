import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, renderHook } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { useHandbookUrl } from './useHandbookUrl'

const signed = vi.hoisted(() => ({ times: 0 }))
vi.mock('./supabaseClient', () => ({
  supabase: { storage: { from: () => ({ createSignedUrl: () => Promise.resolve({ data: { signedUrl: `blob:${++signed.times}` }, error: null }) }) } },
}))

afterEach(() => vi.useRealTimers())

it('replaces a handbook’s link before its five minutes are up', async () => {
  vi.useFakeTimers()
  const client = new QueryClient()
  const { result } = renderHook(() => useHandbookUrl('d1/handbook.pdf'), { wrapper: ({ children }) => <QueryClientProvider client={client}>{children}</QueryClientProvider> })
  await act(() => vi.advanceTimersByTimeAsync(100))
  expect(result.current.data).toBe('blob:1')
  await act(() => vi.advanceTimersByTimeAsync(5 * 60_000))
  expect(result.current.data).toBe('blob:2')
})
