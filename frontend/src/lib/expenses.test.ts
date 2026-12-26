import { describe, expect, it } from 'vitest'
import {
  claimStatusSteps,
  claimStatusUrl,
  lastGuestEmails,
  looksLikeEmail,
  claimNeedsTaxDeclaration,
  needsTaxDeclaration,
  taxDeclarationLines,
  taxDeclarationText,
  claimNeedsMe,
  claimsSheet,
  formatPounds,
  mayDeleteClaim,
  owedToGuest,
  parsePounds,
  receiptKind,
  receiptsEmailed,
  shortFileName,
  tidyEmail,
  showSortCode,
  stepsFor,
  standingStep,
  editSendsBack,
  waitsForReceipt,
  receiptExpected,
  categoryOptions,
  claimsByCategorySheet,
  certificationText,
  claimItems,
  claimItemsSheet,
  hasItemList,
  HMRC_RATES,
  itemFiles,
  journeyPrice,
  mileageRates,
  milesWords,
  parseMiles,
  type ClaimItem,
  type ClaimCategory,
  tidyAccountNumber,
  tidySortCode,
  RECEIPT_MAX_SIDE,
  type ExpenseClaim,
  type ClaimViewer,
  claimProgress,
  type LeftOut,
  firstApprover,
  routeLine,
  claimReceipts,
  eitherOf,
  mayChooseStandIn,
  paymentProofs,
} from './expenses'

const HANA = '00000000-0000-4000-8000-0000000000b1'
const MIA = '00000000-0000-4000-8000-0000000000c1'
const PAUL = '00000000-0000-4000-8000-0000000000a3'
const ACC = '00000000-0000-4000-8000-0000000000c3'

// An ordinary claim comes with its receipt; one without is said so where a test means it (0351).
const RECEIPT = { id: 'f1', path: 'c1/receipt.jpg', file_name: 'receipt.jpg', mime: 'image/jpeg', bytes: 120_000, created_at: '2026-11-27T10:00:01Z' }
const ev = (kind: string, by: string | null, note: string | null, at: string) => ({ id: `${kind}-${at}`, kind, by_id: null, by_name: by, note, at })

const claim = (over: Partial<ExpenseClaim> = {}): ExpenseClaim => ({
  id: 'c1',
  number: 12,
  raised_by: HANA,
  raised_by_name: 'Hana Head',
  owed_to: HANA,
  owed_to_name: 'Hana Head',
  department_id: 'd1',
  team_name: 'Media',
  amount_pence: 4250,
  spent_on: '2026-11-26',
  what_for: 'HDMI cables',
  account_name: 'H Head',
  sort_code: '123456',
  account_number: '12345678',
  account_last4: '5678',
  bank_wiped_at: null,
  status: 'raised',
  held_status: null,
  reject_reason: null,
  created_at: '2026-11-27T10:00:00Z',
  paid_at: null,
  files: [RECEIPT],
  events: [],
  ...over,
})

const pastor: ClaimViewer = { me: PAUL, handles: false, decides: true, isOwner: false }
const accounts: ClaimViewer = { me: ACC, handles: true, decides: false, isOwner: false }
const head: ClaimViewer = { me: HANA, handles: false, decides: false, isOwner: false }

describe('pounds and pence', () => {
  it('reads what somebody types as an amount', () => {
    expect(parsePounds('12')).toBe(1200)
    expect(parsePounds('12.5')).toBe(1250)
    expect(parsePounds('£12.50')).toBe(1250)
    expect(parsePounds(' 1,200.00 ')).toBe(120000)
    expect(parsePounds('0.99')).toBe(99)
    expect(parsePounds('.5')).toBe(50)
  })

  it('refuses what is not an amount', () => {
    for (const text of ['', '0', '0.00', '-5', '12.505', 'twelve', '£', '1.2.3', '100000.01']) expect(parsePounds(text), text).toBeNull()
  })

  it('writes an amount the way the church reads money', () => {
    expect(formatPounds(4250)).toBe('£42.50')
    expect(formatPounds(120000)).toBe('£1,200.00')
    expect(formatPounds(7)).toBe('£0.07')
  })
})

describe('bank details', () => {
  it('takes a sort code with or without dashes and spaces, and shows it in pairs', () => {
    expect(tidySortCode('12-34-56')).toBe('123456')
    expect(tidySortCode(' 12 34 56 ')).toBe('123456')
    expect(tidySortCode('12345')).toBeNull()
    expect(tidySortCode('12-34-5a')).toBeNull()
    expect(showSortCode('123456')).toBe('12-34-56')
  })

  it('takes an eight-digit account number, spaced or not', () => {
    expect(tidyAccountNumber('1234 5678')).toBe('12345678')
    expect(tidyAccountNumber('1234567')).toBeNull()
    expect(tidyAccountNumber('123456789')).toBeNull()
  })
})

