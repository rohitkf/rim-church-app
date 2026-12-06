import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { RouterProvider, createMemoryRouter } from 'react-router-dom'
import { ServiceTemplatesPage } from './ServiceTemplatesPage'
import { chooseOption } from '../test/select'

const db = vi.hoisted(() => ({
  rpc: [] as { fn: string; args: Record<string, unknown> }[],
  upcoming: 6,
  result: { id: 't1', updated: 5, kept: 1, untouched: 0 } as { id: string; updated: number; kept: number; untouched: number; told?: number },
  descriptions: [] as { session_key: string; note: string }[],
  // What the template says its sessions follow (0376), and what saving that changed in the services to come.
  follows: [] as { template_id: string; session_key: string; role_id: string | null; group_id: string | null }[],
  followed: { linked: 0, unlinked: 0 },
}))
/** The template's own save, apart from the one that says what its sessions follow. */
const saves = () => db.rpc.filter((r) => r.fn === 'save_service_template_described')
const followSaves = () => db.rpc.filter((r) => r.fn === 'set_service_template_follows')

vi.mock('../lib/usePermissions', () => ({ usePermissions: () => ({ can: () => true }) }))
vi.mock('../lib/usePageAccess', () => ({ usePageAccess: () => ({ settled: true, canOpen: () => true }) }))
vi.mock('../lib/useErrorText', () => ({ useErrorText: () => (_: unknown, fallback: string) => fallback }))
vi.mock('../lib/queries', () => ({
  fetchServiceTemplates: () =>
    Promise.resolve([{ id: 't1', name: 'Malayalam Service', start_time: '11:30:00', created_at: 'x' }]),
  fetchTemplateSessions: () =>
    Promise.resolve([
      { id: 's1', template_id: 't1', order_index: 1, session_name: 'Worship', duration_minutes: 25 },
      { id: 's2', template_id: 't1', order_index: 2, session_name: 'Conclusion | Live Ens', duration_minutes: 2 },
    ]),
  fetchDepartments: () => Promise.resolve([{ id: 'w', name: 'Worship' }]),
  fetchDepartmentRoles: () =>
    Promise.resolve([
      { id: 'r-wl1', department_id: 'w', name: 'Worship Leader 1', sort_order: 18, group_id: 'g-lead' },
      { id: 'r-wl2', department_id: 'w', name: 'Worship Leader 2', sort_order: 19, group_id: 'g-lead' },
    ]),
  fetchRoleGroupsFor: () => Promise.resolve([{ id: 'g-lead', department_id: 'w', name: 'Worship Leaders', sort_order: 1 }]),
}))
vi.mock('../lib/supabaseClient', () => ({
  supabase: {
    from: (table: string) => ({
      select: () => {
        const chain = {
          eq: () =>
            Promise.resolve({
              data:
                table === 'service_series'
                  ? [{ id: 'ser1' }]
                  : table === 'service_template_descriptions'
                    ? db.descriptions
                    : table === 'service_template_follows'
                      ? db.follows
                      : [],
              error: null,
            }),
          in: () => chain,
          gte: () => Promise.resolve({ count: db.upcoming, error: null }),
        }
        return chain
      },
    }),
    rpc: (fn: string, args: Record<string, unknown>) => {
      db.rpc.push({ fn, args })
      return Promise.resolve({ data: fn === 'set_service_template_follows' ? db.followed : db.result, error: null })
    },
  },
}))

function show() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  const router = createMemoryRouter([{ path: '/', element: <ServiceTemplatesPage /> }])
  render(
    <QueryClientProvider client={client}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  )
  return userEvent.setup()
}

beforeEach(() => {
  db.rpc = []
  db.upcoming = 6
  db.result = { id: 't1', updated: 5, kept: 1, untouched: 0 }
  db.descriptions = []
  db.follows = []
  db.followed = { linked: 0, unlinked: 0 }
})

