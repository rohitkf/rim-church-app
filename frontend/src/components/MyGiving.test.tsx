import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MyGiving } from './MyGiving'
import { GivingRecordsPage } from '../pages/GivingRecordsPage'

/*
 * Giving records and Gift Aid (0364): a member's own, on the Giving page,
 * and the keepers' page. The database decides who may read and write; these
 * hold the screens to what it hands back.
 */

vi.mock('../auth/AuthContext', () => ({
  useAuth: () => ({ isAdmin: false, isSuperAdmin: false, session: { user: { id: 'me' } }, profile: { first_name: 'Grace', last_name: 'Oyelaran' } }),
}))

let rows: Record<string, Record<string, unknown>[]> = {}
const calls: { fn: string; args: Record<string, unknown> }[] = []
let rpcData: Record<string, unknown> = {}

vi.mock('../lib/supabaseClient', () => ({
  supabase: {
    from: (table: string) => {
      const filters: [string, unknown][] = []
      const result = () => (rows[table] ?? []).filter((r) => filters.every(([k, v]) => r[k] === v))
      const list = {
        select: () => list,
        order: () => list,
        gte: () => list,
        lte: () => list,
        eq: (k: string, v: unknown) => {
          filters.push([k, v])
          return list
        },
        then: (ok: (v: unknown) => unknown) => Promise.resolve({ data: result(), error: null }).then(ok),
        maybeSingle: () => Promise.resolve({ data: result()[0] ?? null, error: null }),
        single: () => Promise.resolve({ data: result()[0] ?? null, error: null }),
      }
      return list
    },
    rpc: (fn: string, args: Record<string, unknown>) => {
      calls.push({ fn, args })
      return Promise.resolve({ data: rpcData[fn] ?? null, error: null })
    },
  },
}))

const giver = {
  id: 'v1',
  number: 42,
  reference: 'GIVE0042',
  user_id: 'me',
  title: 'Mrs',
  first_name: 'Grace',
  last_name: 'Oyelaran',
  house: '14',
  postcode: 'SE15 4QT',
  address: null,
  email: null,
  phone: null,
  notes: null,
  created_at: '2026-04-01T00:00:00Z',
}
const gift = (id: string, pence: number, on: string, over: Record<string, unknown> = {}) => ({
  id,
  giver_id: 'v1',
  amount_pence: pence,
  given_on: on,
  method: 'bank',
  fund: 'Tithe',
  aidable: true,
  note: null,
  bank_text: null,
  claim_id: null,
  created_at: `${on}T10:00:00Z`,
  ...over,
})
const thisYear = () => {
  const d = new Date()
  const start = d.getMonth() > 3 || (d.getMonth() === 3 && d.getDate() >= 6) ? d.getFullYear() : d.getFullYear() - 1
  return `${start}-04-10`
}

beforeEach(() => {
  rows = {}
  calls.length = 0
  rpcData = { gift_aid_wording: 'I want to Gift Aid my donation and any donations I make in the future to the church.' }
})

function show(ui: React.ReactNode) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(
    <QueryClientProvider client={client}>
      <MemoryRouter>{ui}</MemoryRouter>
    </QueryClientProvider>,
  )
  return userEvent.setup()
}