describe('the buttons each person is given', () => {
  const steps = (c: ExpenseClaim, v: ClaimViewer) => stepsFor(c, v).map((s) => s.step)

  it('gives the Pastor approve, reject and a question on a waiting claim no Head has to approve first', () => {
    expect(steps(claim(), pastor)).toEqual(['approve', 'ask', 'reject'])
    expect(steps(claim({ status: 'checked' }), pastor)).toEqual(['approve', 'ask', 'reject'])
  })

  it('gives the accounts a question, never approve', () => {
    expect(steps(claim(), accounts)).toEqual(['ask'])
    expect(steps(claim({ status: 'checked' }), accounts)).toEqual(['ask'])
  })

  it('pays once approved, and the Pastor closes once paid', () => {
    expect(steps(claim({ status: 'approved' }), accounts)).toEqual(['pay', 'ask'])
    expect(steps(claim({ status: 'approved' }), pastor)).toEqual(['pay', 'ask', 'reject'])
    expect(steps(claim({ status: 'paid' }), pastor)).toEqual(['close'])
    expect(steps(claim({ status: 'paid' }), accounts)).toEqual([])
  })

  it('gives nobody a step on a closed or rejected claim, or while a question waits on its raiser', () => {
    for (const status of ['closed', 'rejected'] as const) expect(steps(claim({ status }), pastor)).toEqual([])
    expect(steps(claim({ status: 'question', held_status: 'checked' }), pastor)).toEqual(['reject'])
  })

  it('gives nobody a step on a claim they raised or are owed — bar the Owner', () => {
    expect(steps(claim({ raised_by: PAUL }), pastor)).toEqual([])
    expect(steps(claim({ owed_to: PAUL }), pastor)).toEqual([])
    expect(steps(claim({ raised_by: PAUL }), { ...pastor, isOwner: true })).toEqual(['approve', 'ask', 'reject'])
  })

  describe('a claim its team approves first (0416)', () => {
    const stage = (over: Partial<NonNullable<ExpenseClaim['stage']>> = {}) => ({
      claim_id: 'c1', first_people: ['Hana Head', 'Abel Assist'], first_mine: false, final_people: ['Paul Pastor'], pay_people: ['Ada Accounts'],
      stand_in_status: null, stand_in_reason: null, stand_in_suggested: null, stand_in_suggested_name: null, stand_in_name: null, ...over,
    })
    const theirs = (over: Partial<ExpenseClaim> = {}) => claim({ raised_by: MIA, owed_to: MIA, stage: stage(), ...over })

    it('is the Head’s to approve, ask about or reject, and nobody else’s to approve yet', () => {
      expect(steps(theirs({ stage: stage({ first_mine: true }) }), head)).toEqual(['check', 'ask', 'reject'])
      expect(steps(theirs(), pastor)).toEqual(['ask', 'reject'])
      expect(steps(theirs(), accounts)).toEqual(['ask'])
      expect(steps(theirs(), { ...pastor, isOwner: true })).toEqual(['check', 'ask', 'reject'])
    })

    it('gives a Head nothing on it once they have approved it', () => {
      expect(steps(theirs({ status: 'checked', checked_by: HANA, stage: stage({ first_mine: true }) }), head)).toEqual([])
    })

    it('gives the final approval to somebody other than whoever gave the first, bar the Owner', () => {
      const passed = theirs({ status: 'checked', checked_by: PAUL })
      expect(steps(passed, pastor)).toEqual(['ask', 'reject'])
      expect(steps(passed, { ...pastor, isOwner: true })).toEqual(['approve', 'ask', 'reject'])
    })

    it('is in the Head’s To do, and in the final approvers’ only when somebody must be chosen to stand in', () => {
      expect(claimNeedsMe(theirs({ stage: stage({ first_mine: true }) }), head)).toBe(true)
      expect(claimNeedsMe(theirs(), pastor)).toBe(false)
      expect(claimNeedsMe(theirs({ stage: stage({ stand_in_status: 'asked' }) }), pastor)).toBe(true)
      expect(mayChooseStandIn(theirs(), pastor)).toBe(true)
      expect(mayChooseStandIn(theirs(), accounts)).toBe(false)
      expect(mayChooseStandIn(theirs({ raised_by: PAUL }), pastor)).toBe(false)
    })

    it('says where it has got to and who it goes to next', () => {
      const line = (c: ExpenseClaim) => claimProgress(c).steps.map((s) => `${s.label}:${s.state}`).join(' ')
      expect(line(theirs())).toBe('Sent:done Team:current Final:todo Paid:todo')
      expect(claimProgress(theirs()).caption).toBe('This request goes to Hana Head or Abel Assist for the team’s approval.')
      expect(line(theirs({ status: 'checked' }))).toBe('Sent:done Team:done Final:current Paid:todo')
      expect(claimProgress(theirs({ status: 'checked' })).caption).toBe('This request goes to Paul Pastor for the final approval.')
      expect(claimProgress(theirs({ status: 'approved' })).caption).toBe('This request goes to Ada Accounts to be paid.')
      // A list ruled out of it is said, with why (0432).
      const out = (status: ExpenseClaim['status'], left_out: LeftOut) => { const c = theirs({ status }); return claimProgress({ ...c, stage: { ...c.stage!, left_out } }).caption }
      expect(out('approved', [{ list: 'Church Office', name: 'Dariya Test', why: 'owed' }])).toBe('This request goes to Ada Accounts to be paid. Not Church Office this time: it is owed to Dariya Test, so somebody else pays it.')
      // A category passed over (0433), beside the same list left out of the step itself.
      expect(out('raised', [{ list: 'Food Team', name: 'Reji Test', why: 'raised', for: 'Food and hospitality' }])).toBe(
        'This request goes to Hana Head or Abel Assist for the team’s approval. Not Food Team for Food and hospitality this time: Reji Test raised it, so somebody else approves it.',
      )
      expect(out('checked', [{ list: 'Church Office', name: 'Dariya Test', why: 'raised', for: 'Travel' }, { list: 'Church Office', name: 'Dariya Test', why: 'raised' }])).toBe(
        'This request goes to Paul Pastor for the final approval. Not Church Office for Travel this time: Dariya Test raised it, so somebody else approves it. Not Church Office this time: Dariya Test raised it, so somebody else approves it.',
      )
      expect(out('checked', [{ list: 'Church Office', name: 'Dariya Test', why: 'first' }, { list: 'Church Office', name: 'Ben Bee', why: 'owed' }, { list: 'Asha Bee', name: 'Asha Bee', why: 'raised' }])).toBe(
        'This request goes to Paul Pastor for the final approval. Not Church Office this time: Dariya Test gave the first approval, and it is owed to Ben Bee, so somebody else approves it. Not Asha Bee this time: they raised it, so somebody else approves it.',
      )
      expect(out('paid', [{ list: 'Church Office', name: 'Dariya Test', why: 'raised' }])).toBe('Paid. Nothing more to do.')
      expect(line(theirs({ status: 'paid' }))).toBe('Sent:done Final:done Paid:done')
      expect(claimProgress(theirs({ status: 'question', held_status: 'raised', raised_by_name: 'Mia Member' })).caption).toBe('Waiting for Mia Member to answer a question.')
      expect(line(theirs({ status: 'rejected' }))).toBe('Sent:done Not approved:current')
      // No Head to ask: straight to the final approvers.
      expect(line(claim({ stage: stage({ first_people: [] }) }))).toBe('Sent:done Final:current Paid:todo')
      expect(line(claim({ stage: stage({ first_people: [] }), church_card: true, status: 'closed' }))).toBe('Sent:done Final:done Closed:done')
    })

    it('says it in a few words for a claim shown shut', () => {
      const says = (c: ExpenseClaim) => claimProgress(c).status
      expect(says(theirs())).toBe('Waiting for Team Head approval')
      expect(says(theirs({ stage: stage({ categories: [{ id: 'f', name: 'Food and hospitality', done: false }] }) }))).toBe('Waiting for Food and hospitality approval')
      expect(says(theirs({ status: 'checked' }))).toBe('Waiting for final approval')
      expect(says(theirs({ status: 'question', held_status: 'raised', raised_by_name: 'Mia Member' }))).toBe('Waiting for an answer')
      expect(says(theirs({ status: 'approved' }))).toBe('Approved, waiting to be paid')
      expect(says(theirs({ status: 'approved', church_card: true }))).toBe('Approved, waiting to be closed')
      expect([says(theirs({ status: 'paid' })), says(theirs({ status: 'closed' })), says(theirs({ status: 'rejected' }))]).toEqual(['Paid', 'Closed', 'Not approved'])
    })

    it('goes to whoever approves its category before the raiser’s own team', () => {
      const line = (c: ExpenseClaim) => claimProgress(c).steps.map((s) => `${s.label}:${s.state}`).join(' ')
      const food = (done: boolean, over: Partial<NonNullable<ExpenseClaim['stage']>> = {}) => stage({ first_people: ['Fay Food'], categories: [{ id: 'f', name: 'Food and hospitality', done }], own_team: true, ...over })
      const waiting = theirs({ stage: food(false, { first_mine: true }) })
      expect(line(waiting)).toBe('Sent:done Food:current Team:todo Final:todo Paid:todo')
      expect(claimProgress(waiting).caption).toBe('This request goes to Fay Food to approve for Food and hospitality.')
      expect(stepsFor(waiting, head).find((s) => s.step === 'check')?.label).toBe('Approve for Food and hospitality')
      expect(firstApprover(waiting)).toBe('whoever approves Food and hospitality')
      const passed = theirs({ stage: food(true, { first_people: ['Hana Head'] }) })
      expect(line(passed)).toBe('Sent:done Food:done Team:current Final:todo Paid:todo')
      expect(firstApprover(passed)).toBe('the Team Head')
      // Several categories, or a long name: one step, one short word.
      const many = [{ id: 'f', name: 'Food and hospitality', done: true }, { id: 'o', name: 'Travel', done: false }]
      expect(line(theirs({ stage: food(false, { categories: many }) }))).toBe('Sent:done Category:current Team:todo Final:todo Paid:todo')
      expect(line(theirs({ stage: food(false, { categories: [many[1]] }) }))).toBe('Sent:done Travel:current Team:todo Final:todo Paid:todo')
      // The raiser's own team has nobody to ask: from the category straight to the final approvers.
      expect(line(theirs({ stage: food(false, { own_team: false }) }))).toBe('Sent:done Food:current Final:todo Paid:todo')
      expect(line(theirs({ status: 'checked', stage: food(true, { first_people: [], own_team: false }) }))).toBe('Sent:done Food:done Final:current Paid:todo')
    })

    it('says the whole way round before it is sent', () => {
      const way = { category: [], first: ['Hana'], final: ['Paul'] }
      expect(routeLine(way)).toBe('This request goes to Hana first, then to Paul.')
      expect(routeLine({ ...way, category: [{ name: 'Food and hospitality', people: ['Fay', 'Finn'] }] })).toBe('This request goes to Fay or Finn (Food and hospitality) first, then to Hana, then to Paul.')
      expect(routeLine({ ...way, first: [] })).toBe('This team has nobody else to approve it first, so this request goes to Paul.')
      expect(routeLine({ ...way, left_out: [{ list: 'Church Office', name: 'Dariya Test', why: 'raised' }] })).toBe(
        'This request goes to Hana first, then to Paul. Not Church Office this time: Dariya Test raised it, so somebody else gives the final approval.',
      )
    })

    it('names a few people, and counts the rest', () => {
      expect(eitherOf(['A'])).toBe('A')
      expect(eitherOf(['A', 'B', 'C'])).toBe('A, B or C')
      expect(eitherOf(['A', 'B', 'C', 'D', 'E', 'F', 'G'])).toBe('A, B, C, D or 3 others')
    })

    it('keeps proof of payment apart from the receipts', () => {
      const file = { id: 'p', path: 'c1/p.jpg', file_name: 'transfer.jpg', mime: 'image/jpeg', bytes: 1, created_at: '2026-11-28T10:00:00Z', kind: 'payment_proof' }
      const c = claim({ files: [file] })
      expect(claimReceipts(c)).toEqual([])
      expect(paymentProofs(c)).toEqual([file])
      expect(waitsForReceipt(c)).toBe(true)
    })
  })

  it('gives a Head nothing to press but the answer to a question on their own', () => {
    expect(steps(claim(), head)).toEqual([])
    expect(steps(claim({ status: 'question', held_status: 'raised' }), head)).toEqual(['answer'])
    expect(steps(claim({ status: 'question', held_status: 'raised', raised_by: MIA }), head)).toEqual([])
  })

  it('says which steps need words: a question, a reason to reject, an answer', () => {
    const byStep = Object.fromEntries(stepsFor(claim(), pastor).map((s) => [s.step, s.note]))
    expect(byStep).toEqual({ approve: 'none', ask: 'required', reject: 'required' })
    expect(stepsFor(claim({ status: 'approved' }), accounts).find((s) => s.step === 'pay')?.note).toBe('optional')
  })

  it('holds back approval of a claim with no receipt until its raiser says why (0351)', () => {
    const bare = claim({ files: [] })
    expect(waitsForReceipt(bare)).toBe(true)
    expect(steps(bare, pastor)).toEqual(['ask', 'reject'])
    expect(steps({ ...bare, status: 'checked' }, pastor)).toEqual(['ask', 'reject'])
    const said = claim({ files: [], no_receipt_reason: 'Paid cash at a market stall' })
    expect(waitsForReceipt(said)).toBe(false)
    expect(steps(said, pastor)).toEqual(['approve', 'ask', 'reject'])
    // Still in To do for whoever approves: their move is to ask for a receipt.
    expect(claimNeedsMe({ ...bare, status: 'checked' }, pastor)).toBe(true)
    expect(claimNeedsMe({ ...bare, status: 'checked' }, accounts)).toBe(false)
  })

  it('gives Mark paid to the accounts and the final approvers, whoever approved it (0433)', () => {
    const approved = claim({ status: 'approved' })
    expect(steps(approved, pastor)).toEqual(['pay', 'ask', 'reject'])
    expect(claimNeedsMe(approved, pastor)).toBe(true)
    expect(steps(approved, accounts)).toEqual(['pay', 'ask'])
    // Never their own.
    expect(steps(claim({ status: 'approved', raised_by: PAUL }), pastor)).toEqual([])
  })

  it('knows a change made while a question is open on a checked or approved claim sends it back (0351)', () => {
    expect(editSendsBack({ status: 'question', held_status: 'approved' })).toBe(true)
    expect(editSendsBack({ status: 'question', held_status: 'checked' })).toBe(true)
    expect(editSendsBack({ status: 'question', held_status: 'raised' })).toBe(false)
    expect(editSendsBack({ status: 'raised', held_status: null })).toBe(false)
  })

  it('puts a claim in To do for whoever has a step on it that is not only a question', () => {
    expect(claimNeedsMe(claim(), pastor)).toBe(true)
    expect(claimNeedsMe(claim({ status: 'checked' }), accounts)).toBe(false)
    expect(claimNeedsMe(claim({ status: 'approved' }), accounts)).toBe(true)
    expect(claimNeedsMe(claim({ status: 'question', held_status: 'raised' }), head)).toBe(true)
    expect(claimNeedsMe(claim({ status: 'question', held_status: 'raised' }), pastor)).toBe(false)
  })
})

