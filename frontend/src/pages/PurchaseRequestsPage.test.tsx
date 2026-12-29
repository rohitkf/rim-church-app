import { beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { PurchaseRequestsPage } from './PurchaseRequestsPage'
import type { Purchase } from '../lib/purchases'

const state = vi.hoisted(() => ({ rows: [] as unknown[], caps: [] as string[], viewAs: null as unknown }))
vi.mock('../auth/AuthContext', () => ({ useAuth: () => ({ session: { user: { id: 'me' } }, isAdmin: false, isSuperAdmin: false, hasRole: () => false, ledDepartmentIds: [], viewAs: state.viewAs }) }))
vi.mock('../lib/usePermissions', () => ({ PERMISSIONS_KEY: ['p'], usePermissions: () => ({ can: (c: string) => state.caps.includes(c), grants: [] }) }))
vi.mock('../lib/queries', () => ({ fetchDepartments: async () => [{ id: 'media', name: 'Media' }] }))
vi.mock('../lib/purchases', async (original) => ({ ...(await original<typeof import('../lib/purchases')>()), fetchPurchases: async () => state.rows }))
vi.mock('../lib/supabaseClient', () => ({ supabase: { from: () => ({}), rpc: async () => ({ data: [], error: null }) } }))

const row = (over: Partial<Purchase>): Purchase => ({
  id: 'a', department_id: 'media', requested_by: 'u2', item_name: 'Radio mic', kind: 'asset', quantity: 1, estimated_cost: 120, product_url: null, reason: 'Broken', decision_note: null, decided_at: null, created_at: '2026-12-01T09:00:00Z',
  inventory_item_id: null, status: 'requested', step: 'head', number: 1, specs: 'Handheld', supplier: 'Argos', insurance: 'None', responsible_id: 'b', responsible_name: 'Ben', location: 'Shelf', requester: null, decider: null, department: { name: 'Media', color: null },
  submitted_by: 'u2', submitted_at: '2026-12-02T09:00:00Z', updated_at: '2026-12-02T09:00:00.123456+00:00', question_at: null, head_at: null, head_total: null, head_url: null, head_note: null, second_at: null, second_note: null, bought_at: null, paid_total: null, bought_note: null, files: [], events: [], ...over,
})
const mine = { request_id: 'a', head_people: [], second_people: [], buy_people: [], mine: true }

beforeEach(() => window.localStorage.clear())
beforeEach(() => Object.assign(state, { caps: ['inv.purchase_ask'], viewAs: null, rows: [row({ stage: mine }), row({ id: 'b', number: 2, item_name: 'Lamp', step: 'buying' }), row({ id: 'c', number: 3, item_name: 'X'.repeat(160), step: 'bought', status: 'purchased' })] }))
function show(at = '/purchases') {
  render(
    <MemoryRouter initialEntries={[at]}>
      <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
        <PurchaseRequestsPage />
      </QueryClientProvider>
    </MemoryRouter>,
  )
  return userEvent.setup()
}

/** A request in the list, shut or open. */
const tile = (n: number) => ({ name: new RegExp(`^Purchase request ${n},`) })

describe('Purchase Requests', () => {
  it('puts what waits on you first, then what is going on, then what is finished', async () => {
    show()
    expect(within(await screen.findByRole('region', { name: 'Waiting on you' })).getByRole('button', tile(1))).toBeInTheDocument()
    expect(within(screen.getByRole('region', { name: 'In progress' })).getByRole('button', tile(2))).toBeInTheDocument()
    expect(within(screen.getByRole('region', { name: 'Finished' })).getAllByRole('article')).toHaveLength(1)
    // Every one of them is shut until it is pressed, the one waiting on them too.
    for (const t of screen.getAllByRole('button', { name: /^Purchase request/ })) expect(t).toHaveAttribute('aria-expanded', 'false')
    expect(screen.queryByText('Who requests go to')).not.toBeInTheDocument()
  })

  it('keeps teams apart under their names, or categories, or one list, as it was last left', async () => {
    state.rows = [
      row({ id: 'b', number: 2, step: 'buying', category: 'Cables' }),
      row({ id: 'd', number: 4, step: 'buying', category: 'cables', quantity: 2, department: { name: 'Worship', color: null } }),
      row({ id: 'e', number: 5, step: 'buying', department: { name: 'Worship', color: null } }),
    ]
    const user = show()
    const going = within(await screen.findByRole('region', { name: 'In progress' }))
    expect(going.getAllByRole('heading', { level: 3 }).map((h) => h.textContent)).toEqual(['Media', 'Worship'])
    expect(within(going.getByRole('region', { name: 'Worship' })).getByText('2 · £360.00')).toBeInTheDocument()
    await user.click(screen.getByRole('radio', { name: 'Category' }))
    expect(going.getAllByRole('heading', { level: 3 }).map((h) => h.textContent)).toEqual(['Cables', 'No category'])
    await user.click(screen.getByRole('radio', { name: 'One list' }))
    expect(going.queryByRole('heading', { level: 3 })).not.toBeInTheDocument()
    expect(going.getAllByRole('article')).toHaveLength(3)
    cleanup()
    show()
    expect(await screen.findByRole('radio', { name: 'One list' })).toBeChecked()
  })

  it('opens and goes to the one a bell names', async () => {
    const went = vi.fn()
    Element.prototype.scrollIntoView = went
    show('/purchases?request=b')
    expect(await screen.findByText('Lamp')).toBeVisible()
    expect(screen.getByRole('button', tile(1))).toHaveAttribute('aria-expanded', 'false')
    expect(went.mock.contexts[0]).toHaveAttribute('id', 'purchase-b')
  })

  it('shares a request by its link, for whoever can already see it', async () => {
    const user = show()
    await user.click(await screen.findByRole('button', tile(2)))
    await user.click(screen.getByRole('button', { name: 'Share purchase request 2' }))
    expect(await screen.findByText('Link copied. It opens this request for anybody who can already see it, once they are signed in.')).toBeInTheDocument()
    expect(await navigator.clipboard.readText()).toBe(`${window.location.origin}/purchases?request=b`)
  })

  it('opens a finished one from its link, with the rest shut, and says so when it is not one of theirs', async () => {
    show('/purchases?request=c')
    expect(await screen.findByRole('button', tile(3))).toHaveAttribute('aria-expanded', 'true')
    for (const n of [1, 2]) expect(screen.getByRole('button', tile(n))).toHaveAttribute('aria-expanded', 'false')
    expect(screen.queryByText(/isn’t one you can see/)).toBeNull()
    cleanup()
    show('/purchases?request=zz')
    expect(await screen.findByText(/^The purchase request that link was for isn’t one you can see/)).toBeInTheDocument()
    for (const t of screen.getAllByRole('button', { name: /^Purchase request/ })) expect(t).toHaveAttribute('aria-expanded', 'false')
  })

  it('hides in a preview what the previewed standing could not see or do', async () => {
    Object.assign(state, { viewAs: { as: 'pastor' }, caps: ['buy.purchase'] })
    show()
    expect(await screen.findByRole('button', tile(2))).toBeInTheDocument()
    expect(screen.queryByRole('button', tile(1))).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'New purchase request' })).not.toBeInTheDocument()
  })

  it('shows how a request goes to somebody with none yet, and not over a list of them', async () => {
    state.rows = []
    show()
    expect(within(await screen.findByRole('list', { name: 'How a purchase request goes' })).getAllByRole('listitem')).toHaveLength(5)
    cleanup()
    state.rows = [row({})]
    show()
    await screen.findByRole('button', tile(1))
    expect(screen.queryByRole('list', { name: 'How a purchase request goes' })).not.toBeInTheDocument()
  })

  it('shows the three lists to whoever may give out rights, and says when one is empty', async () => {
    state.caps = ['app.permissions']
    const user = show()
    await user.click(await screen.findByRole('button', { name: /Who requests go to/ }))
    for (const name of ['Secondary Approvers Nobody yet', 'Purchasing Team Nobody yet', 'Church Office Nobody yet']) await user.click(screen.getByRole('button', { name, expanded: false }))
    expect(screen.getAllByText(/^Nobody is named here\./)).toHaveLength(2)
  })
})
