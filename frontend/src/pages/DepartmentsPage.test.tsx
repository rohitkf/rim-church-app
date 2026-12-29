import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { DepartmentsPage } from './DepartmentsPage'

/*
 * The Teams page, as Overwatch has it (0187): every team on the list, and
 * none of the doors that are somebody else's — no asking to join, since it
 * already reads them all, and no answering other people's asks, which are
 * an Admin's or that team's head's.
 */

const state = vi.hoisted(() => ({
  isAdmin: false,
  isOverwatch: false,
  led: [] as string[],
  own: [] as string[],
  /** The grid's team.request_join for this person (0190). */
  mayAsk: true,
  answers: false,
  /** team.edit and team.create. */
  manages: false,
  /** Whether Audio is a church team in this test (0421). */
  churchTeam: false,
  /** Media is under this group (0456). */
  group: null as string | null,
}))
const group = vi.hoisted(() => ({ save: vi.fn(async () => {}), remove: vi.fn(async () => {}) }))
vi.mock('../lib/teamGroups', async (original) => ({
  ...(await original<typeof import('../lib/teamGroups')>()),
  fetchTeamGroups: async () => (state.group ? [{ id: 'g', name: state.group }] : []),
  saveTeamGroup: group.save,
  deleteTeamGroup: group.remove,
}))

vi.mock('../auth/AuthContext', () => ({
  useAuth: () => ({
    session: { user: { id: 'me' } },
    isAdmin: state.isAdmin,
    isOverwatch: state.isOverwatch,
    seesAllTeams: state.isAdmin || state.isOverwatch,
    ledDepartmentIds: state.led,
  }),
}))
vi.mock('../lib/usePermissions', () => ({
  // Asking to join is a switch here; answering an ask (team.join) is, as
  // out of the box, the head's of that team.
  usePermissions: () => ({
    can: (cap: string, where?: { departmentId?: string }) =>
      cap === 'team.request_join' ? state.mayAsk : cap === 'team.join' ? state.answers || (!!where?.departmentId && state.led.includes(where.departmentId)) : cap === 'team.edit' || cap === 'team.create' ? state.manages : false,
  }),
}))
vi.mock('../lib/useTeamStyle', () => ({ useTeamStyle: () => ({ teamStyle: 'dot' }) }))

const dept = (id: string, name: string) => ({
  id,
  name,
  handbook_url: null,
  color: null,
  is_service_flow: false,
  is_worship: false,
  created_at: '2026-01-01T00:00:00Z',
  updated_at: '2026-01-01T00:00:00Z',
})

vi.mock('../lib/queries', () => ({
  fetchDepartments: () => Promise.resolve([{ ...dept('media', 'Media'), group_id: state.group ? 'g' : null }, { ...dept('audio', 'Audio'), kind: state.churchTeam ? 'church' : 'service' }]),
  fetchOwnMemberships: () =>
    Promise.resolve((state.own).map((department_id: string) => ({ department_id, member_type: 'core' }))),
  fetchTeamRosterKinds: (ids: string[]) =>
    Promise.resolve(
      [
        { department_id: 'media', member_type: 'core' },
        { department_id: 'media', member_type: 'core' },
        { department_id: 'media', member_type: 'guest' },
        { department_id: 'audio', member_type: 'core' },
      ].filter((r) => ids.includes(r.department_id)),
    ),
  fetchJoinRequests: () =>
    Promise.resolve([
      {
        id: 'req-1',
        user_id: 'someone',
        department_id: 'media',
        status: 'pending',
        note: null,
        created_at: '2026-01-01T00:00:00Z',
        responded_at: null,
        granted_type: null,
        requester: { id: 'someone', first_name: 'Asha', last_name: 'Mathew', avatar_url: null },
        department: { id: 'media', name: 'Media', color: null },
      },
    ]),
}))

