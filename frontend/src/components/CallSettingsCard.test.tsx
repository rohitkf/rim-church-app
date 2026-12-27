import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { CallSettingsCard } from './CallSettingsCard'

/*
 * Settings › Call Requests. The database lets only whoever oversees calls
 * change the categories, and turns anybody else's change down without a
 * word, so nobody else is offered them.
 */
const rights = vi.hoisted(() => new Set<string>())
vi.mock('../lib/usePermissions', () => ({ usePermissions: () => ({ can: (right: string) => rights.has(right) }) }))
vi.mock('../auth/AuthContext', () => ({ useAuth: () => ({ isAdmin: false }) }))
vi.mock('../lib/queries', () => ({ fetchDepartments: () => Promise.resolve([]) }))
vi.mock('../lib/callRequests', async (orig) => ({ ...(await orig<typeof import('../lib/callRequests')>()), fetchCallCategories: () => Promise.resolve([]) }))
vi.mock('../lib/useGrantList', () => ({
  useGrantList: () => ({ working: { teams: [], people: [] }, set: () => {}, changes: [], changed: false, saving: false, saved: false, error: null, save: () => Promise.resolve() }),
}))
vi.mock('./AudienceEditor', () => ({ AudienceEditor: () => null }))
vi.mock('./GrantEffects', () => ({ GrantEffects: () => null }))

const show = () =>
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <CallSettingsCard />
    </QueryClientProvider>,
  )

beforeEach(() => rights.clear())

describe('the call categories', () => {
  it('are not offered to somebody given Permissions alone, who can still say who helps', () => {
    rights.add('app.permissions')
    show()
    expect(screen.getByText('Who a call can be handed to')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Add a category' })).toBeNull()
  })

  it('are offered to whoever oversees calls', () => {
    rights.add('calls.oversee')
    show()
    expect(screen.getByRole('button', { name: 'Add a category' })).toBeInTheDocument()
  })
})