describe('your own giving', () => {
  it('puts nobody on the records for opening the page, and makes a reference when asked', async () => {
    const user = show(<MyGiving />)
    await user.click(await screen.findByRole('button', { name: 'Get my giving reference' }))
    expect(calls.map((c) => c.fn)).toEqual(['giving_me'])
  })

  it('shows the reference to put on a transfer, and what was given this tax year', async () => {
    rows = { givers: [giver], gifts: [gift('g1', 5000, thisYear()), gift('g2', 2500, thisYear(), { claim_id: 'c1' })], gift_aid_declarations: [] }
    show(<MyGiving />)
    expect(await screen.findByText('GIVE0042')).toBeInTheDocument()
    expect(screen.getByText(/£75\.00 in 2 gifts\. Gift Aid of £6\.25 has been claimed on it\./)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Download my statement' })).toBeEnabled()
  })

  it('asks for the house and postcode HMRC needs before making a declaration', async () => {
    const user = show(<MyGiving />)
    await user.click(await screen.findByRole('button', { name: 'Make a Gift Aid declaration' }))
    // Filled from the profile.
    expect(screen.getByRole('textbox', { name: 'First name' })).toHaveValue('Grace')
    await screen.findByText(/I want to Gift Aid my donation/)
    await user.click(screen.getByRole('button', { name: 'I agree: make my declaration' }))
    expect(screen.getByRole('alert')).toHaveTextContent('house name or number and your postcode')
    await user.type(screen.getByRole('textbox', { name: 'House name or number' }), '14')
    await user.type(screen.getByRole('textbox', { name: 'Postcode' }), 'se15 4qt')
    await user.click(screen.getByRole('button', { name: 'I agree: make my declaration' }))
    await waitFor(() => expect(calls.find((c) => c.fn === 'gift_aid_declare_mine')).toBeTruthy())
    expect(calls.find((c) => c.fn === 'gift_aid_declare_mine')?.args).toMatchObject({ p_first: 'Grace', p_last: 'Oyelaran', p_house: '14', p_postcode: 'se15 4qt', p_past: true })
  })

  it('says a declaration is in place, and lets it be cancelled', async () => {
    rows = {
      givers: [giver],
      gifts: [],
      gift_aid_declarations: [{ id: 'd1', giver_id: 'v1', made_on: '2026-05-01', covers_from: '2022-05-01', how: 'app', wording: 'I want to Gift Aid…', cancelled_on: null }],
    }
    const user = show(<MyGiving />)
    expect(await screen.findByText(/You have a Gift Aid declaration/)).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Cancel my declaration' }))
    await user.click(screen.getByRole('button', { name: 'Cancel it' }))
    await waitFor(() => expect(calls.map((c) => c.fn)).toContain('gift_aid_cancel_mine'))
  })
})

describe('the giving records', () => {
  beforeEach(() => {
    const on = thisYear()
    rows = {
      givers: [giver, { ...giver, id: 'v2', number: 43, reference: 'GIVE0043', user_id: null, first_name: 'Tobi', last_name: 'Ade', title: null, house: null, postcode: null }],
      gifts: [gift('g1', 5000, on), gift('g2', 2000, on, { giver_id: 'v2', method: 'cash', fund: 'Offering' }), gift('g3', 1000, on, { giver_id: null, bank_text: 'J SMITH' })],
      gift_aid_declarations: [{ id: 'd1', giver_id: 'v1', made_on: '2026-05-01', covers_from: '2022-05-01', how: 'app', wording: 'I want to Gift Aid…', cancelled_on: null }],
      gift_aid_claims: [],
    }
    rpcData.gift_aid_standings = [
      { gift_id: 'g1', standing: 'claimable' },
      { gift_id: 'g2', standing: 'no_declaration' },
      { gift_id: 'g3', standing: 'no_giver' },
    ]
  })

  it('adds the year up', async () => {
    show(<GivingRecordsPage />)
    expect(await screen.findByText('3 gifts')).toBeInTheDocument()
    expect(screen.getAllByText('£80.00').length).toBeGreaterThan(0)
    // Gift Aid at 25p in the pound on what can be claimed.
    expect(screen.getByText('£12.50')).toBeInTheDocument()
    expect(screen.getByText('1 gifts not matched yet')).toBeInTheDocument()
    expect(screen.getByText(/1 gift: nobody matched yet/)).toBeInTheDocument()
  })

  it('lists the gifts, and the givers with what each gave', async () => {
    const user = show(<GivingRecordsPage />)
    await screen.findByText('3 gifts')
    await user.click(screen.getByRole('tab', { name: 'Gifts' }))
    expect(screen.getByText('J SMITH')).toBeInTheDocument()
    await user.click(screen.getByRole('tab', { name: 'Givers' }))
    expect(screen.getByText('Mrs Grace Oyelaran')).toBeInTheDocument()
    expect(screen.getByText('No Gift Aid')).toBeInTheDocument()
  })

  it('makes a claim of what can be claimed', async () => {
    const user = show(<GivingRecordsPage />)
    await screen.findByText('3 gifts')
    await user.click(screen.getByRole('tab', { name: 'Gift Aid' }))
    expect(screen.getByText('1 gift, £50.00: Gift Aid of £12.50.')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Make the claim' }))
    await waitFor(() => expect(calls.map((c) => c.fn)).toContain('gift_aid_claim_make'))
  })
})
