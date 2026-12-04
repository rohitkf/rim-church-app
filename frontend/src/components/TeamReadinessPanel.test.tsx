import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { TeamReadinessPanel } from './TeamReadinessPanel'
import type { ReadinessRow } from '../lib/teamReadiness'

let me = 'joel'
let admin = false
let heads: string[] = []
vi.mock('../auth/AuthContext', () => ({
  useAuth: () => ({
    session: { user: { id: me } },
    isAdmin: admin,
    isDepartmentHead: (d: string) => heads.includes(d),
  }),
}))
vi.mock('../lib/useTeamStyle', () => ({ useTeamStyle: () => ({ teamStyle: 'dot' }) }))

const rpc = vi.fn(() => Promise.resolve({ error: null }))
vi.mock('../lib/supabaseClient', () => ({ supabase: { rpc: (...a: unknown[]) => rpc(...(a as [])) } }))

const rota = [
  { service_id: 's1', department_id: 'media', user_id: 'santhi', role_label: 'Team Coordinator' },
  { service_id: 's1', department_id: 'media', user_id: 'joel', role_label: 'Camera Operator 1' },
  { service_id: 's1', department_id: 'audio', user_id: 'rose', role_label: 'Sound' },
]
const departments = [
  { id: 'media', name: 'Media', color: '#a855f7' },
  { id: 'audio', name: 'Audio', color: '#ef4444' },
]
const green = (department_id: string): ReadinessRow => ({
  service_id: 's1',
  department_id,
  ready: true,
  marked_at: '2026-09-27T08:42:00Z',
  marker: { first_name: 'Santhi', last_name: 'Chennamsetti' },
})

function show(
  rows: ReadinessRow[] = [],
  finished = false,
  windowFor?: (departmentId: string) => { open: boolean; clock: string },
) {
  const client = new QueryClient()
  render(
    <QueryClientProvider client={client}>
      <TeamReadinessPanel
        serviceId="s1"
        finished={finished}
        assignments={rota}
        departments={departments}
        rows={rows}
        windowFor={windowFor}
      />
    </QueryClientProvider>,
  )
  return userEvent.setup()
}

beforeEach(() => {
  me = 'joel'
  admin = false
  heads = []
  rpc.mockClear()
})

describe('the ready-for-service panel on the Checklists page', () => {
  it('shows every serving team red until somebody marks it', () => {
    show()
    expect(screen.getAllByRole('img', { name: 'Not ready' })).toHaveLength(2)
    expect(screen.getByText('0/2 teams ready')).toBeInTheDocument()
    expect(screen.queryByText('Ready for service')).toBeNull()
  })

  it('offers no switch to somebody who only has a role on the team', () => {
    show()
    expect(screen.queryByRole('switch')).toBeNull()
  })

  it('offers the Team Coordinator their own team’s switch, and only that one', async () => {
    me = 'santhi'
    const user = show()
    const switches = screen.getAllByRole('switch')
    expect(switches).toHaveLength(1)
    expect(switches[0]).toHaveAccessibleName('Media ready for service')
    await user.click(switches[0])
    await waitFor(() =>
      expect(rpc).toHaveBeenCalledWith('set_team_ready', { service: 's1', department: 'media', is_ready: true }),
    )
  })

  it('offers a Head their team, and an Admin every team', () => {
    heads = ['audio']
    show()
    expect(screen.getAllByRole('switch').map((s) => s.getAttribute('aria-label'))).toEqual(['Audio ready for service'])
  })

  it('says who marked a team ready', () => {
    show([green('media')])
    expect(screen.getByText(/Ready · marked by Santhi Chennamsetti/)).toBeInTheDocument()
  })

  it('turns a green team back to red', async () => {
    admin = true
    const user = show([green('media')])
    await user.click(screen.getByRole('switch', { name: 'Media ready for service' }))
    await waitFor(() =>
      expect(rpc).toHaveBeenCalledWith('set_team_ready', { service: 's1', department: 'media', is_ready: false }),
    )
  })

  it('says READY FOR SERVICE once every team is green', () => {
    show([green('media'), green('audio')])
    expect(screen.getByRole('status')).toHaveTextContent('Ready for service')
    expect(screen.getAllByRole('img', { name: 'Ready' })).toHaveLength(2)
  })

  it('holds a switch until the team’s call time, and says when it opens', () => {
    admin = true
    show([], false, () => ({ open: false, clock: '07:30' }))
    const switches = screen.getAllByRole('switch')
    expect(switches.length).toBeGreaterThan(0)
    for (const s of switches) expect(s).toBeDisabled()
    expect(screen.getAllByText('Opens at 07:30, the team’s call time').length).toBe(switches.length)
  })

  it('lets go of the switch once the call time has come', () => {
    admin = true
    show([], false, () => ({ open: true, clock: '07:30' }))
    for (const s of screen.getAllByRole('switch')) expect(s).toBeEnabled()
  })

  it('stops the switches once the service has finished', () => {
    admin = true
    show([], true)
    expect(screen.queryByRole('switch')).toBeNull()
  })
})

