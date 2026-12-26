/**
 * An expense claim as a PDF (0360): one A4 document, set out like the
 * church's own paperwork — the claim, the account to pay into as far as its
 * reader may see it, the receipts, the tax declaration as it was accepted,
 * the guest's own confirmation, and what happened when.
 *
 * Drawn from expense_claim_pdf_facts(), which decides what each reader may
 * see. Three readers: whoever deals with claims or raised it (on a claims
 * email, or Download PDF in the app); and a guest, whose copy shows the
 * last four digits of the account and none of the church's names or notes
 * — and which, once the claim is paid, is their payment confirmation.
 *
 * pdf-lib is handed in rather than imported, and the file has nothing only
 * Deno has, so the app's tests can draw one (frontend/src/lib/claimPdf.test.ts).
 */
import type { PDFDocument, PDFFont, PDFPage, RGB, StandardFonts, rgb } from 'npm:pdf-lib@1.17.1'

export interface PdfLib {
  PDFDocument: typeof PDFDocument
  StandardFonts: typeof StandardFonts
  rgb: typeof rgb
}

/** What expense_claim_pdf_facts() answers. */
export interface PdfFacts {
  number: number
  status: string
  held_status: string | null
  raised_by: string
  raised_on: string
  owed_to: string
  guest: boolean
  for_somebody: boolean
  /** The church's own card paid (0413): nobody is owed it, and there is nothing to pay. Absent from facts older than that. */
  church_card?: boolean
  /** Whoever paid does not want it back (0434): `church_card` is true on it as well. */
  self_sponsored?: boolean
  team: string | null
  category: string | null
  amount: string
  spent_on: string
  what_for: string
  bank: { name: string | null; sort_code?: string | null; account_number?: string | null; last4: string | null } | null
  bank_wiped: boolean
  receipts: string[]
  /** Item by item (0403). Absent from facts older than that. */
  items?: PdfItem[]
  no_receipt_reason: string | null
  reject_reason: string | null
  /** Its raiser's word that it is true (0404). Absent from facts older than that. */
  certification?: string | null
  certified_by?: string | null
  certified_at?: string | null
  declaration: string | null
  declared_by: string | null
  declared_at: string | null
  confirmed_at: string | null
  confirmation: string | null
  paid_at: string | null
  link: string | null
  history: { at: string; kind: string; by: string | null; note: string | null }[]
}

/** One thing on a claim (0403): something bought, or a journey by the mile. */
export interface PdfItem {
  kind: 'spend' | 'journey'
  label: string
  what_for: string
  spent_on: string
  category: string | null
  team: string | null
  amount: string
  rate_note: string | null
  no_receipt_reason: string | null
  receipts: string[]
}

/** Whether a claim is set out item by item: more than one, or a journey. */
export function itemised(f: Pick<PdfFacts, 'items'>): boolean {
  const items = f.items ?? []
  return items.length > 1 || items.some((i) => i.kind === 'journey')
}

export type PdfReader = 'church' | 'guest'

export interface PdfOptions {
  church: string
  reader: PdfReader
  /** When it was drawn: in the footer. */
  made: Date
  /** The guest's status page, where they check and confirm. */
  link?: string | null
  /** The receipt files themselves (0361), each drawn on a page of its own after the claim: photos and PDFs. */
  receipts?: PdfReceipt[]
  /** Receipts left out, for being too large together: named as on the claim in the app. */
  receiptsLeft?: number
}

/** One receipt file, as read from the bucket. */
export interface PdfReceipt {
  name: string
  mime: string
  bytes: Uint8Array
}

