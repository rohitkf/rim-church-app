import { describe, expect, it, vi } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { ExpenseClaimForm } from './ExpenseClaimForm'
import type { ExpenseClaim } from '../lib/expenses'

/*
 * Raising an expense claim (0343, 0351): pressed with something missing,
 * the form says every problem by name and rings each field; with no
 * receipt it asks why; changing a claim approved before a question says it
 * goes back to be approved again.
 */

vi.mock('../lib/queries', () => ({
  fetchDepartments: async () => [{ id: 'd1', name: 'Media' }],
  fetchMembersForDepartments: async () => [],
}))
// One guest on the roll (0346), for a claim raised for somebody not in the app (0358).
vi.mock('../lib/guests', () => {
  const roll = [{ id: 'g1', name: 'Godlee Cherian', title: 'Pastor', note: null, became_member: null }]
  return { useGuests: () => ({ data: roll }), pickable: (list: typeof roll) => list, guestLabel: (g: { name: string; title?: string | null }) => (g.title ? `${g.title} ${g.name}` : g.name) }
})
vi.mock('../auth/AuthContext', () => ({ useAuth: () => ({ isAdmin: false }) }))
// The church's categories (0352): one that expects a receipt, one that does not.
vi.mock('../lib/supabaseClient', () => {
  const rows = [
    { id: 'k4', name: 'Gifts', receipt_expected: true, tax_declaration: false, position: 4, hidden: false },
    { id: 'k5', name: 'Honorarium', receipt_expected: false, tax_declaration: true, position: 5, hidden: false },
  ]
  const chain = { select: () => chain, order: () => chain, then: (ok: (v: unknown) => unknown) => Promise.resolve({ data: rows, error: null }).then(ok) }
  return { supabase: { from: () => chain } }
})

const ME = '00000000-0000-4000-8000-0000000000b1'

function show(props: Partial<Parameters<typeof ExpenseClaimForm>[0]> = {}) {
  const submit = vi.fn(async () => {})
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(
    <QueryClientProvider client={client}>
      <ExpenseClaimForm myId={ME} myTeamIds={['d1']} anyTeam={false} submit={submit} onDone={() => {}} onCancel={() => {}} {...props} />
    </QueryClientProvider>,
  )
  return { user: userEvent.setup(), submit }
}

const pickCategory = async (user: ReturnType<typeof userEvent.setup>, name: string) => {
  await user.click(await screen.findByRole('combobox', { name: 'Category' }))
  await user.click(await screen.findByRole('option', { name }))
}

const existing = (over: Partial<ExpenseClaim> = {}): ExpenseClaim => ({
  id: 'c1', number: 12, raised_by: ME, raised_by_name: 'Hana Head', owed_to: ME, owed_to_name: 'Hana Head', department_id: 'd1', team_name: 'Media',
  amount_pence: 4250, spent_on: '2026-11-26', what_for: 'HDMI cables', account_name: 'H Head', sort_code: '123456', account_number: '12345678',
  account_last4: '5678', bank_wiped_at: null, status: 'raised', held_status: null, reject_reason: null, created_at: '2026-11-27T10:00:00Z', paid_at: null,
  files: [{ id: 'f1', path: 'c1/r.jpg', file_name: 'r.jpg', mime: 'image/jpeg', bytes: 1, created_at: '2026-11-27T10:00:01Z' }], events: [],
  ...over,
})

