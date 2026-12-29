import { describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { ExpenseClaimCard } from './ExpenseClaimCard'
import type { ClaimItem, ClaimViewer, ExpenseClaim } from '../lib/expenses'

/*
 * One claim on the Expense Claims page (0343, 0351): what it says about a
 * missing receipt, who may pay it, and how hard it warns before a paid one
 * is removed.
 */

const signed = vi.hoisted(() => ({ times: 0 }))
vi.mock('../lib/supabaseClient', () => ({
  supabase: {
    from: () => ({ select: () => Promise.resolve({ data: [], error: null }) }),
    rpc: () => Promise.resolve({ data: [], error: null }),
    storage: { from: () => ({ createSignedUrl: () => Promise.resolve({ data: { signedUrl: `blob:${++signed.times}` }, error: null }) }) },
  },
}))
vi.mock('../auth/AuthContext', () => ({ useAuth: () => ({ isAdmin: false }) }))

const HANA = '00000000-0000-4000-8000-0000000000b1'
const PAUL = '00000000-0000-4000-8000-0000000000a3'
const pastor: ClaimViewer = { me: PAUL, handles: false, decides: true, isOwner: false }
const head: ClaimViewer = { me: HANA, handles: false, decides: false, isOwner: false }

const claim = (over: Partial<ExpenseClaim> = {}): ExpenseClaim => ({
  id: 'c1', number: 12, raised_by: HANA, raised_by_name: 'Hana Head', owed_to: HANA, owed_to_name: 'Hana Head', department_id: 'd1', team_name: 'Media',
  amount_pence: 4250, spent_on: '2026-11-26', what_for: 'HDMI cables', account_name: 'H Head', sort_code: '123456', account_number: '12345678',
  account_last4: '5678', bank_wiped_at: null, status: 'raised', held_status: null, reject_reason: null, created_at: '2026-11-27T10:00:00Z', paid_at: null,
  files: [], events: [], ...over,
})

function show(c: ExpenseClaim, viewer: ClaimViewer, more: Partial<Parameters<typeof ExpenseClaimCard>[0]> = {}) {
  const onReason = vi.fn(async () => {})
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(
    <QueryClientProvider client={client}>
      <ExpenseClaimCard claim={c} viewer={viewer} sees={viewer.decides} onStep={async () => {}} onAnswer={async () => {}} onAddReceipts={async () => {}} onReason={onReason} {...more} />
    </QueryClientProvider>,
  )
  // Shut to start with: what is in it is a press away.
  fireEvent.click(screen.getByRole('button', { name: /^Claim \d+,/ }))
  return { user: userEvent.setup(), onReason }
}

describe('a claim in the list, shut', () => {
  const draw = (c: ExpenseClaim, viewer: ClaimViewer, named = false) => {
    render(
      <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
        <ExpenseClaimCard named={named} claim={c} viewer={viewer} sees={viewer.decides} onStep={async () => {}} onAnswer={async () => {}} onAddReceipts={async () => {}} onReason={async () => {}} />
      </QueryClientProvider>,
    )
    return screen.getByRole('button', { name: /^Claim 12,/ })
  }

  it('is open when a link from the Dashboard names it', () => {
    expect(draw(claim(), pastor, true)).toHaveAttribute('aria-expanded', 'true')
    expect(screen.getByRole('button', { name: 'Ask a question' })).toBeInTheDocument()
  })

  it('is shared by its link, with only its number beside it', async () => {
    const user = userEvent.setup()
    const share = vi.fn().mockResolvedValue(undefined)
    Object.defineProperty(navigator, 'share', { configurable: true, value: share })
    Object.defineProperty(window, 'matchMedia', { configurable: true, value: (q: string) => ({ matches: q === '(pointer: coarse)' }) })
    draw(claim(), pastor, true)
    await user.click(screen.getByRole('button', { name: 'Share claim 12' }))
    Reflect.deleteProperty(navigator, 'share')
    Reflect.deleteProperty(window, 'matchMedia')
    expect(share).toHaveBeenCalledWith({ title: 'Expense claim 12', text: 'Expense claim 12', url: `${window.location.origin}/expenses?claim=c1` })
  })

  it('says how much, who raised it what it is for and what it waits for, and nothing else until it is pressed', async () => {
    const user = userEvent.setup()
    const tile = draw(claim(), pastor)
    expect(screen.getAllByRole('button')).toEqual([tile])
    expect(tile).toHaveAttribute('aria-expanded', 'false')
    expect(tile).toHaveTextContent('£42.50')
    expect(tile).toHaveTextContent('Hana Head')
    expect(tile).toHaveTextContent('Waiting for final approval')
    // What it is for, in brief: opened, the card says it in full instead.
    expect(within(tile).getByText('HDMI cables')).toBeInTheDocument()
    await user.click(tile)
    expect(within(tile).queryByText('HDMI cables')).toBeNull()
    expect(tile).toHaveAttribute('aria-expanded', 'true')
    expect(screen.getByText('HDMI cables')).toBeVisible()
  })

  it('keeps what was half written in it when it is shut and opened again', async () => {
    const user = userEvent.setup()
    const tile = draw(claim(), head)
    await user.click(tile)
    await user.click(screen.getByRole('button', { name: 'Say why there’s no receipt' }))
    await user.type(screen.getByRole('textbox'), 'Paid cash')
    await user.click(tile)
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument()
    await user.click(tile)
    expect(screen.getByRole('textbox')).toHaveValue('Paid cash')
  })

  it('tells its raiser what only they can do about it', () => {
    expect(draw(claim(), head)).toHaveTextContent('Waiting for your receipt')
  })
})

describe('a claim with no receipt', () => {
  it('asks its raiser for a receipt or a reason, and saves the reason', async () => {
    const { user, onReason } = show(claim(), head)
    expect(screen.getByText(/No receipt yet\. Add one, or say why there isn’t one/)).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Say why there’s no receipt' }))
    await user.type(screen.getByRole('textbox', { name: 'Why there is no receipt' }), 'Paid cash at a market stall')
    await user.click(screen.getByRole('button', { name: 'Save the reason' }))
    expect(onReason).toHaveBeenCalledWith('Paid cash at a market stall')
  })

  it('tells whoever approves why there is no Approve yet', () => {
    show(claim(), pastor)
    expect(screen.getByText(/No receipt, and no reason given\. It can be approved once Hana Head adds one or says why\./)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Approve' })).not.toBeInTheDocument()
  })

  it('shows the reason once given, and Approve with it', () => {
    show(claim({ no_receipt_reason: 'Paid cash at a market stall' }), pastor)
    expect(screen.getByText('Paid cash at a market stall')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Approve' })).toBeInTheDocument()
  })
})

describe('paying a claim', () => {
  it('lets whoever approved it mark it paid (0433)', () => {
    show(claim({ status: 'approved', files: [{ id: 'f', path: 'c1/r.pdf', file_name: 'r.pdf', mime: 'application/pdf', bytes: 1, created_at: '2026-11-27T10:00:01Z' }] }), { ...pastor, handles: true })
    expect(screen.getByRole('button', { name: 'Mark paid' })).toBeInTheDocument()
  })
})

describe('removing a paid claim (the Owner only)', () => {
  it('calls it deleting, not withdrawing, and says it is the record of money paid out', async () => {
    const { user } = show(claim({ status: 'paid', paid_at: '2026-11-28T12:00:00Z', no_receipt_reason: 'Cash' }), { ...head, isOwner: true }, { onDelete: async () => {} })
    await user.click(screen.getByRole('button', { name: 'Delete' }))
    expect(screen.getByText(/it is the church’s record of £42\.50 paid out/)).toBeInTheDocument()
  })
})

// 0355: a claim that pays somebody waits for its raiser to accept the tax declaration.
describe('a claim that pays a guest', () => {
  const guestClaim = (over: Partial<ExpenseClaim> = {}) =>
    claim({ owed_to: null, owed_guest: 'g1', owed_to_name: 'Pastor Gideon Clayton', no_receipt_reason: 'Ticket kept by the guest', ...over })

  it('lets its raiser read the declaration and accept it for the guest', async () => {
    const onDeclare = vi.fn(async () => {})
    const { user } = show(guestClaim(), head, { onDeclare })
    expect(screen.getByText(/the tax declaration is needed: it can’t be approved without/)).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Read and accept it' }))
    expect(screen.getByText('I have shown these words to Pastor Gideon Clayton, and Pastor Gideon Clayton has agreed that:')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Accept' })).toBeDisabled()
    await user.click(screen.getByRole('checkbox', { name: 'Pastor Gideon Clayton agrees, and I accept this declaration' }))
    await user.click(screen.getByRole('button', { name: 'Accept' }))
    expect(onDeclare).toHaveBeenCalledWith(expect.stringMatching(/^Tax declaration\nI have shown these words to Pastor Gideon Clayton/))
  })

  it('offers whoever approves no Approve until it is accepted, and says why', () => {
    show(guestClaim(), pastor)
    expect(screen.getByText('Waiting for Hana Head to accept the tax declaration. It can be approved after.')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Approve' })).not.toBeInTheDocument()
  })

  it('shows who accepted it, and the words, once it is', () => {
    show(guestClaim({ tax_declaration: 'Tax declaration\nI have shown these words…', tax_declared_by_name: 'Hana Head', tax_declared_at: '2026-12-02T10:00:00Z' }), pastor)
    expect(screen.getByText(/^Tax declaration accepted by Hana Head,/)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Approve' })).toBeInTheDocument()
  })
})

// 0360: the guest may confirm their details from their link; it is said, not waited on. And the claim as a PDF.
describe('a guest’s own confirmation, and the PDF', () => {
  const guestClaim = (over: Partial<ExpenseClaim> = {}) =>
    claim({ owed_to: null, owed_guest: 'g1', owed_to_name: 'Pastor Gideon Clayton', no_receipt_reason: 'Ticket kept by the guest', payee_confirmed_at: null, ...over })

  it('says the guest has not confirmed yet, and that paying it does not need it', () => {
    show(guestClaim(), pastor)
    expect(screen.getByText('Pastor Gideon Clayton hasn’t confirmed their details yet. It isn’t needed to pay it.')).toBeInTheDocument()
  })

  it('says when they did', () => {
    show(guestClaim({ payee_confirmed_at: '2026-12-02T10:00:00Z' }), head)
    expect(screen.getByText(/^Pastor Gideon Clayton confirmed their details,/)).toBeInTheDocument()
  })

  it('says nothing of it for a claim that is not a guest’s', () => {
    show(claim({ payee_confirmed_at: null }), pastor)
    expect(screen.queryByText(/confirmed their details/)).not.toBeInTheDocument()
  })

  it('downloads the claim as a PDF, and says so when it cannot', async () => {
    const onDownloadPdf = vi.fn(async () => {
      throw new Error('boom')
    })
    const { user } = show(claim(), pastor, { onDownloadPdf })
    await user.click(screen.getByRole('button', { name: 'Download PDF' }))
    expect(onDownloadPdf).toHaveBeenCalled()
    expect(await screen.findByText('The PDF could not be made. Try again in a moment.')).toBeInTheDocument()
  })

  it('offers no download where the page gives none (a preview)', () => {
    show(claim(), pastor)
    expect(screen.queryByRole('button', { name: 'Download PDF' })).not.toBeInTheDocument()
  })
})

describe('looking at the PDF first (0361)', () => {
  it('offers Preview PDF beside Download PDF', async () => {
    const onPreviewPdf = vi.fn()
    const { user } = show(claim(), pastor, { onPreviewPdf, onDownloadPdf: async () => {} })
    expect(screen.getByRole('button', { name: 'Download PDF' })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Preview PDF' }))
    expect(onPreviewPdf).toHaveBeenCalled()
  })

  it('offers no preview where the page gives none (a preview of a role)', () => {
    show(claim(), pastor)
    expect(screen.queryByRole('button', { name: 'Preview PDF' })).not.toBeInTheDocument()
  })
})

// 0403: a claim of several things, or a journey, is set out item by item.
describe('a claim of several items', () => {
  const base: ClaimItem = {
    id: 'i1', position: 1, kind: 'spend', spent_on: '2026-11-30', what_for: 'Food for lessons', category_id: null, category: null, department_id: 'd1',
    team_name: 'Media', amount_pence: 1799, no_receipt_reason: null, from_place: null, to_place: null, miles: null, return_trip: false, vehicle: null, passengers: 0, rate_note: null,
  }
  const several = (over: Partial<ExpenseClaim> = {}) =>
    claim({
      amount_pence: 3239,
      what_for: 'Food for lessons; Mileage, Home to Church and back',
      items: [
        base,
        { ...base, id: 'i2', position: 2, kind: 'journey', what_for: 'Collect the PA', from_place: 'Home', to_place: 'Church', miles: 16, return_trip: true, vehicle: 'car', amount_pence: 1440, rate_note: '32 miles at 45p' },
      ],
      ...over,
    })

  it('lists each item with its amount, a journey with its route and rate, and the total', () => {
    show(several(), pastor)
    const list = screen.getByRole('list', { name: 'Items' })
    expect(within(list).getByText('Food for lessons')).toBeInTheDocument()
    expect(within(list).getByText('£17.99')).toBeInTheDocument()
    expect(within(list).getByText('Home to Church and back')).toBeInTheDocument()
    expect(within(list).getByText('32 miles at 45p')).toBeInTheDocument()
    expect(within(list).getByText('£14.40')).toBeInTheDocument()
    expect(within(list).getByText('£32.39')).toBeInTheDocument()
  })

  it('says on its shut tile what it is for: the first three with what each cost, and how many more', async () => {
    const items = several().items!
    const many = [...items, { ...items[0], id: 'i3', what_for: 'Paint', amount_pence: 500 }, { ...items[0], id: 'i4', what_for: 'Brushes', amount_pence: 700 }]
    const { user } = show(several({ items: many }), pastor)
    await user.click(screen.getByRole('button', { name: /^Claim \d+/ }))
    const tile = screen.getByRole('button', { name: /^Claim \d+/, expanded: false })
    expect(tile).toHaveTextContent('Food for lessons£17.99')
    expect(tile).toHaveTextContent('Mileage · Home to Church and back£14.40')
    expect(tile).toHaveTextContent('and 1 more item')
    expect(tile).not.toHaveTextContent('Brushes')
  })

  it('waits on the item with no receipt, not the journey, and asks its raiser item by item', async () => {
    const onItemReason = vi.fn(async () => {})
    const { user } = show(several(), head, { onItemReason })
    expect(screen.getAllByText(/No receipt yet/)).toHaveLength(1)
    await user.click(screen.getByRole('button', { name: 'Say why there’s no receipt' }))
    await user.type(screen.getByRole('textbox', { name: 'Why there is no receipt for item 1' }), 'Cash at the market')
    await user.click(screen.getByRole('button', { name: 'Save the reason' }))
    expect(onItemReason).toHaveBeenCalledWith('i1', 'Cash at the market')
  })

  it('counts a receipt for its own item, and lets the Pastor approve once each has one', () => {
    show(several({ files: [{ id: 'f1', path: 'c1/r.jpg', file_name: 'r.jpg', mime: 'image/jpeg', bytes: 1, created_at: '2026-11-27T10:00:01Z', item_id: 'i1' }] }), pastor)
    expect(screen.getByRole('button', { name: 'Approve' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Open r.jpg' })).toBeInTheDocument()
  })
})

// A receipt's link lives five minutes; the page is read for longer.
describe('opening a receipt', () => {
  it('asks for a fresh link once the picture’s own is near its end', async () => {
    const opened = vi.spyOn(window, 'open').mockReturnValue(null)
    const clock = vi.spyOn(Date, 'now')
    const began = Date.now()
    signed.times = 0
    const { user } = show(claim({ files: [{ id: 'f1', path: 'c1/r.jpg', file_name: 'r.jpg', mime: 'image/jpeg', bytes: 1, created_at: '2026-11-27T10:00:01Z', item_id: null }] }), pastor)
    const receipt = screen.getByRole('button', { name: 'Open r.jpg' })
    await waitFor(() => expect(receipt.querySelector('img')).not.toBeNull())
    await user.click(receipt)
    expect(opened).toHaveBeenLastCalledWith('blob:1', '_blank', 'noopener')
    clock.mockReturnValue(began + 6 * 60_000)
    await user.click(receipt)
    await waitFor(() => expect(opened).toHaveBeenLastCalledWith('blob:2', '_blank', 'noopener'))
    clock.mockRestore()
    opened.mockRestore()
  })
})

// 0404: the raiser's word that it is true, on the claim as it was ticked.
describe('a claim confirmed true', () => {
  it('says who confirmed it and when, with the words; a claim from before says nothing', () => {
    show(claim({ certification: 'I confirm this claim is true: the money was spent by me for the church on church business.', certified_by_name: 'Hana Head', certified_at: '2026-11-27T10:00:00Z' }), pastor)
    expect(screen.getByText(/^Confirmed true by Hana Head,/)).toBeInTheDocument()
    expect(screen.getByText(/^I confirm this claim is true: the money was spent by me/)).toBeInTheDocument()
  })

  it('says nothing of a claim raised before the tick', () => {
    show(claim(), pastor)
    expect(screen.queryByText(/^Confirmed true by/)).not.toBeInTheDocument()
  })
})

describe('a self sponsored claim (0434)', () => {
  it('says so, and is closed, never paid', () => {
    show(claim({ church_card: true, self_sponsored: true, owed_to: null, owed_to_name: 'Self sponsored', account_name: '', account_last4: '', sort_code: null, account_number: null, no_receipt_reason: 'Lost', status: 'approved' }), pastor)
    expect(screen.getByText('Self sponsored: nothing to pay back.')).toBeInTheDocument()
    expect(screen.queryByText(/church card/i)).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Mark paid' })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Close' })).toBeInTheDocument()
  })
})

describe('a claim the church card paid (0413)', () => {
  const card = { church_card: true, owed_to: null, owed_to_name: 'Church card', account_name: '', account_last4: '', sort_code: null, account_number: null, no_receipt_reason: 'Lost' } as const

  it('says so, with no account and no payment to make', () => {
    show(claim({ ...card, status: 'approved' }), pastor)
    expect(screen.getByText('Paid with the church card: nothing to pay back.')).toBeInTheDocument()
    expect(screen.queryByText(/Pay into/)).not.toBeInTheDocument()
    expect(screen.queryByText(/for Church card/)).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Mark paid' })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Close' })).toBeInTheDocument()
  })
})

describe('a claim its team approves first (0416)', () => {
  const MIA = '00000000-0000-4000-8000-0000000000c1'
  const stage = (over: Partial<NonNullable<ExpenseClaim['stage']>> = {}) => ({
    claim_id: 'c1', first_people: ['Hana Head'], first_mine: false, final_people: ['Paul Pastor'], pay_people: ['Ada Accounts'],
    stand_in_status: null, stand_in_reason: null, stand_in_suggested: null, stand_in_suggested_name: null, stand_in_name: null, ...over,
  })
  const theirs = (over: Partial<ExpenseClaim> = {}) =>
    claim({
      raised_by: MIA, raised_by_name: 'Mia Member', owed_to: MIA, owed_to_name: 'Mia Member', stage: stage(),
      files: [{ id: 'f', path: 'c1/r.pdf', file_name: 'r.pdf', mime: 'application/pdf', bytes: 1, created_at: '2026-11-27T10:00:01Z' }], ...over,
    })
  const standIn = () => ({ ask: vi.fn(async () => {}), set: vi.fn(async () => {}) })

  it('says where it is and who it goes to', () => {
    show(theirs(), { ...head, me: MIA })
    expect(screen.getByText('This request goes to Hana Head for the team’s approval.')).toBeInTheDocument()
  })

  it('gives the Head the first approval, and never the bank details', () => {
    show(theirs({ stage: stage({ first_mine: true }), account_name: '', sort_code: null, account_number: null, account_last4: '' }), head)
    expect(screen.getByRole('button', { name: 'Approve for the team' })).toBeInTheDocument()
    expect(document.body).not.toHaveTextContent(/Sort code|12-34-56|12345678/)
  })

  it('offers the Head nothing the database keeps for the accounts, once it is paid', () => {
    const paid = theirs({ status: 'paid', stage: stage({ first_mine: true }) })
    show(paid, head, { onProof: vi.fn(async () => {}), onCategory: vi.fn(async () => {}), categories: [{ id: 'k', name: 'Travel', receipt_expected: true, tax_declaration: false, position: 1, hidden: false, approver_teams: [], approver_people: [], approver_pastors: false }] })
    expect(screen.queryByText('Add proof of payment')).not.toBeInTheDocument()
    expect(screen.queryByRole('combobox', { name: 'Category' })).not.toBeInTheDocument()
  })

  it('lets its raiser say the Head is away, which only tells the final approvers', async () => {
    const onStandIn = standIn()
    const { user } = show(theirs(), { ...head, me: MIA }, { onStandIn })
    await user.click(screen.getByRole('button', { name: 'Is the Team Head not available?' }))
    const send = screen.getByRole('button', { name: 'Tell the final approvers' })
    expect(send).toBeDisabled()
    await user.type(screen.getByRole('textbox', { name: 'Why the Team Head cannot approve it' }), 'Away until the 14th')
    await user.click(send)
    expect(onStandIn.ask).toHaveBeenCalledWith('Away until the 14th', null)
    expect(onStandIn.set).not.toHaveBeenCalled()
  })

  it('leaves the choice of who stands in to a final approver', async () => {
    const onStandIn = standIn()
    const asked = theirs({ stage: stage({ stand_in_status: 'asked', stand_in_reason: 'Away until the 14th', stand_in_suggested: HANA, stand_in_suggested_name: 'Zed Friend' }) })
    const { user } = show(asked, pastor, { onStandIn })
    expect(screen.getByText(/Away until the 14th/)).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Ask Zed Friend' }))
    expect(onStandIn.set).toHaveBeenCalledWith(HANA)
  })

  it('shows its raiser no way to choose who approves it', () => {
    show(theirs({ stage: stage({ stand_in_status: 'asked', stand_in_reason: 'Away' }) }), { ...head, me: MIA }, { onStandIn: standIn() })
    expect(screen.queryByRole('button', { name: /Choose|Ask |approve it first|Leave it/ })).not.toBeInTheDocument()
  })
})
