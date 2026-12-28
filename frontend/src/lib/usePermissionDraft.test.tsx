import { act, renderHook } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import type { ReactNode } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { usePermissionDraft } from './usePermissionDraft'
import { presetOver } from './presets'
import type { Overrides, TeamOverrides } from './permissions'

const db = vi.hoisted(() => ({ stored: {} as Overrides, teams: {} as TeamOverrides }))
vi.mock('../auth/AuthContext', async () => (await import('../test/settingsRow')).adminAuth())
vi.mock('./supabaseClient', () => ({ supabase: { rpc: () => Promise.resolve({ error: null }) } }))
vi.mock('./usePermissions', () => ({ usePermissions: () => ({ can: () => true, overrides: db.stored, teams: db.teams }) }))

it('leaves a cell a preset does not touch to whoever changed it last', () => {
  db.stored = { 'page.songs': { member: 'none' } } as Overrides
  const wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={new QueryClient()}>{children}</QueryClientProvider>
  const { result, rerender } = renderHook(() => usePermissionDraft(), { wrapper })
  act(() => result.current.draftChurch(presetOver('open', db.stored)))
  db.stored = { 'page.songs': { member: 'all' } } as Overrides
  rerender()
  expect(result.current.pending.filter((c) => c.capability === 'page.songs')).toEqual([])
})

describe('one team’s own rules', () => {
  const draftOver = (teams: TeamOverrides) => {
    db.stored = {}
    db.teams = teams
    const wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={new QueryClient()}>{children}</QueryClientProvider>
    return renderHook(() => usePermissionDraft(), { wrapper })
  }
  /** Somebody else saves, and the page reads it. */
  const elsewhere = (hook: ReturnType<typeof draftOver>, teams: TeamOverrides) => {
    db.teams = teams
    hook.rerender()
  }
  const cell = (capability: string, role: string, reach: string | null, department = 'media') => ({ capability, role, reach, department })

  it('sends the cell that was touched, never what another Admin has set on the same team since', () => {
    const hook = draftOver({ media: { 'rota.assign': { head: 'none' } } } as TeamOverrides)
    act(() => hook.result.current.chooseTeam('media', 'rota.assign', 'assistant', 'none'))
    elsewhere(hook, { media: { 'rota.assign': { head: 'team' }, 'people.invite': { head: 'none' } } } as TeamOverrides)
    expect(hook.result.current.pending).toEqual([cell('rota.assign', 'assistant', 'none')])
  })

  it('follows the church again where it is told to', () => {
    const hook = draftOver({ media: { 'rota.assign': { head: 'none', assistant: 'none' } } } as TeamOverrides)
    act(() => hook.result.current.chooseTeam('media', 'rota.assign', 'head', null))
    expect(hook.result.current.pending).toEqual([cell('rota.assign', 'head', null)])
  })

  it('copies one team’s rules over another’s, taking off what only the other had', () => {
    const hook = draftOver({ worship: { 'rota.assign': { head: 'none' } }, media: { 'rota.assign': { assistant: 'none' }, 'people.invite': { head: 'none' } } } as TeamOverrides)
    act(() => hook.result.current.copyTeam('worship', 'media'))
    expect(hook.result.current.pending).toHaveLength(3)
    expect(hook.result.current.pending).toEqual(
      expect.arrayContaining([cell('rota.assign', 'head', 'none'), cell('rota.assign', 'assistant', null), cell('people.invite', 'head', null)]),
    )
  })

  it('puts every team back to the church’s', () => {
    const hook = draftOver({ media: { 'rota.assign': { head: 'none' } } } as TeamOverrides)
    act(() => hook.result.current.restoreDefaults())
    expect(hook.result.current.pending).toEqual([cell('rota.assign', 'head', null)])
  })
})