describe('raising a claim', () => {
  it('names every problem at once, rings each field, and sends nothing', async () => {
    const { user, submit } = show()
    await user.click(screen.getByRole('button', { name: 'Send the claim' }))
    const box = screen.getByRole('alert', { name: 'What to put right' })
    for (const words of ['Choose what kind of claim it is.', 'The amount is missing.', 'Say what it was for.', 'The name on the account to pay into is missing.', 'The sort code is missing.', 'The account number is missing.', 'There is no receipt: add one, or say why there isn’t one.'])
      expect(within(box).getByRole('button', { name: words })).toBeInTheDocument()
    expect(screen.getByRole('textbox', { name: 'Amount' })).toHaveAttribute('aria-invalid', 'true')
    // The first problem is the category: it is where the form goes.
    expect(screen.getByRole('combobox', { name: 'Category' })).toHaveFocus()
    expect(submit).not.toHaveBeenCalled()
  })

  it('sends the reason there is no receipt, and tidies what was typed', async () => {
    const { user, submit } = show()
    await pickCategory(user, 'Gifts')
    await user.type(screen.getByRole('textbox', { name: 'Amount' }), '12.5')
    await user.type(screen.getByRole('textbox', { name: 'What it was for' }), 'Batteries')
    await user.type(screen.getByRole('textbox', { name: 'Name on the account' }), 'H Head')
    await user.type(screen.getByRole('textbox', { name: 'Sort code' }), '123456')
    await user.type(screen.getByRole('textbox', { name: 'Account number' }), '12345678')
    await user.type(screen.getByRole('textbox', { name: 'Why there is no receipt' }), 'Paid cash at a market stall')
    expect(screen.getByRole('textbox', { name: 'Amount' })).toHaveValue('12.50')
    expect(screen.getByRole('textbox', { name: 'Sort code' })).toHaveValue('12-34-56')
    await user.click(screen.getByRole('button', { name: 'Send the claim' }))
    expect(submit).toHaveBeenCalledWith(expect.objectContaining({ amountPence: 1250, sortCode: '123456', noReceiptReason: 'Paid cash at a market stall', categoryId: 'k4' }), [])
  })

  it('does not ask why there is no receipt for an honorarium', async () => {
    const { user } = show()
    expect(await screen.findByRole('textbox', { name: 'Why there is no receipt' })).toBeInTheDocument()
    await pickCategory(user, 'Honorarium')
    expect(screen.queryByRole('textbox', { name: 'Why there is no receipt' })).not.toBeInTheDocument()
    expect(screen.getByText('No receipt is expected for this kind of claim.')).toBeInTheDocument()
  })

  // 0355: a claim that pays somebody is not sent until the tax declaration is accepted.
  it('will not send an honorarium until the tax declaration is accepted, and sends its words', async () => {
    const { user, submit } = show()
    expect(screen.queryByRole('checkbox', { name: 'I accept this declaration' })).not.toBeInTheDocument()
    await pickCategory(user, 'Honorarium')
    await user.type(screen.getByRole('textbox', { name: 'Amount' }), '150')
    await user.type(screen.getByRole('textbox', { name: 'What it was for' }), 'Leading worship at the conference')
    await user.type(screen.getByRole('textbox', { name: 'Name on the account' }), 'H Head')
    await user.type(screen.getByRole('textbox', { name: 'Sort code' }), '123456')
    await user.type(screen.getByRole('textbox', { name: 'Account number' }), '12345678')
    expect(screen.getByText(/look after your own tax/)).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Send the claim' }))
    expect(within(screen.getByRole('alert', { name: 'What to put right' })).getByRole('button', { name: 'Accept the tax declaration: whoever is paid looks after their own tax.' })).toBeInTheDocument()
    expect(screen.getByRole('checkbox', { name: 'I accept this declaration' })).toHaveAttribute('aria-invalid', 'true')
    expect(submit).not.toHaveBeenCalled()
    await user.click(screen.getByRole('checkbox', { name: 'I accept this declaration' }))
    await user.click(screen.getByRole('button', { name: 'Send the claim' }))
    expect(submit).toHaveBeenCalledWith(
      expect.objectContaining({ categoryId: 'k5', taxDeclaration: expect.stringMatching(/^Tax declaration\nI confirm that:\n• I am not employed by .+HMRC/s) }),
      [],
    )
  })

  it('sends no declaration with a claim that only pays back what was spent', async () => {
    const { user, submit } = show()
    await pickCategory(user, 'Gifts')
    await user.type(screen.getByRole('textbox', { name: 'Amount' }), '12')
    await user.type(screen.getByRole('textbox', { name: 'What it was for' }), 'Flowers')
    await user.type(screen.getByRole('textbox', { name: 'Name on the account' }), 'H Head')
    await user.type(screen.getByRole('textbox', { name: 'Sort code' }), '123456')
    await user.type(screen.getByRole('textbox', { name: 'Account number' }), '12345678')
    await user.type(screen.getByRole('textbox', { name: 'Why there is no receipt' }), 'Market stall')
    await user.click(screen.getByRole('button', { name: 'Send the claim' }))
    expect(submit).toHaveBeenCalledWith(expect.objectContaining({ taxDeclaration: null }), [])
  })
})

