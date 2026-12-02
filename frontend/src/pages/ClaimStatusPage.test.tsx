import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { ClaimStatusPage } from './ClaimStatusPage'

/*
 * Where a guest's expense claim stands (0358): the page the link in their
 * emails opens, for somebody with no account. A few plain facts and three
 * steps; a wrong link says so.
 */

const answer = vi.hoisted(() => ({ data: null as unknown }))
vi.mock('../lib/supabaseClient', () => ({
  supabase: {
    rpc: (fn: string) => Promise.resolve(fn === 'expense_claim_status_view' ? { data: answer.data, error: null } : { data: null, error: null }),
    storage: { from: () => ({ createSignedUrl: () => Promise.resolve({ data: null, error: null }) }) },
  },
}))

const TOKEN = '0123456789abcdef0123456789abcdef'
const view = (over: Record<string, unknown> = {}) => ({
  number: 17,
  payee: 'Pastor Godlee Cherian',
  raised_by: 'Hana Head',
  amount_pence: 15000,
  what_for: 'Preaching at the anniversary service',
  category: 'Honorarium',
  spent_on: '2026-11-29',
  raised_on: '2026-12-01',
  stage: 'waiting',
  paid_on: null,
  account_last4: null,
  ...over,
})

function show(token = TOKEN) {
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <MemoryRouter initialEntries={[`/claim/${token}`]}>
        <Routes>
          <Route path="/claim/:token" element={<ClaimStatusPage />} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

describe('a guest’s claim status page', () => {
  it('says it is waiting, on the first of three steps, with the claim in plain facts', async () => {
    answer.data = view()
    show()
    expect(await screen.findByRole('heading', { name: 'Sent, and waiting to be approved' })).toBeInTheDocument()
    expect(screen.getByRole('list', { name: 'Where your claim stands' })).toHaveTextContent(/Sent.*Approved.*Paid/)
    expect(screen.getByText('£150.00')).toBeInTheDocument()
    expect(screen.getByText('Preaching at the anniversary service')).toBeInTheDocument()
    expect(screen.getByText(/you need no account/)).toBeInTheDocument()
  })

  it('says where the money went once paid, by the last four digits', async () => {
    answer.data = view({ stage: 'paid', paid_on: '2026-12-02', account_last4: '4321' })
    show()
    expect(await screen.findByRole('heading', { name: 'Paid' })).toBeInTheDocument()
    expect(screen.getByText(/into the account ending 4321/)).toBeInTheDocument()
  })

  it('points to whoever raised it when it was not approved', async () => {
    answer.data = view({ stage: 'not_approved' })
    show()
    expect(await screen.findByRole('heading', { name: 'Not approved' })).toBeInTheDocument()
    expect(screen.getByText('Hana can tell you more.')).toBeInTheDocument()
  })

  it('says so when the link leads nowhere', async () => {
    answer.data = null
    show()
    expect(await screen.findByRole('heading', { name: 'No such claim' })).toBeInTheDocument()
  })

  it('does not even ask about a link that is not a claim’s', async () => {
    answer.data = view()
    show('not-a-token')
    expect(await screen.findByRole('heading', { name: 'No such claim' })).toBeInTheDocument()
  })
})
