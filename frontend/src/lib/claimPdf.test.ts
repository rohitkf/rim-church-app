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
  claimPdf: (lib: unknown, f: Facts, o: { church: string; reader: 'church' | 'guest'; made: Date; link?: string | null }) => Promise<Uint8Array>
  claimPdfName: (f: Facts, reader: 'church' | 'guest') => string
  isPaymentConfirmation: (f: Facts, reader: 'church' | 'guest') => boolean
  winAnsi: (text: string) => string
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
  it('draws the church’s copy as one A4 page, titled with the claim', async () => {
    const bytes = await pdf.claimPdf(lib, facts(), { church, reader: 'church', made })
    expect(new TextDecoder().decode(bytes.slice(0, 5))).toBe('%PDF-')
    expect(await titleOf(bytes)).toBe(`Expense claim 31 · ${church}`)
    expect(await pagesOf(bytes)).toBe(1)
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
    expect(await pagesOf(bytes)).toBe(1)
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