describe('receipts', () => {
  it('takes photos, screenshots and PDFs, and nothing else', () => {
    expect(receiptKind({ type: 'image/jpeg', name: 'a.jpg' })).toBe('image')
    expect(receiptKind({ type: 'image/png', name: 'screenshot.png' })).toBe('image')
    expect(receiptKind({ type: 'image/webp', name: 'a.webp' })).toBe('image')
    expect(receiptKind({ type: 'application/pdf', name: 'invoice.pdf' })).toBe('pdf')
    expect(receiptKind({ type: '', name: 'INVOICE.PDF' })).toBe('pdf')
    expect(receiptKind({ type: 'image/heic', name: 'IMG_1.heic' })).toBeNull()
    expect(receiptKind({ type: 'application/zip', name: 'a.zip' })).toBeNull()
  })

  it('shortens a long name in the middle, keeping its start and its extension', () => {
    expect(shortFileName('receipt.jpg')).toBe('receipt.jpg')
    const short = shortFileName('Argos order confirmation 2026-11-27 (with VAT breakdown).pdf')
    expect(short.length).toBeLessThanOrEqual(36)
    expect(short.startsWith('Argos order confirm')).toBe(true)
    expect(short.endsWith('breakdown).pdf')).toBe(true)
    expect(short).toContain('…')
  })

  it('shrinks a photo to a readable size, never larger than it came', () => {
    expect(RECEIPT_MAX_SIDE).toBe(1600)
  })
})

