import { describe, expect, it } from 'vitest'
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib'

/*
 * A claim as a PDF (0360): the church's copy, a guest's copy, and a
 * guest's payment confirmation, each drawn from the facts the database
 * gives that reader; text the standard fonts cannot draw does not stop it;
 * a long history runs onto more pages.
 *
 * The function's own file, found by pattern rather than named in an
 * import, for the reason pushBatch.test.ts gives.
 */
type Facts = Record<string, unknown> & { number: number; status: string; paid_at: string | null; history: unknown[] }
interface ClaimPdf {
  claimPdf: (
    lib: unknown,
    f: Facts,
    o: { church: string; reader: 'church' | 'guest'; made: Date; link?: string | null; receipts?: { name: string; mime: string; bytes: Uint8Array }[]; receiptsLeft?: number },
  ) => Promise<Uint8Array>
  claimPdfName: (f: Facts, reader: 'church' | 'guest') => string
  signOff: (f: Facts, reader: 'church' | 'guest') => [string, string][]
  isPaymentConfirmation: (f: Facts, reader: 'church' | 'guest') => boolean
  winAnsi: (text: string) => string
  itemised: (f: Facts) => boolean
  longDay: (iso: string) => string
  moment: (iso: string) => string
}
const [pdf] = Object.values(import.meta.glob('../../../supabase/functions/push-notify/claimPdf.ts', { eager: true })) as ClaimPdf[]
const lib = { PDFDocument, StandardFonts, rgb }
const church = 'Rehoboth International Ministries'
const made = new Date('2026-12-02T19:58:00Z')

const facts = (over: Partial<Facts> = {}): Facts => ({
  number: 31,
  status: 'raised',
  held_status: null,
  raised_by: 'Hana Head',
  raised_on: '2026-12-01',
  owed_to: 'Pastor Godlee Cherian',
  guest: true,
  for_somebody: true,
  team: 'Worship',
  category: 'Travel',
  amount: '£40.00',
  spent_on: '2026-11-29',
  what_for: 'Train fare from Leeds — return',
  bank: { name: 'G Cherian', sort_code: '123456', account_number: '12345678', last4: '5678' },
  bank_wiped: false,
  receipts: ['ticket.jpg'],
  no_receipt_reason: null,
  reject_reason: null,
  declaration: 'Tax declaration\nI have shown these words to Pastor Godlee Cherian, and Pastor Godlee Cherian has agreed that:\n• Pastor Godlee Cherian is not employed by Rehoboth International Ministries, and this payment is not a wage.',
  declared_by: 'Hana Head',
  declared_at: '2026-12-01T10:00:00Z',
  confirmed_at: null,
  confirmation: null,
  paid_at: null,
  link: 'abc',
  history: [{ at: '2026-12-01T10:00:00Z', kind: 'raised', by: 'Hana Head', note: null }],
  ...over,
})

const titleOf = async (bytes: Uint8Array) => (await PDFDocument.load(bytes)).getTitle()
const pagesOf = async (bytes: Uint8Array) => (await PDFDocument.load(bytes)).getPageCount()

