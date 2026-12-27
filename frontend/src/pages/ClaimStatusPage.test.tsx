import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { ClaimStatusPage } from './ClaimStatusPage'

/*
 * Where a guest's expense claim stands (0358): the page the link in their
 * emails opens, for somebody with no account. A few plain facts and three
 * steps; a wrong link says so.
 */

const answer = vi.hoisted(() => ({ data: null as unknown, error: null as unknown, calls: [] as { fn: string; args: Record<string, unknown> }[] }))
vi.mock('../lib/supabaseClient', () => ({
  supabase: {
    rpc: (fn: string, args: Record<string, unknown>) => {
      answer.calls.push({ fn, args })
      if (fn === 'expense_claim_payee_confirm') answer.data = { ...(answer.data as object), confirmed_at: '2026-12-02T10:00:00Z', may_confirm: false }
      return Promise.resolve(fn === 'expense_claim_status_view' ? { data: answer.error ? null : answer.data, error: answer.error } : { data: fn === 'expense_claim_payee_confirm' ? true : null, error: null })
    },
    storage: { from: () => ({ createSignedUrl: () => Promise.resolve({ data: null, error: null }) }) },
  },
}))

const TOKEN = '0123456789abcdef0123456789abcdef'
const view = (over: Record<string, unknown> = {}) => ({
  number: 17,
  payee: 'Pastor Gideon Clayton',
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

  it('says it could not be loaded when nothing came back, and reads it on trying again', async () => {
    answer.data = view()
    answer.error = new TypeError('Failed to fetch')
    show()
    expect(await screen.findByRole('heading', { name: 'Your claim could not be loaded' })).toBeInTheDocument()
    expect(screen.queryByText('No such claim')).toBeNull()
    answer.error = null
    await userEvent.setup().click(screen.getByRole('button', { name: 'Try again' }))
    expect(await screen.findByRole('heading', { name: 'Sent, and waiting to be approved' })).toBeInTheDocument()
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

  it('asks the guest to check their account and the declaration, and confirms them in their own words', async () => {
    answer.data = view({ check: { account_name: 'G Clayton', sort_code: '123456', account_last4: '5678' }, confirmed_at: null, may_confirm: true })
    answer.calls = []
    show()
    const user = userEvent.setup()
    expect(await screen.findByRole('heading', { name: 'Check your details' })).toBeInTheDocument()
    expect(screen.getByText('12-34-56')).toBeInTheDocument()
    expect(screen.getByText('Ending 5678')).toBeInTheDocument()
    expect(screen.getByText('I confirm that:')).toBeInTheDocument()
    expect(screen.getByText(/doesn’t hold up the payment/)).toBeInTheDocument()
    const confirm = screen.getByRole('button', { name: 'Confirm my details' })
    expect(confirm).toBeDisabled()
    await user.click(screen.getByRole('checkbox', { name: /These details are right/ }))
    await user.click(confirm)
    expect(await screen.findByText(/You confirmed these details on .*2026\. Thank you\./)).toBeInTheDocument()
    const sent = answer.calls.find((c) => c.fn === 'expense_claim_payee_confirm')!
    expect(sent.args.p_token).toBe(TOKEN)
    expect(sent.args.p_words).toMatch(/^I, Pastor Gideon Clayton, confirm that claim 17 for £150\.00/)
    expect(sent.args.p_words).toContain('Sort code: 12-34-56')
    expect(sent.args.p_words).toContain('I confirm that:')
  })

  it('lets the guest say something is not right', async () => {
    answer.data = view({ check: { account_name: 'G Clayton', sort_code: '123456', account_last4: '5678' }, confirmed_at: null, may_confirm: true })
    answer.calls = []
    show()
    const user = userEvent.setup()
    await user.click(await screen.findByRole('button', { name: 'Something’s not right?' }))
    await user.type(screen.getByLabelText('What isn’t right?'), 'The sort code is wrong')
    await user.click(screen.getByRole('button', { name: 'Send' }))
    expect(await screen.findByRole('status')).toHaveTextContent('Hana and the church have been told')
    expect(answer.calls).toContainEqual({ fn: 'expense_claim_payee_flag', args: { p_token: TOKEN, p_note: 'The sort code is wrong' } })
  })

  it('asks nothing of a claim that is finished, or from before guests confirmed', async () => {
    answer.data = view({ stage: 'not_approved', check: null, confirmed_at: null, may_confirm: false })
    show()
    await screen.findByRole('heading', { name: 'Not approved' })
    expect(screen.queryByRole('heading', { name: 'Check your details' })).not.toBeInTheDocument()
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