describe('editing a template reaches the services it made (0222)', () => {
  it('offers what to do with the upcoming services, keeping hand changes unless told otherwise', async () => {
    const user = show()
    await user.click(await screen.findByRole('button', { name: 'Edit' }))
    expect(await screen.findByText(/6 upcoming services were made from this template/)).toBeInTheDocument()
    const fix = screen.getByDisplayValue('Conclusion | Live Ens')
    await user.clear(fix)
    await user.type(fix, 'Conclusion | Live End')
    await user.click(screen.getByRole('button', { name: 'Save changes' }))
    await waitFor(() => expect(saves()).toHaveLength(1))
    expect(saves()[0]).toEqual({
      fn: 'save_service_template_described',
      args: {
        p_id: 't1',
        p_name: 'Malayalam Service',
        p_start: '11:30',
        p_sessions: [
          { session_name: 'Worship', duration_minutes: 25, description: '' },
          { session_name: 'Conclusion | Live End', duration_minutes: 2, description: '' },
        ],
        p_upcoming: 'keep',
      },
    })
    expect(await screen.findByRole('status')).toHaveTextContent('5 upcoming services updated. One kept its own changes')
  })

  it('can make every upcoming service match exactly', async () => {
    const user = show()
    await user.click(await screen.findByRole('button', { name: 'Edit' }))
    await chooseOption(user, await screen.findByLabelText('What saving does to the upcoming services'), 'Update them all to match exactly')
    await user.click(screen.getByRole('button', { name: 'Save changes' }))
    await waitFor(() => expect(saves()[0]?.args.p_upcoming).toBe('all'))
  })

  it('asks nothing when no repeat has made a service from it', async () => {
    db.upcoming = 0
    const user = show()
    await user.click(await screen.findByRole('button', { name: 'Edit' }))
    await screen.findByDisplayValue('Worship')
    expect(screen.queryByLabelText('What saving does to the upcoming services')).toBeNull()
    await user.click(screen.getByRole('button', { name: 'Save changes' }))
    await waitFor(() => expect(saves()[0]?.args.p_upcoming).toBe('none'))
  })
})

describe('a template says what to do in a session (0341)', () => {
  it('has a box under a session, opened when asked for, and saves it tidied with the template', async () => {
    db.upcoming = 0
    const user = show()
    await user.click(await screen.findByRole('button', { name: 'Edit' }))
    await screen.findByDisplayValue('Worship')
    expect(screen.getByText(/whoever is put on it reads that on their Dashboard, in every service made from this template/)).toBeInTheDocument()
    // Nothing to fill in until it is asked for: a description is optional.
    expect(screen.queryByRole('textbox', { name: 'What to do in session 1' })).toBeNull()
    await user.click(screen.getByRole('button', { name: 'Say what to do in session 1' }))
    const box = screen.getByRole('textbox', { name: 'What to do in session 1' })
    expect(box).toHaveAttribute('maxlength', '2000')
    await user.type(box, 'Three songs:{Enter}1. The new one   {Enter}{Enter}{Enter}{Enter}Hand over to the MC.  ')
    await user.click(screen.getByRole('button', { name: 'Save changes' }))
    await waitFor(() => expect(saves()).toHaveLength(1))
    expect(saves()[0].fn).toBe('save_service_template_described')
    expect(saves()[0].args.p_sessions).toEqual([
      { session_name: 'Worship', duration_minutes: 25, description: 'Three songs:\n1. The new one\n\nHand over to the MC.' },
      { session_name: 'Conclusion | Live Ens', duration_minutes: 2, description: '' },
    ])
  })

  it('shows what a template already says, found by the session’s name whatever its capitals', async () => {
    db.upcoming = 0
    db.descriptions = [{ session_key: 'worship', note: 'Three songs.\nHand over to the MC.' }]
    const user = show()
    await user.click(await screen.findByRole('button', { name: 'Edit' }))
    expect(await screen.findByRole('textbox', { name: 'What to do in session 1' })).toHaveValue('Three songs.\nHand over to the MC.')
    expect(screen.queryByRole('textbox', { name: 'What to do in session 2' })).toBeNull()
    expect(screen.getByRole('button', { name: 'Say what to do in session 2' })).toBeInTheDocument()
  })

  it('takes one out when its box is emptied', async () => {
    db.upcoming = 0
    db.descriptions = [{ session_key: 'worship', note: 'Three songs.' }]
    const user = show()
    await user.click(await screen.findByRole('button', { name: 'Edit' }))
    await user.clear(await screen.findByRole('textbox', { name: 'What to do in session 1' }))
    await user.click(screen.getByRole('button', { name: 'Save changes' }))
    await waitFor(() => expect(saves()).toHaveLength(1))
    expect((saves()[0].args.p_sessions as { description: string }[])[0].description).toBe('')
  })

  it('says how many people already on those sessions were told', async () => {
    db.upcoming = 0
    db.result = { id: 't1', updated: 0, kept: 0, untouched: 0, told: 3 }
    const user = show()
    await user.click(await screen.findByRole('button', { name: 'Edit' }))
    await user.click(await screen.findByRole('button', { name: 'Say what to do in session 1' }))
    await user.type(screen.getByRole('textbox', { name: 'What to do in session 1' }), 'Three songs.')
    await user.click(screen.getByRole('button', { name: 'Save changes' }))
    expect(await screen.findByRole('status')).toHaveTextContent('3 people already on those sessions were told there is something new to read.')
  })
})