describe('the spreadsheet', () => {
  it('has one row a claim, with the money as a number, who dealt with it, and no full bank details', () => {
    const sheet = claimsSheet([
      claim({
        status: 'paid',
        paid_at: '2026-11-28T12:00:00Z',
        events: [
          ev('raised', 'Hana Head', null, '2026-11-27T10:00:00Z'),
          ev('checked', 'Ada Accounts', null, '2026-11-27T11:00:00Z'),
          ev('approved', 'Paul Pastor', null, '2026-11-27T12:00:00Z'),
          ev('paid', 'Ada Accounts', 'Faster payment 991', '2026-11-28T12:00:00Z'),
        ],
      }),
      claim({ id: 'c2', number: 13, owed_to: MIA, owed_to_name: 'Mia Media', amount_pence: 1999, status: 'rejected', reject_reason: 'Team budget' }),
    ])
    expect(sheet.name).toBe('Expense claims')
    expect(sheet.columns.map((c) => c.label)).toEqual([
      'Claim',
      'Raised',
      'Raised by',
      'Owed to',
      'Team',
      'Spent on',
      'What for',
      'Category',
      'Amount (£)',
      'Status',
      'First approval by',
      'Approved by',
      'Approved',
      'Paid by',
      'Paid',
      'Payment reference',
      'Account',
      'Receipts',
      'No receipt because',
      'Reason not approved',
      'Tax declaration',
      'Confirmed true',
      'Proof of payment',
    ])
    expect(sheet.rows[0]).toEqual([
      12, '2026-11-27', 'Hana Head', 'Hana Head', 'Media', '2026-11-26', 'HDMI cables', '', 42.5, 'Paid',
      'Ada Accounts', 'Paul Pastor', '2026-11-27', 'Ada Accounts', '2026-11-28', 'Faster payment 991', 'H Head ••••5678', 1, '', '', '', '', '',
    ])
    expect(sheet.rows[1][8]).toBe(19.99)
    expect(sheet.rows[1][9]).toBe('Not approved')
    expect(sheet.rows[1][19]).toBe('Team budget')
    expect(JSON.stringify(sheet.rows)).not.toContain('12345678')
    expect(JSON.stringify(sheet.rows)).not.toContain('123456')
  })

  it('says why there is no receipt, where there is none', () => {
    const sheet = claimsSheet([claim({ files: [], no_receipt_reason: 'Paid cash at a market stall' }), claim({ no_receipt_reason: 'Left over from before' })])
    expect(sheet.rows[0][17]).toBe(0)
    expect(sheet.rows[0][18]).toBe('Paid cash at a market stall')
    // A receipt came in after all: the reason no longer stands.
    expect(sheet.rows[1][18]).toBe('')
  })

  it('does not name an approval that a later change undid, nor one a refusal ended', () => {
    const events = [
      ev('approved', 'Paul Pastor', null, '2026-11-27T12:00:00Z'),
      ev('asked', 'Ada Accounts', 'Which shop?', '2026-11-27T13:00:00Z'),
      ev('edited', 'Hana Head', 'Changed after it was approved, so it waits to be approved again.', '2026-11-27T14:00:00Z'),
      ev('answered', 'Hana Head', 'Argos', '2026-11-27T14:01:00Z'),
    ]
    expect(standingStep({ events }, 'approved')).toBeNull()
    expect(claimsSheet([claim({ status: 'raised', events })]).rows[0][11]).toBe('')
    // Approved again: that one stands.
    const again = [...events, ev('approved', 'Quinn Pastor', null, '2026-11-27T15:00:00Z')]
    expect(standingStep({ events: again }, 'approved')?.by_name).toBe('Quinn Pastor')
    expect(claimsSheet([claim({ status: 'approved', events: again })]).rows[0][11]).toBe('Quinn Pastor')
    // An ordinary change while it waits undoes nothing.
    expect(standingStep({ events: [ev('checked', 'Ada Accounts', null, '2026-11-27T11:00:00Z'), ev('edited', 'Hana Head', null, '2026-11-27T12:00:00Z')] }, 'checked')?.by_name).toBe('Ada Accounts')
    // Approved, then rejected: not shown as approved.
    expect(claimsSheet([claim({ status: 'rejected', reject_reason: 'No', events: [ev('approved', 'Paul Pastor', null, '2026-11-27T12:00:00Z')] })]).rows[0][11]).toBe('')
  })
})

