import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter } from 'react-router-dom'
import { AccessByPage } from './AccessByPage'
import { AccessSettingsPane } from '../pages/SettingsPage'
import { DEFAULT_SETTINGS } from '../lib/appSettings'
import { decide, type Holder, type Overrides, type PermissionGrant, type TeamOverrides } from '../lib/permissions'
import { chooseOption, openOptions } from '../test/select'

/*
 * Access & Privileges › By page: the one place a page's rules are changed
 * (12 December 2026). Who can open it, what each role may do there, each
 * team's own, and one Save. usePermissions is replaced so a test can be an
 * Admin without a session.
 */
let viewer: Holder = { myId: 'me', owner: false, admin: true, ledTeams: [], memberTeams: [] }
let stored: Overrides = {}
let storedTeams: TeamOverrides = {}
let storedGrants: PermissionGrant[] = []

vi.mock('../lib/usePermissions', () => ({
  PERMISSIONS_KEY: ['role-permissions'],
  usePermissions: () => ({
    can: (cap: Parameters<typeof decide>[2], where?: Parameters<typeof decide>[3]) => decide(stored, viewer, cap, where, storedTeams),
    overrides: stored,
    teams: storedTeams,
    grants: storedGrants,
    holder: viewer,
  }),
}))
vi.mock('../auth/AuthContext', () => ({
  useAuth: () => ({ isAdmin: viewer.admin, isSuperAdmin: viewer.owner, session: { user: { id: 'me' } } }),
}))
vi.mock('../lib/queries', () => ({
  fetchDepartments: () =>
    Promise.resolve([
      { id: 'd1', name: 'Media', handbook_url: null, color: '#a855f7', is_service_flow: false, is_worship: false, created_at: 'x', updated_at: 'x' },
      { id: 'd2', name: 'Worship', handbook_url: null, color: '#ef4444', is_service_flow: false, is_worship: true, created_at: 'x', updated_at: 'x' },
    ]),
}))
vi.mock('../lib/useTeamStyle', () => ({ useTeamStyle: () => ({ teamStyle: 'dot' }) }))

const db = vi.hoisted(() => ({ rpc: [] as { fn: string; args: unknown }[] }))
vi.mock('../lib/supabaseClient', () => ({
  supabase: {
    from: () => ({ select: () => ({ maybeSingle: () => Promise.resolve({ data: { ...DEFAULT_SETTINGS }, error: null }) }) }),
    rpc: (fn: string, args: unknown) => {
      db.rpc.push({ fn, args })
      return Promise.resolve({ error: null })
    },
  },
}))

beforeEach(() => {
  viewer = { myId: 'me', owner: false, admin: true, ledTeams: [], memberTeams: [] }
  stored = {}
  storedTeams = {}
  storedGrants = []
  db.rpc = []
})

const show = async (at = '/settings/access?tab=page') => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={[at]}>
        <AccessByPage />
      </MemoryRouter>
    </QueryClientProvider>,
  )
  await screen.findByRole('button', { name: /^Team Rota/ })
  return userEvent.setup()
}

const page = (name: string) => screen.getByRole('button', { name: new RegExp(`^${name}\\s*(Opens|Always|\\d)`) })
const teamCard = async (name: string) =>
  within(await screen.findByRole('region', { name: 'Team by team' })).findByRole('button', { name: new RegExp(`^${name}`) })