/** What a receipt file is, by its first bytes rather than its name. */
export function receiptKind(r: { mime: string; bytes: Uint8Array }): 'jpg' | 'png' | 'pdf' | null {
  const b = r.bytes
  if (b[0] === 0xff && b[1] === 0xd8) return 'jpg'
  if (b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return 'png'
  if (b[0] === 0x25 && b[1] === 0x50 && b[2] === 0x44 && b[3] === 0x46) return 'pdf'
  return null
}

/** A receipt's PDF pages beyond this are left out: a statement of fifty pages is not a receipt. */
const RECEIPT_PAGES_MAX = 10

/** Where a step stands, as the sign-off section says it: who and when, or not yet. */
export function signOff(f: PdfFacts, reader: PdfReader): [string, string][] {
  const guest = reader === 'guest'
  const last = (kind: string) => [...f.history].reverse().find((h) => h.kind === kind)
  const said = (kind: string, withNote = false) => {
    const h = last(kind)
    if (!h) return 'Yes'
    const who = !guest && h.by ? `${h.by}, ` : ''
    const note = withNote && !guest && h.note ? ` · ${h.note}` : ''
    return `${who}${moment(h.at)}${note}`
  }
  // Where it has got to, the question set aside: a claim asked about holds where it was.
  const at = f.status === 'question' ? (f.held_status ?? 'raised') : f.status
  if (at === 'rejected') return [['Not approved', said('rejected')]]
  const reached = (steps: string[]) => steps.includes(at)
  const rows: [string, string][] = []
  // The team's approval (0416), or the accounts' check on a claim from before it. Straight to the final approvers when there is no Head.
  const first = last('first_approved') ? 'first_approved' : 'checked'
  const passed = reached(['checked', 'approved', 'paid', 'closed'])
  if (!guest) rows.push(['First approval', passed ? (last(first) ? said(first) : 'Not needed') : 'Not yet'])
  rows.push(['Approved', reached(['approved', 'paid', 'closed']) ? said('approved') : 'Not yet'])
  const paidAt = at === 'paid' || (at === 'closed' && f.paid_at !== null)
  rows.push(['Paid', f.self_sponsored ? 'Self sponsored' : f.church_card ? 'With the church card' : paidAt ? said('paid', true) : 'Not yet'])
  if (!guest && at === 'closed') rows.push(['Closed', said('closed')])
  return rows
}

const ZONE = 'Europe/London'

/** 2026-11-27 as "27 November 2026". */
export function longDay(iso: string): string {
  const d = new Date(iso.length === 10 ? `${iso}T12:00:00Z` : iso)
  return Number.isNaN(d.getTime()) ? iso : d.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: ZONE })
}

/** A moment as "2 Dec 2026, 19:58", London time. */
export function moment(iso: string): string {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return iso
  return `${d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: ZONE })}, ${d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: ZONE })}`
}

/** The PDF's standard fonts draw Windows-1252 only: anything else becomes a plain stand-in. */
/** Letters with no accent to take off. */
const UNACCENTED: Record<string, string> = { Ł: 'L', ł: 'l', Đ: 'D', đ: 'd', Ħ: 'H', ħ: 'h', ı: 'i' }
const WIN_ANSI_EXTRA = '€‚ƒ„…†‡ˆ‰Š‹ŒŽ‘’“”•–—˜™š›œžŸ'
export function winAnsi(text: string): string {
  let out = ''
  for (const ch of text.normalize('NFC')) {
    const code = ch.codePointAt(0)!
    if (ch === '\t') out += ' '
    else if (ch === '\n' || (code >= 0x20 && code <= 0x7e) || (code >= 0xa0 && code <= 0xff) || WIN_ANSI_EXTRA.includes(ch)) out += ch
    else if (code === 0x2212) out += '-'
    else if (code < 0x20 || (code >= 0x7f && code < 0xa0)) continue
    else {
      // An accented letter outside the set loses its accent; anything else is a question mark.
      const plain = UNACCENTED[ch] ?? ch.normalize('NFD').replace(/[̀-ͯ]/g, '')
      out += plain.length === 1 && plain.codePointAt(0)! < 0x7f ? plain : '?'
    }
  }
  return out
}

const STANDS: Record<string, string> = {
  raised: 'Waiting for approval',
  checked: 'Approved by the team, waiting for the final approval',
  question: 'A question to answer',
  approved: 'Approved, ready to pay',
  rejected: 'Not approved',
  paid: 'Paid',
  closed: 'Closed',
}

/** Where it stands, for a guest: the church's own steps are not theirs to follow. */
const STANDS_FOR_GUEST: Record<string, string> = {
  raised: 'With the church to approve',
  checked: 'With the church to approve',
  question: 'With the church to approve',
  approved: 'Approved, to be paid',
  rejected: 'Not approved',
  paid: 'Paid',
  closed: 'Paid',
}

