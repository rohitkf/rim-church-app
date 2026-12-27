import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter } from 'react-router-dom'
import { PersonAccessCard } from './PersonAccessCard'
import { NavNamesContext } from '../lib/navNames'
import { untilFromDay } from '../lib/grantUntil'
import { READER_LOCALE } from '../lib/readerLocale'

vi.mock('../lib/appSettings', async (original) => {
  const real = await original<typeof import('../lib/appSettings')>()
  return { ...real, useAppSettings: () => real.DEFAULT_SETTINGS }
})
vi.mock('../auth/AuthContext', () => ({ useAuth: () => ({ isAdmin: true, session: { user: { id: 'me' } } }) }))
const perms = vi.hoisted(() => ({ grants: [] as unknown[], blocks: [] as { userId: string; capability: string }[], overrides: {} as Record<string, unknown>, rpc: [] as { fn: string; args: unknown }[] }))
vi.mock('../lib/usePermissions', () => ({
  PERMISSIONS_KEY: ['role-permissions'],
  usePermissions: () => ({ overrides: perms.overrides, teams: {}, grants: perms.grants, blocks: perms.blocks, can: () => true }),
}))
vi.mock('../lib/queries', () => ({
  fetchDepartments: () =>
    Promise.resolve([
      { id: '11111111-1111-1111-1111-111111111111', name: 'Welcome' },
      { id: '22222222-2222-2222-2222-222222222222', name: 'Media' },
    ]),
}))
vi.mock('../lib/peopleFacts', async (original) => ({
  ...(await original<typeof import('../lib/peopleFacts')>()),
  fetchEveryonesFacts: () =>
    Promise.resolve([
      {
        id: '33333333-3333-3333-3333-333333333333',
        name: 'Asha Mathew',
        facts: { id: '33333333-3333-3333-3333-333333333333', owner: false, admin: false, overwatch: false, pastor: false, headTeams: ['22222222-2222-2222-2222-222222222222'], assistTeams: [], memberTeams: ['22222222-2222-2222-2222-222222222222'], coordinatorTeams: [] },
      },
    ]),
}))
vi.mock('../lib/plannerControls', async (original) => ({
  ...(await original<typeof import('../lib/plannerControls')>()),
  fetchPeopleOptions: () =>
    Promise.resolve([{ id: '33333333-3333-3333-3333-333333333333', first_name: 'Asha', last_name: 'Mathew' }]),
}))

/* Asha heads Media and is a guest on Welcome; the rota has her coordinating nowhere. */
const TABLES: Record<string, unknown[]> = {
  user_roles: [{ role_type: 'department_head', department_id: '22222222-2222-2222-2222-222222222222' }],
  department_members: [
    { department_id: '22222222-2222-2222-2222-222222222222', member_type: 'core' },
    { department_id: '11111111-1111-1111-1111-111111111111', member_type: 'guest' },
  ],
  rota_assignments: [{ department_id: '11111111-1111-1111-1111-111111111111', role_label: 'Camera' }],
}
vi.mock('../lib/supabaseClient', () => ({
  supabase: {
    rpc: (fn: string, args: unknown) => {
      perms.rpc.push({ fn, args })
      return Promise.resolve({ error: null })
    },
    from: (table: string) => {
      const result = { data: TABLES[table] ?? [], error: null }
      const chain = {
        eq: () => chain,
        ilike: () => chain,
        then: (resolve: (r: typeof result) => unknown) => Promise.resolve(result).then(resolve),
      }
      return {
        select: () =>
          table === 'app_owner'
            ? { maybeSingle: () => Promise.resolve({ data: { user_id: 'somebody-else' }, error: null }) }
            : chain,
      }
    },
  },
}))

beforeEach(() => {
  perms.grants = []
  perms.blocks = []
  perms.rpc = []
  perms.overrides = {}
  TABLES.user_roles = [{ role_type: 'department_head', department_id: '22222222-2222-2222-2222-222222222222' }]
})

function show(at = '/settings/access') {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  const onOpenRoles = vi.fn()
  render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={[at]}>
        <NavNamesContext.Provider value={{}}>
          <PersonAccessCard onOpenRoles={onOpenRoles} />
        </NavNamesContext.Provider>
      </MemoryRouter>
    </QueryClientProvider>,
  )
  return { user: userEvent.setup(), onOpenRoles }
}

async function chooseAsha(user: ReturnType<typeof userEvent.setup>) {
  await user.click(await screen.findByRole('combobox', { name: 'Person' }))
  await user.click(screen.getByRole('option', { name: 'Asha Mathew' }))
}

