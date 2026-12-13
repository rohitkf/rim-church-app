import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { ServicePlannerPage } from './ServicePlannerPage'

/*
 * The service's rota, read from the planner (13 December 2026): the
 * Owner's alone for now, one team at a time, Worship first. It only reads.
 */

const db = vi.hoisted(() => ({
  rows: {} as Record<string, Record<string, unknown>[]>,
  updates: [] as { table: string; id: unknown; patch: Record<string, unknown> }[],
  rights: [] as string[],
  owner: false,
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
      rpc: () => Promise.resolve({ data: null, error: null }),
      channel: () => ({ on: () => ({ subscribe: () => ({}) }), subscribe: () => ({}) }),
      removeChannel: () => undefined,
    },
  }
})

vi.mock('../lib/usePageAccess', () => ({ usePageAccess: () => ({ settled: true, canOpen: () => false, standing: 'church' }) }))

vi.mock('../auth/AuthContext', () => ({
  useAuth: () => ({ session: { user: { id: 'me' } }, isAdmin: db.owner, isSuperAdmin: db.owner, isDepartmentHead: () => false }),
}))

vi.mock('../lib/usePermissions', () => ({
  usePermissions: () => ({ can: (cap: string) => db.rights.includes(cap) }),
}))

vi.mock('../lib/appSettings', async (original) => {
  const real = await original<typeof import('../lib/appSettings')>()
  return { ...real, useAppSettings: () => real.DEFAULT_SETTINGS }
})

const WORSHIP = { id: 'w', name: 'Worship', color: null }
const MEDIA = { id: 'm', name: 'Media', color: null }
const rota = (id: string, team: typeof WORSHIP, role_id: string, role_label: string, first: string, last: string) => ({
  id,
  service_id: 'svc',
  department_id: team.id,
  user_id: `u-${id}`,
  role_label,
  role_id,
  assignment_tags: [],
  profile: { id: `u-${id}`, first_name: first, last_name: last },
  department: team,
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
  db.owner = false
  db.rights = ['svc.sessions', 'svc.manage']
  db.rows = {
    services: [{ id: 'svc', date: '2099-01-04', service_type: 'English', created_at: '', ended_at: null, end_held_at: null, series_id: null }],
    service_sessions: [],
    rota_assignments: [
      rota('a', MEDIA, 'cam', 'Camera 1', 'Ben', 'Thomas'),
      rota('b', WORSHIP, 'bv1', 'Backing Vocal 1', 'Anu', 'George'),
      rota('c', WORSHIP, 'wl1', 'Worship Leader 1', 'Joel', 'Mathew'),
    ],
    guest_rota_assignments: [
      { id: 'g', service_id: 'svc', department_id: 'w', guest_id: 'x', role_label: 'Violin', role_id: null, not_sessions: null, guest: { name: 'Grace Mensah' }, department: WORSHIP },
    ],
    department_roles: [
      { id: 'wl1', department_id: 'w', name: 'Worship Leader 1', sort_order: 0, group_id: null },
      { id: 'bv1', department_id: 'w', name: 'Backing Vocal 1', sort_order: 1, group_id: 'g-bv' },
      { id: 'cam', department_id: 'm', name: 'Camera 1', sort_order: 0, group_id: null },
    ],
    department_role_groups: [{ id: 'g-bv', department_id: 'w', name: 'Backing Vocals', sort_order: 0 }],
  }
})

describe('the service’s rota, from the planner', () => {
  it('is the Owner’s: an Admin who plans the service has no button for it', async () => {
    show()
    expect(await screen.findByRole('heading', { name: 'English' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Who is on the rota' })).not.toBeInTheDocument()
  })

  it('opens on Worship, with the leaders, each group by name and a guest said to be one', async () => {
    db.owner = true
    const user = show()
    await user.click(await screen.findByRole('button', { name: 'Who is on the rota' }))
    const sheet = within(await screen.findByRole('dialog', { name: 'The rota for English' }))
    expect(await sheet.findByText('Joel Mathew')).toBeInTheDocument()
    expect(sheet.getByRole('heading', { name: 'Backing Vocals' })).toBeInTheDocument()
    expect(sheet.getByText('Anu George')).toBeInTheDocument()
    expect(sheet.getByText('Grace Mensah')).toBeInTheDocument()
    expect(sheet.getByText('Guest')).toBeInTheDocument()
    expect(sheet.queryByText('Ben Thomas')).not.toBeInTheDocument()

    await user.click(sheet.getByRole('radio', { name: /Media/ }))
    expect(sheet.getByText('Ben Thomas')).toBeInTheDocument()
    expect(sheet.queryByText('Joel Mathew')).not.toBeInTheDocument()
  })

  it('says so when nobody is on the rota yet', async () => {
    db.owner = true
    db.rows.rota_assignments = []
    db.rows.guest_rota_assignments = []
    const user = show()
    await user.click(await screen.findByRole('button', { name: 'Who is on the rota' }))
    const sheet = within(await screen.findByRole('dialog', { name: 'The rota for English' }))
    expect(await sheet.findByText('Nobody is on the rota for this service yet.')).toBeInTheDocument()
  })
})