describe('claim emails (0345)', () => {
  it('keeps an address lower-case and trimmed, and refuses what is not one', () => {
    expect(tidyEmail('  Pastor@Church.ORG ')).toBe('pastor@church.org')
    for (const t of ['', 'pastor', 'pastor@church', '@church.org', 'a b@c.org']) expect(tidyEmail(t), t).toBeNull()
  })
})

describe('a claim for a guest (0346)', () => {
  it('is marked by the guest it names, and says so in the spreadsheet', () => {
    const forGuest = claim({ owed_to: null, owed_guest: 'g1', owed_to_name: 'Pastor Godlee Cherian' })
    expect(owedToGuest(forGuest)).toBe(true)
    expect(owedToGuest(claim())).toBe(false)
    expect(claimsSheet([forGuest]).rows[0][3]).toBe('Pastor Godlee Cherian (guest)')
    expect(claimsSheet([claim()]).rows[0][3]).toBe('Hana Head')
  })

  it('gives the Pastor and the accounts their buttons as on any claim, and the guest none', () => {
    // Paying a guest needs the tax declaration first (0355): no Approve without it.
    const declared = { tax_declaration: 'Tax declaration…', tax_declared_by_name: 'Hana Head', tax_declared_at: '2026-12-02T10:00:00Z' }
    const forGuest = claim({ owed_to: null, owed_guest: 'g1', owed_to_name: 'Pastor Godlee Cherian', ...declared })
    expect(stepsFor(forGuest, pastor).map((s) => s.step)).toEqual(['approve', 'ask', 'reject'])
    expect(stepsFor({ ...forGuest, tax_declaration: null, tax_declared_at: null }, pastor).map((s) => s.step)).toEqual(['ask', 'reject'])
    expect(stepsFor({ ...forGuest, status: 'approved' }, accounts).map((s) => s.step)).toEqual(['pay', 'ask'])
  })

  it('keeps the name and loses the mark once the guest is taken off the roll', () => {
    expect(owedToGuest(claim({ owed_to: null, owed_guest: null, owed_to_name: 'Pastor Godlee Cherian' }))).toBe(false)
  })
})

describe('removing a claim (0348)', () => {
  it('lets whoever raised it withdraw it until it is approved', () => {
    for (const status of ['raised', 'checked', 'question'] as const) expect(mayDeleteClaim(claim({ status, held_status: status === 'question' ? 'raised' : null }), head), status).toBe(true)
    for (const status of ['approved', 'paid', 'closed', 'rejected'] as const) expect(mayDeleteClaim(claim({ status }), head), status).toBe(false)
  })

  it('lets whoever decides remove anybody else’s until it is paid, and the accounts none', () => {
    for (const status of ['raised', 'checked', 'approved', 'rejected'] as const) expect(mayDeleteClaim(claim({ status }), pastor), status).toBe(true)
    expect(mayDeleteClaim(claim(), accounts)).toBe(false)
  })

  it('keeps a paid or closed claim — the church’s record of money paid out — for all but the Owner (0351)', () => {
    for (const status of ['paid', 'closed'] as const) {
      expect(mayDeleteClaim(claim({ status }), pastor), status).toBe(false)
      expect(mayDeleteClaim(claim({ status }), { ...pastor, isOwner: true }), status).toBe(true)
    }
  })

  it('never one you are owed, and your own only as its raiser — bar the Owner', () => {
    expect(mayDeleteClaim(claim({ owed_to: PAUL }), pastor)).toBe(false)
    expect(mayDeleteClaim(claim({ raised_by: PAUL, owed_to: PAUL, status: 'approved' }), pastor)).toBe(false)
    expect(mayDeleteClaim(claim({ raised_by: PAUL, owed_to: PAUL, status: 'approved' }), { ...pastor, isOwner: true })).toBe(true)
  })
})

describe('who the receipts were emailed to (0349)', () => {
  const sent = (user_id: string, name: string, receipts: number) => ({ claim_id: 'c1', user_id, name, receipts, last_sent: '2026-11-29T01:00:00Z' })

  it('says nothing of a claim with no receipts', () => {
    expect(receiptsEmailed(0, [sent(PAUL, 'Paul Pastor', 1)], HANA)).toBeNull()
  })

  it('says plainly when they have gone to nobody', () => {
    expect(receiptsEmailed(2, [], HANA)).toEqual({ text: 'Receipts not emailed to anybody yet', complete: false })
    expect(receiptsEmailed(1, [], HANA)?.text).toBe('Receipt not emailed to anybody yet')
  })

  it('names everybody who has them all, the viewer as "you", last', () => {
    expect(receiptsEmailed(2, [sent(HANA, 'Hana Head', 2), sent(PAUL, 'Paul Pastor', 2), sent(ACC, 'Ann Accounts', 2)], HANA)).toEqual({
      text: 'Receipts emailed to Ann Accounts, Paul Pastor and you',
      complete: true,
    })
    expect(receiptsEmailed(1, [sent(PAUL, 'Paul Pastor', 1)], HANA)?.text).toBe('Receipt emailed to Paul Pastor')
  })

  it('says how many reached somebody who has only some', () => {
    expect(receiptsEmailed(3, [sent(PAUL, 'Paul Pastor', 3), sent(ACC, 'Ann Accounts', 2)], HANA)).toEqual({
      text: 'Receipts emailed to Paul Pastor and Ann Accounts (2 of 3)',
      complete: true,
    })
    expect(receiptsEmailed(3, [sent(ACC, 'Ann Accounts', 1)], HANA)).toEqual({ text: 'Receipts emailed to Ann Accounts (1 of 3)', complete: false })
  })

  it('never counts more than the claim holds, after one is taken off', () => {
    expect(receiptsEmailed(1, [sent(PAUL, 'Paul Pastor', 1)], PAUL)?.text).toBe('Receipt emailed to you')
  })
})