describe('the sort code', () => {
  it('gets its dashes as it is typed, and when it is pasted', async () => {
    const { user } = show()
    const field = screen.getByRole('textbox', { name: 'Sort code' })
    await user.type(field, '123')
    expect(field).toHaveValue('12-3')
    await user.type(field, '456')
    expect(field).toHaveValue('12-34-56')
    await user.clear(field)
    await user.click(field)
    await user.paste('40 11 62')
    expect(field).toHaveValue('40-11-62')
    await user.keyboard('{Backspace}{Backspace}')
    expect(field).toHaveValue('40-11')
  })
})

describe('changing a claim', () => {
  it('does not ask why there is no receipt when there is one', () => {
    show({ editing: existing() })
    expect(screen.queryByRole('textbox', { name: 'Why there is no receipt' })).not.toBeInTheDocument()
  })

  it('says a change sends an approved claim back to be approved again', () => {
    show({ editing: existing({ status: 'question', held_status: 'approved' }) })
    expect(screen.getByText(/It was approved before the question\. Saving a change sends it back/)).toBeInTheDocument()
  })

  it('says nothing of the kind while it is only waiting', () => {
    show({ editing: existing({ status: 'question', held_status: 'raised' }) })
    expect(screen.queryByText(/sends it back/)).not.toBeInTheDocument()
  })
})

// 0358: a guest's email, optional, for their status emails and link.
describe('raising a claim for a guest', () => {
  const fill = async (user: ReturnType<typeof userEvent.setup>) => {
    await pickCategory(user, 'Honorarium')
    await user.click(screen.getByRole('combobox', { name: 'Who is owed' }))
    await user.click(await screen.findByRole('option', { name: 'Pastor Godlee Cherian' }))
    await user.type(screen.getByRole('textbox', { name: 'Amount' }), '150')
    await user.type(screen.getByRole('textbox', { name: 'What it was for' }), 'Preaching at the anniversary')
    await user.type(screen.getByRole('textbox', { name: 'Name on the account' }), 'G Cherian')
    await user.type(screen.getByRole('textbox', { name: 'Sort code' }), '123456')
    await user.type(screen.getByRole('textbox', { name: 'Account number' }), '12345678')
    await user.click(screen.getByRole('checkbox', { name: /agrees, and I accept this declaration/ }))
  }

  it('asks for their email only for a guest, offers the one they had before, and sends it', async () => {
    const { user, submit } = show({ guestEmails: { g1: 'godlee@example.org' } })
    expect(screen.queryByRole('textbox', { name: 'Their email (optional)' })).not.toBeInTheDocument()
    await fill(user)
    expect(screen.getByRole('textbox', { name: 'Their email (optional)' })).toHaveValue('godlee@example.org')
    await user.click(screen.getByRole('button', { name: 'Send the claim' }))
    expect(submit).toHaveBeenCalledWith(expect.objectContaining({ owedGuest: 'g1', payeeEmail: 'godlee@example.org' }), [])
  })

  it('refuses an address that does not look right, and sends none when it is left empty', async () => {
    const { user, submit } = show()
    await fill(user)
    const email = screen.getByRole('textbox', { name: 'Their email (optional)' })
    await user.type(email, 'godlee@example')
    await user.click(screen.getByRole('button', { name: 'Send the claim' }))
    expect(screen.getByRole('button', { name: 'That email address doesn’t look right: like name@example.com.' })).toBeInTheDocument()
    expect(submit).not.toHaveBeenCalled()
    await user.clear(email)
    await user.click(screen.getByRole('button', { name: 'Send the claim' }))
    expect(submit).toHaveBeenCalledWith(expect.objectContaining({ owedGuest: 'g1', payeeEmail: null }), [])
  })
})
