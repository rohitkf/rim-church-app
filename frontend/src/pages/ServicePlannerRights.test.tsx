import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { ServicePlannerPage } from './ServicePlannerPage'

/*
 * The service itself (its name, its day, its link) goes by the right to
 * manage services; the running order under it by the right to plan one.
 * And a session added at the end starts when the last one is really over.
 */

const db = vi.hoisted(() => ({
  rows: {} as Record<string, unknown[]>,
  inserts: [] as { table: string; row: Record<string, unknown> }[],
  updates: [] as { table: string; patch: Record<string, unknown> }[],
  // Whether the row rules let a change to the service through.
  refuse: false,
  rights: [] as string[],
}))

vi.mock('../lib/supabaseClient', () => {
  const chain = (table: string): unknown => {
    let empty = false
    const rows = () => (empty ? [] : (db.rows[table] ?? []))
    const proxy: unknown = new Proxy(
      {},
      {
        get: (_t, key) => {
          if (key === 'then') return (ok: (v: unknown) => unknown, bad: (e: unknown) => unknown) => Promise.resolve({ data: rows(), error: null }).then(ok, bad)
          if (key === 'single' || key === 'maybeSingle') return () => Promise.resolve({ data: rows()[0] ?? null, error: null })
          if (key === 'insert') return (row: Record<string, unknown>) => (db.inserts.push({ table, row }), proxy)
          if (key === 'update')
            return (patch: Record<string, unknown>) => {
              db.updates.push({ table, patch })
              empty = db.refuse
              return proxy
            }
          return () => proxy
        },
      },
    )
    return proxy
  }
  return {
    supabase: {
      from: (table: string) => chain(table),
      rpc: () => Promise.resolve({ data: null, error: null }),
      channel: () => ({ on: () => ({ subscribe: () => ({}) }), subscribe: () => ({}) }),
      removeChannel: () => undefined,
    },
  }
})
vi.mock('../lib/usePageAccess', () => ({ usePageAccess: () => ({ settled: true, canOpen: () => false, standing: 'church' }) }))
vi.mock('../auth/AuthContext', () => ({
  useAuth: () => ({ session: { user: { id: 'me' } }, isAdmin: false, isSuperAdmin: false, isDepartmentHead: () => false }),
}))
vi.mock('../lib/usePermissions', () => ({ usePermissions: () => ({ can: (cap: string) => db.rights.includes(cap) }) }))
vi.mock('../lib/appSettings', async (original) => {
  const real = await original<typeof import('../lib/appSettings')>()
  return { ...real, useAppSettings: () => real.DEFAULT_SETTINGS }
})

const session = (id: string, start: string, order: number, more: Record<string, unknown> = {}) => ({
  id, service_id: 'svc', order_index: order, start_time: start, duration_minutes: 30, session_name: id, department_id: null, role_label: null, updated_at: '', assignees: [], ...more,
})

function show() {
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <MemoryRouter initialEntries={['/services/svc']}>
        <Routes>
          <Route path="/services/:serviceId" element={<ServicePlannerPage />} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  )
  return userEvent.setup()
}

beforeEach(() => {
  db.inserts = []
  db.updates = []
  db.refuse = false
  db.rows = {
    services: [{ id: 'svc', date: '2099-09-06', service_type: 'English', created_at: '', ended_at: null, end_held_at: null, series_id: null }],
    service_sessions: [session('Worship', '2099-09-06T10:00:00.000Z', 1), session('Sermon', '2099-09-06T10:30:00.000Z', 2)],
  }
})

describe('who may change the service itself', () => {
  it('is whoever manages services, the running order theirs or not', async () => {
    db.rights = ['svc.manage']
    const user = show()
    const name = await screen.findByRole('textbox', { name: 'Service name' })
    expect(screen.queryByRole('button', { name: '+ Add Session' })).toBeNull()
    db.refuse = true
    await user.clear(name)
    await user.type(name, 'Malayalam')
    await user.tab()
    expect(await screen.findByText(/That was not saved/)).toBeInTheDocument()
    expect(db.updates).toEqual([{ table: 'services', patch: { service_type: 'Malayalam' } }])
  })

  it('is not somebody who only plans the running order', async () => {
    db.rights = ['svc.sessions']
    show()
    expect(await screen.findByRole('button', { name: '+ Add Session' })).toBeInTheDocument()
    expect(screen.queryByRole('textbox', { name: 'Service name' })).toBeNull()
  })
})

describe('a session added at the end', () => {
  it.each([
    ['after the time the last one was given', { added_minutes: 10 }, '2099-09-06T11:10:00.000Z'],
    ['at once when the last one was skipped', { skipped_at: '2099-09-06T10:20:00.000Z' }, '2099-09-06T10:30:00.000Z'],
  ])('starts %s', async (_what, more, start) => {
    db.rights = ['svc.sessions']
    db.rows.service_sessions[1] = session('Sermon', '2099-09-06T10:30:00.000Z', 2, more)
    const user = show()
    await user.click(await screen.findByRole('button', { name: '+ Add Session' }))
    await waitFor(() => expect(db.inserts).toHaveLength(1))
    expect(db.inserts[0].row.start_time).toBe(start)
  })
})
