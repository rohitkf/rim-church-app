import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { ServicePlannerPage } from './ServicePlannerPage'
import type { ServiceSheet } from '../lib/serviceSheet'

/*
 * Copies made from the running order.
 *
 * Save as template, from the service's own menu: the running order becomes
 * a new template in one call, with what the service's template said to do
 * in each session, so those words are not lost.
 *
 * Duplicate, from a session's menu: a copy straight under it.
 */

const SUNDAY = '2099-01-04'
const db = vi.hoisted(() => ({
  rows: {} as Record<string, Record<string, unknown>[]>,
  updates: [] as { table: string; id: unknown; patch: Record<string, unknown> }[],
  rights: [] as string[],
  sheet: null as unknown,
  calls: [] as { fn: string; args: unknown }[],
  inserts: [] as { table: string; row: Record<string, unknown> }[],
}))

vi.mock('../lib/supabaseClient', () => {
  const chain = (table: string): unknown => {
    let after: (() => { data: unknown; error: unknown }) | null = null
    let patch: Record<string, unknown> | null = null
    const result = () => Promise.resolve(after ? after() : { data: db.rows[table] ?? [], error: null })
    const proxy: unknown = new Proxy(
      {},
      {
        get: (_t, key) => {
          if (key === 'then') return (ok: (v: unknown) => unknown, bad: (e: unknown) => unknown) => result().then(ok, bad)
          if (key === 'single' || key === 'maybeSingle') return () => Promise.resolve({ data: (db.rows[table] ?? [])[0] ?? null, error: null })
          if (key === 'insert')
            return (row: Record<string, unknown>) => {
              db.inserts.push({ table, row })
              return {
                select: () => ({ single: () => Promise.resolve({ data: { id: 'copy' }, error: null }) }),
              }
            }
          if (key === 'update')
            return (next: Record<string, unknown>) => {
              patch = next
              return proxy
            }
          if (key === 'eq')
            return (_column: string, value: unknown) => {
              if (patch) {
                const change = patch
                after = () => {
                  db.updates.push({ table, id: value, patch: change })
                  // As the database does: the row changes, and so does when it last did.
                  db.rows[table] = (db.rows[table] ?? []).map((r) => (r.id === value ? { ...r, ...change, updated_at: `t${db.updates.length}` } : r))
                  return { data: null, error: null }
                }
              }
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
      rpc: (fn: string, args: unknown) => {
        db.calls.push({ fn, args })
        if (fn === 'service_template_descriptions_for') return Promise.resolve({ data: { s1: 'Three songs, then pray.' }, error: null })
        if (fn === 'save_service_template_described') return Promise.resolve({ data: { id: 't-new', updated: 0, kept: 0, untouched: 0, told: 0 }, error: null })
        return Promise.resolve({ data: null, error: null })
      },
      channel: () => ({ on: () => ({ subscribe: () => ({}) }), subscribe: () => ({}) }),
      removeChannel: () => undefined,
    },
  }
})

vi.mock('../lib/usePageAccess', () => ({ usePageAccess: () => ({ settled: true, canOpen: () => false, standing: 'church' }) }))

vi.mock('../auth/AuthContext', () => ({
  useAuth: () => ({ session: { user: { id: 'me' } }, isAdmin: false, isSuperAdmin: false, isDepartmentHead: () => false }),
}))

vi.mock('../lib/usePermissions', () => ({
  usePermissions: () => ({ can: (cap: string) => db.rights.includes(cap) }),
}))

vi.mock('../lib/appSettings', async (original) => {
  const real = await original<typeof import('../lib/appSettings')>()
  return { ...real, useAppSettings: () => real.DEFAULT_SETTINGS }
})

// The dialog draws a file; what matters here is the sheet it is handed.
vi.mock('../components/ExportServiceDialog', () => ({
  ExportServiceDialog: ({ sheet }: { sheet: ServiceSheet }) => {
    db.sheet = sheet
    return <div role="dialog" aria-label="Export" />
  },
}))

const at = (hhmm: string, day = SUNDAY) => new Date(`${day}T${hhmm}:00`).toISOString()
const session = (id: string, name: string, start: string, order: number, note: string | null = null, day = SUNDAY) => ({
  id,
  service_id: 'svc',
  order_index: order,
  start_time: at(start, day),
  duration_minutes: 30,
  session_name: name,
  department_id: null,
  role_label: null,
  note,
  updated_at: '',
  assignees: [],
})

function show() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(
    <QueryClientProvider client={client}>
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
  db.updates = []
  db.calls = []
  db.inserts = []
  db.sheet = null
  db.rights = ['svc.sessions', 'svc.manage', 'svc.templates']
  db.rows = {
    services: [{ id: 'svc', date: SUNDAY, service_type: 'English', created_at: '', ended_at: null, end_held_at: null, series_id: null, template_id: 't-old' }],
    service_sessions: [session('s2', 'Sermon', '10:30', 1), session('s1', 'Worship', '10:00', 0)],
  }
})

const pageMenu = async (user: ReturnType<typeof userEvent.setup>) => {
  await user.click(await screen.findByRole('button', { name: 'Actions for this service' }))
  return within(screen.getByRole('menu'))
}

describe('save as template', () => {
  it('names it as the service is, and saves the running order with what to do in each session', async () => {
    const user = show()
    await screen.findByDisplayValue('Sermon')
    await waitFor(() => expect(db.calls.some((c) => c.fn === 'service_template_descriptions_for')).toBe(true))
    await user.click((await pageMenu(user)).getByRole('menuitem', { name: /Save as template/ }))
    const name = screen.getByLabelText('Template name')
    expect(name).toHaveValue('English')
    await user.clear(name)
    await user.type(name, 'English Sunday')
    await user.click(screen.getByRole('button', { name: 'Save' }))
    await screen.findByText(/Saved "English Sunday"/)
    const saved = db.calls.find((c) => c.fn === 'save_service_template_described')
    expect(saved?.args).toEqual({
      p_id: null,
      p_name: 'English Sunday',
      p_start: '10:00',
      p_sessions: [
        { session_name: 'Worship', duration_minutes: 30, description: 'Three songs, then pray.' },
        { session_name: 'Sermon', duration_minutes: 30, description: '' },
      ],
      p_upcoming: 'none',
    })
    // Nothing is written a table at a time any more.
    expect(db.updates).toEqual([])
  })

  it('is not offered to whoever may not build templates', async () => {
    db.rights = ['svc.sessions', 'svc.manage']
    const user = show()
    await screen.findByDisplayValue('Sermon')
    expect((await pageMenu(user)).queryByRole('menuitem', { name: /Save as template/ })).toBeNull()
  })
})

describe('duplicate', () => {
  it('puts a copy straight under the session: its name, length, team, role and note, and nobody on it', async () => {
    db.rows.service_sessions = [
      { ...session('s1', 'Worship', '10:00', 0), duration_minutes: 25, department_id: 'band', role_label: 'Worship Leader', note: 'Key of G.' },
      session('s2', 'Sermon', '10:25', 1),
    ]
    const user = show()
    await screen.findByDisplayValue('Sermon')
    await user.click(screen.getByRole('button', { name: 'Actions for Worship' }))
    await user.click(within(screen.getByRole('menu')).getByRole('menuitem', { name: /Duplicate/ }))
    await waitFor(() => expect(db.calls.some((c) => c.fn === 'reorder_service_sessions')).toBe(true))
    expect(db.inserts).toEqual([
      {
        table: 'service_sessions',
        row: {
          service_id: 'svc',
          order_index: 2,
          start_time: at('10:55'),
          duration_minutes: 25,
          session_name: 'Worship',
          department_id: 'band',
          role_label: 'Worship Leader',
          note: 'Key of G.',
        },
      },
    ])
    // Moved from the end to straight under the one it copies.
    expect(db.calls.find((c) => c.fn === 'reorder_service_sessions')?.args).toEqual({ svc: 'svc', ids: ['s1', 'copy', 's2'] })
  })

  it('is not there for somebody who does not plan the running order', async () => {
    db.rights = []
    show()
    await screen.findAllByText('Sermon')
    expect(screen.queryByRole('menuitem', { name: /Duplicate/ })).toBeNull()
    expect(screen.queryByRole('button', { name: 'Actions for Worship' })).toBeNull()
  })
})
