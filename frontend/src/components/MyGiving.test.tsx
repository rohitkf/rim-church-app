import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MyGiving, MyGivingReference } from './MyGiving'
import { GivingRecordsPage } from '../pages/GivingRecordsPage'
import { isoDay, recentTaxYears } from '../lib/givingRecords'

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
      const filters: ((r: Record<string, unknown>) => boolean)[] = []
      let page: [number, number] = [0, 999]
      const result = () => (rows[table] ?? []).filter((r) => filters.every((f) => f(r))).slice(page[0], Math.min(page[1] + 1, page[0] + 1000))
      const list = {
        select: () => list,
        order: () => list,
        gte: (k: string, v: string) => {
          filters.push((r) => String(r[k]) >= v)
          return list
        },
        lte: (k: string, v: string) => {
          filters.push((r) => String(r[k]) <= v)
          return list
        },
        eq: (k: string, v: unknown) => {
          filters.push((r) => r[k] === v)
          return list
        },
        // The API never hands back more than a thousand rows in one answer.
        range: (a: number, b: number) => {
          page = [a, b]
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
      const data = rpcData[fn] ?? null
      if (!Array.isArray(data)) return Promise.resolve({ data, error: null })
      let page: [number, number] = [0, 999]
      const list = {
        order: () => list,
        range: (a: number, b: number) => {
          page = [a, b]
          return list
        },
        then: (ok: (v: unknown) => unknown) => Promise.resolve({ data: data.slice(page[0], Math.min(page[1] + 1, page[0] + 1000)), error: null }).then(ok),
      }
      return list
    },
  },
}))