describe('access, page by page', () => {
  it('lists every page under its menu heading, folded, as Page by Page does, saying who opens it', async () => {
    await show()
    const serving = screen.getByRole('region', { name: 'Teams & Rota' })
    const rota = within(serving).getByRole('button', { name: /^Team Rota/ })
    expect(rota).toHaveAttribute('aria-expanded', 'false')
    expect(rota).toHaveTextContent(/Opens to teams · \d+ rules/)
    expect(page('Dashboard')).toHaveTextContent('Always open')
    // The pages that are not in the menu, as Page by Page has them.
    expect(within(screen.getByRole('region', { name: 'Everywhere' })).getByRole('button', { name: /^The app itself/ })).toBeInTheDocument()
    // What the answers mean, said once.
    expect(within(screen.getByRole('region', { name: 'How to read it' })).getByText('Anywhere in the church')).toBeInTheDocument()
  })

  it('unfolds a page to who can open it, a table of what each role may do, and each team', async () => {
    const user = await show()
    await user.click(page('Team Rota'))
    expect(screen.getByRole('radiogroup', { name: 'Who can open Team Rota' })).toBeInTheDocument()
    const table = screen.getByRole('table')
    // The roles are named once, across the top; the Owner always may, so is not a column.
    expect(within(table).getAllByRole('columnheader').map((h) => h.textContent)).toEqual(
      expect.arrayContaining(['Admin', 'Pastor', 'Team Head', 'Church Member']),
    )
    expect(within(table).queryByRole('columnheader', { name: 'Owner' })).toBeNull()
    const assign = within(table).getByRole('rowheader', { name: /Assign somebody to a role/ }).closest('tr')!
    expect(within(assign).getByRole('combobox', { name: /Assisting Head$/ })).toHaveTextContent(/^Team$/)
    expect(await teamCard('Media')).toHaveTextContent('Head 4 of 5 · Asst Head 4 of 5 · Coordinator none · Member none')
  })

  it('opens straight on the page the address asks for', async () => {
    await show('/settings/access?tab=page&page=/expenses')
    expect(page('Expense Claims')).toHaveAttribute('aria-expanded', 'true')
  })

  it('narrows the table to one role', async () => {
    const user = await show('/settings/access?tab=page&page=/expenses')
    await chooseOption(user, screen.getByRole('combobox', { name: 'Show which role' }), 'Pastor')
    expect(screen.queryAllByRole('combobox', { name: /— Team Head$/ })).toHaveLength(0)
    expect(screen.getAllByRole('combobox', { name: /— Pastor$/ }).length).toBeGreaterThan(0)
  })

  it('saves a page’s opening level and a cell together, nothing until Save', async () => {
    const user = await show('/settings/access?tab=page&page=/rota')
    await user.click(within(screen.getByRole('radiogroup', { name: 'Who can open Team Rota' })).getByRole('radio', { name: 'Everyone' }))
    const row = screen.getByRole('rowheader', { name: /Assign somebody to a role/ }).closest('tr')!
    await chooseOption(user, within(row).getByRole('combobox', { name: /Team Member$/ }), 'Team')
    expect(db.rpc).toEqual([])
    expect(screen.getByRole('list', { name: 'Changes to save' })).toHaveTextContent('Team Member · Assign somebody to a role: No → Their team')
    await user.click(screen.getByRole('button', { name: 'Save permissions' }))
    await waitFor(() => expect(db.rpc).toHaveLength(1))
    expect(db.rpc[0].fn).toBe('set_permissions')
    expect((db.rpc[0].args as { p_changes: unknown[] }).p_changes).toEqual(
      expect.arrayContaining([
        { role: 'member', capability: 'rota.assign', reach: 'team' },
        { role: 'newcomer', capability: 'page.rota', reach: 'all' },
      ]),
    )
  })

  it('keeps what is not saved when the tab is changed and changed back', async () => {
    const user = userEvent.setup()
    render(
      <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
        <MemoryRouter initialEntries={['/settings/access?tab=page&page=/rota']}>
          <AccessSettingsPane />
        </MemoryRouter>
      </QueryClientProvider>,
    )
    await user.click(within(await screen.findByRole('radiogroup', { name: 'Who can open Team Rota' })).getByRole('radio', { name: 'Everyone' }))
    await user.click(screen.getByRole('tab', { name: 'By role' }))
    await user.click(screen.getByRole('tab', { name: 'By page' }))
    expect(await screen.findByRole('list', { name: 'Changes to save' })).toHaveTextContent(/Team Rota/)
    await user.click(screen.getByRole('button', { name: 'Save permissions' }))
    await waitFor(() => expect(db.rpc).toHaveLength(1))
  })

  it('gives one team a rule of its own, no wider than the team, and saves it with the team', async () => {
    const user = await show('/settings/access?tab=page&page=/rota')
    await user.click(await teamCard('Worship'))
    const cell = screen.getByRole('combobox', { name: 'Assign roles — Team Member on Worship' })
    expect(cell).toHaveTextContent(/^Church \(No\)$/)
    const list = await openOptions(user, cell)
    expect(within(list).getAllByRole('option').map((o) => o.firstChild?.textContent)).toEqual(['Church (No)', 'No', 'Team'])
    await user.keyboard('{Escape}')
    expect(screen.queryByRole('combobox', { name: /Admin on Worship$/ })).toBeNull()
    await chooseOption(user, cell, 'Team')
    expect(await teamCard('Worship')).toHaveTextContent('Own rules')
    expect(screen.getByRole('list', { name: 'Changes to save' })).toHaveTextContent('Worship · Team Member · Assign somebody to a role: As the church → Their team')
    await user.click(screen.getByRole('button', { name: 'Save permissions' }))
    await waitFor(() => expect(db.rpc).toHaveLength(1))
    expect(db.rpc[0]).toEqual({
      fn: 'set_permissions',
      args: { p_changes: [{ role: 'member', capability: 'rota.assign', reach: 'team', department: 'd2' }] },
    })
  })

  it('copies one team’s rules to another as a draft, and saves them as that team’s', async () => {
    storedTeams = { d2: { 'rota.assign': { member: 'none' }, 'day.verify': { member: 'team' } } }
    const user = await show()
    await chooseOption(user, await screen.findByRole('combobox', { name: 'Copy the rules of' }), 'Worship')
    await chooseOption(user, screen.getByRole('combobox', { name: 'Copy them to' }), 'Media')
    await user.click(screen.getByRole('button', { name: 'Copy' }))
    expect(db.rpc).toEqual([])
    expect(screen.getByRole('list', { name: 'Changes to save' })).toHaveTextContent('Media · Team Member')
    await user.click(screen.getByRole('button', { name: 'Save permissions' }))
    await waitFor(() => expect(db.rpc).toHaveLength(1))
    const sent = (db.rpc[0].args as { p_changes: unknown[] }).p_changes
    expect(sent).toEqual(
      expect.arrayContaining([
        { role: 'member', capability: 'rota.assign', reach: 'none', department: 'd1' },
        { role: 'member', capability: 'day.verify', reach: 'team', department: 'd1' },
      ]),
    )
    expect(sent).toHaveLength(2)
  })

  it('offers nothing to change to somebody who may only read it', async () => {
    viewer = { ...viewer, admin: false, ledTeams: ['d1'], headTeams: ['d1'] }
    const user = await show('/settings/access?tab=page&page=/availability')
    expect(screen.queryByRole('button', { name: 'Save permissions' })).toBeNull()
    expect(screen.queryByRole('radiogroup', { name: /Who can open/ })).toBeNull()
    await user.click(await teamCard('Media'))
    expect(screen.queryAllByRole('combobox', { name: /—/ })).toHaveLength(0)
  })
})