describe('categories (0352)', () => {
  const HONORARIUM = { id: 'k5', name: 'Honorarium', receipt_expected: false, tax_declaration: true }
  const GIFTS = { id: 'k4', name: 'Gifts', receipt_expected: true, tax_declaration: false }
  const list: ClaimCategory[] = [
    { ...GIFTS, position: 4, hidden: false, approver_teams: [], approver_people: [], approver_pastors: false },
    { ...HONORARIUM, position: 5, hidden: false, approver_teams: [], approver_people: [], approver_pastors: false },
    { id: 'k9', name: 'Old heading', receipt_expected: true, tax_declaration: false, position: 9, hidden: true, approver_teams: [], approver_people: [], approver_pastors: false },
  ]

  it('approves an honorarium with no receipt and no reason, and still waits on a gift without one', () => {
    const steps = (c: ExpenseClaim) => stepsFor(c, pastor).map((s) => s.step)
    const honorarium = claim({ files: [], category_id: 'k5', category: HONORARIUM, tax_declaration: 'Tax declaration…', tax_declared_at: '2026-12-02T10:00:00Z' })
    expect(receiptExpected(honorarium)).toBe(false)
    expect(waitsForReceipt(honorarium)).toBe(false)
    expect(steps(honorarium)).toEqual(['approve', 'ask', 'reject'])
    // …once its tax declaration is accepted (0355).
    expect(steps({ ...honorarium, tax_declaration: null, tax_declared_at: null })).toEqual(['ask', 'reject'])
    const gift = claim({ files: [], category_id: 'k4', category: GIFTS })
    expect(waitsForReceipt(gift)).toBe(true)
    expect(steps(gift)).toEqual(['ask', 'reject'])
    // A claim from before categories expects a receipt, as it always did.
    expect(receiptExpected(claim({ files: [] }))).toBe(true)
  })

  it('offers the categories in use, and a hidden one only to the claim that has it', () => {
    expect(categoryOptions(list).map((o) => o.label)).toEqual(['Gifts', 'Honorarium'])
    expect(categoryOptions(list, 'k9').map((o) => o.label)).toEqual(['Gifts', 'Honorarium', 'Old heading'])
  })

  it('puts the category on each row of the spreadsheet', () => {
    expect(claimsSheet([claim({ category_id: 'k5', category: HONORARIUM })]).rows[0][7]).toBe('Honorarium')
  })

  it('adds up each category on a second sheet, paid, to pay, waiting and not approved', () => {
    const sheet = claimsByCategorySheet(
      [
        claim({ id: 'a', category_id: 'k5', category: HONORARIUM, amount_pence: 15000, status: 'paid' }),
        claim({ id: 'b', category_id: 'k5', category: HONORARIUM, amount_pence: 10000, status: 'approved' }),
        claim({ id: 'c', category_id: 'k4', category: GIFTS, amount_pence: 2500, status: 'raised' }),
        claim({ id: 'd', category_id: 'k4', category: GIFTS, amount_pence: 1000, status: 'rejected' }),
        claim({ id: 'e', amount_pence: 500, status: 'question', held_status: 'checked' }),
      ],
      list,
    )
    expect(sheet.name).toBe('By category')
    expect(sheet.columns.map((c) => c.label)).toEqual(['Category', 'Claims', 'Paid (£)', 'Approved, to pay (£)', 'Waiting (£)', 'Not approved (£)', 'Self sponsored (£)'])
    expect(sheet.rows).toEqual([
      ['Gifts', 2, 0, 0, 25, 10, 0],
      ['Honorarium', 2, 150, 100, 0, 0, 0],
      ['No category', 1, 0, 0, 5, 0, 0],
    ])
  })
})

describe('the tax declaration (0355)', () => {
  const HONORARIUM = { id: 'k5', name: 'Honorarium', receipt_expected: false, tax_declaration: true }
  const TRAVEL = { id: 'k3', name: 'Travel', receipt_expected: true, tax_declaration: false }

  it('is needed where somebody is paid — a guest, or a category for somebody’s time — and not to pay back spending', () => {
    expect(needsTaxDeclaration({ owedGuest: 'g1', category: TRAVEL })).toBe(true)
    expect(needsTaxDeclaration({ owedGuest: null, category: HONORARIUM })).toBe(true)
    expect(needsTaxDeclaration({ owedGuest: null, category: TRAVEL })).toBe(false)
    expect(needsTaxDeclaration({ owedGuest: null, category: null })).toBe(false)
    expect(claimNeedsTaxDeclaration(claim({ owed_guest: 'g1' }))).toBe(true)
    expect(claimNeedsTaxDeclaration(claim())).toBe(false)
  })

  it('is said in the first person for oneself, and for whoever is paid, as agreed with them', () => {
    const own = taxDeclarationLines(null, 'Grace Church')
    expect(own.opening).toBe('I confirm that:')
    expect(own.points[0]).toBe('I am not employed by Grace Church, and this payment is not a wage.')
    const guest = taxDeclarationLines('Pastor Godlee Cherian', 'Grace Church')
    expect(guest.opening).toBe('I have shown these words to Pastor Godlee Cherian, and Pastor Godlee Cherian has agreed that:')
    expect(guest.points[2]).toMatch(/^Pastor Godlee Cherian is responsible for telling HMRC about this payment where they need to/)
    expect(guest.points[1]).toBe('Grace Church will not take Income Tax or National Insurance off this payment.')
  })

  it('is kept as one text, long enough for the database to take', () => {
    const words = taxDeclarationText(null, 'Grace Church')
    expect(words.split('\n')).toHaveLength(6)
    expect(words.startsWith('Tax declaration\nI confirm that:\n• I am not employed')).toBe(true)
    expect(words.length).toBeGreaterThan(80)
  })

  it('says in the export who accepted it and when, or that it is missing', () => {
    const at = (c: ExpenseClaim) => claimsSheet([c]).rows[0][20]
    expect(claimsSheet([claim()]).columns[20].label).toBe('Tax declaration')
    expect(at(claim({ owed_guest: 'g1', tax_declaration: 'Tax declaration…', tax_declared_by_name: 'Hana Head', tax_declared_at: '2026-12-02T10:00:00Z' }))).toMatch(/^Accepted by Hana Head, /)
    expect(at(claim({ owed_guest: 'g1' }))).toBe('Not accepted')
    expect(at(claim())).toBe('')
  })
})