const giver = {
  id: 'v1',
  number: 42,
  reference: 'RIM-0042',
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
    const user = show(<MyGivingReference />)
    expect(await screen.findByText('Get your reference before you give')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Get my giving reference' }))
    expect(calls.map((c) => c.fn)).toEqual(['giving_me'])
  })

  it('shows the reference to put on a transfer, and what was given this tax year', async () => {
    rows = { givers: [giver], gifts: [gift('g1', 5000, thisYear()), gift('g2', 2500, thisYear(), { claim_id: 'c1' })], gift_aid_declarations: [] }
    show(
      <>
        <MyGivingReference />
        <MyGiving />
      </>,
    )
    expect(await screen.findByText('RIM-0042')).toBeInTheDocument()
    expect(screen.getByText('Use this reference for your tithes and offerings')).toBeInTheDocument()
    expect(screen.getByText(/type this as the payment reference/)).toBeInTheDocument()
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

  // 0390. The Owner, 10 December 2026, sent HMRC's Gift Aid page "to see if we missed anything or not".
  const daysAgo = (n: number) => new Date(Date.now() - n * 86400e3).toISOString().slice(0, 10)
  const declared = (over: Record<string, unknown> = {}) => ({
    id: 'd1', giver_id: 'v1', made_on: daysAgo(30), covers_from: daysAgo(30), how: 'app', wording: 'I want to Gift Aid…', cancelled_on: null, written_sent_on: null, confirmed_on: null, ...over,
  })

  it('says what HMRC’s own form says: why the address is asked, and what a higher-rate taxpayer does', async () => {
    const user = show(<MyGiving />)
    await user.click(await screen.findByRole('button', { name: 'Make a Gift Aid declaration' }))
    expect(screen.getByText(/Gift Aid is claimed from the tax you pay in the current tax year/)).toHaveTextContent('your home address, which is how it knows you as a UK taxpayer')
    expect(screen.getByText(/If you pay Income Tax at the higher or additional rate/)).toHaveTextContent('Self Assessment tax return, or ask HMRC to adjust your tax code')
    expect(screen.getByText(/Tell the church if you want to cancel this declaration, change your name or home address/)).toBeInTheDocument()
  })

  it('lets somebody living outside the UK declare: the address in full, and the words say non-UK donor', async () => {
    const user = show(<MyGiving />)
    await user.click(await screen.findByRole('button', { name: 'Make a Gift Aid declaration' }))
    await user.click(screen.getByRole('combobox', { name: 'Where your home is' }))
    await user.click(screen.getByRole('option', { name: 'Outside the UK' }))
    expect(screen.getByText(/You can still Gift Aid if you pay UK Income Tax or Capital Gains Tax/)).toBeInTheDocument()
    // The wording is asked for again, as a non-UK donor's.
    await waitFor(() => expect(calls.some((c) => c.fn === 'gift_aid_wording' && c.args.p_non_uk === true)).toBe(true))
    await user.type(screen.getByRole('textbox', { name: 'House name or number' }), '12 Rue A')
    await user.click(screen.getByRole('button', { name: 'I agree: make my declaration' }))
    expect(screen.getByRole('alert')).toHaveTextContent('the rest of your home address')
    await user.type(screen.getByRole('textbox', { name: /^Rest of your address/ }), 'Lyon')
    await user.type(screen.getByRole('textbox', { name: 'Postal or ZIP code' }), '69001')
    await user.type(screen.getByRole('textbox', { name: 'Country' }), 'France')
    await user.click(screen.getByRole('button', { name: 'I agree: make my declaration' }))
    await waitFor(() => expect(calls.find((c) => c.fn === 'gift_aid_declare_mine')).toBeTruthy())
    expect(calls.find((c) => c.fn === 'gift_aid_declare_mine')?.args).toMatchObject({ p_house: '12 Rue A', p_postcode: '69001', p_residence: 'abroad', p_address: 'Lyon', p_country: 'France' })
  })

  it('asks no postcode of the Channel Islands or the Isle of Man, and sends none', async () => {
    const user = show(<MyGiving />)
    await user.click(await screen.findByRole('button', { name: 'Make a Gift Aid declaration' }))
    await user.click(screen.getByRole('combobox', { name: 'Where your home is' }))
    await user.click(screen.getByRole('option', { name: 'Channel Islands or Isle of Man' }))
    expect(screen.queryByRole('textbox', { name: /Postcode|ZIP/ })).toBeNull()
    expect(screen.getByText(/No postcode is asked for/)).toBeInTheDocument()
    await user.type(screen.getByRole('textbox', { name: 'House name or number' }), 'La Maison')
    await user.type(screen.getByRole('textbox', { name: /^Rest of your address/ }), 'St Helier, Jersey')
    await user.click(screen.getByRole('button', { name: 'I agree: make my declaration' }))
    await waitFor(() => expect(calls.find((c) => c.fn === 'gift_aid_declare_mine')).toBeTruthy())
    expect(calls.find((c) => c.fn === 'gift_aid_declare_mine')?.args).toMatchObject({ p_residence: 'islands', p_postcode: null, p_country: null })
  })

  it('asks once a year whether the declaration is still right, and one press answers', async () => {
    rows = { givers: [giver], gifts: [], gift_aid_declarations: [declared({ made_on: daysAgo(400), covers_from: daysAgo(400) })] }
    const user = show(<MyGiving />)
    const ask = await screen.findByRole('group', { name: 'Is your declaration still right?' })
    expect(ask).toHaveTextContent('you pay at least as much Income Tax or Capital Gains Tax as the Gift Aid claimed on your gifts')
    await user.click(screen.getByRole('button', { name: 'Yes, still right' }))
    await waitFor(() => expect(calls.map((c) => c.fn)).toContain('gift_aid_confirm_mine'))
  })

  it('does not ask within the year, and still lets a name or address be put right', async () => {
    rows = { givers: [giver], gifts: [], gift_aid_declarations: [declared()] }
    const user = show(<MyGiving />)
    await screen.findByText(/You have a Gift Aid declaration/)
    expect(screen.queryByRole('group', { name: 'Is your declaration still right?' })).toBeNull()
    await user.click(screen.getByRole('button', { name: 'Change my name or address' }))
    // The declaration stands: nothing new is agreed to.
    expect(screen.getByText(/Your declaration stays as it is/)).toBeInTheDocument()
    const house = screen.getByRole('textbox', { name: 'House name or number' })
    await user.clear(house)
    await user.type(house, '9')
    await user.click(screen.getByRole('button', { name: 'Save my details' }))
    await waitFor(() => expect(calls.find((c) => c.fn === 'gift_aid_declare_mine')).toBeTruthy())
    expect(calls.find((c) => c.fn === 'gift_aid_declare_mine')?.args).toMatchObject({ p_house: '9', p_postcode: 'SE15 4QT', p_residence: 'uk' })
  })

  it('says a declaration made out loud waits for its written record', async () => {
    rows = { givers: [giver], gifts: [], gift_aid_declarations: [declared({ how: 'spoken' })] }
    show(<MyGiving />)
    expect(await screen.findByText(/You made it out loud\. HMRC counts it once the church has sent you a written record/)).toBeInTheDocument()
  })

  it('says cancelling one made out loud, within 30 days of its record, is as if it was never made', async () => {
    rows = { givers: [giver], gifts: [], gift_aid_declarations: [declared({ how: 'spoken', written_sent_on: isoDay(new Date()) })] }
    const user = show(<MyGiving />)
    await user.click(await screen.findByRole('button', { name: 'Cancel my declaration' }))
    expect(screen.getByRole('alertdialog')).toHaveTextContent('It is as if you had never made it')
  })
})

