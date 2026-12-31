import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { PurchaseRequests } from './PurchaseRequests'
import type { PurchaseRequest } from '../lib/purchaseRequest'

/* A team's wishlist, now that a purchase goes in steps (0417). */

const state = vi.hoisted(() => ({ rows: [] as unknown[], caps: [] as string[], updates: [] as unknown[] }))
vi.mock('../auth/AuthContext', () => ({ useAuth: () => ({ isAdmin: false, session: { user: { id: 'me' } } }) }))
vi.mock('../lib/usePermissions', () => ({ usePermissions: () => ({ can: (c: string) => state.caps.includes(c) }) }))
vi.mock('../lib/useTeamStyle', () => ({ useTeamStyle: () => ({ teamStyle: 'solid' }) }))
vi.mock('../lib/purchaseRequest', async (original) => ({ ...(await original<typeof import('../lib/purchaseRequest')>()), fetchRequests: async () => state.rows }))
vi.mock('../lib/supabaseClient', () => {
  const chain: Record<string, unknown> = { select: () => chain, order: () => chain, eq: () => chain, then: (ok: (v: unknown) => unknown) => Promise.resolve({ data: [], error: null }).then(ok) }
  return { supabase: { from: () => ({ ...chain, update: (row: unknown) => (state.updates.push(row), chain) }) } }
})

const row = (over: Partial<PurchaseRequest>): PurchaseRequest => ({
  id: 'r1', department_id: 'media', requested_by: 'u2', item_name: 'Radio mic', kind: 'asset', quantity: 1, estimated_cost: 120, product_url: null, reason: null, decision_note: null, decided_at: null,
  created_at: '2026-12-01T09:00:00Z', inventory_item_id: null, status: 'requested', requester: { first_name: 'Asha', last_name: 'Mathew' }, decider: null, department: { name: 'Media', color: null }, ...over,
})

beforeEach(() => Object.assign(state, { rows: [], updates: [], caps: ['inv.purchase_ask', 'inv.purchase_decide'] }))
function show() {
  render(
    <MemoryRouter>
      <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
        <PurchaseRequests departmentId="media" departmentName="Media" />
      </QueryClientProvider>
    </MemoryRouter>,
  )
  return userEvent.setup()
}

describe('the wishlist', () => {
  it('turns a wish into a purchase request, or declines it, and approves nothing by itself', async () => {
    state.rows = [row({})]
    const user = show()
    // A no is two presses now (0465): the first opens the line to say why, and a reason is theirs to leave out.
    await user.click(await screen.findByRole('button', { name: 'Decline Radio mic' }))
    expect(state.updates).toEqual([])
    expect(screen.getByRole('textbox', { name: 'Why not?' })).toHaveAccessibleDescription('Whoever asked will see this. You can leave it empty.')
    await user.click(screen.getByRole('button', { name: 'Decline Radio mic' }))
    await waitFor(() => expect(state.updates).toEqual([{ status: 'declined' }]))
    expect(screen.queryByRole('button', { name: /^Approve|Bought it/ })).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Turn into a purchase request: Radio mic' }))
    expect(within(screen.getByRole('dialog')).getByRole('textbox', { name: /What is needed/ })).toHaveValue('Radio mic')
  })

  it('declines a wish with a reason, and shows it to whoever reads the wish', async () => {
    state.rows = [row({}), row({ id: 'r2', item_name: 'Tripod', status: 'declined', decision_note: ' We have two in the cupboard ', decider: { first_name: 'Ben', last_name: 'Head' } }), row({ id: 'r3', item_name: 'Cable', status: 'declined', decider: { first_name: 'Ben', last_name: 'Head' } })]
    const user = show()
    await user.click(await screen.findByRole('button', { name: 'Decline Radio mic' }))
    await user.type(screen.getByRole('textbox', { name: 'Why not?' }), '  Over this year’s budget  ')
    await user.click(screen.getByRole('button', { name: 'Decline Radio mic' }))
    await waitFor(() => expect(state.updates).toEqual([{ status: 'declined', decision_note: 'Over this year’s budget' }]))
    await user.click(screen.getByRole('button', { name: /Show what has been decided/ }))
    const said = (words: RegExp) => screen.getAllByText((_text, el) => el?.tagName === 'SPAN' && words.test((el.textContent ?? '').replace(/\s+/g, ' ').trim()))
    expect(said(/^Declined by Ben Head: “We have two in the cupboard”$/)).toHaveLength(1)
    // One declined with no reason says only who.
    expect(said(/^Declined by Ben Head$/)).toHaveLength(1)
  })

  it('shows a sent one by its step, with the way to it and nothing to change here', async () => {
    state.rows = [row({ step: 'second', number: 7 })]
    show()
    expect(await screen.findByText('Waiting for approval')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'See the request for Radio mic' })).toHaveAttribute('href', '/purchases?request=r1')
    expect(screen.getByText('Nothing on the wishlist.')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Edit|Remove|Decline|Turn into/ })).not.toBeInTheDocument()
  })

  it('still reads one agreed or bought before there were steps', async () => {
    state.rows = [row({ status: 'approved' }), row({ id: 'r2', item_name: 'Cable', status: 'purchased' })]
    const user = show()
    expect(await screen.findByText('approved')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Turn into a purchase request: Radio mic' })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: /Show what has been decided/ }))
    expect(screen.getByText('purchased')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Turn into a purchase request: Cable' })).not.toBeInTheDocument()
  })

  it('lets anybody on the team turn a wish into a request, and only a Head decline it', async () => {
    state.caps = ['inv.purchase_ask']
    state.rows = [row({})]
    show()
    expect(await screen.findByRole('button', { name: /^Turn into/ })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /^Decline/ })).not.toBeInTheDocument()
  })
})