describe('Settings › Access › By person', () => {
  it('says nothing until somebody is chosen', async () => {
    show()
    expect(await screen.findByRole('combobox', { name: 'Person' })).toBeInTheDocument()
    expect(screen.queryByText('Pages they can open')).not.toBeInTheDocument()
  })

  it('opens on the person a link names (?person=…), as Volunteers and History link', async () => {
    show('/settings/access?tab=person&person=33333333-3333-3333-3333-333333333333')
    expect(await screen.findByRole('list', { name: 'What Asha Mathew is' })).toBeInTheDocument()
  })

  it('says what they are, team by team', async () => {
    const { user } = show()
    await chooseAsha(user)
    const what = await screen.findByRole('list', { name: 'What Asha Mathew is' })
    expect(within(what).getByText('Team Head · Media')).toBeInTheDocument()
    expect(within(what).getByText('Team Member · Media')).toBeInTheDocument()
    expect(within(what).getByText('Team Member · Welcome (guest)')).toBeInTheDocument()
    expect(within(what).queryByText(/Coordinator/)).not.toBeInTheDocument()
  })

  it('offers an Admin only what the church has set to No for Admins', async () => {
    TABLES.user_roles = [{ role_type: 'admin', department_id: null }]
    perms.overrides = { 'people.unadmin': { admin: 'none' }, 'staff.manage': { admin: 'all' } }
    const { user } = show()
    await chooseAsha(user)
    expect(await screen.findByText('Nothing more, by name or through a team.')).toBeInTheDocument()
    expect(screen.queryByText(/may already do everything a grant could give/)).toBeNull()
    await user.click(screen.getByRole('button', { name: 'Give them more…' }))
    await user.type(screen.getByRole('searchbox'), 'admin')
    expect(screen.getByRole('checkbox', { name: /Take Admin away/ })).toBeInTheDocument()
    expect(screen.getAllByRole('checkbox').map((b) => b.closest('label')?.textContent)).toEqual([
      'Show what they can’t',
      'Remove AdminsTake Admin away from somebody elseEverywhere only',
    ])
  })

  it('lists the pages they can open, and why', async () => {
    // Media is given clockin.view (0209), and Asha heads it.
    perms.grants = [{ id: 'g0', capability: 'clockin.view', userId: null, departmentId: '22222222-2222-2222-2222-222222222222', reach: 'all' }]
    const { user } = show()
    await chooseAsha(user)
    const pages = await screen.findByRole('list', { name: 'Pages Asha Mathew can open' })
    expect(within(pages).getByRole('listitem', { name: 'Team Rota: can open' })).toBeInTheDocument()
    // Clock In opens to her through Media's grant.
    const clockIn = within(pages).getByRole('listitem', { name: 'Clock In: can open' })
    expect(within(clockIn).getByText('Given “See clock-ins”')).toBeInTheDocument()
    const given = screen.getByRole('list', { name: 'Given to them' })
    expect(within(given).getByText('See the Clock In page and every clock-in')).toBeInTheDocument()
    expect(within(given).getByText('Through Media')).toBeInTheDocument()
  })

  it('answers each action with where it reaches and which profile gives it', async () => {
    const { user } = show()
    await chooseAsha(user)
    const row = (await screen.findByText('Assign somebody to a role')).closest('li')!
    expect(within(row).getByText('Media')).toBeInTheDocument()
    expect(within(row).getByText('As Team Head')).toBeInTheDocument()
    // The grid's own key, held by Admins out of the box, is hidden until asked for.
    expect(screen.queryByText('Change who can do what — Access & Privileges')).not.toBeInTheDocument()
    await user.click(screen.getByRole('checkbox', { name: 'Show what they can’t' }))
    const keys = screen.getByText('Change who can do what — Access & Privileges').closest('li')!
    expect(within(keys).getByText('No')).toBeInTheDocument()
  })

  it('says a team’s grant for its Heads alone as theirs, through the team’s Heads (0213)', async () => {
    perms.grants = [
      { id: 'g9', capability: 'clockin.approve', userId: null, departmentId: '22222222-2222-2222-2222-222222222222', reach: 'all', leadsOnly: true },
    ]
    const { user } = show()
    await chooseAsha(user)
    const given = await screen.findByRole('list', { name: 'Given to them' })
    expect(within(given).getByText('Approve or refuse a request to be clocked in')).toBeInTheDocument()
    expect(within(given).getByText('Through Media’s Heads')).toBeInTheDocument()
    // No room keeps a list of its own any more.
    expect(screen.queryByText('Named on a list')).toBeNull()
  })

  it('sends a change of reach to By role', async () => {
    const { user, onOpenRoles } = show()
    await chooseAsha(user)
    await user.click(await screen.findByRole('button', { name: 'By role' }))
    expect(onOpenRoles).toHaveBeenCalled()
  })

  it('says what the church gave them by name, and counts it in their answers', async () => {
    perms.grants = [
      { id: 'g1', capability: 'set.edit', userId: '33333333-3333-3333-3333-333333333333', departmentId: null, reach: 'all' },
      { id: 'g2', capability: 'svc.guests', userId: null, departmentId: '11111111-1111-1111-1111-111111111111', reach: 'team' },
    ]
    const { user } = show()
    await chooseAsha(user)
    const given = await screen.findByRole('list', { name: 'Given to them' })
    const items = within(given).getAllByRole('listitem')
    expect(items[0]).toHaveTextContent('By name')
    expect(items[0]).toHaveTextContent('Everywhere')
    expect(items[1]).toHaveTextContent('Through Welcome')
    expect(items[1]).toHaveTextContent('On Welcome')
    // A team's grant is the team's to take back, not one person's.
    expect(within(items[1]).queryByRole('button', { name: /Take back/ })).toBeNull()
    await user.click(within(items[0]).getByRole('button', { name: /Take back/ }))
    await waitFor(() => expect(perms.rpc).toHaveLength(1))
    expect(perms.rpc[0]).toEqual({
      fn: 'set_permission_grants',
      args: { p_changes: [{ capability: 'set.edit', person: '33333333-3333-3333-3333-333333333333', reach: null }] },
    })
  })

  it('blocks them from one thing, never from opening a page or the keys to the app (0273)', async () => {
    const { user } = show()
    await chooseAsha(user)
    const tile = (await screen.findByRole('heading', { name: 'Blocked from' })).closest('section')!
    expect(within(tile).getByText('Nothing. They may do whatever their profiles give.')).toBeInTheDocument()
    await user.click(within(tile).getByRole('button', { name: 'Block them from…' }))
    const picker = screen.getByRole('dialog', { name: /^Block .+ from$/ })
    const search = within(picker).getByRole('searchbox', { name: 'Search the permissions' })
    // The grid itself can be given since 0277, so it can be refused by name as well.
    await user.type(search, 'who can do what')
    expect(within(picker).getByRole('checkbox', { name: /Change who can do what — Access & Privileges/ })).toBeInTheDocument()
    // Opening a page is not blocked here: no page is on offer.
    await user.clear(search)
    await user.type(search, 'opening pages')
    expect(within(picker).queryAllByRole('checkbox')).toEqual([])
    await user.clear(search)
    await user.type(search, 'assign somebody')
    await user.click(within(picker).getByRole('checkbox', { name: /Assign somebody to a role/ }))
    await user.click(within(picker).getByRole('button', { name: 'Block 1' }))
    await waitFor(() => expect(perms.rpc).toHaveLength(1))
    expect(perms.rpc[0]).toEqual({
      fn: 'set_permission_blocks',
      args: { p_changes: [{ capability: 'rota.assign', person: '33333333-3333-3333-3333-333333333333', blocked: true }] },
    })
  })

  it('says a block where the answer would be, and lifts it (0273)', async () => {
    perms.blocks = [{ userId: '33333333-3333-3333-3333-333333333333', capability: 'rota.assign' }]
    const { user } = show()
    await chooseAsha(user)
    // She heads Media, but the answer is the block, with its reason.
    const row = (await screen.findAllByText('Assign somebody to a role'))[0].closest('li')!
    expect(within(row).getByText('Blocked')).toBeInTheDocument()
    expect(within(row).queryByText('As Team Head')).toBeNull()
    await user.click(screen.getByRole('button', { name: 'Unblock: Assign somebody to a role' }))
    await waitFor(() => expect(perms.rpc).toHaveLength(1))
    expect(perms.rpc[0].args).toEqual({
      p_changes: [{ capability: 'rota.assign', person: '33333333-3333-3333-3333-333333333333', blocked: false }],
    })
  })

  it('gives them one thing more, only as far as the grid could reach', async () => {
    const { user } = show()
    await chooseAsha(user)
    await user.click(await screen.findByRole('button', { name: 'Give them more…' }))
    const picker = screen.getByRole('dialog', { name: /^Give .+ more$/ })
    const search = within(picker).getByRole('searchbox', { name: 'Search the permissions' })
    // The keys to the app are the Owner's to give since 0277: on offer like any room of Settings.
    await user.type(search, 'change')
    expect(within(picker).getByRole('checkbox', { name: /Change who can do what — Access & Privileges/ })).toBeInTheDocument()
    expect(within(picker).getByRole('checkbox', { name: /Change the app’s logo — App Logo/ })).toBeInTheDocument()
    // A thing done as Overwatch is still nobody else's.
    await user.clear(search)
    await user.type(search, 'overwatch')
    expect(within(picker).queryByRole('checkbox', { name: /as Overwatch/ })).toBeNull()
    await user.clear(search)
    await user.type(search, 'assign somebody')
    await user.click(within(picker).getByRole('checkbox', { name: /Assign somebody to a role/ }))
    // She heads Media, so on her team she assigns already: nothing moves yet.
    expect(await screen.findByText('— nobody’s answer changes.')).toBeInTheDocument()
    const howFar = screen.getByRole('radiogroup', { name: 'How far' })
    expect(within(howFar).getByRole('radio', { name: 'On the teams they are on' })).toBeChecked()
    await user.click(within(howFar).getByRole('radio', { name: 'Everywhere' }))
    const preview = await screen.findByRole('list', { name: 'What saving would do' })
    await waitFor(() => expect(preview).toHaveTextContent('Lets one more person do it, or do it further: Asha Mathew.'))
    await user.click(screen.getByRole('button', { name: 'Give 1' }))
    await waitFor(() => expect(perms.rpc).toHaveLength(1))
    expect(perms.rpc[0].args).toEqual({
      p_changes: [{ capability: 'rota.assign', person: '33333333-3333-3333-3333-333333333333', reach: 'all', until: null }],
    })
    // Given, the picker shuts.
    await waitFor(() => expect(screen.queryByRole('dialog', { name: /^Give .+ more$/ })).toBeNull())
  })

  it('gives them one thing more until a day, and says until when on what they hold (0218)', async () => {
    perms.grants = [
      { id: 'g1', capability: 'set.edit', userId: '33333333-3333-3333-3333-333333333333', departmentId: null, reach: 'all', expiresAt: new Date(2026, 10, 13).toISOString() },
    ]
    const { user } = show()
    await chooseAsha(user)
    const given = await screen.findByRole('list', { name: 'Given to them' })
    expect(within(given).getByRole('listitem')).toHaveTextContent(
      `Until ${new Date(2026, 10, 12, 12).toLocaleDateString(READER_LOCALE, { day: 'numeric', month: 'short', year: 'numeric' })}`,
    )
    await user.click(await screen.findByRole('button', { name: 'Give them more…' }))
    const picker = screen.getByRole('dialog', { name: /^Give .+ more$/ })
    // An area is shut until it is opened: the rota's rights are under "Team rota".
    expect(within(picker).queryByRole('checkbox', { name: /Assign somebody to a role/ })).toBeNull()
    await user.click(within(picker).getByRole('button', { name: /^Team rota/ }))
    await user.click(within(picker).getByRole('checkbox', { name: /Assign somebody to a role/ }))
    const day = await chooseTomorrow(user)
    expect(screen.getByRole('button', { name: 'Until' })).not.toHaveTextContent('For good')
    await user.click(screen.getByRole('button', { name: 'Give 1' }))
    await waitFor(() => expect(perms.rpc).toHaveLength(1))
    expect(perms.rpc[0].args).toEqual({
      p_changes: [{ capability: 'rota.assign', person: '33333333-3333-3333-3333-333333333333', reach: 'team', until: untilFromDay(day) }],
    })
  })
})