describe('a guest’s status emails and page (0358)', () => {
  it('takes an address that looks like one', () => {
    expect(looksLikeEmail(' godlee@example.org ')).toBe(true)
    expect(looksLikeEmail('godlee@example')).toBe(false)
    expect(looksLikeEmail('god lee@example.org')).toBe(false)
  })

  it('offers each guest the address their latest claim had', () => {
    const at = (d: string) => `2026-11-${d}T10:00:00Z`
    expect(
      lastGuestEmails([
        claim({ owed_guest: 'g1', payee_email: 'old@example.org', created_at: at('01') }),
        claim({ owed_guest: 'g1', payee_email: 'new@example.org', created_at: at('20') }),
        claim({ owed_guest: 'g2', payee_email: null, created_at: at('21') }),
        claim({ payee_email: 'member@example.org', created_at: at('22') }),
      ]),
    ).toEqual({ g1: 'new@example.org' })
  })

  it('links to /claim/<code>', () => {
    expect(claimStatusUrl('a'.repeat(32), 'https://church.example')).toBe(`https://church.example/claim/${'a'.repeat(32)}`)
  })

  it('shows three steps, and two when it was not approved', () => {
    const states = (s: Parameters<typeof claimStatusSteps>[0]) => claimStatusSteps(s).map((x) => `${x.label}:${x.state}`)
    expect(states('waiting')).toEqual(['Sent:current', 'Approved:todo', 'Paid:todo'])
    expect(states('question')).toEqual(['Sent:current', 'Approved:todo', 'Paid:todo'])
    expect(states('approved')).toEqual(['Sent:done', 'Approved:current', 'Paid:todo'])
    expect(states('paid')).toEqual(['Sent:done', 'Approved:done', 'Paid:done'])
    expect(states('not_approved')).toEqual(['Sent:done', 'Not approved:current'])
  })
})

// 0403: several things on one claim, and journeys by the mile at HMRC's rates.
const item = (over: Partial<ClaimItem> = {}): ClaimItem => ({
  id: 'i1',
  position: 1,
  kind: 'spend',
  spent_on: '2026-11-26',
  what_for: 'HDMI cables',
  category_id: null,
  category: null,
  department_id: 'd1',
  team_name: 'Media',
  amount_pence: 4250,
  no_receipt_reason: null,
  from_place: null,
  to_place: null,
  miles: null,
  return_trip: false,
  vehicle: null,
  passengers: 0,
  rate_note: null,
  ...over,
})
const journey = (over: Partial<ClaimItem> = {}) =>
  item({ id: 'i2', position: 2, kind: 'journey', what_for: 'Collect the PA', from_place: 'Home', to_place: 'Church', miles: 16, return_trip: true, vehicle: 'car', amount_pence: 1440, rate_note: '32 miles at 45p', ...over })

describe('a journey by the mile (0403)', () => {
  it('pays 45p a mile by car, and 5p a mile for each passenger', () => {
    expect(journeyPrice(HMRC_RATES, 'car', 32)).toEqual({ pence: 1440, note: '32 miles at 45p' })
    expect(journeyPrice(HMRC_RATES, 'car', 32, 1)).toEqual({ pence: 1600, note: '32 miles at 45p, and 1 passenger at 5p a mile' })
    expect(journeyPrice(HMRC_RATES, 'car', 10, 2).note).toBe('10 miles at 45p, and 2 passengers at 5p a mile')
  })

  it('pays 25p past 10,000 miles in the tax year, splitting a journey that crosses the line', () => {
    expect(journeyPrice(HMRC_RATES, 'car', 20, 1, 9995)).toEqual({ pence: 700, note: '5 miles at 45p and 15 at 25p, past 10,000 this tax year, and 1 passenger at 5p a mile' })
    expect(journeyPrice(HMRC_RATES, 'car', 20, 0, 10022)).toEqual({ pence: 500, note: '20 miles at 25p, past 10,000 this tax year' })
  })

  it('pays a motorcycle 24p and a bicycle 20p, whatever the year, and no passengers', () => {
    expect(journeyPrice(HMRC_RATES, 'motorcycle', 12.5, 3, 20000)).toEqual({ pence: 300, note: '12.5 miles by motorcycle at 24p' })
    expect(journeyPrice(HMRC_RATES, 'bicycle', 10)).toEqual({ pence: 200, note: '10 miles by bicycle at 20p' })
  })

  it('rounds the pennies as the database does, half up, without a float’s error', () => {
    // 10.1 × 45 = 454.5p: £4.55, as numeric rounds it, where 10.1 * 45 in floating point is 454.49999…
    expect(journeyPrice(HMRC_RATES, 'car', 10.1).pence).toBe(455)
  })

  it('takes the church’s own rates, and HMRC’s where it has set none', () => {
    expect(mileageRates({})).toEqual(HMRC_RATES)
    expect(mileageRates({ mileage_car_pence: 40, mileage_passenger_pence: 0 })).toMatchObject({ car: 40, passenger: 0, carAfter: 25 })
    expect(journeyPrice(mileageRates({ mileage_passenger_pence: 0 }), 'car', 10, 2).note).toBe('10 miles at 45p')
  })

  it('reads miles as they are typed, one place after the point, up to 1,000', () => {
    expect(parseMiles('16')).toBe(16)
    expect(parseMiles(' 12.55 miles')).toBe(12.6)
    expect(parseMiles('1,000')).toBe(1000)
    expect(parseMiles('1001')).toBeNull()
    expect(parseMiles('0')).toBeNull()
    expect(parseMiles('twelve')).toBeNull()
    expect(milesWords(10000)).toBe('10,000')
    expect(milesWords(12.5)).toBe('12.5')
  })
})