const HAPPENED: Record<string, string> = {
  raised: 'Raised',
  edited: 'Changed',
  file_added: 'Receipt added',
  checked: 'Checked',
  first_approved: 'Approved for the team',
  proof_added: 'Proof of payment added',
  stand_in_asked: 'Team Head said not to be available',
  stand_in_set: 'Stand-in chosen',
  stand_in_declined: 'Left with the Team Head',
  asked: 'Question asked',
  answered: 'Question answered',
  approved: 'Approved',
  rejected: 'Not approved',
  paid: 'Paid',
  closed: 'Closed',
  bank_wiped: 'Bank details removed',
}

const paid = (f: PdfFacts) => f.status === 'paid' || (f.status === 'closed' && f.paid_at !== null)

/** Is this the guest's payment confirmation? */
export function isPaymentConfirmation(f: PdfFacts, reader: PdfReader): boolean {
  return reader === 'guest' && paid(f)
}

/** The PDF's file name. */
export function claimPdfName(f: PdfFacts, reader: PdfReader): string {
  return isPaymentConfirmation(f, reader) ? `Payment confirmation - claim ${f.number}.pdf` : `Expense claim ${f.number}.pdf`
}

const sortCode = (s: string) => s.replace(/^(\d\d)(\d\d)(\d\d)$/, '$1-$2-$3')

/** The declaration as kept on the claim: its first line is a heading the PDF draws itself. */
function declarationLines(words: string): string[] {
  const lines = words.split('\n').map((l) => l.trim()).filter(Boolean)
  return /^tax declaration$/i.test(lines[0] ?? '') ? lines.slice(1) : lines
}