describe('the same panel inside a service on the Dashboard', () => {
  function onDashboard(progress: Map<string, { pct: number | null }>) {
    render(
      <QueryClientProvider client={new QueryClient()}>
        <TeamReadinessPanel
          embedded
          serviceId="s1"
          finished={false}
          assignments={rota}
          departments={departments}
          rows={[green('media')]}
          progress={progress}
          action={<a href="/checklists">Checklists</a>}
        />
      </QueryClientProvider>,
    )
  }

  it('shows how far each team is through its checklist, as a bar and a number', () => {
    onDashboard(new Map([['media', { pct: 61.7 }], ['audio', { pct: 100 }]]))
    const media = screen.getByRole('progressbar', { name: 'Media checklist' })
    expect(media).toHaveAttribute('aria-valuenow', '62')
    expect(media).toHaveAttribute('aria-valuetext', '62% of the checklist done')
    expect(screen.getByText('62%')).toBeInTheDocument()
    expect(screen.getByRole('progressbar', { name: 'Audio checklist' })).toHaveAttribute('aria-valuenow', '100')
    expect(screen.getByText('100%')).toBeInTheDocument()
    // The lights and the count are the Checklists page's own.
    expect(screen.getByText('1/2 teams ready')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Checklists' })).toBeInTheDocument()
  })

  it('says so for a team with no checklist to do, rather than drawing an empty bar', () => {
    onDashboard(new Map([['media', { pct: 40 }], ['audio', { pct: null }]]))
    expect(screen.getByText('No checklist for this service')).toBeInTheDocument()
    expect(screen.queryByRole('progressbar', { name: 'Audio checklist' })).toBeNull()
    // A team the rota put on with no line counted at all is the same.
    expect(screen.getAllByRole('progressbar')).toHaveLength(1)
  })

  it('draws no bars where it is not asked for them', () => {
    show()
    expect(screen.queryByRole('progressbar')).toBeNull()
    expect(screen.queryByText('No checklist for this service')).toBeNull()
  })
})


/*
 * Before the call time (0374): held for whoever runs the team, an Admin
 * included, with the panel counting down to the first; open to the Owner,
 * who is told that it is not open to anybody else yet.
 */
describe('before the call time', () => {
  const opensAt = new Date(Date.now() + 36 * 3_600_000).toISOString()
  const held = () => ({ open: false, clock: '06:30', opensAt, early: false })
  const early = () => ({ open: true, clock: '06:30', opensAt, early: true })
  const panel = (windowFor: () => { open: boolean; clock: string; opensAt: string; early: boolean }, countdown?: boolean) =>
    render(
      <QueryClientProvider client={new QueryClient()}>
        <TeamReadinessPanel serviceId="s1" finished={false} assignments={rota} departments={departments} rows={[]} windowFor={windowFor} countdown={countdown} />
      </QueryClientProvider>,
    )

  it('holds an Admin’s switches too, and says when the first opens', () => {
    admin = true
    panel(held)
    for (const s of screen.getAllByRole('switch')) expect(s).toBeDisabled()
    expect(screen.getByText('A team’s light opens at its call time: the first is 06:30.')).toBeInTheDocument()
    expect(screen.getAllByText('Opens at 06:30, the team’s call time')).toHaveLength(2)
  })

  it('leaves them live for whoever is let through early, and says nobody else is', () => {
    admin = true
    panel(early)
    for (const s of screen.getAllByRole('switch')) expect(s).toBeEnabled()
    expect(screen.getByText('Open to you now, as the Owner. Everybody else waits for a team’s call time: the first is 06:30.')).toBeInTheDocument()
  })

  it('leaves the when to the page, where the page says it', () => {
    admin = true
    panel(held, false)
    expect(screen.queryByText(/A team’s light opens at its call time/)).toBeNull()
    for (const s of screen.getAllByRole('switch')) expect(s).toBeDisabled()
  })

  it('says nothing about waiting once every team’s call time has come', () => {
    admin = true
    panel(() => ({ open: true, clock: '06:30', opensAt: new Date(Date.now() - 60_000).toISOString(), early: false }))
    expect(screen.queryByText(/opens at its call time/)).toBeNull()
  })
})
