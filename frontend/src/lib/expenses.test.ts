import { describe, expect, it } from 'vitest'
import {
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
  tidyAccountNumber,
  tidySortCode,
  RECEIPT_MAX_SIDE,
  type ExpenseClaim,
  type ClaimViewer,
} from './expenses'

const HANA = '00000000-0000-4000-8000-0000000000b1'
const MIA = '00000000-0000-4000-8000-0000000000c1'
const PAUL = '00000000-0000-4000-8000-0000000000a3'
const ACC = '00000000-0000-4000-8000-0000000000c3'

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
  files: [],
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

  it('gives the Pastor approve, reject and a question on a waiting claim, and check as well', () => {
    expect(steps(claim(), pastor)).toEqual(['approve', 'check', 'ask', 'reject'])
    expect(steps(claim({ status: 'checked' }), pastor)).toEqual(['approve', 'ask', 'reject'])
  })

  it('gives the accounts check and a question, never approve', () => {
    expect(steps(claim(), accounts)).toEqual(['check', 'ask'])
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
    expect(steps(claim({ raised_by: PAUL }), { ...pastor, isOwner: true })).toEqual(['approve', 'check', 'ask', 'reject'])
  })

  it('gives a Head nothing to press but the answer to a question on their own', () => {
    expect(steps(claim(), head)).toEqual([])
    expect(steps(claim({ status: 'question', held_status: 'raised' }), head)).toEqual(['answer'])
    expect(steps(claim({ status: 'question', held_status: 'raised', raised_by: MIA }), head)).toEqual([])
  })

  it('says which steps need words: a question, a reason to reject, an answer', () => {
    const byStep = Object.fromEntries(stepsFor(claim(), pastor).map((s) => [s.step, s.note]))
    expect(byStep).toEqual({ approve: 'none', check: 'none', ask: 'required', reject: 'required' })
    expect(stepsFor(claim({ status: 'approved' }), accounts).find((s) => s.step === 'pay')?.note).toBe('optional')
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
  it('has one row a claim, with the money as a number and no full bank details', () => {
    const sheet = claimsSheet([
      claim({ status: 'paid', paid_at: '2026-11-28T12:00:00Z' }),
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
      'Amount (£)',
      'Status',
      'Paid',
      'Account',
      'Receipts',
      'Reason not approved',
    ])
    expect(sheet.rows[0]).toEqual([12, '2026-11-27', 'Hana Head', 'Hana Head', 'Media', '2026-11-26', 'HDMI cables', 42.5, 'Paid', '2026-11-28', 'H Head ••••5678', 0, ''])
    expect(sheet.rows[1][7]).toBe(19.99)
    expect(sheet.rows[1][8]).toBe('Not approved')
    expect(sheet.rows[1][12]).toBe('Team budget')
    expect(JSON.stringify(sheet.rows)).not.toContain('12345678')
    expect(JSON.stringify(sheet.rows)).not.toContain('123456')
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
    const forGuest = claim({ owed_to: null, owed_guest: 'g1', owed_to_name: 'Pastor Godlee Cherian' })
    expect(stepsFor(forGuest, pastor).map((s) => s.step)).toEqual(['approve', 'check', 'ask', 'reject'])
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

  it('lets whoever decides remove anybody else’s at any stage, and the accounts none', () => {
    for (const status of ['raised', 'approved', 'paid', 'closed', 'rejected'] as const) expect(mayDeleteClaim(claim({ status }), pastor), status).toBe(true)
    expect(mayDeleteClaim(claim(), accounts)).toBe(false)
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