describe('a claim as a PDF', () => {
  it('draws the church’s copy on A4, titled with the claim, in a page or two before any receipts', async () => {
    const bytes = await pdf.claimPdf(lib, facts(), { church, reader: 'church', made })
    expect(new TextDecoder().decode(bytes.slice(0, 5))).toBe('%PDF-')
    expect(await titleOf(bytes)).toBe(`Expense claim 31 · ${church}`)
    expect(await pagesOf(bytes)).toBeLessThanOrEqual(2)
    expect(pdf.claimPdfName(facts(), 'church')).toBe('Expense claim 31.pdf')
  })

  it('gives a guest their copy, and once paid their payment confirmation', async () => {
    const guest = await pdf.claimPdf(lib, facts(), { church, reader: 'guest', made, link: 'https://example.org/claim/abc' })
    expect(await titleOf(guest)).toBe(`Your expense claim 31 · ${church}`)
    const paid = facts({ status: 'paid', paid_at: '2026-12-03T09:00:00Z', bank: { name: 'G Cherian', sort_code: '123456', last4: '5678' } })
    expect(pdf.isPaymentConfirmation(paid, 'guest')).toBe(true)
    expect(pdf.isPaymentConfirmation(paid, 'church')).toBe(false)
    expect(pdf.claimPdfName(paid, 'guest')).toBe('Payment confirmation - claim 31.pdf')
    const confirmation = await pdf.claimPdf(lib, paid, { church, reader: 'guest', made })
    expect(await titleOf(confirmation)).toBe(`Payment confirmation · ${church}`)
  })

  it('draws what the fonts cannot, as near as they can', async () => {
    expect(pdf.winAnsi('Café £40 — “ok” 🙏 Łódź')).toBe('Café £40 — “ok” ? Lódz')
    const bytes = await pdf.claimPdf(lib, facts({ what_for: 'Flowers 💐 for Ζωή', owed_to: 'Łukasz' }), { church, reader: 'church', made })
    expect(await pagesOf(bytes)).toBeLessThanOrEqual(2)
  })

  it('runs a long history onto more pages, and a word too long for a line onto the next', async () => {
    const history = Array.from({ length: 60 }, (_, i) => ({ at: '2026-12-01T10:00:00Z', kind: 'edited', by: 'Hana Head', note: `Change ${i}: ${'x'.repeat(i === 3 ? 300 : 20)}` }))
    const bytes = await pdf.claimPdf(lib, facts({ history, confirmed_at: '2026-12-02T08:00:00Z', confirmation: 'I confirm. '.repeat(30) }), { church, reader: 'church', made })
    expect(await pagesOf(bytes)).toBeGreaterThan(1)
  })

  it('says when the account is not shown, or was removed', async () => {
    for (const over of [{ bank: null }, { bank: null, bank_wiped: true, status: 'closed', paid_at: '2026-12-03T09:00:00Z' }]) {
      expect(await pagesOf(await pdf.claimPdf(lib, facts(over), { church, reader: 'church', made }))).toBe(1)
    }
  })

  it('writes dates the way the church does, in London time', () => {
    expect(pdf.longDay('2026-11-27')).toBe('27 November 2026')
    expect(pdf.moment('2026-07-01T18:30:00Z')).toBe('1 Jul 2026, 19:30')
  })
})

// A photographed receipt (JPEG, as the app keeps every photo), a PNG, and a two-page PDF.
const bytesOf = (b64: string) => Uint8Array.from(atob(b64), (c) => c.charCodeAt(0))
const JPG = bytesOf('/9j/4AAQSkZJRgABAQAAAAAAAAD/2wBDABALDA4MChAODQ4SERATGCgaGBYWGDEjJR0oOjM9PDkzODdASFxOQERXRTc4UG1RV19iZ2hnPk1xeXBkeFxlZ2P/2wBDARESEhgVGC8aGi9jQjhCY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2P/wAARCACgAHgDASIAAhEBAxEB/8QAGAABAQEBAQAAAAAAAAAAAAAAAAcEBgX/xAAsEAEAAAQFAwMCBwAAAAAAAAAAAQIEBQMVFlTREpOjBhFBE7IhIjE1NnOC/8QAFgEBAQEAAAAAAAAAAAAAAAAAAAEC/8QAFhEBAQEAAAAAAAAAAAAAAAAAABEB/9oADAMBAAIRAxEAPwDswcbf75cqO8Y+BT1PRhSdPTL0Sx9veWEfmDbLshPdTXfd+OTg1Nd9345OAihCe6mu+78cnBqa77vxycBFCE91Nd9345ODU133fjk4CKEJ7qa77vxycGprvu/HJwEUIT3U133fjk4NTXfd+OTgIoQnuprvu/HJw0W71DdMe40uFiVXVJPjSSzQ+nLD3hGMIR+AjugAE99U/wAhqv8AH2QUJwvqSgrMe+VOJg0mPiSR6faaTDjGEfyw+fYMeANmV3HYVXZm4MruOwquzNwqsY2ZXcdhVdmbgyu47Cq7M3AMY2ZXcdhVdmbgyu47Cq7M3AMY2ZXcdhVdmbgyu47Cq7M3AMY2ZXcdhVdmbgyu47Cq7M3AMbZaf3ei/vw/ugZXcdhVdmbhptdtrsO6Uk89FUyyy40kYzRwpoQhDqh+P6AogCIAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA//9k=')
const PNG = bytesOf('iVBORw0KGgoAAAANSUhEUgAAACgAAAAoAQMAAAC2MCouAAAAIGNIUk0AAHomAACAhAAA+gAAAIDoAAB1MAAA6mAAADqYAAAXcJy6UTwAAAAGUExURfDgwP///+7Srx0AAAABYktHRAH/Ai3eAAAAB3RJTUUH6gwCFRMSnEnmjwAAAAxJREFUCNdjYBhZAAAA8AAB17eWogAAAABJRU5ErkJggg==')
async function twoPagePdf() {
  const d = await PDFDocument.create()
  d.addPage([300, 400])
  d.addPage([300, 400])
  return d.save()
}