/** Opens the Until field and picks tomorrow, whichever month it is in. */
async function chooseTomorrow(user: ReturnType<typeof userEvent.setup>) {
  await user.click(screen.getByRole('button', { name: 'Until' }))
  // The calendar opens over the picker, which is a dialog too: the calendar is the newest.
  const dialog = screen.getAllByRole('dialog').at(-1)!
  const today = new Date()
  const tomorrow = new Date(today.getFullYear(), today.getMonth(), today.getDate() + 1)
  const pad = (n: number) => String(n).padStart(2, '0')
  const iso = `${tomorrow.getFullYear()}-${pad(tomorrow.getMonth() + 1)}-${pad(tomorrow.getDate())}`
  if (tomorrow.getMonth() !== today.getMonth()) await user.click(within(dialog).getByRole('button', { name: 'Next month' }))
  await user.click(within(dialog).getByRole('gridcell', { name: iso }))
  return iso
}


describe('choosing several rights at once (the picker)', () => {
  it('gives every right ticked in one save, each as far as it can go', async () => {
    const { user } = show()
    await chooseAsha(user)
    await user.click(await screen.findByRole('button', { name: 'Give them more…' }))
    const picker = screen.getByRole('dialog', { name: /^Give .+ more$/ })
    expect(within(picker).getByRole('status')).toHaveTextContent('Nothing ticked yet')
    expect(within(picker).getByRole('button', { name: 'Give' })).toBeDisabled()

    await user.click(within(picker).getByRole('button', { name: /^Team rota/ }))
    await user.click(within(picker).getByRole('checkbox', { name: /Assign somebody to a role/ }))
    const search = within(picker).getByRole('searchbox', { name: 'Search the permissions' })
    await user.type(search, 'logo')
    await user.click(within(picker).getByRole('checkbox', { name: /Change the app’s logo — App Logo/ }))
    expect(within(picker).getByRole('status')).toHaveTextContent('2 ticked')

    await user.click(within(picker).getByRole('button', { name: 'Give 2' }))
    await waitFor(() => expect(perms.rpc).toHaveLength(1))
    const sent = (perms.rpc[0].args as { p_changes: { capability: string; reach: string }[] }).p_changes
    expect(sent.map((c) => c.capability).sort()).toEqual(['rota.assign', 'settings.logo'])
    // "On the teams they are on" was asked for; the logo is the whole church's and goes the one way it can.
    expect(sent.find((c) => c.capability === 'rota.assign')?.reach).toBe('team')
    expect(sent.find((c) => c.capability === 'settings.logo')?.reach).toBe('all')
  })

  it('ticks a whole area, and unticks it', async () => {
    const { user } = show()
    await chooseAsha(user)
    await user.click(await screen.findByRole('button', { name: 'Give them more…' }))
    const picker = screen.getByRole('dialog', { name: /^Give .+ more$/ })
    await user.click(within(picker).getByRole('button', { name: /^Team rota/ }))
    const all = within(picker).getByRole('button', { name: /^Tick all/ })
    await user.click(all)
    const boxes = within(picker).getAllByRole('checkbox')
    expect(boxes.length).toBeGreaterThan(1)
    for (const box of boxes) expect(box).toBeChecked()
    await user.click(within(picker).getByRole('button', { name: 'Untick all' }))
    for (const box of within(picker).getAllByRole('checkbox')) expect(box).not.toBeChecked()
  })

  it('takes the keyboard when it opens, and keeps its ticks when the calendar over it is shut with Escape', async () => {
    const { user } = show()
    await chooseAsha(user)
    await user.click(await screen.findByRole('button', { name: 'Give them more…' }))
    const picker = screen.getByRole('dialog', { name: /^Give .+ more$/ })
    // Focus is inside the popup, not on the button behind it.
    expect(picker.contains(document.activeElement)).toBe(true)
    await user.click(within(picker).getByRole('button', { name: /^Team rota/ }))
    await user.click(within(picker).getByRole('checkbox', { name: /Assign somebody to a role/ }))
    await user.click(screen.getByRole('button', { name: 'Until' }))
    expect(screen.getAllByRole('dialog')).toHaveLength(2)
    await user.keyboard('{Escape}')
    // The calendar went; the picker and what was ticked did not.
    expect(screen.getAllByRole('dialog')).toHaveLength(1)
    expect(within(screen.getByRole('dialog', { name: /^Give .+ more$/ })).getByRole('status')).toHaveTextContent('1 ticked')
  })

  it('throws the ticks away on Cancel', async () => {
    const { user } = show()
    await chooseAsha(user)
    await user.click(await screen.findByRole('button', { name: 'Give them more…' }))
    let picker = screen.getByRole('dialog', { name: /^Give .+ more$/ })
    await user.click(within(picker).getByRole('button', { name: /^Team rota/ }))
    await user.click(within(picker).getByRole('checkbox', { name: /Assign somebody to a role/ }))
    await user.click(within(picker).getByRole('button', { name: 'Cancel' }))
    expect(perms.rpc).toEqual([])
    await user.click(await screen.findByRole('button', { name: 'Give them more…' }))
    picker = screen.getByRole('dialog', { name: /^Give .+ more$/ })
    expect(within(picker).getByRole('status')).toHaveTextContent('Nothing ticked yet')
  })
})
