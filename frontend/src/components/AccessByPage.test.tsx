import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter } from 'react-router-dom'
import { AccessByPage } from './AccessByPage'
import { decide, type Holder, type Overrides } from '../lib/permissions'
import { chooseOption } from '../test/select'

/*
 * Access & Privileges › By page: everything that decides a page, in one place.
 * usePermissions is replaced so a test can be an Admin without a session.
 */
let viewer: Holder = { myId: 'me', owner: false, admin: true, ledTeams: [], memberTeams: [] }
let stored: Overrides = {}

vi.mock('../lib/usePermissions', () => ({
  usePermissions: () => ({
    can: (cap: Parameters<typeof decide>[2], where?: Parameters<typeof decide>[3]) => decide(stored, viewer, cap, where),
    overrides: stored,
  }),
}))
vi.mock('../auth/AuthContext', () => ({ useAuth: () => ({ isAdmin: viewer.admin }) }))
const rpc = vi.fn(async (_fn: string, _args: unknown) => ({ error: null as null | { message: string } }))
vi.mock('../lib/supabaseClient', () => ({ supabase: { rpc: (fn: string, args: unknown) => rpc(fn, args) } }))

beforeEach(() => {
  viewer = { myId: 'me', owner: false, admin: true, ledTeams: [], memberTeams: [] }
  stored = {}
  rpc.mockClear()
})

const show = (at = '/settings/access?tab=page') => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={[at]}>
        <AccessByPage />
      </MemoryRouter>
    </QueryClientProvider>,
  )
  return userEvent.setup()
}

describe('access, page by page', () => {
  it('lists every page under its menu heading, folded, saying who opens it', () => {
    show()
    const serving = screen.getByRole('region', { name: 'Teams & Rota' })
    const rota = within(serving).getByRole('button', { name: /Team Rota/ })
    expect(rota).toHaveAttribute('aria-expanded', 'false')
    expect(rota).toHaveTextContent(/things to set/)
  })

  it('unfolds a page to who can open it and what each role may do there', async () => {
    const user = show()
    await user.click(screen.getByRole('button', { name: /^Expense Claims/ }))
    expect(screen.getByRole('heading', { name: 'What people can do here' })).toBeInTheDocument()
    expect(screen.getAllByRole('list', { name: /: by role$/ }).length).toBeGreaterThanOrEqual(3)
    expect(screen.getAllByRole('combobox', { name: /— Pastor$/ }).length).toBeGreaterThan(0)
  })

  it('opens straight on the page the address asks for', () => {
    show('/settings/access?tab=page&page=/expenses')
    expect(screen.getByRole('button', { name: /^Expense Claims/ })).toHaveAttribute('aria-expanded', 'true')
  })

  it('narrows every row to one role', async () => {
    const user = show('/settings/access?tab=page&page=/expenses')
    await chooseOption(user, screen.getByRole('combobox', { name: 'Show which role' }), 'Pastor')
    expect(screen.queryAllByRole('combobox', { name: /— Team Head$/ })).toHaveLength(0)
    expect(screen.getAllByRole('combobox', { name: /— Pastor$/ }).length).toBeGreaterThan(0)
  })

  it('saves nothing until Save, then the cell that changed', async () => {
    const user = show('/settings/access?tab=page&page=/expenses')
    const cell = screen.getAllByRole('combobox', { name: /— Pastor$/ })[0]
    const label = cell.getAttribute('aria-label')!
    const now = cell.textContent ?? ''
    await chooseOption(user, cell, now.includes('All') || now.includes('Yes') ? /No|None/ : /All|Yes/)
    expect(rpc).not.toHaveBeenCalled()
    expect(screen.getByRole('list', { name: 'Changes to save' })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Save permissions' }))
    expect(rpc).toHaveBeenCalledWith('set_permissions', expect.anything())
    expect(label).toMatch(/— Pastor$/)
  })
})