describe('what was uploaded, in the PDF (0361)', () => {
  it('puts each receipt after the claim, a page each, a PDF receipt as its own pages', async () => {
    const one = await pdf.claimPdf(lib, facts({ receipts: [] }), { church, reader: 'church', made })
    const base = await pagesOf(one)
    const receipts = [
      { name: 'ticket.jpg', mime: 'image/jpeg', bytes: JPG },
      { name: 'parking.png', mime: 'image/png', bytes: PNG },
      { name: 'invoice.pdf', mime: 'application/pdf', bytes: await twoPagePdf() },
    ]
    const bytes = await pdf.claimPdf(lib, facts({ receipts: receipts.map((r) => r.name) }), { church, reader: 'church', made, receipts })
    expect(await pagesOf(bytes)).toBe(base + 1 + 1 + 2)
  })

  it('names a receipt it could not draw as on the claim in the app, and draws the rest', async () => {
    const one = await pdf.claimPdf(lib, facts(), { church, reader: 'church', made })
    const receipts = [
      { name: 'broken.jpg', mime: 'image/jpeg', bytes: new Uint8Array([1, 2, 3, 4]) },
      { name: 'ticket.jpg', mime: 'image/jpeg', bytes: JPG },
    ]
    const bytes = await pdf.claimPdf(lib, facts({ receipts: receipts.map((r) => r.name) }), { church, reader: 'church', made, receipts, receiptsLeft: 1 })
    expect(await pagesOf(bytes)).toBe((await pagesOf(one)) + 1)
  })
})

describe('who checked, approved and paid it (0361)', () => {
  const history = [
    { at: '2026-12-01T10:00:00Z', kind: 'raised', by: 'Hana Head', note: null },
    { at: '2026-12-01T11:00:00Z', kind: 'checked', by: 'Ada Accounts', note: null },
    { at: '2026-12-01T12:00:00Z', kind: 'approved', by: 'Paul Pastor', note: null },
    { at: '2026-12-02T09:30:00Z', kind: 'paid', by: 'Ada Accounts', note: 'Faster payment 991' },
  ]

  it('says who did each, when, and the payment’s reference', () => {
    expect(pdf.signOff(facts({ status: 'paid', paid_at: '2026-12-02T09:30:00Z', history }), 'church')).toEqual([
      ['First approval', 'Ada Accounts, 1 Dec 2026, 11:00'],
      ['Approved', 'Paul Pastor, 1 Dec 2026, 12:00'],
      ['Paid', 'Ada Accounts, 2 Dec 2026, 09:30 · Faster payment 991'],
    ])
  })

  it('names the Team Head who approved it first, or says none was needed (0416)', async () => {
    const first = [history[0], { at: '2026-12-01T10:30:00Z', kind: 'first_approved', by: 'Hana Head', note: null }, history[2], history[3], { at: '2026-12-02T10:00:00Z', kind: 'proof_added', by: 'Ada Accounts', note: 'transfer.jpg' }]
    const paid = facts({ status: 'paid', paid_at: '2026-12-02T09:30:00Z', history: first })
    expect(pdf.signOff(paid, 'church')[0]).toEqual(['First approval', 'Hana Head, 1 Dec 2026, 10:30'])
    expect((await pdf.claimPdf(lib, paid, { church, reader: 'church', made })).length).toBeGreaterThan(1000)
    expect(pdf.signOff(facts({ status: 'approved', history: [history[0], history[2]] }), 'church')[0]).toEqual(['First approval', 'Not needed'])
  })

  it('says what is still to come', () => {
    expect(pdf.signOff(facts({ status: 'checked', history: history.slice(0, 2) }), 'church')).toEqual([
      ['First approval', 'Ada Accounts, 1 Dec 2026, 11:00'],
      ['Approved', 'Not yet'],
      ['Paid', 'Not yet'],
    ])
    // A question holds it where it was.
    expect(pdf.signOff(facts({ status: 'question', held_status: 'approved', history: history.slice(0, 3) }), 'church')[1]).toEqual(['Approved', 'Paul Pastor, 1 Dec 2026, 12:00'])
  })

  it('tells a guest when, but not who, and nothing of the church’s own checking', () => {
    expect(pdf.signOff(facts({ status: 'paid', paid_at: '2026-12-02T09:30:00Z', history: history.map((h) => ({ ...h, by: null, note: null })) }), 'guest')).toEqual([
      ['Approved', '1 Dec 2026, 12:00'],
      ['Paid', '2 Dec 2026, 09:30'],
    ])
  })

  it('says who did not approve it', () => {
    expect(pdf.signOff(facts({ status: 'rejected', history: [...history.slice(0, 2), { at: '2026-12-01T12:00:00Z', kind: 'rejected', by: 'Paul Pastor', note: 'Not a church expense' }] }), 'church')).toEqual([
      ['Not approved', 'Paul Pastor, 1 Dec 2026, 12:00'],
    ])
  })
})

