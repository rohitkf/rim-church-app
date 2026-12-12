import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { SmallDonations } from './SmallDonations'
import { taxYearOf } from '../lib/givingRecords'
import type { Collection, SmallClaim, SmallDonations as Book, SmallYear } from '../lib/smallDonations'

/*
 * The Gift Aid Small Donations Scheme (0391). The Owner, 10 December 2026:
 * "build all four gaps". HMRC lets a charity claim 25% on cash and
 * contactless gifts of £30 or less with no declaration; the app had a line
 * saying to ask an accountant.
 */
const state = vi.hoisted(() => ({ book: null as unknown, calls: [] as unknown[][] }))

vi.mock('../lib/useErrorText', () => ({ useErrorText: () => (_e: unknown, fallback: string) => fallback }))
vi.mock('../lib/toast', () => ({ showToast: () => undefined }))
vi.mock('../lib/smallDonations', async (original) => {
  const real = await original<typeof import('../lib/smallDonations')>()
  const record =
    (name: string) =>
    (...args: unknown[]) => {
      state.calls.push([name, ...args])
      return Promise.resolve('new')
    }
  return {
    ...real,
    fetchSmallDonations: () => Promise.resolve(state.book),
    saveCollection: record('save'),
    removeCollection: record('remove'),
    makeSmallClaim: record('claim'),
    undoSmallClaim: record('undo'),
    markSmallClaimSent: record('sent'),
  }
})

const isoToday = () => {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}
const year = taxYearOf(isoToday())

const sums = (over: Partial<SmallYear> = {}): SmallYear => ({
  tax_year: year.start, collected: 0, waiting: 0, ready: 0, ready_collections: 0, claimed: 0, gift_aided: 0, yearly_limit: 800000, claimable: 0, limited_by: 'none',
  claim_by: `${year.start + 3}-04-05`, ...over,
})
const collection = (over: Partial<Collection> = {}): Collection => ({
  id: 'c1', number: 1, collected_on: year.from, kind: 'cash', amount_pence: 12500, banked_on: null, place: 'At the church', event: 'Sunday service', attendance: 80,
  counted_by: 'Ann and Ben', denominations: { '2000': 3, '1000': 4, '500': 5 }, note: null, claim_id: null, created_at: `${year.from}T12:00:00Z`, ...over,
})
const claim = (over: Partial<SmallClaim> = {}): SmallClaim => ({
  id: 'k1', number: 1, tax_year: year.start, collections: 2, collected_pence: 16500, total_pence: 10000, top_up_pence: 2500, limited_by: 'matching', made_by_name: 'Paul Pastor',
  made_at: `${year.from}T12:00:00Z`, sent_on: null, hmrc_reference: null, ...over,
})
const book = (over: Partial<Book> = {}): Book => ({ collections: [], claims: [], year: sums(), ...over })

function show() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(
    <QueryClientProvider client={client}>
      <SmallDonations year={year} />
    </QueryClientProvider>,
  )
  return userEvent.setup()
}

beforeEach(() => {
  state.calls = []
  state.book = book()
})