function show() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(
    <QueryClientProvider client={client}>
      <MemoryRouter>
        <DepartmentsPage />
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

beforeEach(() => {
  state.isAdmin = false
  state.isOverwatch = false
  state.led = []
  state.own = []
  state.mayAsk = true
  state.answers = false
  state.churchTeam = false
  state.group = null
})

describe('the Teams page', () => {
  it('lists every team for Overwatch, with no asking to join and no asks to answer', async () => {
    state.isOverwatch = true
    show()
    expect(await screen.findByRole('heading', { name: 'Media' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Audio' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Request to join' })).not.toBeInTheDocument()
    expect(screen.queryByText('Asha Mathew')).not.toBeInTheDocument()
  })

  it('puts a team under its group, the rest under Other teams, and finds it by the group’s name', async () => {
    state.isOverwatch = true
    state.group = 'Broadcast'
    show()
    const under = within(await screen.findByRole('region', { name: 'Broadcast' }))
    expect(under.getByRole('heading', { level: 3, name: 'Media' })).toBeInTheDocument()
    expect(under.queryByRole('heading', { name: 'Audio' })).not.toBeInTheDocument()
    expect(within(screen.getByRole('region', { name: 'Other teams' })).getByRole('heading', { name: 'Audio' })).toBeInTheDocument()
    await userEvent.type(screen.getByRole('searchbox', { name: 'Find a team' }), 'broad')
    expect(await screen.findByText('In Broadcast')).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: 'Audio' })).not.toBeInTheDocument()
  })

  it('makes a group of the ticked teams, says a name is needed, and changes and deletes one', async () => {
    Object.assign(state, { isAdmin: true, manages: true })
    show()
    await userEvent.click(await screen.findByRole('button', { name: /^Team setup/ }))
    await userEvent.click(screen.getByRole('button', { name: /New group/ }))
    await userEvent.click(screen.getByRole('button', { name: 'Make the group' }))
    expect(screen.getByRole('alert')).toHaveTextContent('Give the group a name.')
    expect(group.save).not.toHaveBeenCalled()
    await userEvent.type(screen.getByRole('textbox', { name: /Group name/ }), ' Media ')
    await userEvent.click(screen.getByRole('checkbox', { name: 'Audio' }))
    await userEvent.click(screen.getByRole('button', { name: 'Make the group' }))
    expect(group.save).toHaveBeenCalledWith(null, 'Media', ['audio'])
  })

  it('starts a change from what is under the group, and deletes only after asking', async () => {
    Object.assign(state, { isAdmin: true, manages: true, group: 'Broadcast' })
    show()
    await userEvent.click(await screen.findByRole('button', { name: /^Team setup/ }))
    await userEvent.click(await screen.findByRole('button', { name: 'Change Broadcast' }))
    expect(screen.getByRole('checkbox', { name: 'Media' })).toBeChecked()
    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }))
    await userEvent.click(screen.getByRole('button', { name: 'Delete Broadcast' }))
    expect(group.remove).not.toHaveBeenCalled()
    await userEvent.click(screen.getByRole('button', { name: 'Delete the group' }))
    expect(group.remove).toHaveBeenCalledWith('g')
  })

  it('keeps church teams on a tab of their own, and has no tabs while there is one kind', async () => {
    state.isOverwatch = true
    state.churchTeam = true
    show()
    expect(await screen.findByRole('heading', { name: 'Media' })).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: 'Audio' })).not.toBeInTheDocument()
    await userEvent.click(screen.getByText('Church teams · 1'))
    expect(screen.getByRole('heading', { name: 'Audio' })).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: 'Media' })).not.toBeInTheDocument()
  })

  it('offers a Church Member the teams to ask to join, wherever the church opens the page to them', async () => {
    show()
    expect((await screen.findAllByRole('button', { name: 'Request to join' })).length).toBeGreaterThan(0)
  })

  it('offers nobody the teams to ask to join when the church’s grid says no', async () => {
    state.mayAsk = false
    show()
    // The page has loaded its teams: nobody on any of them yet.
    expect(await screen.findByText(/not on a team yet/)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Request to join' })).not.toBeInTheDocument()
  })

  it('puts an ask in front of the head of its team', async () => {
    state.led = ['media']
    state.own = ['media']
    show()
    expect(await screen.findByText('Asha Mathew')).toBeInTheDocument()
  })

  it('puts an ask in front of anybody the grid lets answer it, a head or not', async () => {
    state.own = ['media']
    state.answers = true
    show()
    expect(await screen.findByText('Asha Mathew')).toBeInTheDocument()
  })

  it('keeps an ask from somebody on the team who may not answer it', async () => {
    state.own = ['media']
    show()
    await screen.findByRole('heading', { level: 1 })
    expect(screen.queryByText('Asha Mathew')).toBeNull()
  })

  it('counts each team’s core members, guests and everybody', async () => {
    state.isOverwatch = true
    show()
    expect(await screen.findByLabelText('2 core, 1 guest, 3 in all')).toBeInTheDocument()
    expect(screen.getByLabelText('1 core, 0 guests, 1 in all')).toBeInTheDocument()
  })

  it('is a row on a phone: one line of who is on it, and its changes behind the dots', async () => {
    state.isOverwatch = true
    state.manages = true
    show()
    const row = (await screen.findByRole('heading', { name: 'Media' })).closest('li')!
    expect(await within(row).findByText('2 core, 1 guest')).toHaveClass('sm:hidden')
    const dots = within(row).getByRole('button', { name: 'Change Media' })
    const actions = document.getElementById(dots.getAttribute('aria-controls')!)!
    // Hidden on a phone until asked for, and always there from `sm` up.
    expect(actions).toHaveClass('hidden', 'sm:flex')
    await userEvent.click(dots)
    expect(dots).toHaveAttribute('aria-expanded', 'true')
    expect(actions).not.toHaveClass('hidden')
    state.manages = false
  })

  it('keeps Team setup shut until it is asked for', async () => {
    state.isOverwatch = true
    state.manages = true
    show()
    const setup = await screen.findByRole('button', { name: /^Team setup/ })
    expect(setup).toHaveAttribute('aria-expanded', 'false')
    expect(screen.queryByRole('textbox', { name: /New team/ })).toBeNull()
    await userEvent.click(setup)
    expect(screen.getByRole('textbox', { name: /New team/ })).toBeInTheDocument()
    state.manages = false
  })
})
