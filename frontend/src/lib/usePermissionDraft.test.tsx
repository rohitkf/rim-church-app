import { act, renderHook } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import type { ReactNode } from 'react'
import { expect, it, vi } from 'vitest'
import { usePermissionDraft } from './usePermissionDraft'
import { presetOver } from './presets'
import type { Overrides } from './permissions'

const db = vi.hoisted(() => ({ stored: {} as Overrides }))
vi.mock('../auth/AuthContext', async () => (await import('../test/settingsRow')).adminAuth())
vi.mock('./supabaseClient', () => ({ supabase: { rpc: () => Promise.resolve({ error: null }) } }))
vi.mock('./usePermissions', () => ({ usePermissions: () => ({ can: () => true, overrides: db.stored }) }))

it('leaves a cell a preset does not touch to whoever changed it last', () => {
  db.stored = { 'page.songs': { member: 'none' } } as Overrides
  const wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={new QueryClient()}>{children}</QueryClientProvider>
  const { result, rerender } = renderHook(() => usePermissionDraft(), { wrapper })
  act(() => result.current.draftChurch(presetOver('open', db.stored)))
  db.stored = { 'page.songs': { member: 'all' } } as Overrides
  rerender()
  expect(result.current.pending.filter((c) => c.capability === 'page.songs')).toEqual([])
})