describe('a template says which sessions take their leaders from a rota (0376)', () => {
  it('offers it under a session when asked for, and saves it after the template, for the services to come too', async () => {
    db.followed = { linked: 2, unlinked: 0 }
    const user = show()
    await user.click(await screen.findByRole('button', { name: 'Edit' }))
    await screen.findByDisplayValue('Worship')
    // Nothing to choose until it is asked for: most sessions are typed by whoever plans the service.
    expect(screen.queryByLabelText('Who leads session 1')).toBeNull()
    await user.click(screen.getByRole('button', { name: 'Take who leads session 1 from a rota' }))
    await chooseOption(user, screen.getByLabelText('Who leads session 1'), 'Worship Leader 1')
    await user.click(screen.getByRole('button', { name: 'Save changes' }))

    await waitFor(() => expect(followSaves()).toHaveLength(1))
    // The template first: the services it renames or adds sessions in are brought into line by name after.
    expect(db.rpc.map((r) => r.fn)).toEqual(['save_service_template_described', 'set_service_template_follows'])
    expect(followSaves()[0].args).toEqual({ p_template: 't1', p_follows: [{ session_name: 'Worship', role_id: 'r-wl1' }], p_upcoming: true })
    expect(await screen.findByRole('status')).toHaveTextContent('2 sessions in the services to come now take their leaders from the rota.')
  })

  it('shows what a template already says, a group as everybody in it', async () => {
    db.upcoming = 0
    db.follows = [{ template_id: 't1', session_key: 'worship', role_id: null, group_id: 'g-lead' }]
    const user = show()
    await user.click(await screen.findByRole('button', { name: 'Edit' }))
    await waitFor(() => expect(screen.getByLabelText('Who leads session 1')).toHaveTextContent('Everybody in Worship Leaders'))
    expect(screen.queryByLabelText('Who leads session 2')).toBeNull()
    // Unchanged, it is saved as it was.
    await user.click(screen.getByRole('button', { name: 'Save changes' }))
    await waitFor(() => expect(followSaves()).toHaveLength(1))
    expect(followSaves()[0].args.p_follows).toEqual([{ session_name: 'Worship', group_id: 'g-lead' }])
  })

  it('can go back to typed by whoever plans the service', async () => {
    db.upcoming = 0
    db.follows = [{ template_id: 't1', session_key: 'worship', role_id: 'r-wl1', group_id: null }]
    const user = show()
    await user.click(await screen.findByRole('button', { name: 'Edit' }))
    // A session called Worship links itself (0378), so "nothing chosen" is said as that and not as "typed in".
    await chooseOption(user, await screen.findByLabelText('Who leads session 1'), 'By its name: Worship › everybody in Worship Leaders')
    await user.click(screen.getByRole('button', { name: 'Save changes' }))
    await waitFor(() => expect(followSaves()).toHaveLength(1))
    expect(followSaves()[0].args.p_follows).toEqual([])
  })

  it('says under a session whose name links itself that it does, and nothing under one whose name does not', async () => {
    db.upcoming = 0
    const user = show()
    await user.click(await screen.findByRole('button', { name: 'Edit' }))
    await screen.findByDisplayValue('Worship')
    expect(await screen.findByLabelText('Who leads session 1, by its name')).toHaveTextContent('By its name, whoever leads it comes from Worship › everybody in Worship Leaders.')
    expect(screen.queryByLabelText('Who leads session 2, by its name')).toBeNull()
    // With a number it says the same: the number is which worship of the service it is, and the
    // number on a role a head count (0379). A name that means nothing has no line.
    const name = screen.getByDisplayValue('Worship')
    await user.type(name, ' 2')
    expect(screen.getByLabelText('Who leads session 1, by its name')).toHaveTextContent('Worship › everybody in Worship Leaders')
    await user.clear(name)
    await user.type(name, 'Welcome')
    expect(screen.queryByLabelText('Who leads session 1, by its name')).toBeNull()
  })

  it('with a rota chosen for it, does not also say what its name would have done', async () => {
    db.upcoming = 0
    db.follows = [{ template_id: 't1', session_key: 'worship', role_id: 'r-wl1', group_id: null }]
    const user = show()
    await user.click(await screen.findByRole('button', { name: 'Edit' }))
    await waitFor(() => expect(screen.getByLabelText('Who leads session 1')).toHaveTextContent('Worship Leader 1'))
    expect(screen.queryByLabelText('Who leads session 1, by its name')).toBeNull()
  })

  it('leaves the services to come alone when that is what saving was told to do', async () => {
    const user = show()
    await user.click(await screen.findByRole('button', { name: 'Edit' }))
    await chooseOption(user, await screen.findByLabelText('What saving does to the upcoming services'), 'Leave them as they are')
    await user.click(screen.getByRole('button', { name: 'Save changes' }))
    await waitFor(() => expect(followSaves()).toHaveLength(1))
    expect(followSaves()[0].args.p_upcoming).toBe(false)
  })
})