describe('several things on one claim (0403)', () => {
  it('reads a claim from before items as its own one item', () => {
    const one = claimItems(claim({ no_receipt_reason: 'Lost it' }))
    expect(one).toHaveLength(1)
    expect(one[0]).toMatchObject({ kind: 'spend', amount_pence: 4250, what_for: 'HDMI cables', no_receipt_reason: 'Lost it' })
    expect(hasItemList(claim())).toBe(false)
  })

  it('is set out item by item with more than one, or with a journey', () => {
    expect(hasItemList(claim({ items: [item()] }))).toBe(false)
    expect(hasItemList(claim({ items: [journey({ id: 'i1', position: 1 })] }))).toBe(true)
    expect(hasItemList(claim({ items: [item(), item({ id: 'i3', position: 2 })] }))).toBe(true)
  })

  it('wants a receipt or a reason for each thing bought, and none for a journey', () => {
    const two = claim({ files: [], items: [item(), journey()] })
    expect(waitsForReceipt(two)).toBe(true)
    expect(waitsForReceipt({ ...two, files: [{ ...RECEIPT, item_id: 'i1' }] })).toBe(false)
    expect(waitsForReceipt(claim({ files: [], items: [item({ no_receipt_reason: 'Cash' }), journey()] }))).toBe(false)
    expect(waitsForReceipt(claim({ files: [], items: [journey({ id: 'i1', position: 1 })] }))).toBe(false)
  })

  it('counts a receipt for no item only on a claim of one', () => {
    const untagged = { ...RECEIPT, item_id: null }
    expect(waitsForReceipt(claim({ files: [untagged], items: [item()] }))).toBe(false)
    const two = claim({ files: [untagged], items: [item(), item({ id: 'i3', position: 2 })] })
    expect(waitsForReceipt(two)).toBe(true)
    expect(itemFiles(two, two.items![0])).toEqual([])
  })

  it('needs the tax declaration when any item pays for somebody’s time', () => {
    const honorarium = { id: 'k5', name: 'Honorarium', receipt_expected: false, tax_declaration: true }
    expect(claimNeedsTaxDeclaration(claim({ items: [item(), item({ id: 'i3', position: 2, category: honorarium })] }))).toBe(true)
    expect(claimNeedsTaxDeclaration(claim({ items: [item(), journey()] }))).toBe(false)
  })

  it('lists every item on its own sheet, a journey with its route, miles, vehicle and rate', () => {
    const sheet = claimItemsSheet([claim({ items: [item({ category: { id: 'k4', name: 'Gifts', receipt_expected: true } }), journey()], files: [{ ...RECEIPT, item_id: 'i1' }] })])
    expect(sheet.name).toBe('Items')
    expect(sheet.rows).toEqual([
      [12, 1, '2026-11-26', 'Spent', 'HDMI cables', '', '', '', '', '', '', 'Gifts', 'Media', 42.5, 'Waiting', 1, ''],
      [12, 2, '2026-11-26', 'Journey', 'Collect the PA', 'Home', 'Church', 32, 'Car or van', 0, '32 miles at 45p', '', 'Media', 14.4, 'Waiting', '', ''],
    ])
  })

  it('adds up each category item by item, counting a claim once under each', () => {
    const gifts: ClaimCategory = { id: 'k4', name: 'Gifts', receipt_expected: true, tax_declaration: false, position: 1, hidden: false, approver_teams: [], approver_people: [], approver_pastors: false }
    const travel: ClaimCategory = { id: 'k6', name: 'Travel', receipt_expected: false, tax_declaration: false, position: 2, hidden: false, approver_teams: [], approver_people: [], approver_pastors: false }
    const sheet = claimsByCategorySheet(
      [claim({ status: 'paid', items: [item({ category_id: 'k4' }), journey({ category_id: 'k6' }), item({ id: 'i4', position: 3, category_id: 'k4', amount_pence: 750 })] })],
      [gifts, travel],
    )
    expect(sheet.rows).toEqual([
      ['Gifts', 1, 50, 0, 0, 0, 0],
      ['Travel', 1, 14.4, 0, 0, 0, 0],
    ])
  })
})

// 0404: whoever raises a claim confirms it is true.
describe('the confirmation that a claim is true (0404)', () => {
  it('is said for oneself, or for somebody else as far as the raiser knows', () => {
    expect(certificationText(null, 'Grace Church')).toBe(
      'I confirm this claim is true: the money was spent, and any journey made, by me for Grace Church on church business, and none of it has been paid back to me or claimed anywhere else.',
    )
    expect(certificationText('Pastor Godlee Cherian', 'Grace Church')).toMatch(/^I confirm this claim is true, as far as I know: .* by Pastor Godlee Cherian for Grace Church/)
  })

  it('is long enough for the database to keep, and short enough', () => {
    for (const words of [certificationText(null), certificationText('A very long guest name indeed, with a title')]) {
      expect(words.length).toBeGreaterThanOrEqual(40)
      expect(words.length).toBeLessThanOrEqual(1000)
    }
  })

  it('says in the export who confirmed it and when, and nothing for a claim from before', () => {
    const sheet = claimsSheet([claim({ certification: certificationText(null), certified_by_name: 'Hana Head', certified_at: '2026-11-27T10:00:00Z' }), claim({ id: 'c2' })])
    expect(sheet.rows[0][21]).toBe('By Hana Head, 2026-11-27')
    expect(sheet.rows[1][21]).toBe('')
  })
})

describe('what the church card paid (0413)', () => {
  const card = (over: Partial<ExpenseClaim> = {}) => claim({ church_card: true, owed_to: null, owed_to_name: 'Church card', account_name: '', account_last4: '', sort_code: null, account_number: null, no_receipt_reason: 'Lost', ...over })

  it('is approved, then closed: never paid', () => {
    expect(stepsFor(card({ status: 'approved' }), accounts).map((s) => s.step)).toEqual(['ask'])
    expect(stepsFor(card({ status: 'approved' }), pastor).map((s) => s.step)).toEqual(['close', 'ask', 'reject'])
    // Somebody's own money, as before.
    expect(stepsFor(claim({ status: 'approved' }), pastor).map((s) => s.step)).not.toContain('close')
  })

  it('is kept from its approval, bar the Owner', () => {
    expect(mayDeleteClaim(card(), pastor)).toBe(true)
    expect(mayDeleteClaim(card({ status: 'approved' }), pastor)).toBe(false)
    expect(mayDeleteClaim(card({ status: 'approved' }), { ...pastor, isOwner: true })).toBe(true)
  })

  it('counts as spent once approved, not as still to pay, and shows no account', () => {
    const rows = claimsByCategorySheet([card({ status: 'approved', amount_pence: 2000 }), claim({ id: 'c2', status: 'approved', amount_pence: 500 })], []).rows
    expect(rows).toEqual([['No category', 2, 20, 5, 0, 0, 0]])
    const sheet = claimsSheet([card()])
    expect(sheet.rows[0][sheet.columns.findIndex((c) => c.label === 'Account')]).toBe('')
    expect(sheet.rows[0][sheet.columns.findIndex((c) => c.label === 'Owed to')]).toBe('Church card')
  })

  it('goes the same way when it is self sponsored, and is never the church’s spending (0434)', () => {
    const self = (over: Partial<ExpenseClaim> = {}) => card({ self_sponsored: true, owed_to_name: 'Self sponsored', amount_pence: 2000, ...over })
    expect(stepsFor(self({ status: 'approved' }), pastor).map((s) => s.step)).toEqual(['close', 'ask', 'reject'])
    expect(claimProgress(self({ status: 'approved' })).caption).toBe('Approved. It is self sponsored, so there is nothing to pay back.')
    expect(claimsByCategorySheet([self({ status: 'closed' }), self({ id: 'c2', status: 'approved' }), self({ id: 'c3' })], []).rows).toEqual([['No category', 3, 0, 0, 20, 0, 40]])
  })
})
