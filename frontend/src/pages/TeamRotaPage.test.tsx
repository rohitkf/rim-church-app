import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter } from 'react-router-dom'
import { chooseOption } from '../test/select'
import { TeamRotaPage } from './TeamRotaPage'

/*
 * Whom a Head may put on a role, and until when: both as the database has
 * it, so the page neither refuses ordinary work nor offers what is refused.
 */

const SUNDAY = '2026-09-06'
const state = vi.hoisted(() => ({
  /** What Joel already holds, on the Audio team, at the same service. */
  held: 'Team Coordinator',
  ended: false,
  /** Still inside the grace time after the end. */
  inGrace: false,
  sent: [] as { name: string; args: Record<string, unknown> }[],
}))

const joel = { id: 'u2', first_name: 'Joel', last_name: 'Skaria', email: 'joel@x.test', phone: null, avatar_url: null }
const rows = (table: string): unknown[] => {
  if (table === 'rota_assignments')
    return [
      { id: 'a1', service_id: 's1', department_id: 'd2', user_id: 'u2', role_label: state.held, role_id: null, profile: joel, department: { id: 'd2', name: 'Audio', color: null } },
    ]
  if (table === 'availability')
    return [{ id: 'v1', service_id: 's1', department_id: 'd1', user_id: 'u2', status: 'available', note: null, attended: null, updated_at: `${SUNDAY}T00:00:00Z` }]
  if (table === 'department_members')
    return [{ id: 'm1', department_id: 'd1', user_id: 'u2', member_type: 'core', created_at: `${SUNDAY}T00:00:00Z`, profiles: joel }]
  if (table === 'department_roles')
    return [{ id: 'r1', department_id: 'd1', name: 'Camera', sort_order: 0, group_id: null, created_at: `${SUNDAY}T00:00:00Z` }]
  return []
}

vi.mock('../auth/AuthContext', () => ({
  useAuth: () => ({ session: { user: { id: 'me' } }, isAdmin: false, seesAllTeams: false, isDepartmentHead: (id: string) => id === 'd1' }),
}))
vi.mock('../lib/usePermissions', () => ({
  usePermissions: () => ({ can: (_cap: string, where?: { departmentId?: string | null }) => where?.departmentId === 'd1' }),
}))
vi.mock('../lib/useMyTeams', () => ({ useMyTeams: () => ({ teamIds: ['d1'], onATeam: true, settled: true }) }))
vi.mock('../lib/useTeamStyle', () => ({ useTeamStyle: () => ({ teamStyle: 'dot' }) }))
vi.mock('../lib/monthGrid', async (original) => ({ ...(await original<typeof import('../lib/monthGrid')>()), todayIso: () => SUNDAY , serviceDayIso: () => SUNDAY}))
vi.mock('../components/CallTimesPanel', () => ({ CallTimesPanel: () => null }))
vi.mock('../lib/appSettings', async () => {
  const { DISPLAY_DEFAULTS } = await import('../lib/display')
  return { useDisplay: () => DISPLAY_DEFAULTS, useAppSettings: () => ({ rota_window_days: 7, edit_grace_minutes: 60 }) }
})
vi.mock('../lib/useFinishedServices', () => ({
  useFinishedServices: () => ({
    isFinished: () => state.ended,
    afterServiceOpenUntil: (_id: string, minutes: number) => (state.ended && state.inGrace && minutes === 60 ? 1 : null),
    startsAt: () => null,
  }),
}))
vi.mock('../lib/queries', async (original) => ({
  ...(await original<typeof import('../lib/queries')>()),
  fetchServices: () => Promise.resolve([{ id: 's1', date: SUNDAY, service_type: 'English Service' }]),
  fetchDepartments: () => Promise.resolve([{ id: 'd1', name: 'Media', color: null }]),
  fetchOwnMemberships: () => Promise.resolve([{ department_id: 'd1', member_type: 'core' }]),
}))
vi.mock('../lib/supabaseClient', () => ({
  supabase: {
    // Any chain of filters ends in the table's rows.
    from: (table: string) => {
      const chain: unknown = new Proxy(() => chain, {
        get: (_t, key) => (key === 'then' ? (ok: (v: unknown) => unknown) => Promise.resolve({ data: rows(table), error: null }).then(ok) : () => chain),
      })
      return chain
    },
    rpc: (name: string, args: Record<string, unknown>) => {
      state.sent.push({ name, args })
      return Promise.resolve({ data: null, error: null })
    },
  },
}))

function show() {
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <MemoryRouter initialEntries={['/rota?service=s1']}>
        <TeamRotaPage />
      </MemoryRouter>
    </QueryClientProvider>,
  )
  return userEvent.setup()
}

beforeEach(() => {
  state.held = 'Team Coordinator'
  state.ended = false
  state.inGrace = false
  state.sent = []
})

async function pick() {
  const user = show()
  await user.click(await screen.findByRole('button', { name: 'Assign role' }))
  await chooseOption(user, await screen.findByRole('combobox', { name: 'Role' }), 'Camera')
  await chooseOption(user, screen.getByRole('combobox', { name: 'Person' }), 'Joel Skaria')
  return user
}

describe('putting somebody on a role', () => {
  it('takes another team’s Coordinator: coordinating sits beside a role', async () => {
    const user = await pick()
    expect(screen.queryByText(/They need to be released/)).toBeNull()
    await user.click(screen.getByRole('button', { name: 'Assign' }))
    await waitFor(() => expect(state.sent.find((s) => s.name === 'assign_to_rota')?.args).toMatchObject({ person: 'u2', role_label: 'Camera' }))
  })

  it('still asks for a release from an ordinary role on another team', async () => {
    state.held = 'Mixer'
    await pick()
    expect(screen.getByText(/They need to be released/)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Assign' })).toBeDisabled()
  })
})

describe('once the service has ended', () => {
  it('can still be corrected for the grace time', async () => {
    state.ended = true
    state.inGrace = true
    show()
    expect(await screen.findByRole('button', { name: 'Assign role' })).toBeInTheDocument()
  })

  it('offers nothing to change when the grace time is over', async () => {
    state.ended = true
    show()
    expect(await screen.findByRole('button', { name: /Media/ })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Assign role' })).toBeNull()
  })
})