// The Owner: "When i edit a template I'm not able to reorder things when i wanna add something new and all that."
describe('the order of a template’s sessions', () => {
  const names = () => screen.getAllByRole('textbox', { name: /^Session \d+ name$/ }).map((box) => (box as HTMLInputElement).value)
  const saved = () => (saves()[0].args.p_sessions as { session_name: string }[]).map((x) => x.session_name)

  it('moves a session up by its grip with the arrow keys, what it says with it, and saves in that order', async () => {
    db.upcoming = 0
    db.descriptions = [{ session_key: 'worship', note: 'Three songs.' }]
    const user = show()
    await user.click(await screen.findByRole('button', { name: 'Edit' }))
    await screen.findByDisplayValue('Worship')
    expect(names()).toEqual(['Worship', 'Conclusion | Live Ens'])

    screen.getByRole('button', { name: /^Reorder Conclusion \| Live Ens\./ }).focus()
    await user.keyboard('{ArrowUp}')
    await waitFor(() => expect(names()).toEqual(['Conclusion | Live Ens', 'Worship']))
    // What Worship says to do went down the list with it.
    expect(screen.getByRole('textbox', { name: 'What to do in session 2' })).toHaveValue('Three songs.')
    expect(screen.queryByRole('textbox', { name: 'What to do in session 1' })).toBeNull()

    await user.click(screen.getByRole('button', { name: 'Save changes' }))
    await waitFor(() => expect(saves()).toHaveLength(1))
    expect(saved()).toEqual(['Conclusion | Live Ens', 'Worship'])
  })

  it('adds a session under the one it belongs after, ready to be named', async () => {
    db.upcoming = 0
    const user = show()
    await user.click(await screen.findByRole('button', { name: 'Edit' }))
    await screen.findByDisplayValue('Worship')
    await user.click(screen.getByRole('button', { name: 'Add a session below session 1' }))
    expect(names()).toEqual(['Worship', '', 'Conclusion | Live Ens'])
    expect(screen.getByRole('textbox', { name: 'Session 2 name' })).toHaveFocus()
    await user.keyboard('Offering')
    await user.click(screen.getByRole('button', { name: 'Save changes' }))
    await waitFor(() => expect(saves()).toHaveLength(1))
    expect(saved()).toEqual(['Worship', 'Offering', 'Conclusion | Live Ens'])
  })

  it('still adds one at the foot, and that can then be moved up', async () => {
    db.upcoming = 0
    const user = show()
    await user.click(await screen.findByRole('button', { name: 'Edit' }))
    await screen.findByDisplayValue('Worship')
    await user.click(screen.getByRole('button', { name: '+ Add session' }))
    expect(screen.getByRole('textbox', { name: 'Session 3 name' })).toHaveFocus()
    await user.keyboard('Notices')
    screen.getByRole('button', { name: /^Reorder Notices\./ }).focus()
    await user.keyboard('{ArrowUp}{ArrowUp}')
    await waitFor(() => expect(names()).toEqual(['Notices', 'Worship', 'Conclusion | Live Ens']))
  })

  it('takes a session out by the row it is on, wherever it has been moved to', async () => {
    db.upcoming = 0
    const user = show()
    await user.click(await screen.findByRole('button', { name: 'Edit' }))
    await screen.findByDisplayValue('Worship')
    screen.getByRole('button', { name: /^Reorder Worship\./ }).focus()
    await user.keyboard('{ArrowDown}')
    await waitFor(() => expect(names()).toEqual(['Conclusion | Live Ens', 'Worship']))
    await user.click(screen.getByRole('button', { name: 'Remove session 1' }))
    expect(names()).toEqual(['Worship'])
  })
})