describe('one page’s rules alone, at the foot of that page', () => {
  const showOnly = async (only: string) => {
    render(
      <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
        <MemoryRouter initialEntries={[`${only}?page=/expenses&cap=claims.decide`]}>
          <AccessByPage only={only} />
        </MemoryRouter>
      </QueryClientProvider>,
    )
    await screen.findByRole('heading', { name: 'What each role may do' })
    return userEvent.setup()
  }

  it('draws that page open, with none of the list around it', async () => {
    await showOnly('/rota')
    expect(screen.getByRole('radiogroup', { name: 'Who can open Team Rota' })).toBeInTheDocument()
    expect(screen.getAllByRole('table')).toHaveLength(1)
    expect(screen.getByRole('rowheader', { name: /Assign somebody to a role/ })).toBeInTheDocument()
    // No other page, no menu heading, no role to narrow to and no page to unfold.
    expect(screen.queryByText('Expense Claims')).toBeNull()
    expect(screen.queryByRole('region', { name: 'Teams & Rota' })).toBeNull()
    expect(screen.queryByRole('heading', { name: 'Teams & Rota' })).toBeNull()
    expect(screen.queryByRole('combobox', { name: 'Show which role' })).toBeNull()
    // What is about every page at once stays in Settings.
    expect(screen.queryByRole('button', { name: 'Restore defaults' })).toBeNull()
    expect(screen.queryByRole('combobox', { name: 'Copy the rules of' })).toBeNull()
    // Its settings are the card's other half, so no link away to them.
    expect(screen.queryByRole('link', { name: /settings$/ })).toBeNull()
    expect(screen.getByRole('link', { name: 'Give one person more' })).toHaveAttribute('href', '/settings/access?tab=person')
  })

  it('says what All, Team, Own and No mean there too', async () => {
    await showOnly('/rota')
    expect(screen.getByText('Anywhere in the church')).toBeInTheDocument()
  })

  it('sends only what was changed', async () => {
    const user = await showOnly('/rota')
    const row = screen.getByRole('rowheader', { name: /Assign somebody to a role/ }).closest('tr')!
    await chooseOption(user, within(row).getByRole('combobox', { name: /Team Member$/ }), 'Team')
    await user.click(screen.getByRole('button', { name: 'Save permissions' }))
    await waitFor(() => expect(db.rpc).toEqual([{ fn: 'set_permissions', args: { p_changes: [{ role: 'member', capability: 'rota.assign', reach: 'team' }] } }]))
  })
})

describe('who sees each page’s controls (0457)', () => {
  const pickers = async () => {
    await show('/settings/access?tab=page&page=app')
    const row = screen.getByRole('rowheader', { name: /See each page’s access and settings at the foot of the page/ }).closest('tr')!
    return within(row).queryAllByRole('combobox')
  }

  it('is the Owner’s to give and nobody else’s, whoever else changes the rules', async () => {
    expect(await pickers()).toHaveLength(0)
  })

  it('is a choice for every role, for the Owner', async () => {
    viewer = { ...viewer, owner: true }
    expect((await pickers()).length).toBe(8)
  })
})
