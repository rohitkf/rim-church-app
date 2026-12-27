import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { todayIso } from '../lib/monthGrid'
import { pickDate } from '../test/pickers'
import { InventoryPage } from './InventoryPage'
import { InventoryIndexPage } from './InventoryIndexPage'

const state = vi.hoisted(() => ({
  items: [] as Record<string, unknown>[],
  itemsFail: false,
  refuse: null as string | null,
  rpcs: [] as { fn: string; args: unknown }[],
  orphans: [] as { bucket: string; name: string }[],
  removed: [] as { bucket: string; names: string[] }[],
  viewAs: null as unknown,
}))

vi.mock('../auth/AuthContext', () => ({ useAuth: () => ({ isAdmin: true, viewAs: state.viewAs, session: { user: { id: 'me' } } }) }))
vi.mock('../components/PurchaseRequests', () => ({ PurchaseRequests: () => null }))

const team = { id: 'd1', name: 'Media', handbook_url: null, color: null, is_service_flow: false, is_worship: false, created_at: '2026-01-01T00:00:00Z', updated_at: '2026-01-01T00:00:00Z' }

vi.mock('../lib/supabaseClient', () => {
  const answer = (table: string) => {
    if (table === 'departments') return { data: [team], error: null }
    if (table === 'inventory_items') return state.itemsFail ? { data: null, error: { message: 'boom' } } : { data: state.items, error: null }
    return { data: [], error: null }
  }
  const chain = (result: { data: unknown[] | null; error: unknown }) => {
    const c: Record<string, unknown> = {}
    for (const step of ['select', 'eq', 'order', 'range', 'in', 'is', 'not', 'limit']) c[step] = () => c
    c.maybeSingle = () => Promise.resolve({ data: result.data?.[0] ?? null, error: result.error })
    c.then = (...a: Parameters<Promise<unknown>['then']>) => Promise.resolve(result).then(...a)
    const written = () => ({ eq: () => Promise.resolve({ error: state.refuse ? { code: 'P0001', message: state.refuse } : null }) })
    c.update = written
    c.delete = written
    return c
  }
  return {
    supabase: {
      from: (table: string) => chain(answer(table)),
      rpc: (fn: string, args: unknown) => {
        state.rpcs.push({ fn, args })
        return Promise.resolve({ data: fn === 'team_file_orphans' ? state.orphans : null, error: null })
      },
      storage: { from: (bucket: string) => ({ remove: (names: string[]) => (state.removed.push({ bucket, names }), Promise.resolve({ data: names, error: null })) }) },
    },
  }
})

const item = (over: Record<string, unknown> = {}) => ({
  id: 'i1', department_id: 'd1', name: 'Camera', status: null, last_checked: null, category: null, category_id: null, kind: 'asset', item_status: 'in_service', asset_tag: 'MED-CAM-0001',
  quantity: 1, reorder_level: null, estimated_cost: 900, location: null, brand: null, model: null, serial_number: null, product_url: null, held_by: null,
  checked_out_at: null, due_back: null, last_audited_at: null, holder: null, created_at: '2026-01-01T00:00:00Z', updated_at: '2026-01-01T00:00:00Z', ...over,
})

function show(at: string) {
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <MemoryRouter initialEntries={[at]}>
        <Routes>
          <Route path="/inventory" element={<InventoryIndexPage />} />
          <Route path="/inventory/:id" element={<InventoryPage />} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  )
  return userEvent.setup()
}
/** The register draws each row twice, a card and a table row; the first of a button is enough. */
const press = async (user: ReturnType<typeof userEvent.setup>, name: string) => user.click((await screen.findAllByRole('button', { name }))[0])

beforeEach(() => {
  Object.assign(state, { items: [item()], itemsFail: false, refuse: null, rpcs: [], orphans: [], removed: [], viewAs: null })
})

describe('a team’s register', () => {
  it.each(['retired', 'in_repair', 'missing'])('puts something %s back in service', async (item_status) => {
    state.items = [item({ item_status })]
    const user = show('/inventory/d1')
    await press(user, 'Back in service')
    expect(state.rpcs).toContainEqual({ fn: 'inventory_set_status', args: { item_id: 'i1', new_status: 'in_service' } })
  })

  it('asks for a return day at Sign out, and sends it', async () => {
    const user = show('/inventory/d1')
    await press(user, 'Sign out')
    expect(state.rpcs).toEqual([])
    const asked = screen.getByRole('dialog', { name: 'Sign out Camera' })
    await pickDate(user, within(asked).getByRole('button', { name: 'Back by' }), todayIso())
    await user.click(within(asked).getByRole('button', { name: 'Sign it out' }))
    expect(state.rpcs).toEqual([{ fn: 'inventory_check_out', args: { item_id: 'i1', due: todayIso() } }])
  })

  it('signs out with no day when none is given, and marks one missing', async () => {
    const user = show('/inventory/d1')
    await press(user, 'Sign out')
    await user.click(screen.getByRole('button', { name: 'Sign it out' }))
    await press(user, 'Mark missing')
    expect(state.rpcs).toEqual([
      { fn: 'inventory_check_out', args: { item_id: 'i1', due: null } },
      { fn: 'inventory_set_status', args: { item_id: 'i1', new_status: 'missing' } },
    ])
  })

  it('says why an edit or a delete was refused inside its own window', async () => {
    state.refuse = 'That item is on a claim.'
    const user = show('/inventory/d1')
    await press(user, 'Edit')
    const edit = screen.getByRole('dialog', { name: 'Edit Camera' })
    await user.click(within(edit).getByRole('button', { name: /Save changes/ }))
    expect(await within(edit).findByRole('alert')).toHaveTextContent('That item is on a claim.')
    await user.click(within(edit).getByRole('button', { name: 'Cancel' }))

    await press(user, 'Delete')
    const gone = screen.getByRole('dialog', { name: 'Remove Camera?' })
    await user.click(within(gone).getByRole('button', { name: 'Delete for good' }))
    expect(await within(gone).findByRole('alert')).toHaveTextContent('That item is on a claim.')
  })
})

describe('every team’s register', () => {
  it('says the items could not be read, and gives no figure for them', async () => {
    state.itemsFail = true
    show('/inventory')
    expect(await screen.findByRole('button', { name: /try again/i })).toBeInTheDocument()
    expect(screen.queryByText('£0')).not.toBeInTheDocument()
    expect(screen.queryByText(/0 items/)).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Export' })).toBeDisabled()
  })

  it('takes away the files the database names', async () => {
    state.orphans = [{ bucket: 'inventory-docs', name: 'a/b/1.pdf' }, { bucket: 'purchase-files', name: 'c/2.pdf' }]
    show('/inventory')
    await waitFor(() => expect(state.removed).toEqual([{ bucket: 'inventory-docs', names: ['a/b/1.pdf'] }, { bucket: 'purchase-files', names: ['c/2.pdf'] }]))
  })

  it('sweeps nothing in a preview', async () => {
    state.viewAs = { profile: 'member' }
    show('/inventory')
    expect(await screen.findByText('1 item')).toBeInTheDocument()
    expect(state.rpcs.map((r) => r.fn)).not.toContain('team_file_orphans')
  })
})
