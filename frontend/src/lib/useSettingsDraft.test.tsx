import { describe, expect, it, vi } from 'vitest'
import { act, renderHook, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import type { ReactNode } from 'react'
import { DEFAULT_SETTINGS, type AppSettings } from './appSettings'
import { useSettingsDraft } from './useSettingsDraft'

const db = vi.hoisted(() => ({ row: {} as Record<string, unknown>, writes: [] as unknown[] }))
vi.mock('./useErrorText', () => ({ useErrorText: () => (_e: unknown, fallback: string) => fallback }))
vi.mock('./supabaseClient', () => ({
  supabase: {
    from: () => ({
      select: () => ({ maybeSingle: () => Promise.resolve({ data: { ...db.row }, error: null }) }),
      update: (patch: Record<string, unknown>) => ({
        eq: () => ({
          select: () => {
            db.writes.push(patch)
            Object.assign(db.row, patch)
            return Promise.resolve({ data: [{ id: true }], error: null })
          },
        }),
      }),
    }),
  },
}))

describe('a settings draft', () => {
  it('keeps what was typed when the settings are read again, and takes the rest as they now stand', async () => {
    db.row = { ...DEFAULT_SETTINGS, notification_keep_count: 10, recycle_bin_days: 30 }
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    const wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>
    const keys: (keyof AppSettings)[] = ['notification_keep_count', 'recycle_bin_days']
    const { result } = renderHook(() => useSettingsDraft(keys), { wrapper })
    await waitFor(() => expect(result.current.draft).not.toBeNull())

    act(() => result.current.set('notification_keep_count', 25))
    // Another Admin saves another setting, and the app reads them all again.
    db.row = { ...db.row, recycle_bin_days: 60 }
    await act(() => client.invalidateQueries())
    await waitFor(() => expect(result.current.draft?.recycle_bin_days).toBe(60))
    expect(result.current.draft?.notification_keep_count).toBe(25)

    act(() => void result.current.save())
    await waitFor(() => expect(result.current.changed).toBe(false))
    expect(db.writes).toEqual([{ notification_keep_count: 25 }])

    // Saved, it follows the church again.
    db.row = { ...db.row, notification_keep_count: 15 }
    await act(() => client.invalidateQueries())
    await waitFor(() => expect(result.current.draft?.notification_keep_count).toBe(15))
  })

  const open = async (keys: (keyof AppSettings)[]) => {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    const wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>
    const { result } = renderHook(() => useSettingsDraft(keys), { wrapper })
    await waitFor(() => expect(result.current.draft).not.toBeNull())
    db.writes.length = 0
    return { client, result }
  }

  it('keeps one switch of a set, and takes the others as somebody else has just left them', async () => {
    db.row = { ...DEFAULT_SETTINGS, overwatch_pages: { volunteers: true, polls: false } }
    const { client, result } = await open(['overwatch_pages'])
    act(() => result.current.set('overwatch_pages', { volunteers: true, polls: false, issues: false }))
    db.row = { ...db.row, overwatch_pages: { volunteers: false } }
    await act(() => client.invalidateQueries())
    await waitFor(() => expect(result.current.draft?.overwatch_pages).toEqual({ volunteers: false, issues: false }))
    act(() => void result.current.save())
    await waitFor(() => expect(db.writes).toEqual([{ overwatch_pages: { volunteers: false, issues: false } }]))
  })

  it('does not send a setting it left alone, when a newer one was read between the press and the save', async () => {
    db.row = { ...DEFAULT_SETTINGS, notification_keep_count: 10, recycle_bin_days: 30 }
    const { client, result } = await open(['notification_keep_count', 'recycle_bin_days'])
    act(() => result.current.set('notification_keep_count', 25))
    // Page by Page saves the grid first, which reads everything again, and then calls the save of the press.
    const { save } = result.current
    db.row = { ...db.row, recycle_bin_days: 60 }
    await act(() => client.invalidateQueries())
    await waitFor(() => expect(result.current.draft?.recycle_bin_days).toBe(60))
    act(() => void save())
    await waitFor(() => expect(db.writes).toEqual([{ notification_keep_count: 25 }]))
  })
})