describe('the year’s small donations', () => {
  it('says what was collected, what can be claimed on and the top-up', async () => {
    state.book = book({ collections: [collection({ banked_on: year.from })], year: sums({ collected: 12500, ready: 12500, ready_collections: 1, gift_aided: 50000, claimable: 12500 }) })
    show()
    expect((await screen.findByText('Can be claimed on')).nextSibling).toHaveTextContent('£125.00')
    expect(screen.getByText('Top-up to claim').nextSibling).toHaveTextContent('£31.25')
    expect(screen.getByText('Ready to claim')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Make the claim' })).toBeEnabled()
    expect(screen.getByText(/Claim by .*: HMRC takes a small donations claim for two years after the tax year ends\./)).toBeInTheDocument()
  })

  it('says cash is waiting to be paid in, and offers no claim on it', async () => {
    state.book = book({ collections: [collection()], year: sums({ collected: 12500, waiting: 12500 }) })
    show()
    expect(await screen.findByText(/£125\.00 in cash is not paid into the bank yet/)).toBeInTheDocument()
    expect(screen.getByText('To be paid in')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Make the claim' })).toBeDisabled()
  })

  it('explains the matching rule when it is what holds the claim back', async () => {
    state.book = book({ year: sums({ collected: 16500, ready: 16500, ready_collections: 2, gift_aided: 1000, claimable: 10000, limited_by: 'matching' }) })
    show()
    expect(await screen.findByText(/Held back by the matching rule/)).toHaveTextContent('no more than ten times the Gift Aid donations claimed on for the same tax year, which is £10.00 so far')
  })

  it('explains the yearly limit, and that a church with more buildings may have another', async () => {
    state.book = book({ year: sums({ collected: 806500, ready: 806500, ready_collections: 3, gift_aided: 5000000, claimable: 800000, limited_by: 'yearly' }) })
    show()
    expect(await screen.findByText(/Held to the yearly limit of £8,000\.00 of small donations/)).toHaveTextContent('can have a different limit')
  })

  it('makes the claim for the tax year', async () => {
    state.book = book({ year: sums({ collected: 4000, ready: 4000, ready_collections: 1, gift_aided: 50000, claimable: 4000 }) })
    const user = show()
    await user.click(await screen.findByRole('button', { name: 'Make the claim' }))
    await waitFor(() => expect(state.calls).toEqual([['claim', year.start]]))
  })
})

describe('recording a collection', () => {
  it('asks for it to be small donations only before it is saved', async () => {
    const user = show()
    await user.click(await screen.findByRole('button', { name: 'Add a collection' }))
    await user.type(screen.getByRole('textbox', { name: /^Total/ }), '125')
    await user.click(screen.getByRole('button', { name: 'Add the collection' }))
    expect(screen.getByRole('alert')).toHaveTextContent('Only gifts of £30 or less, with no Gift Aid declaration, count as small donations')
    expect(state.calls).toEqual([])
    await user.click(screen.getByRole('switch', { name: /Every gift in it was £30 or less/ }))
    await user.click(screen.getByRole('button', { name: 'Add the collection' }))
    await waitFor(() => expect(state.calls).toHaveLength(1))
    expect(state.calls[0][1]).toMatchObject({ id: null, kind: 'cash', pence: 12500, place: 'At the church', event: 'Sunday service', smallOnly: true, counts: {} })
  })

  it('counts the notes and coins, and will not save a count that is not the total', async () => {
    const user = show()
    await user.click(await screen.findByRole('button', { name: 'Add a collection' }))
    await user.type(screen.getByRole('textbox', { name: /^Total/ }), '100')
    await user.click(screen.getByText('Count the notes and coins'))
    await user.type(screen.getByRole('textbox', { name: 'How many £20 notes' }), '3')
    await user.type(screen.getByRole('textbox', { name: 'How many £10 notes' }), '4')
    await user.type(screen.getByRole('textbox', { name: 'How many £5 notes' }), '5')
    expect(screen.getByText(/Counted:/)).toHaveTextContent('£125.00')
    await user.click(screen.getByRole('switch', { name: /Every gift in it was £30 or less/ }))
    await user.click(screen.getByRole('button', { name: 'Add the collection' }))
    expect(screen.getByRole('alert')).toHaveTextContent('The notes and coins counted come to £125.00, not £100.00')
    await user.click(screen.getByRole('button', { name: 'Use it as the total' }))
    await user.click(screen.getByRole('button', { name: 'Add the collection' }))
    await waitFor(() => expect(state.calls).toHaveLength(1))
    expect(state.calls[0][1]).toMatchObject({ pence: 12500, counts: { '2000': 3, '1000': 4, '500': 5 } })
  })

  it('asks nothing about the bank or the coins of a contactless collection', async () => {
    const user = show()
    await user.click(await screen.findByRole('button', { name: 'Add a collection' }))
    await user.click(screen.getByRole('radio', { name: 'Contactless' }))
    expect(screen.queryByText('Count the notes and coins')).toBeNull()
    expect(screen.queryByRole('button', { name: 'Paid into the bank on' })).toBeNull()
    expect(screen.queryByRole('textbox', { name: /^Counted by/ })).toBeNull()
  })

  it('opens one in a claim to read, and changes nothing', async () => {
    state.book = book({ collections: [collection({ claim_id: 'k1', banked_on: year.from })], year: sums({ collected: 12500, claimed: 12500 }) })
    const user = show()
    await user.click(await screen.findByRole('button', { name: /In a claim/ }))
    expect(screen.getByText(/This collection is in a small donations claim\. Undo the claim to change it\./)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Remove' })).toBeNull()
    await user.click(screen.getByRole('button', { name: 'Done' }))
    expect(state.calls).toEqual([])
  })
})

describe('a small donations claim', () => {
  it('says the total to give HMRC, and can be undone until it is sent', async () => {
    state.book = book({ claims: [claim()], year: sums({ collected: 16500, claimed: 10000 }) })
    const user = show()
    const list = await screen.findByRole('region', { name: 'Small donations claims' })
    expect(within(list).getByText(/Top-up of £25\.00 on £100\.00, from 2 collections of £165\.00\. Cut by the matching rule\./)).toBeInTheDocument()
    expect(within(list).getByText(/In Charities Online, give £100\.00 as the total of small donations for the tax year/)).toBeInTheDocument()
    await user.click(within(list).getByRole('button', { name: 'Undo' }))
    await user.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Undo it' }))
    await waitFor(() => expect(state.calls).toEqual([['undo', 'k1']]))
  })

  it('stays once it is sent', async () => {
    state.book = book({ claims: [claim({ sent_on: year.from, hmrc_reference: 'XR1234' })], year: sums({ collected: 16500, claimed: 10000 }) })
    show()
    const list = await screen.findByRole('region', { name: 'Small donations claims' })
    expect(within(list).getByText('Sent')).toBeInTheDocument()
    expect(within(list).getByText(/HMRC reference XR1234/)).toBeInTheDocument()
    expect(within(list).queryByRole('button', { name: 'Undo' })).toBeNull()
  })
})