// 0403: a claim of several things, or a journey, is set out item by item.
describe('a claim of several items as a PDF', () => {
  const items = [
    { kind: 'spend', label: 'Food for lessons', what_for: 'Food for lessons', spent_on: '2026-11-30', category: 'Gifts', team: 'Worship', amount: '£17.99', rate_note: null, no_receipt_reason: null, receipts: ['grubs.jpg'] },
    { kind: 'spend', label: 'Pizza for staff', what_for: 'Pizza for staff', spent_on: '2026-10-08', category: 'Gifts', team: 'Youth', amount: '£165.52', rate_note: null, no_receipt_reason: 'Lost it', receipts: [] },
    { kind: 'journey', label: 'Home to Church and back', what_for: 'Collect the PA', spent_on: '2026-12-01', category: 'Travel', team: 'Worship', amount: '£16.00', rate_note: '32 miles at 45p, and 1 passenger at 5p a mile', no_receipt_reason: null, receipts: [] },
  ]

  it('is set out item by item with more than one, or a journey; one thing bought reads as before', () => {
    expect(pdf.itemised(facts({ items }))).toBe(true)
    expect(pdf.itemised(facts({ items: [items[2]] }))).toBe(true)
    expect(pdf.itemised(facts({ items: [items[0]] }))).toBe(false)
    expect(pdf.itemised(facts())).toBe(false)
  })

  it('draws every item, for the church and for a guest, without running long', async () => {
    const church_ = await pdf.claimPdf(lib, facts({ items, amount: '£199.51' }), { church, reader: 'church', made })
    expect(await pagesOf(church_)).toBeLessThanOrEqual(2)
    const guest = await pdf.claimPdf(lib, facts({ items, amount: '£199.51' }), { church, reader: 'guest', made })
    expect(await pagesOf(guest)).toBeLessThanOrEqual(2)
  })
})

// 0404: the PDF carries its raiser's word that the claim is true.
describe('a claim confirmed true, as a PDF', () => {
  it('draws for the church and for a guest without running long', async () => {
    const confirmed = facts({ certification: 'I confirm this claim is true, as far as I know: the money was spent by Pastor Godlee Cherian for the church.', certified_by: 'Hana Head', certified_at: '2026-12-01T10:00:00Z' })
    expect(await pagesOf(await pdf.claimPdf(lib, confirmed, { church, reader: 'church', made }))).toBeLessThanOrEqual(2)
    expect(await pagesOf(await pdf.claimPdf(lib, confirmed, { church, reader: 'guest', made }))).toBeLessThanOrEqual(2)
  })
})

describe('a claim the church card paid, as a PDF (0413)', () => {
  it('says the card paid, and never that it is waiting to be paid', async () => {
    const f = facts({ church_card: true, guest: false, for_somebody: false, owed_to: 'Church card', bank: null, status: 'approved', history: [{ at: '2026-12-01T12:00:00Z', kind: 'approved', by: 'Paul Pastor', note: null }] })
    expect(pdf.signOff(f, 'church').at(-1)).toEqual(['Paid', 'With the church card'])
    expect(pdf.signOff({ ...f, self_sponsored: true }, 'church').at(-1)).toEqual(['Paid', 'Self sponsored'])
    expect(await pagesOf(await pdf.claimPdf(lib, f, { church, reader: 'church', made }))).toBeLessThanOrEqual(2)
  })
})
