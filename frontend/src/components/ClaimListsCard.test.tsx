import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { ClaimListsCard } from './ClaimListsCard'

/* Who a claim goes to after its team's Head (0420): two rights, kept as lists by whoever may give rights out. */

const state = vi.hoisted(() => ({ caps: [] as string[] }))
vi.mock('../auth/AuthContext', () => ({ useAuth: () => ({ isAdmin: true }) }))
vi.mock('../lib/usePermissions', () => ({ PERMISSIONS_KEY: ['p'], usePermissions: () => ({ can: (c: string) => state.caps.includes(c), grants: [] }) }))
vi.mock('../lib/queries', () => ({ fetchDepartments: async () => [] }))
vi.mock('../lib/supabaseClient', () => ({ supabase: { from: () => ({}), rpc: async () => ({ data: [], error: null }) } }))

const show = () =>
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <ClaimListsCard />
    </QueryClientProvider>,
  )

describe('who claims go to', () => {
  beforeEach(() => {
    state.caps = ['claims.decide', 'claims.handle']
  })

  it('is not for a final approver who may not give rights out', () => {
    const { container } = show()
    expect(container).toBeEmptyDOMElement()
  })

  it('keeps the final approvers and the accounts, and says they see bank details', async () => {
    state.caps = ['app.permissions']
    show()
    const user = userEvent.setup()
    await user.click(screen.getByRole('button', { name: /Who claims go to/ }))
    // Each list is one line, saying who is on it, until it is pressed.
    const lists = ['Final approvers Nobody yet', 'Accounts Nobody yet'].map((name) => screen.getByRole('button', { name, expanded: false }))
    expect(screen.queryByText(/bank details/)).not.toBeInTheDocument()
    for (const list of lists) await user.click(list)
    expect(screen.getAllByText(/see every claim with its bank details/)).toHaveLength(2)
    expect(screen.getAllByText(/^Nobody is named here\./)).toHaveLength(2)
  })
})