/** Draw the claim. */
export async function claimPdf(lib: PdfLib, f: PdfFacts, o: PdfOptions): Promise<Uint8Array> {
  const guest = o.reader === 'guest'
  const confirmation = isPaymentConfirmation(f, o.reader)
  const doc = await lib.PDFDocument.create()
  const title = confirmation ? 'Payment confirmation' : guest ? `Your expense claim ${f.number}` : `Expense claim ${f.number}`
  doc.setTitle(winAnsi(`${title} · ${o.church}`))
  doc.setAuthor(winAnsi(o.church))
  doc.setSubject(winAnsi(`Expense claim ${f.number}: ${f.amount} for ${f.what_for}`))
  doc.setCreationDate(o.made)
  const regular = await doc.embedFont(lib.StandardFonts.Helvetica)
  const bold = await doc.embedFont(lib.StandardFonts.HelveticaBold)

  // The receipts, read before anything is drawn, so the claim can say which follow it.
  type Ready = { name: string; image?: Awaited<ReturnType<typeof doc.embedJpg>>; pages?: PDFPage[] }
  const ready: (Ready | { name: string; failed: true })[] = []
  for (const r of o.receipts ?? []) {
    try {
      const kind = receiptKind(r)
      if (kind === 'jpg') ready.push({ name: r.name, image: await doc.embedJpg(r.bytes) })
      else if (kind === 'png') ready.push({ name: r.name, image: await doc.embedPng(r.bytes) })
      else if (kind === 'pdf') {
        const src = await lib.PDFDocument.load(r.bytes, { ignoreEncryption: true })
        const count = Math.min(src.getPageCount(), RECEIPT_PAGES_MAX)
        ready.push({ name: r.name, pages: await doc.copyPages(src, Array.from({ length: count }, (_, i) => i)) })
      } else ready.push({ name: r.name, failed: true })
    } catch {
      ready.push({ name: r.name, failed: true })
    }
  }

  const ink = lib.rgb(0.07, 0.07, 0.08)
  const muted = lib.rgb(0.4, 0.4, 0.43)
  const rule = lib.rgb(0.84, 0.85, 0.87)
  const accent = lib.rgb(0.043, 0.388, 0.808)
  const W = 595.28
  const H = 841.89
  const M = 56
  const FOOT = 64
  const LABEL = 128

  let page: PDFPage = doc.addPage([W, H])
  let y = H - M

  const fresh = () => {
    page = doc.addPage([W, H])
    y = H - M
  }
  const room = (h: number) => {
    if (y - h < FOOT) fresh()
  }

  /** Words to lines that fit, breaking a word too long for a line. */
  const wrap = (text: string, font: PDFFont, size: number, width: number): string[] => {
    const out: string[] = []
    for (const para of winAnsi(text).split('\n')) {
      let line = ''
      for (const word of para.split(/ +/)) {
        let w = word
        while (font.widthOfTextAtSize(w, size) > width) {
          let cut = w.length - 1
          while (cut > 1 && font.widthOfTextAtSize(w.slice(0, cut), size) > width) cut -= 1
          if (line) out.push(line)
          out.push(w.slice(0, cut))
          line = ''
          w = w.slice(cut)
        }
        const next = line ? `${line} ${w}` : w
        if (font.widthOfTextAtSize(next, size) > width && line) {
          out.push(line)
          line = w
        } else line = next
      }
      out.push(line)
    }
    return out
  }

  const text = (t: string, x: number, at: number, size: number, font: PDFFont, color: RGB) =>
    page.drawText(winAnsi(t), { x, y: at, size, font, color })

  /** A paragraph across the page. */
  const para = (t: string, size = 10.5, color: RGB = ink, font: PDFFont = regular, indent = 0) => {
    const lead = size * 1.45
    for (const line of wrap(t, font, size, W - 2 * M - indent)) {
      room(lead)
      text(line, M + indent, y - size, size, font, color)
      y -= lead
    }
  }

  const heading = (t: string) => {
    room(44)
    y -= 18
    text(t, M, y - 12, 12, bold, ink)
    y -= 19
    page.drawLine({ start: { x: M, y }, end: { x: W - M, y }, thickness: 0.6, color: rule })
    y -= 8
  }

  /** A label and its value, the value wrapped in its own column. */
  const row = (label: string, value: string, valueColor: RGB = ink) => {
    const size = 10.5
    const lead = size * 1.45
    const lines = wrap(value || '-', regular, size, W - 2 * M - LABEL)
    room(Math.min(lines.length, 3) * lead + 4)
    text(label, M, y - size, size, regular, muted)
    for (const line of lines) {
      room(lead)
      text(line, M + LABEL, y - size, size, regular, valueColor)
      y -= lead
    }
    y -= 3
  }

  // -- the head: who, what, how much, where it stands -----------------------------------------
  text(o.church, M, y - 10, 10, regular, muted)
  const amountSize = 22
  const amountWidth = bold.widthOfTextAtSize(winAnsi(f.amount), amountSize)
  text(f.amount, W - M - amountWidth, y - 32, amountSize, bold, ink)
  const stands = paid(f) && f.paid_at
    ? `Paid on ${longDay(f.paid_at)}`
    : f.church_card && f.status === 'approved'
      ? 'Approved'
      : (guest ? STANDS_FOR_GUEST : STANDS)[f.status === 'question' && !guest ? 'question' : f.status] ?? f.status
  const standsWidth = regular.widthOfTextAtSize(winAnsi(stands), 10)
  text(stands, W - M - standsWidth, y - 48, 10, regular, f.status === 'rejected' ? muted : accent)
  const titleLines = wrap(title, bold, 20, W - 2 * M - Math.max(amountWidth, standsWidth) - 24)
  let ty = y - 34
  for (const line of titleLines) {
    text(line, M, ty, 20, bold, ink)
    ty -= 24
  }
  y = Math.min(ty + 8, y - 60)
  page.drawRectangle({ x: M, y: y - 3, width: W - 2 * M, height: 2.5, color: accent })
  y -= 16

  if (confirmation) {
    const account = f.bank?.last4 ? `, into the account ending ${f.bank.last4}` : ''
    para(`${o.church} has paid ${f.amount} to ${f.owed_to}${f.paid_at ? ` on ${longDay(f.paid_at)}` : ''}${account}, for: ${f.what_for}.`, 11.5, ink, bold)
    y -= 4
    para('This confirms the payment. Keep it with your records: it can take a working day or two to show in the account.', 10.5, muted)
  } else if (guest) {
    para(`${f.raised_by} raised this claim for you on ${longDay(f.raised_on)}. This is your copy of what it says.`, 10.5, muted)
  } else {
    para(`Raised by ${f.raised_by} on ${longDay(f.raised_on)}.`, 10.5, muted)
  }

  // -- the claim -------------------------------------------------------------------------------
  // Its number and amount are in the heading, and who raised it in the line under it.
  heading('The claim')
  const listed = itemised(f)
  if (!listed) {
    row('What for', f.what_for)
    if (f.category) row('Category', f.category)
    row('Spent on', longDay(f.spent_on))
  }
  row('Owed to', f.self_sponsored ? 'Nobody: self sponsored' : f.church_card ? 'Nobody: the church card paid' : `${f.owed_to}${f.guest ? ' (a guest)' : ''}`)
  if (f.team) row('Team', f.team)
  if (f.status === 'rejected' && f.reject_reason) row('Why not approved', f.reject_reason)

  // -- item by item (0403) ---------------------------------------------------------------------
  if (listed) {
    heading('Items')
    ;(f.items ?? []).forEach((item, n) => {
      row(`${n + 1}. ${item.amount}`, `${item.kind === 'journey' ? 'Mileage, ' : ''}${item.label}`)
      const said = [longDay(item.spent_on), item.category, item.team && item.team !== f.team ? item.team : null].filter(Boolean).join(' · ')
      para(said, 10, muted, regular, LABEL)
      if (item.kind === 'journey') {
        para(item.what_for, 10, muted, regular, LABEL)
        if (item.rate_note) para(item.rate_note, 10, muted, regular, LABEL)
      } else if (item.receipts.length > 0) para(`Receipt${item.receipts.length === 1 ? '' : 's'}: ${item.receipts.join(', ')}`, 10, muted, regular, LABEL)
      else if (item.no_receipt_reason) para(`No receipt: ${item.no_receipt_reason}`, 10, muted, regular, LABEL)
      y -= 4
    })
    row('Total', f.amount)
  }

  // -- its raiser's word that it is true (0404) -------------------------------------------------
  if (f.certification && f.certified_at) {
    row('Confirmed true', guest || !f.certified_by ? moment(f.certified_at) : `By ${f.certified_by}, ${moment(f.certified_at)}`)
    para(f.certification, 10, muted, regular, LABEL)
  }

  // -- who checked, approved and paid it -------------------------------------------------------
  heading(guest ? 'Approved and paid' : 'Checked, approved and paid')
  for (const [step, said] of signOff(f, o.reader)) row(step, said, said === 'Not yet' ? muted : ink)

  // -- the account -----------------------------------------------------------------------------
  heading(f.church_card ? 'Paid with' : confirmation ? 'Paid into' : 'Pay into')
  if (f.church_card) para(`${f.self_sponsored ? `Self sponsored by ${f.raised_by}` : 'The church card'}. There is nothing to pay back.`)
  else if (f.bank_wiped) para('The bank details were removed once it was paid: the church keeps them no longer than it needs to.', 10.5, muted)
  else if (!f.bank) para('Not shown here. The bank details are on the claim in the app.', 10.5, muted)
  else {
    row('Name on account', f.bank.name ?? '-')
    if (f.bank.sort_code) row('Sort code', sortCode(f.bank.sort_code))
    if (f.bank.account_number) row('Account number', f.bank.account_number)
    else if (f.bank.last4) row('Account', `Ending ${f.bank.last4}`)
  }

  // -- the receipts ----------------------------------------------------------------------------
  heading('Receipts')
  if (f.receipts.length > 0) {
    const shown = (name: string) => ready.find((r) => r.name === name && !('failed' in r))
    f.receipts.forEach((name, i) => row(`${i + 1}`, ready.length === 0 || shown(name) ? name : `${name} (on the claim in the app)`))
    const drawn = ready.filter((r) => !('failed' in r)).length
    if (drawn > 0) {
      y -= 2
      para(drawn === 1 ? 'The receipt follows, on its own page.' : 'Each receipt follows, on a page of its own.', 10, muted)
    }
    if ((o.receiptsLeft ?? 0) > 0) para(`${o.receiptsLeft === 1 ? 'One receipt is' : `${o.receiptsLeft} receipts are`} too large to put here, and on the claim in the app.`, 10, muted)
  } else if (f.no_receipt_reason) row('No receipt', f.no_receipt_reason)
  else para('None on the claim.', 10.5, muted)

  // -- the tax declaration ---------------------------------------------------------------------
  if (f.declaration) {
    heading('Tax declaration')
    for (const line of declarationLines(f.declaration)) {
      const point = line.startsWith('•')
      if (point) {
        const size = 10.5
        room(size * 1.45)
        text('•', M + 4, y - size, size, regular, ink)
        para(line.replace(/^•\s*/, ''), size, ink, regular, 16)
      } else para(line)
      y -= 2
    }
    if (f.declared_at) {
      y -= 4
      para(guest || !f.declared_by ? `Accepted on ${moment(f.declared_at)}.` : `Accepted by ${f.declared_by} on ${moment(f.declared_at)}.`, 10, muted)
    }
  }

  // -- the guest's own confirmation ------------------------------------------------------------
  // Once paid, a guest's copy no longer asks them to check: it is their record.
  if (f.guest && !(confirmation && !f.confirmed_at)) {
    heading(guest ? 'Your confirmation' : `${f.owed_to}'s confirmation`)
    if (f.confirmed_at) {
      para(guest
        ? `You confirmed these details on ${moment(f.confirmed_at)}, from your own link.`
        : `${f.owed_to} confirmed their details and the declaration on ${moment(f.confirmed_at)}, from their own link.`)
      if (f.confirmation && !guest) {
        y -= 4
        para(f.confirmation, 9.5, muted)
      }
    } else if (guest) {
      para('Please check the name, the amount and the account above. If they are right, confirm them; if anything is wrong, say so. It does not hold up the payment.')
      if (o.link) {
        y -= 2
        para(o.link, 10.5, accent)
      }
    } else {
      para(paid(f)
        ? `Not confirmed by ${f.owed_to}.`
        : `Not confirmed by ${f.owed_to} yet. It is not needed to pay it: they can check and confirm their details from their link.`, 10.5, muted)
    }
  }

  // -- what happened, when ---------------------------------------------------------------------
  if (f.history.length > 0) {
    heading('History')
    for (const h of f.history) {
      const said = `${HAPPENED[h.kind] ?? h.kind}${h.by ? ` by ${h.by}` : ''}`
      const size = 10
      const lead = size * 1.45
      const lines = wrap(said, regular, size, W - 2 * M - LABEL)
      const notes = h.note ? wrap(h.note, regular, 9.5, W - 2 * M - LABEL) : []
      room((lines.length + Math.min(notes.length, 2)) * lead + 4)
      text(moment(h.at), M, y - size, size, regular, muted)
      for (const line of lines) {
        room(lead)
        text(line, M + LABEL, y - size, size, regular, ink)
        y -= lead
      }
      for (const line of notes) {
        room(lead)
        text(line, M + LABEL, y - 9.5, 9.5, regular, muted)
        y -= 9.5 * 1.45
      }
      y -= 3
    }
  }

  // -- the receipts themselves, a page each ---------------------------------------------------
  const copied = new Set<PDFPage>()
  const shownReceipts = ready.filter((r): r is Ready => !('failed' in r))
  shownReceipts.forEach((r, i) => {
    const label = `Receipt ${i + 1} of ${shownReceipts.length} · ${r.name}`
    if (r.pages) {
      for (const p of r.pages) {
        doc.addPage(p)
        copied.add(p)
      }
      return
    }
    if (!r.image) return
    fresh()
    text(label, M, y - 11, 11, bold, ink)
    y -= 26
    const boxW = W - 2 * M
    const boxH = y - FOOT
    const scale = Math.min(boxW / r.image.width, boxH / r.image.height, 1)
    const w = r.image.width * scale
    const h = r.image.height * scale
    page.drawImage(r.image, { x: M + (boxW - w) / 2, y: y - h, width: w, height: h })
  })

  // -- the foot of every page ------------------------------------------------------------------
  const pages = doc.getPages()
  const foot = `${o.church} · Expense claim ${f.number} · Made ${moment(o.made.toISOString())}`
  pages.forEach((p, i) => {
    // A receipt that came as a PDF is left as it was: its own page, of its own size.
    if (copied.has(p)) return
    p.drawLine({ start: { x: M, y: 44 }, end: { x: W - M, y: 44 }, thickness: 0.6, color: rule })
    p.drawText(winAnsi(foot), { x: M, y: 30, size: 8.5, font: regular, color: muted })
    const n = `Page ${i + 1} of ${pages.length}`
    p.drawText(n, { x: W - M - regular.widthOfTextAtSize(n, 8.5), y: 30, size: 8.5, font: regular, color: muted })
  })

  return await doc.save()
}