describe('the giving records', () => {
  beforeEach(() => {
    const on = thisYear()
    rows = {
      givers: [giver, { ...giver, id: 'v2', number: 43, reference: 'RIM-0043', user_id: null, first_name: 'Tobi', last_name: 'Ade', title: null, house: null, postcode: null }],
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
    expect(await screen.findByText('1 gift, £50.00: Gift Aid of £12.50.')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Make the claim' }))
    await waitFor(() => expect(calls.map((c) => c.fn)).toContain('gift_aid_claim_make'))
  })

  it('counts what a claim would take in from the records, not from the tax year on screen', async () => {
    const user = show(<GivingRecordsPage />)
    await screen.findByText('3 gifts')
    // Given between the two days, and on the records since the page was opened.
    rows.gifts.push(gift('g4', 3000, thisYear()))
    rpcData.gift_aid_standings = [...(rpcData.gift_aid_standings as object[]), { gift_id: 'g4', standing: 'claimable' }]
    await user.click(screen.getByRole('tab', { name: 'Gift Aid' }))
    expect(await screen.findByText('2 gifts, £80.00: Gift Aid of £20.00.')).toBeInTheDocument()
  })

  it('starts the days again when another tax year is chosen', async () => {
    const user = show(<GivingRecordsPage />)
    await screen.findByText('3 gifts')
    await user.click(screen.getByRole('tab', { name: 'Gift Aid' }))
    await screen.findByText('1 gift, £50.00: Gift Aid of £12.50.')
    const [now, before] = recentTaxYears(isoDay(new Date()))
    const choose = async (label: string) => {
      await user.click(screen.getByRole('combobox', { name: 'Tax year' }))
      await user.click(screen.getByRole('option', { name: label }))
    }
    const asked = () => calls.filter((c) => c.fn === 'gift_aid_standings').at(-1)?.args
    await choose(before.label)
    await waitFor(() => expect(asked()).toEqual({ p_from: before.from, p_to: before.to }))
    // Back to a year already read: nothing is loading, and the days still follow it.
    await choose(now.label)
    expect(await screen.findByText('1 gift, £50.00: Gift Aid of £12.50.')).toBeInTheDocument()
  })

  it('adds up every gift of a year with more than one answer holds', async () => {
    rows.gifts = Array.from({ length: 1203 }, (_, i) => gift(`m${i}`, 100, thisYear()))
    rpcData.gift_aid_standings = rows.gifts.map((g) => ({ gift_id: g.id, standing: 'claimable' }))
    const user = show(<GivingRecordsPage />)
    expect(await screen.findByText('1203 gifts')).toBeInTheDocument()
    await user.click(screen.getByRole('tab', { name: 'Gift Aid' }))
    expect(await screen.findByText('1203 gifts, £1,203.00: Gift Aid of £300.75.')).toBeInTheDocument()
  })
})
