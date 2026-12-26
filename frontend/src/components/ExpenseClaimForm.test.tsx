import { describe, expect, it, vi } from 'vitest'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { ExpenseClaimForm } from './ExpenseClaimForm'
import { markedLabels, unmarked } from '../test/required'
import type { ExpenseClaim } from '../lib/expenses'

/*
 * Raising an expense claim (0343, 0351): pressed with something missing,
 * the form says every problem by name and rings each field; with no
 * receipt it asks why; changing a claim approved before a question says it
 * goes back to be approved again.
 */

vi.mock('../lib/queries', () => ({
  fetchDepartments: async () => [{ id: 'd1', name: 'Media' }],
  fetchMembersForDepartments: async () => [
    { user_id: 'h1', profiles: { first_name: 'Hana', last_name: 'Head' } },
    { user_id: 'm1', profiles: { first_name: 'Max', last_name: 'Media' } },
  ],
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
  // Who it goes to (0416): Hana leads the team, so a claim cannot name her as owed.
  return { supabase: { from: () => chain, rpc: () => Promise.resolve({ data: { first: ['Hana Head'], final: ['Paul Pastor'], not_owed: ['h1'] }, error: null }) } }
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

// 0404: the raiser's word that it is true, ticked before it is sent.
const confirmTrue = (user: ReturnType<typeof userEvent.setup>) => user.click(screen.getByRole('checkbox', { name: /^I confirm this claim is true/ }))

const existing = (over: Partial<ExpenseClaim> = {}): ExpenseClaim => ({
  id: 'c1', number: 12, raised_by: ME, raised_by_name: 'Hana Head', owed_to: ME, owed_to_name: 'Hana Head', department_id: 'd1', team_name: 'Media',
  amount_pence: 4250, spent_on: '2026-11-26', what_for: 'HDMI cables', account_name: 'H Head', sort_code: '123456', account_number: '12345678',
  account_last4: '5678', bank_wiped_at: null, status: 'raised', held_status: null, reject_reason: null, created_at: '2026-11-27T10:00:00Z', paid_at: null,
  files: [{ id: 'f1', path: 'c1/r.jpg', file_name: 'r.jpg', mime: 'image/jpeg', bytes: 1, created_at: '2026-11-27T10:00:01Z' }], events: [],
  ...over,
})

describe('claiming back what a purchase request bought (0427)', () => {
  const from = {
    purchaseId: 'p1', number: 7, claimed: null, team: { id: 'd9', name: 'Hospitality' }, pounds: 97.5, spentOn: '2026-12-05', whatFor: 'Radio mic × 2 (purchase request 7)',
    files: [new File(['x'], 'receipt.pdf', { type: 'application/pdf' })], missed: 0,
  }

  it('starts from what was bought, for its team though they are not on it, and says which request it is for', async () => {
    const { user, submit } = show({ from })
    expect(screen.getByRole('textbox', { name: 'Amount' })).toHaveValue('97.50')
    expect(screen.getByRole('textbox', { name: 'What it was for' })).toHaveValue('Radio mic × 2 (purchase request 7)')
    expect(screen.getByText('receipt.pdf')).toBeInTheDocument()
    expect(screen.getByRole('combobox', { name: 'Team' })).toHaveTextContent('Hospitality')
    await pickCategory(user, 'Gifts')
    await user.type(screen.getByRole('textbox', { name: 'Name on the account' }), 'M Jacob')
    await user.type(screen.getByRole('textbox', { name: 'Sort code' }), '123456')
    await user.type(screen.getByRole('textbox', { name: 'Account number' }), '12345678')
    await confirmTrue(user)
    await user.click(screen.getByRole('button', { name: 'Send the claim' }))
    await waitFor(() => expect(submit).toHaveBeenCalled())
    expect(submit).toHaveBeenCalledWith(expect.objectContaining({ purchaseId: 'p1', departmentId: 'd9', items: [expect.objectContaining({ amountPence: 9750, spentOn: '2026-12-05' })] }), [from.files])
  })

  it('says when a receipt could not be copied', () => {
    show({ from: { ...from, files: [], missed: 1 } })
    expect(screen.getByText(/A receipt could not be copied: add it below/)).toBeInTheDocument()
  })
})

describe('raising a claim', () => {
  it('says who it goes to, and does not offer the Team Head as the one who is owed (0416)', async () => {
    const { user } = show()
    expect(await screen.findByText('This request goes to Hana Head first, then to Paul Pastor.')).toBeInTheDocument()
    await user.click(screen.getByRole('combobox', { name: 'Who is owed' }))
    expect(await screen.findByRole('option', { name: 'Max Media' })).toBeInTheDocument()
    expect(screen.queryByRole('option', { name: 'Hana Head' })).not.toBeInTheDocument()
  })

  it('names every problem at once, rings each field, and sends nothing', async () => {
    const { user, submit } = show()
    await user.click(screen.getByRole('button', { name: 'Send the claim' }))
    const box = screen.getByRole('alert', { name: 'What to put right' })
    for (const words of ['Choose what kind of claim it is.', 'The amount is missing.', 'Say what it was for.', 'The name on the account to pay into is missing.', 'The sort code is missing.', 'The account number is missing.', 'There is no receipt: add one, or say why there isn’t one.'])
      expect(within(box).getByRole('button', { name: words })).toBeInTheDocument()
    expect(screen.getByRole('textbox', { name: 'Amount' })).toHaveAttribute('aria-invalid', 'true')
    // The dropdown is ringed as a box is, and says why (the Owner, 22 December 2026).
    const category = screen.getByRole('combobox', { name: 'Category' })
    expect(category).toHaveClass('field-error')
    expect(category).toHaveAccessibleDescription('Choose what kind of claim it is.')
    // The first problem is the category: it is where the form goes.
    expect(screen.getByRole('combobox', { name: 'Category' })).toHaveFocus()
    expect(submit).not.toHaveBeenCalled()
  })

  // The Owner, 22 December 2026: "mark * for all required fields so that the user knows it's required".
  it('marks with a * every box it insists on, before anything is pressed, and no other', async () => {
    const { user } = show()
    await screen.findByRole('combobox', { name: 'Category' })
    expect(markedLabels()).toEqual([
      'Team', 'Category', 'Amount', 'Spent on', 'What it was for', 'Why there is no receipt', 'Name on the account', 'Sort code', 'Account number',
      expect.stringMatching(/^I confirm this claim is true/),
    ])
    await user.click(screen.getByRole('button', { name: 'Send the claim' }))
    expect(unmarked()).toEqual([])
    // With the church card nobody is paid back, so the bank details and their marks go.
    await user.click(screen.getByRole('combobox', { name: 'Who is owed' }))
    await user.click(await screen.findByRole('option', { name: /Church card/ }))
    expect(markedLabels()).not.toContain('Sort code')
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
    await confirmTrue(user)
    expect(screen.getByRole('textbox', { name: 'Amount' })).toHaveValue('12.50')
    expect(screen.getByRole('textbox', { name: 'Sort code' })).toHaveValue('12-34-56')
    await user.click(screen.getByRole('button', { name: 'Send the claim' }))
    expect(submit).toHaveBeenCalledWith(
      expect.objectContaining({
        sortCode: '123456',
        items: [expect.objectContaining({ kind: 'spend', amountPence: 1250, noReceiptReason: 'Paid cash at a market stall', categoryId: 'k4', whatFor: 'Batteries' })],
      }),
      [[]],
    )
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
    await confirmTrue(user)
    await user.click(screen.getByRole('button', { name: 'Send the claim' }))
    expect(within(screen.getByRole('alert', { name: 'What to put right' })).getByRole('button', { name: 'Accept the tax declaration: whoever is paid looks after their own tax.' })).toBeInTheDocument()
    expect(screen.getByRole('checkbox', { name: 'I accept this declaration' })).toHaveAttribute('aria-invalid', 'true')
    expect(submit).not.toHaveBeenCalled()
    await user.click(screen.getByRole('checkbox', { name: 'I accept this declaration' }))
    await user.click(screen.getByRole('button', { name: 'Send the claim' }))
    expect(submit).toHaveBeenCalledWith(
      expect.objectContaining({
        items: [expect.objectContaining({ categoryId: 'k5' })],
        taxDeclaration: expect.stringMatching(/^Tax declaration\nI confirm that:\n• I am not employed by .+HMRC/s),
      }),
      [[]],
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
    await confirmTrue(user)
    await user.click(screen.getByRole('button', { name: 'Send the claim' }))
    expect(submit).toHaveBeenCalledWith(expect.objectContaining({ taxDeclaration: null }), [[]])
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
    await confirmTrue(user)
  }

  it('asks for their email only for a guest, offers the one they had before, and sends it', async () => {
    const { user, submit } = show({ guestEmails: { g1: 'godlee@example.org' } })
    expect(screen.queryByRole('textbox', { name: 'Their email (optional)' })).not.toBeInTheDocument()
    await fill(user)
    expect(screen.getByRole('textbox', { name: 'Their email (optional)' })).toHaveValue('godlee@example.org')
    await user.click(screen.getByRole('button', { name: 'Send the claim' }))
    expect(submit).toHaveBeenCalledWith(expect.objectContaining({ owedGuest: 'g1', payeeEmail: 'godlee@example.org' }), [[]])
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
    expect(submit).toHaveBeenCalledWith(expect.objectContaining({ owedGuest: 'g1', payeeEmail: null }), [[]])
  })
})

// 0403: several things on one claim, and journeys by the mile at HMRC's rates.
describe('several items, and journeys', () => {
  const bank = async (user: ReturnType<typeof userEvent.setup>) => {
    await user.type(screen.getByRole('textbox', { name: 'Name on the account' }), 'H Head')
    await user.type(screen.getByRole('textbox', { name: 'Sort code' }), '123456')
    await user.type(screen.getByRole('textbox', { name: 'Account number' }), '12345678')
  }
  const pickIn = async (user: ReturnType<typeof userEvent.setup>, label: string, name: string) => {
    await user.click(await screen.findByRole('combobox', { name: label }))
    await user.click(await screen.findByRole('option', { name }))
  }

  it('reads as one thing bought until another is added, then names each item by its place', async () => {
    const { user } = show()
    expect(screen.queryByRole('region', { name: 'Item 1' })).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Add another item' }))
    await waitFor(() => expect(screen.getByRole('combobox', { name: 'Category, item 2' })).toHaveFocus())
    expect(screen.getByRole('region', { name: 'Item 1' })).toBeInTheDocument()
    expect(screen.getByRole('textbox', { name: 'Amount, item 1' })).toBeInTheDocument()
    expect(screen.getByRole('textbox', { name: 'Amount, item 2' })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Take off item 2' }))
    expect(screen.queryByRole('region', { name: 'Item 1' })).not.toBeInTheDocument()
    expect(screen.getByRole('textbox', { name: 'Amount' })).toBeInTheDocument()
  })

  it('says which item each problem is on', async () => {
    const { user } = show()
    await user.click(screen.getByRole('button', { name: 'Add a journey' }))
    await waitFor(() => expect(screen.getByRole('textbox', { name: 'From, item 2' })).toHaveFocus())
    await user.click(screen.getByRole('button', { name: 'Send the claim' }))
    const box = screen.getByRole('alert', { name: 'What to put right' })
    for (const words of ['Item 1: the amount is missing.', 'Item 2: say where the journey started.', 'Item 2: say where the journey went.', 'Item 2: the miles are missing.', 'Item 2: say what the journey was for.'])
      expect(within(box).getByRole('button', { name: words })).toBeInTheDocument()
    // A journey needs no receipt.
    expect(within(box).queryByRole('button', { name: /Item 2: there is no receipt/ })).not.toBeInTheDocument()
  })

  it('prices a journey as it is typed, at 45p a mile and 5p a passenger, doubled there and back', async () => {
    const { user } = show()
    await user.click(screen.getByRole('button', { name: 'Add a journey' }))
    // The new journey's first field is where the form goes.
    await waitFor(() => expect(screen.getByRole('textbox', { name: 'From, item 2' })).toHaveFocus())
    await user.type(screen.getByRole('textbox', { name: 'Miles, one way, item 2' }), '16')
    expect(screen.getByText('16 miles at 45p')).toBeInTheDocument()
    await user.click(screen.getByRole('checkbox', { name: 'There and back, item 2' }))
    await pickIn(user, 'Passengers, item 2', '1')
    expect(screen.getByText('32 miles at 45p, and 1 passenger at 5p a mile')).toBeInTheDocument()
    expect(within(screen.getByRole('region', { name: 'Item 2' })).getAllByText('£16.00').length).toBeGreaterThan(0)
  })

  it('sends each item in order, with the receipts for each, and the total is theirs', async () => {
    const { user, submit } = show()
    await pickIn(user, 'Category', 'Gifts')
    await user.type(screen.getByRole('textbox', { name: 'Amount' }), '17.99')
    await user.type(screen.getByRole('textbox', { name: 'What it was for' }), 'Food for lessons')
    await user.type(screen.getByRole('textbox', { name: 'Why there is no receipt' }), 'Lost it')
    await user.click(screen.getByRole('button', { name: 'Add a journey' }))
    await waitFor(() => expect(screen.getByRole('textbox', { name: 'From, item 2' })).toHaveFocus())
    await pickIn(user, 'Category, item 2', 'Gifts')
    await user.type(screen.getByRole('textbox', { name: 'From, item 2' }), 'Home')
    await user.type(screen.getByRole('textbox', { name: 'To, item 2' }), 'Church')
    await user.type(screen.getByRole('textbox', { name: 'Miles, one way, item 2' }), '10')
    await user.type(screen.getByRole('textbox', { name: 'What the journey was for, item 2' }), 'Collect the PA')
    await pickIn(user, 'Vehicle, item 2', 'Motorcycle')
    // A passenger is paid by car only: the field goes.
    expect(screen.queryByRole('combobox', { name: 'Passengers, item 2' })).not.toBeInTheDocument()
    expect(screen.getByText('10 miles by motorcycle at 24p')).toBeInTheDocument()
    expect(screen.getByText('£20.39')).toBeInTheDocument()
    await bank(user)
    await confirmTrue(user)
    await user.click(screen.getByRole('button', { name: 'Send the claim' }))
    expect(submit).toHaveBeenCalledWith(
      expect.objectContaining({
        items: [
          expect.objectContaining({ kind: 'spend', amountPence: 1799, whatFor: 'Food for lessons', noReceiptReason: 'Lost it' }),
          expect.objectContaining({ kind: 'journey', fromPlace: 'Home', toPlace: 'Church', miles: 10, returnTrip: false, vehicle: 'motorcycle', passengers: 0, whatFor: 'Collect the PA' }),
        ],
      }),
      [[], []],
    )
  })

  it('opens a claim of several as it was, each item with its own fields', () => {
    show({
      editing: existing({
        items: [
          { id: 'i1', position: 1, kind: 'spend', spent_on: '2026-11-26', what_for: 'HDMI cables', category_id: 'k4', category: null, department_id: 'd1', team_name: 'Media', amount_pence: 4250, no_receipt_reason: null, from_place: null, to_place: null, miles: null, return_trip: false, vehicle: null, passengers: 0, rate_note: null },
          { id: 'i2', position: 2, kind: 'journey', spent_on: '2026-11-27', what_for: 'Fetch the screen', category_id: 'k4', category: null, department_id: 'd1', team_name: 'Media', amount_pence: 1440, no_receipt_reason: null, from_place: 'Home', to_place: 'Hall', miles: 16, return_trip: true, vehicle: 'car', passengers: 0, rate_note: '32 miles at 45p' },
        ],
      }),
    })
    expect(screen.getByRole('textbox', { name: 'Amount, item 1' })).toHaveValue('42.50')
    expect(screen.getByRole('textbox', { name: 'From, item 2' })).toHaveValue('Home')
    expect(screen.getByRole('textbox', { name: 'Miles, one way, item 2' })).toHaveValue('16')
    expect(screen.getByRole('checkbox', { name: 'There and back, item 2' })).toBeChecked()
  })
})

// 0404: whoever raises a claim confirms it is true, as a paper form's claimant signs it.
describe('confirming the claim is true', () => {
  it('will not send it unticked, and sends the words as ticked', async () => {
    const { user, submit } = show()
    await pickCategory(user, 'Gifts')
    await user.type(screen.getByRole('textbox', { name: 'Amount' }), '12')
    await user.type(screen.getByRole('textbox', { name: 'What it was for' }), 'Flowers')
    await user.type(screen.getByRole('textbox', { name: 'Why there is no receipt' }), 'Market stall')
    await user.type(screen.getByRole('textbox', { name: 'Name on the account' }), 'H Head')
    await user.type(screen.getByRole('textbox', { name: 'Sort code' }), '123456')
    await user.type(screen.getByRole('textbox', { name: 'Account number' }), '12345678')
    await user.click(screen.getByRole('button', { name: 'Send the claim' }))
    expect(within(screen.getByRole('alert', { name: 'What to put right' })).getByRole('button', { name: 'Tick to confirm the claim is true.' })).toBeInTheDocument()
    expect(screen.getByRole('checkbox', { name: /^I confirm this claim is true/ })).toHaveAttribute('aria-invalid', 'true')
    expect(submit).not.toHaveBeenCalled()
    await confirmTrue(user)
    await user.click(screen.getByRole('button', { name: 'Send the claim' }))
    expect(submit).toHaveBeenCalledWith(expect.objectContaining({ certification: expect.stringMatching(/^I confirm this claim is true: .* by me for /) }), [[]])
  })

  it('is said as far as the raiser knows when the money is somebody else’s', async () => {
    const { user } = show()
    await user.click(screen.getByRole('combobox', { name: 'Who is owed' }))
    await user.click(await screen.findByRole('option', { name: 'Pastor Godlee Cherian' }))
    expect(screen.getByRole('checkbox', { name: /as far as I know: .* by Pastor Godlee Cherian for / })).toBeInTheDocument()
  })

  it('asks again when a claim is changed', () => {
    show({ editing: existing({ certification: 'I confirm this claim is true: the money was spent by me for the church.', certified_at: '2026-11-27T10:00:00Z', certified_by_name: 'Hana Head' }) })
    expect(screen.getByRole('checkbox', { name: /^I confirm this claim is true/ })).not.toBeChecked()
  })
})

/*
 * What the church's own card paid is owed to nobody (0413): chosen under
 * "Who is owed", it takes the bank details off the form and the claim.
 */
describe('a claim the church card paid', () => {
  const owe = async (user: ReturnType<typeof userEvent.setup>, name: string) => {
    await user.click(screen.getByRole('combobox', { name: 'Who is owed' }))
    await user.click(await screen.findByRole('option', { name }))
  }

  it('asks for no bank details, and sends none', async () => {
    const { user, submit } = show()
    expect(screen.getByRole('textbox', { name: 'Sort code' })).toBeInTheDocument()
    // Typed before the change of mind: it does not go with the claim.
    await user.type(screen.getByRole('textbox', { name: 'Account number' }), '12345678')
    await owe(user, 'Church card')
    for (const name of ['Name on the account', 'Sort code', 'Account number']) expect(screen.queryByRole('textbox', { name })).not.toBeInTheDocument()
    expect(screen.getByText('The church has paid already, so nobody is owed and no bank details are needed.')).toBeInTheDocument()
    await pickCategory(user, 'Gifts')
    await user.type(screen.getByRole('textbox', { name: 'Amount' }), '20')
    await user.type(screen.getByRole('textbox', { name: 'What it was for' }), 'Flowers')
    await user.type(screen.getByRole('textbox', { name: 'Why there is no receipt' }), 'Lost it')
    await user.click(screen.getByRole('checkbox', { name: /the money was spent on the church card/ }))
    await user.click(screen.getByRole('button', { name: 'Send the claim' }))
    expect(submit).toHaveBeenCalledWith(expect.objectContaining({ churchCard: true, selfSponsored: false, owedTo: null, owedGuest: null, accountName: '', sortCode: '', accountNumber: '' }), [[]])
  })

  it('is the same for one that is self sponsored (0434), in its own words', async () => {
    const { user, submit } = show()
    await owe(user, 'Self sponsored')
    expect(screen.queryByRole('textbox', { name: 'Sort code' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Add a journey' })).not.toBeInTheDocument()
    expect(screen.getByText('You paid for it and don’t want it back, so no bank details are needed.')).toBeInTheDocument()
    await pickCategory(user, 'Gifts')
    await user.type(screen.getByRole('textbox', { name: 'Amount' }), '20')
    await user.type(screen.getByRole('textbox', { name: 'What it was for' }), 'Flowers')
    await user.type(screen.getByRole('textbox', { name: 'Why there is no receipt' }), 'Lost it')
    await user.click(screen.getByRole('checkbox', { name: /the money was my own.*I am not asking for any of it back/ }))
    await user.click(screen.getByRole('button', { name: 'Send the claim' }))
    expect(submit).toHaveBeenCalledWith(expect.objectContaining({ churchCard: true, selfSponsored: true, owedTo: null, accountName: '', sortCode: '', accountNumber: '' }), [[]])
  })

  it('opens a self sponsored claim as one', () => {
    show({ editing: existing({ church_card: true, self_sponsored: true, owed_to: null, owed_to_name: 'Self sponsored', account_name: '', account_last4: '', sort_code: null, account_number: null }) })
    expect(screen.getByRole('combobox', { name: 'Who is owed' })).toHaveTextContent('Self sponsored')
  })

  it('asks for them again when it was somebody’s own money after all', async () => {
    const { user, submit } = show()
    await owe(user, 'Church card')
    await owe(user, 'Me')
    await user.click(screen.getByRole('button', { name: 'Send the claim' }))
    expect(within(screen.getByRole('alert', { name: 'What to put right' })).getByRole('button', { name: 'The sort code is missing.' })).toBeInTheDocument()
    expect(submit).not.toHaveBeenCalled()
  })

  it('takes no journey: that is paid back by the mile', async () => {
    const { user, submit } = show()
    await user.click(screen.getByRole('button', { name: 'Add a journey' }))
    await owe(user, 'Church card')
    expect(screen.queryByRole('button', { name: 'Add a journey' })).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Send the claim' }))
    expect(within(screen.getByRole('alert', { name: 'What to put right' })).getByRole('button', { name: /can’t go on a church card claim/ })).toBeInTheDocument()
    // It has to come off, so its missing miles are not asked for as well.
    expect(within(screen.getByRole('alert', { name: 'What to put right' })).queryByRole('button', { name: /miles are missing/ })).not.toBeInTheDocument()
    expect(submit).not.toHaveBeenCalled()
  })

  it('has whoever was paid for their time accept the declaration, by no name', async () => {
    const { user } = show()
    await owe(user, 'Church card')
    await pickCategory(user, 'Honorarium')
    expect(screen.getByText('I have shown these words to whoever was paid, and they have agreed that:')).toBeInTheDocument()
    expect(screen.getByRole('checkbox', { name: 'Whoever was paid agrees, and I accept this declaration' })).toBeInTheDocument()
  })

  it('can be switched while changing a claim, either way, but not on a guest’s', async () => {
    const { user, submit } = show({ editing: existing() })
    await owe(user, 'Church card')
    await user.click(screen.getByRole('checkbox', { name: /the money was spent on the church card/ }))
    await screen.findByRole('combobox', { name: 'Category' })
    await pickCategory(user, 'Gifts')
    await user.click(screen.getByRole('button', { name: 'Save the changes' }))
    expect(submit).toHaveBeenCalledWith(expect.objectContaining({ churchCard: true, accountNumber: '' }), [[]])
  })

  it('opens a church card claim as one', () => {
    show({ editing: existing({ church_card: true, owed_to: null, owed_to_name: 'Church card', account_name: '', account_last4: '', sort_code: null, account_number: null }) })
    expect(screen.getByRole('combobox', { name: 'Who is owed' })).toHaveTextContent('Church card')
    expect(screen.queryByRole('textbox', { name: 'Sort code' })).not.toBeInTheDocument()
  })

  it('does not offer it on a guest’s claim', () => {
    show({ editing: existing({ owed_to: null, owed_guest: 'g1', owed_to_name: 'Pastor Godlee Cherian' }) })
    expect(screen.queryByRole('combobox', { name: 'Who is owed' })).not.toBeInTheDocument()
    expect(screen.getByRole('textbox', { name: 'Sort code' })).toBeInTheDocument()
  })
})
