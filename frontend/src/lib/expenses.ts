import { CHURCH_NAME } from './churchName'
import { z } from 'zod'
import { supabase } from './supabaseClient'
import { invokeEdgeFunction } from './edgeFunction'
import { fitWithin, loadImage } from './logoImage'
import type { ExportSheet } from './volunteerExport'

/**
 * Expense claims (0343): money a team's Head spent for the church, asked
 * back. Raised by Team Heads and Assisting Heads (`claims.raise`), dealt
 * with by the accounts (`claims.handle`: check, ask, pay) and the Pastor
 * (`claims.decide`: all of that, and approve, reject, close).
 *
 * The database decides who may do what; this decides which buttons to
 * draw, and reads what somebody types into the shape the database holds.
 */

export const EXPENSE_CLAIMS_KEY = ['expense-claims'] as const
export const RECEIPT_BUCKET = 'expense-receipts'
/** Receipts a person attaches when raising; the database holds eight in all, so the accounts can add a transfer's screenshot. */
export const RECEIPTS_ON_RAISE = 5
/** A photo of a receipt is read at this many pixels on its long side: about 250 KB instead of 4 MB. */
export const RECEIPT_MAX_SIDE = 1600
/** The bucket's own limit (0343). */
export const RECEIPT_MAX_BYTES = 5 * 1024 * 1024
/** What the picker offers: photos, screenshots and PDFs, as receiptKind() takes them. */
export const RECEIPT_ACCEPT = 'image/jpeg,image/png,image/webp,application/pdf'

export const CLAIM_STATUSES = ['raised', 'checked', 'question', 'approved', 'rejected', 'paid', 'closed'] as const
export type ClaimStatus = (typeof CLAIM_STATUSES)[number]

export const STATUS_LABEL: Record<ClaimStatus, string> = {
  raised: 'Waiting',
  checked: 'Checked',
  question: 'Question asked',
  approved: 'Approved',
  rejected: 'Not approved',
  paid: 'Paid',
  closed: 'Closed',
}

/** The colour each status wears: what is waiting reads as work, what is done as good news. */
export const STATUS_TONE: Record<ClaimStatus, 'blue' | 'orange' | 'green' | 'red' | 'grey'> = {
  raised: 'blue',
  checked: 'blue',
  question: 'orange',
  approved: 'green',
  rejected: 'red',
  paid: 'green',
  closed: 'grey',
}

const fileSchema = z.object({
  id: z.string(),
  path: z.string(),
  file_name: z.string(),
  mime: z.string(),
  bytes: z.number(),
  created_at: z.string(),
})

const eventSchema = z.object({
  id: z.string(),
  kind: z.string(),
  by_id: z.string().nullable(),
  by_name: z.string().nullable(),
  note: z.string().nullable(),
  at: z.string(),
})

/** What a claim was for, as the church sorts its spending (0352): kept by whoever decides claims. */
const categorySchema = z.object({
  id: z.string(),
  name: z.string(),
  receipt_expected: z.boolean(),
  // Pays for somebody's time (0355): a claim under it needs the tax declaration. Absent from an answer older than that.
  tax_declaration: z.boolean().optional().default(false),
  position: z.number(),
  hidden: z.boolean(),
})
export type ClaimCategory = z.infer<typeof categorySchema>

const claimSchema = z.object({
  id: z.string(),
  number: z.number(),
  raised_by: z.string().nullable(),
  raised_by_name: z.string(),
  owed_to: z.string().nullable(),
  owed_to_name: z.string(),
  // Somebody on the guest list, not an account (0346). Absent from an answer older than that.
  owed_guest: z.string().nullable().optional(),
  department_id: z.string().nullable(),
  team_name: z.string().nullable(),
  amount_pence: z.number(),
  spent_on: z.string(),
  what_for: z.string(),
  account_name: z.string(),
  sort_code: z.string().nullable(),
  account_number: z.string().nullable(),
  account_last4: z.string(),
  bank_wiped_at: z.string().nullable(),
  status: z.enum(CLAIM_STATUSES),
  held_status: z.enum(['raised', 'checked', 'approved']).nullable(),
  reject_reason: z.string().nullable(),
  // Who approved it, so they are not also who pays it (0351). Absent from an answer older than that.
  decided_by: z.string().nullable().optional(),
  // Why there is no receipt, in the raiser's words (0351): needed before a claim with none is approved.
  no_receipt_reason: z.string().nullable().optional(),
  // Its category (0352), and whether that category expects a receipt. Absent from an answer older than that.
  category_id: z.string().nullable().optional(),
  category: z.object({ id: z.string(), name: z.string(), receipt_expected: z.boolean(), tax_declaration: z.boolean().optional() }).nullable().optional(),
  // The tax declaration as its raiser accepted it, with who and when (0355). Absent from an answer older than that.
  tax_declaration: z.string().nullable().optional(),
  tax_declared_by_name: z.string().nullable().optional(),
  tax_declared_at: z.string().nullable().optional(),
  // A guest's email, for their status emails, and the link's code (0358). Absent from an answer older than that.
  payee_email: z.string().nullable().optional(),
  status_token: z.string().nullable().optional(),
  /** When the guest confirmed their details and the declaration from their link (0360); not needed to pay it. */
  payee_confirmed_at: z.string().nullable().optional(),
  created_at: z.string(),
  paid_at: z.string().nullable(),
  files: z.array(fileSchema),
  events: z.array(eventSchema),
})

export type ExpenseClaim = z.infer<typeof claimSchema>
export type ClaimFile = z.infer<typeof fileSchema>
export type ClaimEvent = z.infer<typeof eventSchema>

/** Every claim the database lets this person read: their own, or every one for the accounts and the Pastor. */
export async function fetchExpenseClaims(): Promise<ExpenseClaim[]> {
  const { data, error } = await supabase
    .from('expense_claims')
    .select(
      'id, number, raised_by, raised_by_name, owed_to, owed_guest, owed_to_name, department_id, team_name, amount_pence, spent_on, what_for, account_name, sort_code, account_number, account_last4, bank_wiped_at, status, held_status, reject_reason, decided_by, no_receipt_reason, category_id, category:expense_claim_categories(id, name, receipt_expected, tax_declaration), tax_declaration, tax_declared_by_name, tax_declared_at, payee_email, status_token, payee_confirmed_at, created_at, paid_at, files:expense_claim_files(id, path, file_name, mime, bytes, created_at), events:expense_claim_events(id, kind, by_id, by_name, note, at)',
    )
    .order('created_at', { ascending: false })
  if (error) throw error
  return z
    .array(claimSchema)
    .parse(data)
    .map((c) => ({
      ...c,
      files: [...c.files].sort((a, b) => a.created_at.localeCompare(b.created_at)),
      events: [...c.events].sort((a, b) => a.at.localeCompare(b.at)),
    }))
}

// -- what somebody types ---------------------------------------------------------------

/** "£12.50", "12.5", "1,200" → pence. Nothing for what is not an amount, for 0, or for more than £100,000. */
export function parsePounds(text: string): number | null {
  const t = text.trim().replace(/^£/, '').replace(/,/g, '').trim()
  if (!/^(\d+(\.\d{0,2})?|\.\d{1,2})$/.test(t)) return null
  const pence = Math.round(Number(t) * 100)
  return pence >= 1 && pence <= 10_000_000 ? pence : null
}

export function formatPounds(pence: number): string {
  return `£${(pence / 100).toLocaleString('en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
}

const digits = (text: string) => text.replace(/[\s-]/g, '')

/** Six digits, however they were typed. */
export function tidySortCode(text: string): string | null {
  const d = digits(text)
  return /^\d{6}$/.test(d) ? d : null
}

export function showSortCode(code: string): string {
  return `${code.slice(0, 2)}-${code.slice(2, 4)}-${code.slice(4, 6)}`
}

/** Eight digits, as every UK account number now is. */
export function tidyAccountNumber(text: string): string | null {
  const d = digits(text)
  return /^\d{8}$/.test(d) ? d : null
}

// -- who presses what ------------------------------------------------------------------

export interface ClaimViewer {
  me: string | null
  handles: boolean
  decides: boolean
  isOwner: boolean
}

export type ClaimStep = 'check' | 'approve' | 'ask' | 'reject' | 'pay' | 'close' | 'answer'

export interface StepButton {
  step: ClaimStep
  label: string
  /** Whether it needs words: a question, a reason, an answer; or takes a reference if wanted. */
  note: 'none' | 'optional' | 'required'
  tone: 'primary' | 'quiet' | 'danger'
}

const BUTTON: Record<ClaimStep, Omit<StepButton, 'step'>> = {
  approve: { label: 'Approve', note: 'none', tone: 'primary' },
  check: { label: 'Mark checked', note: 'none', tone: 'quiet' },
  pay: { label: 'Mark paid', note: 'optional', tone: 'primary' },
  close: { label: 'Close', note: 'none', tone: 'primary' },
  ask: { label: 'Ask a question', note: 'required', tone: 'quiet' },
  reject: { label: 'Reject', note: 'required', tone: 'danger' },
  answer: { label: 'Answer', note: 'required', tone: 'primary' },
}

/**
 * The buttons a claim gets for this person, the one that moves it on
 * first. The same rules as expense_claim_step(): the accounts check, ask
 * and pay; the Pastor does all of that and approves, rejects and closes;
 * nobody deals with a claim they raised or are owed, bar the Owner; and
 * whoever raised it answers a question.
 */
export function stepsFor(claim: ExpenseClaim, viewer: ClaimViewer): StepButton[] {
  const out: ClaimStep[] = []
  const own = !!viewer.me && (claim.raised_by === viewer.me || claim.owed_to === viewer.me)
  if (claim.status === 'question' && claim.raised_by === viewer.me) out.push('answer')
  const deals = (viewer.handles || viewer.decides) && (!own || viewer.isOwner)
  if (deals) {
    const s = claim.status
    if (viewer.decides && (s === 'raised' || s === 'checked') && !waitsForReceipt(claim) && !waitsForTaxDeclaration(claim)) out.push('approve')
    if (s === 'raised') out.push('check')
    if (s === 'approved' && !approvedBy(claim, viewer)) out.push('pay')
    if (viewer.decides && s === 'paid') out.push('close')
    if (s === 'raised' || s === 'checked' || s === 'approved') out.push('ask')
    if (viewer.decides && (s === 'raised' || s === 'checked' || s === 'approved' || s === 'question')) out.push('reject')
  }
  return out.map((step) => ({ step, ...BUTTON[step] }))
}

/**
 * A claim with no receipt and no reason for it waits on its raiser before it
 * can be approved (0351), as expense_claim_step() has it.
 */
export function waitsForReceipt(claim: ExpenseClaim): boolean {
  return claim.files.length === 0 && !claim.no_receipt_reason && receiptExpected(claim)
}

/** Whether a claim's category expects a receipt (0352): an honorarium does not; no category, as before, does. */
export function receiptExpected(claim: Pick<ExpenseClaim, 'category'>): boolean {
  return claim.category?.receipt_expected ?? true
}

/** Whoever approved a claim is not who pays it (0351); the Owner aside, as everywhere. */
export function approvedBy(claim: ExpenseClaim, viewer: ClaimViewer): boolean {
  return !viewer.isOwner && !!viewer.me && claim.decided_by === viewer.me
}

/**
 * Whether a claim is this person's to move on: a step that is more than a
 * question or a refusal — or, for whoever approves, a waiting claim with
 * nothing to show for it, whose next move is to ask for a receipt.
 */
export function claimNeedsMe(claim: ExpenseClaim, viewer: ClaimViewer): boolean {
  const steps = stepsFor(claim, viewer)
  if (steps.some((s) => s.step !== 'ask' && s.step !== 'reject')) return true
  return viewer.decides && waitsForReceipt(claim) && (claim.status === 'raised' || claim.status === 'checked') && steps.some((s) => s.step === 'ask')
}

/**
 * A change made while a question is open on a checked or approved claim
 * sends it back to waiting (0351): what was checked and approved is no
 * longer what is claimed. The form says so before it is saved.
 */
export function editSendsBack(claim: Pick<ExpenseClaim, 'status' | 'held_status'>): boolean {
  return claim.status === 'question' && (claim.held_status === 'checked' || claim.held_status === 'approved')
}

/**
 * Whether this person may remove a claim for good (0348, 0351), as
 * expense_claim_may_delete() has it: your own until it is approved; anybody
 * else's for whoever decides until it is paid, never one you are owed; the
 * Owner always.
 */
export function mayDeleteClaim(claim: ExpenseClaim, viewer: ClaimViewer): boolean {
  if (!viewer.me) return false
  if (viewer.isOwner) return true
  if (claim.raised_by === viewer.me) return claim.status === 'raised' || claim.status === 'checked' || claim.status === 'question'
  // A paid or closed claim is the church's record of money paid out, and is kept (0351).
  return viewer.decides && claim.owed_to !== viewer.me && claim.status !== 'paid' && claim.status !== 'closed'
}

// -- doing it --------------------------------------------------------------------------

export interface ClaimDraft {
  departmentId: string | null
  owedTo: string | null
  /** A guest on the roll, when the money is theirs: then `owedTo` is null. */
  owedGuest?: string | null
  amountPence: number
  spentOn: string
  whatFor: string
  accountName: string
  sortCode: string
  accountNumber: string
  /** Why there is no receipt (0351), when there is none. */
  noReceiptReason?: string | null
  /** Its category (0352). */
  categoryId?: string | null
  /** The tax declaration its raiser accepted, word for word (0355); null when it needs none or has one. */
  taxDeclaration?: string | null
  /** A guest's email, for their status emails (0358); '' or null for none. */
  payeeEmail?: string | null
}

export async function raiseClaim(d: ClaimDraft): Promise<string> {
  const { data, error } = await supabase.rpc('expense_claim_raise', {
    p_department: d.departmentId,
    p_owed_to: d.owedTo,
    p_amount_pence: d.amountPence,
    p_spent_on: d.spentOn,
    p_what_for: d.whatFor,
    p_account_name: d.accountName,
    p_sort_code: d.sortCode,
    p_account_number: d.accountNumber,
    p_owed_guest: d.owedGuest ?? null,
    // Held (0347): nobody is told until its receipts are on it, so the first email carries them. See announceClaim.
    p_hold: true,
  })
  if (error) throw error
  return z.string().parse(data)
}

/**
 * Say a new claim is ready: its receipts are on it, so everybody is told
 * now, and the email to whoever listed addresses carries them. Safe to say
 * twice; a claim never announced is announced by the database within five
 * minutes, so a closed tab does not leave it waiting.
 */
export async function announceClaim(claimId: string): Promise<void> {
  const { error } = await supabase.rpc('expense_claim_announce', { p_claim: claimId })
  if (error) throw error
}

export async function editClaim(claimId: string, d: ClaimDraft): Promise<void> {
  const { error } = await supabase.rpc('expense_claim_edit', {
    p_claim: claimId,
    p_amount_pence: d.amountPence,
    p_spent_on: d.spentOn,
    p_what_for: d.whatFor,
    p_account_name: d.accountName,
    p_sort_code: d.sortCode,
    p_account_number: d.accountNumber,
  })
  if (error) throw error
}

export const CLAIM_CATEGORIES_KEY = [...EXPENSE_CLAIMS_KEY, 'categories'] as const

/** The church's categories, in their order; hidden ones too, for the claims that have them. */
export async function fetchClaimCategories(): Promise<ClaimCategory[]> {
  const { data, error } = await supabase
    .from('expense_claim_categories')
    .select('id, name, receipt_expected, tax_declaration, position, hidden')
    .order('position')
    .order('name')
  if (error) throw error
  return z.array(categorySchema).parse(data)
}

/** The categories a new claim can be given, as a picker's options. */
export function categoryOptions(categories: ClaimCategory[], keep?: string | null): { value: string; label: string }[] {
  return categories.filter((c) => !c.hidden || c.id === keep).map((c) => ({ value: c.id, label: c.name }))
}

/** A category added at the end of the list; whoever decides claims (0352). */
export async function addClaimCategory(name: string, receiptExpected: boolean, position: number, taxDeclaration = false): Promise<void> {
  const { error } = await supabase.from('expense_claim_categories').insert({ name: name.trim(), receipt_expected: receiptExpected, position, tax_declaration: taxDeclaration })
  if (error) throw error
}

/** Rename a category, say whether it expects a receipt or the tax declaration, or hide it from new claims. */
export async function changeClaimCategory(id: string, patch: Partial<Pick<ClaimCategory, 'name' | 'receipt_expected' | 'tax_declaration' | 'hidden'>>): Promise<void> {
  const { error } = await supabase.from('expense_claim_categories').update(patch).eq('id', id)
  if (error) throw error
}

/** Put a claim under a category: its raiser while it waits, whoever deals with claims until it is closed (0352). */
export async function setClaimCategory(claimId: string, categoryId: string | null): Promise<void> {
  const { error } = await supabase.rpc('expense_claim_set_category', { p_claim: claimId, p_category: categoryId })
  if (error) throw error
}

// -- the tax declaration (0355) ----------------------------------------------------------

/**
 * Whether a claim pays somebody, so its raiser accepts the tax declaration
 * before it is approved: a guest is owed, or its category pays for
 * somebody's time (Honorarium and Remuneration out of the box). Paying
 * somebody back for what they spent is not income, and needs none.
 */
export function needsTaxDeclaration(claim: { owedGuest?: string | null; category?: { tax_declaration?: boolean } | null }): boolean {
  return !!claim.owedGuest || !!claim.category?.tax_declaration
}

/** Whether a claim cannot be approved yet for want of the tax declaration (0355). */
export function waitsForTaxDeclaration(claim: Pick<ExpenseClaim, 'owed_guest' | 'category' | 'tax_declared_at'>): boolean {
  return !claim.tax_declared_at && claimNeedsTaxDeclaration(claim)
}

/** The same, of a claim as it is kept. */
export function claimNeedsTaxDeclaration(claim: Pick<ExpenseClaim, 'owed_guest' | 'category'>): boolean {
  return needsTaxDeclaration({ owedGuest: claim.owed_guest, category: claim.category })
}

/**
 * The declaration, in the words its raiser accepts — for themselves, or for
 * whoever is paid (a guest has no account, so the raiser shows them these
 * words and confirms they agreed). HMRC: a church takes no Income Tax or
 * National Insurance off a payment to somebody it does not employ, and
 * they declare it themselves, through Self Assessment. The words are kept
 * on the claim as accepted, so a change here never rewrites an old one.
 */
export function taxDeclarationLines(payee: string | null, church: string = CHURCH_NAME): { opening: string; points: string[] } {
  const self = payee === null
  const who = self ? 'I' : payee
  return {
    opening: self ? 'I confirm that:' : `I have shown these words to ${payee}, and ${payee} has agreed that:`,
    points: [
      `${who} ${self ? 'am' : 'is'} not employed by ${church}, and this payment is not a wage.`,
      `${church} will not take Income Tax or National Insurance off this payment.`,
      `${who} ${self ? 'am' : 'is'} responsible for telling HMRC about this payment where ${self ? 'I need' : 'they need'} to, and for paying any Income Tax or National Insurance due on it — through Self Assessment, for example.`,
      `${church} keeps a record of this payment and may give it to HMRC if they ask for it.`,
    ],
  }
}

/** The declaration as one text, as it is kept on the claim. */
export function taxDeclarationText(payee: string | null, church: string = CHURCH_NAME): string {
  const { opening, points } = taxDeclarationLines(payee, church)
  return ['Tax declaration', opening, ...points.map((p) => `• ${p}`)].join('\n')
}

/** Accept the tax declaration on a claim: its raiser, before it is approved (0355). */
export async function declareTax(claimId: string, words: string): Promise<void> {
  const { error } = await supabase.rpc('expense_claim_declare', { p_claim: claimId, p_wording: words })
  if (error) throw error
}

// -- a guest's status emails and page (0358) ---------------------------------------------

/** A plain check of an email address: something@somewhere.tld, no spaces. The database asks the same. */
export function looksLikeEmail(text: string): boolean {
  const t = text.trim()
  return t.length <= 254 && /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(t)
}

/** Give a guest's claim their email, or take it off (null): its raiser, or the Owner. They are emailed from then on. */
export async function setPayeeEmail(claimId: string, email: string | null): Promise<void> {
  const { error } = await supabase.rpc('expense_claim_set_payee_email', { p_claim: claimId, p_email: email?.trim() || null })
  if (error) throw error
}

/** The address each guest was last emailed at, from the claims this person can read: offered again on their next claim. */
export function lastGuestEmails(claims: Pick<ExpenseClaim, 'owed_guest' | 'payee_email' | 'created_at'>[]): Record<string, string> {
  const out: Record<string, { email: string; at: string }> = {}
  for (const c of claims) {
    if (!c.owed_guest || !c.payee_email) continue
    const seen = out[c.owed_guest]
    if (!seen || c.created_at > seen.at) out[c.owed_guest] = { email: c.payee_email, at: c.created_at }
  }
  return Object.fromEntries(Object.entries(out).map(([guest, v]) => [guest, v.email]))
}

/** The status page's path for a claim: what its link says. */
export const CLAIM_STATUS_PATH = '/claim'
export function claimStatusUrl(token: string, origin: string = window.location.origin): string {
  return `${origin}${CLAIM_STATUS_PATH}/${encodeURIComponent(token)}`
}

export const CLAIM_STAGES = ['waiting', 'question', 'approved', 'paid', 'not_approved'] as const
export type ClaimStage = (typeof CLAIM_STAGES)[number]

const claimStatusSchema = z.object({
  number: z.number(),
  payee: z.string(),
  raised_by: z.string(),
  amount_pence: z.number(),
  what_for: z.string(),
  category: z.string().nullable(),
  spent_on: z.string(),
  raised_on: z.string(),
  stage: z.enum(CLAIM_STAGES),
  paid_on: z.string().nullable(),
  account_last4: z.string().nullable(),
  /** What the guest checks (0360): the account as it will be paid, the last four digits only; none once removed. */
  check: z.object({ account_name: z.string().nullable(), sort_code: z.string().nullable(), account_last4: z.string().nullable() }).nullable().optional(),
  confirmed_at: z.string().nullable().optional(),
  may_confirm: z.boolean().optional(),
})
export type ClaimStatusView = z.infer<typeof claimStatusSchema>

/** 123456 as 12-34-56. */
export const formatSortCode = (s: string) => s.replace(/^(\d\d)(\d\d)(\d\d)$/, '$1-$2-$3')

/**
 * What a guest confirms from their link (0360), in their own words: the
 * account they will be paid into, and the tax declaration as theirs. Kept
 * on the claim as it was confirmed, and printed on its PDF.
 */
export function payeeConfirmationText(v: ClaimStatusView): string {
  const account = v.check
    ? [
        `Name on the account: ${v.check.account_name ?? '-'}`,
        v.check.sort_code ? `Sort code: ${formatSortCode(v.check.sort_code)}` : null,
        v.check.account_last4 ? `Account ending: ${v.check.account_last4}` : null,
      ].filter(Boolean)
    : []
  return [
    `I, ${v.payee}, confirm that claim ${v.number} for ${formatPounds(v.amount_pence)} (${v.what_for}) is right${account.length ? ', and that this is my account:' : '.'}`,
    ...account,
    '',
    taxDeclarationText(null),
  ].join('\n')
}

/**
 * A claim as a PDF, as this person may see it in the app (0360): drawn by
 * push-notify from expense_claim_pdf_facts(), the same document the claims
 * emails carry.
 */
export async function fetchClaimPdf(claimId: string): Promise<Uint8Array> {
  const data = await invokeEdgeFunction<unknown>('push-notify', { pdf: claimId })
  if (!(data instanceof Blob)) throw new Error('The PDF did not come back.')
  return new Uint8Array(await data.arrayBuffer())
}

/** The PDF's file name, as push-notify names it. */
export const claimPdfFileName = (number: number) => `Expense claim ${number}.pdf`

/** The guest confirms their details and the declaration, from their link (0360). False if it was confirmed already. */
export async function confirmPayeeDetails(token: string, words: string): Promise<boolean> {
  const { data, error } = await supabase.rpc('expense_claim_payee_confirm', { p_token: token, p_words: words })
  if (error) throw error
  return data === true
}

/** The guest says something is not right, from their link (0360): whoever raised it, and whoever deals with claims, are told. */
export async function flagPayeeDetails(token: string, note: string): Promise<void> {
  const { error } = await supabase.rpc('expense_claim_payee_flag', { p_token: token, p_note: note })
  if (error) throw error
}

/** A guest's claim as its status page shows it, by the link's code; null for a wrong or finished link. Needs no account. */
export async function fetchClaimStatus(token: string): Promise<ClaimStatusView | null> {
  if (!/^[0-9a-f]{32}$/.test(token)) return null
  const { data, error } = await supabase.rpc('expense_claim_status_view', { p_token: token })
  if (error) throw error
  return data ? claimStatusSchema.parse(data) : null
}

/** The three steps a guest sees, and which they are on. Not approved ends at the second. */
export function claimStatusSteps(stage: ClaimStage): { key: string; label: string; state: 'done' | 'current' | 'todo' }[] {
  const at = stage === 'paid' ? 3 : stage === 'approved' ? 2 : 1
  if (stage === 'not_approved')
    return [
      { key: 'sent', label: 'Sent', state: 'done' },
      { key: 'decided', label: 'Not approved', state: 'current' },
    ]
  return [
    { key: 'sent', label: 'Sent', state: at > 1 ? 'done' : 'current' },
    { key: 'approved', label: 'Approved', state: at > 2 ? 'done' : at === 2 ? 'current' : 'todo' },
    { key: 'paid', label: 'Paid', state: at === 3 ? 'done' : 'todo' },
  ]
}

/** Say why a claim has no receipt, or take the reason off (null); its raiser's, until it is decided (0351). */
export async function setNoReceiptReason(claimId: string, reason: string | null): Promise<void> {
  const { error } = await supabase.rpc('expense_claim_no_receipt', { p_claim: claimId, p_reason: reason })
  if (error) throw error
}

export async function takeStep(claimId: string, step: Exclude<ClaimStep, 'answer'>, note: string | null): Promise<void> {
  const { error } = await supabase.rpc('expense_claim_step', { p_claim: claimId, p_step: step, p_note: note })
  if (error) throw error
}

export async function answerQuestion(claimId: string, note: string): Promise<void> {
  const { error } = await supabase.rpc('expense_claim_answer', { p_claim: claimId, p_note: note })
  if (error) throw error
}

/**
 * Delete a claim (0359): into Recently deleted for thirty days, with its
 * history and its receipts, which stay in the bucket so it can be put back
 * as it was. They are removed once the bin lets go of it (clearOrphanReceipts).
 */
export async function deleteClaim(claim: ExpenseClaim): Promise<void> {
  const { error } = await supabase.rpc('expense_claim_delete', { p_claim: claim.id })
  if (error) throw error
}

/**
 * Remove the receipt files of claims gone for good — out of the claims and
 * out of the bin (0359). A file is removed through storage, not SQL, so the
 * database names them and whoever decides claims removes them, quietly, when
 * they open the page. Answers how many went.
 */
export async function clearOrphanReceipts(): Promise<number> {
  const { data, error } = await supabase.rpc('expense_receipt_orphans')
  if (error || !Array.isArray(data) || data.length === 0) return 0
  const names = z.array(z.string()).parse(data)
  const { error: gone } = await supabase.storage.from(RECEIPT_BUCKET).remove(names)
  return gone ? 0 : names.length
}

// -- receipts --------------------------------------------------------------------------

/** What a file is to a claim: a picture to shrink, a PDF to keep as it is, or nothing it takes. */
export function receiptKind(file: { type: string; name: string }): 'image' | 'pdf' | null {
  const name = file.name.toLowerCase()
  if (file.type === 'application/pdf' || name.endsWith('.pdf')) return 'pdf'
  if (['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || /\.(jpe?g|png|webp)$/.test(name)) return 'image'
  return null
}

/**
 * A photo, as it is kept: its long side 1600 pixels at most, as JPEG. A
 * receipt photographed on a phone is 4 MB and reads as well at a twentieth
 * of that. Whatever came smaller than the shrunk copy is kept as it came.
 */
export async function shrinkReceipt(file: File): Promise<Blob> {
  const source = URL.createObjectURL(file)
  try {
    const image = await loadImage(source)
    const size = fitWithin(image.naturalWidth || image.width, image.naturalHeight || image.height, RECEIPT_MAX_SIDE)
    const canvas = document.createElement('canvas')
    canvas.width = size.width
    canvas.height = size.height
    const drawing = canvas.getContext('2d')
    if (!drawing) return file
    // A screenshot with transparency would turn black as JPEG: paper first.
    drawing.fillStyle = '#ffffff'
    drawing.fillRect(0, 0, size.width, size.height)
    drawing.drawImage(image, 0, 0, size.width, size.height)
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.82))
    return blob && blob.size < file.size ? blob : file
  } finally {
    URL.revokeObjectURL(source)
  }
}

/** Put a receipt on a claim: into the bucket under the claim's id, then onto the claim. */
export async function attachReceipt(claimId: string, file: File): Promise<void> {
  const kind = receiptKind(file)
  if (!kind) throw new Error(`${file.name} is not a photo, a screenshot or a PDF.`)
  const body = kind === 'image' ? await shrinkReceipt(file) : file
  if (body.size > RECEIPT_MAX_BYTES) throw new Error(`${file.name} is over 5 MB.`)
  const ext = kind === 'pdf' ? 'pdf' : body.type === 'image/jpeg' ? 'jpg' : (file.name.split('.').pop() ?? 'jpg').toLowerCase().replace('jpeg', 'jpg')
  const path = `${claimId}/${crypto.randomUUID()}.${ext}`
  const { error: upload } = await supabase.storage
    .from(RECEIPT_BUCKET)
    .upload(path, body, { contentType: kind === 'pdf' ? 'application/pdf' : body.type || file.type })
  if (upload) throw upload
  const { error } = await supabase.rpc('expense_claim_add_file', { p_claim: claimId, p_path: path, p_name: file.name })
  if (error) throw error
}

/** A long file name, shortened in the middle so its start and its extension both show. */
export function shortFileName(name: string, max = 36): string {
  if (name.length <= max) return name
  const tail = Math.min(14, max - 10)
  return `${name.slice(0, max - tail - 1).trimEnd()}…${name.slice(-tail)}`
}

/** A link to look at a receipt, good for five minutes. */
export async function receiptUrl(path: string): Promise<string> {
  const { data, error } = await supabase.storage.from(RECEIPT_BUCKET).createSignedUrl(path, 300)
  if (error) throw error
  return data.signedUrl
}

// -- by email as well (0345) ----------------------------------------------------------

export const CLAIM_EMAILS_KEY = ['expense-claim-emails'] as const
export const CLAIM_EMAILS_MAX = 5

/** The addresses your own claims notifications are emailed to. Only yours can be read. */
export async function fetchClaimEmails(): Promise<string[]> {
  const { data, error } = await supabase.from('expense_claim_email_to').select('email').order('created_at')
  if (error) throw error
  return z.array(z.object({ email: z.string() })).parse(data).map((r) => r.email)
}

/** Replace your list with this one. */
export async function saveClaimEmails(emails: string[]): Promise<void> {
  const { error } = await supabase.rpc('set_expense_claim_emails', { p_emails: emails })
  if (error) throw error
}

/** A notification to yourself, which goes the whole way: bell, phone and every address. */
export async function sendClaimEmailTest(): Promise<void> {
  const { error } = await supabase.rpc('expense_claim_email_test')
  if (error) throw error
}

/** The claim, its details and every receipt, emailed to your own addresses only (0350). */
export async function emailClaimToMe(claimId: string): Promise<number> {
  const { data, error } = await supabase.rpc('expense_claim_email_me', { p_claim: claimId })
  if (error) throw error
  return z.number().parse(data)
}

/** An address as it is kept, or nothing if it is not one. */
export function tidyEmail(text: string): string | null {
  const e = text.trim().toLowerCase()
  return /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e) && e.length <= 254 ? e : null
}

// -- who its receipts were emailed to (0349) --------------------------------------------

export const CLAIMS_EMAILED_KEY = [...EXPENSE_CLAIMS_KEY, 'emailed'] as const

const emailedSchema = z.object({
  claim_id: z.string(),
  user_id: z.string(),
  name: z.string(),
  receipts: z.number(),
  last_sent: z.string(),
})
export type ClaimEmailed = z.infer<typeof emailedSchema>

/** For every claim this person may read: each person its receipts were emailed to, and how many. Names only, never addresses. */
export async function fetchClaimsEmailed(): Promise<ClaimEmailed[]> {
  const { data, error } = await supabase.rpc('expense_claims_emailed')
  if (error) throw error
  return z.array(emailedSchema).parse(data ?? [])
}

const inWords = (names: string[]) => (names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`)

/**
 * The line a claim's card shows, so whoever thinks of removing it knows
 * whether its receipts are safe in somebody's inbox. Nothing for a claim
 * with no receipts. `complete` is whether somebody has every one.
 */
export function receiptsEmailed(fileCount: number, rows: ClaimEmailed[], me: string | null): { text: string; complete: boolean } | null {
  if (fileCount === 0) return null
  const noun = fileCount === 1 ? 'Receipt' : 'Receipts'
  if (rows.length === 0) return { text: `${noun} not emailed to anybody yet`, complete: false }
  const byName = (a: ClaimEmailed, b: ClaimEmailed) => (a.user_id === me ? 1 : b.user_id === me ? -1 : a.name.localeCompare(b.name))
  const named = (r: ClaimEmailed) => (r.user_id === me ? 'you' : r.name)
  const all = rows.filter((r) => r.receipts >= fileCount).sort(byName)
  const some = rows.filter((r) => r.receipts < fileCount).sort(byName)
  const names = [...all.map(named), ...some.map((r) => `${named(r)} (${r.receipts} of ${fileCount})`)]
  return { text: `${noun} emailed to ${inWords(names)}`, complete: all.length > 0 }
}

/** Whether a claim is owed to somebody on the guest list. One since taken off the roll keeps their name and loses the mark. */
export function owedToGuest(c: Pick<ExpenseClaim, 'owed_guest'>): boolean {
  return !!c.owed_guest
}

// -- the spreadsheet -------------------------------------------------------------------

const day = (iso: string | null) => (iso ? iso.slice(0, 10) : '')

/** One row a claim, for the church's own accounts. Never a full sort code or account number. */
/** The edit that undid a check or an approval (0351), as its history line says. */
const UNDONE = 'Changed after it was '

/**
 * The step of this kind that still stands on a claim: its last, unless a
 * change made since sent the claim back to be approved again (0351).
 */
export function standingStep(c: Pick<ExpenseClaim, 'events'>, kind: 'checked' | 'approved' | 'paid'): ClaimEvent | null {
  let at = -1
  c.events.forEach((e, i) => {
    if (e.kind === kind) at = i
  })
  if (at < 0) return null
  const undone = c.events.slice(at + 1).some((e) => e.kind === 'edited' && (e.note ?? '').startsWith(UNDONE))
  return undone ? null : c.events[at]
}

/**
 * The claims as a spreadsheet for the accounts: one row a claim, the money
 * as a number, who checked, approved and paid it and the payment's
 * reference, and never the full bank details.
 */
export function claimsSheet(claims: ExpenseClaim[]): ExportSheet {
  return {
    name: 'Expense claims',
    columns: [
      { label: 'Claim', width: 7 },
      { label: 'Raised', width: 11 },
      { label: 'Raised by', width: 20 },
      { label: 'Owed to', width: 20 },
      { label: 'Team', width: 14 },
      { label: 'Spent on', width: 11 },
      { label: 'What for', width: 40 },
      { label: 'Category', width: 20 },
      { label: 'Amount (£)', width: 11 },
      { label: 'Status', width: 14 },
      { label: 'Checked by', width: 18 },
      { label: 'Approved by', width: 18 },
      { label: 'Approved', width: 11 },
      { label: 'Paid by', width: 18 },
      { label: 'Paid', width: 11 },
      { label: 'Payment reference', width: 20 },
      { label: 'Account', width: 24 },
      { label: 'Receipts', width: 9 },
      { label: 'No receipt because', width: 30 },
      { label: 'Reason not approved', width: 30 },
      { label: 'Tax declaration', width: 30 },
    ],
    rows: claims.map((c) => {
      const checked = standingStep(c, 'checked')
      // An approval counts while the claim is still approved or on from there; a later refusal ends it.
      const approved = c.status === 'approved' || c.status === 'paid' || c.status === 'closed' || (c.status === 'question' && c.held_status === 'approved') ? standingStep(c, 'approved') : null
      const paid = c.status === 'paid' || c.status === 'closed' ? standingStep(c, 'paid') : null
      return [
        c.number,
        day(c.created_at),
        c.raised_by_name,
        // A guest has no account: say so, for whoever pays it.
        owedToGuest(c) ? `${c.owed_to_name} (guest)` : c.owed_to_name,
        c.team_name ?? '',
        c.spent_on,
        c.what_for,
        c.category?.name ?? '',
        c.amount_pence / 100,
        STATUS_LABEL[c.status],
        checked?.by_name ?? '',
        approved?.by_name ?? '',
        day(approved?.at ?? null),
        paid?.by_name ?? '',
        day(c.paid_at),
        paid?.note ?? '',
        `${c.account_name} ••••${c.account_last4}`,
        c.files.length,
        c.files.length || !receiptExpected(c) ? '' : (c.no_receipt_reason ?? ''),
        c.reject_reason ?? '',
        // Who accepted it and when (0355); 'Not accepted' where one is needed and missing.
        c.tax_declared_at ? `Accepted by ${c.tax_declared_by_name ?? 'the raiser'}, ${day(c.tax_declared_at)}` : claimNeedsTaxDeclaration(c) ? 'Not accepted' : '',
      ]
    }),
  }
}

/**
 * What was claimed under each category (0352), for the accounts: paid,
 * approved and still to pay, waiting on a decision, and not approved. One
 * row a category in the church's order, then the claims with none.
 */
export function claimsByCategorySheet(claims: ExpenseClaim[], categories: ClaimCategory[]): ExportSheet {
  const pounds = (list: ExpenseClaim[]) => list.reduce((sum, c) => sum + c.amount_pence, 0) / 100
  const rowFor = (name: string, list: ExpenseClaim[]) => [
    name,
    list.length,
    pounds(list.filter((c) => c.status === 'paid' || c.status === 'closed')),
    pounds(list.filter((c) => c.status === 'approved' || (c.status === 'question' && c.held_status === 'approved'))),
    pounds(list.filter((c) => c.status === 'raised' || c.status === 'checked' || (c.status === 'question' && c.held_status !== 'approved'))),
    pounds(list.filter((c) => c.status === 'rejected')),
  ]
  const rows = categories
    .map((k) => rowFor(k.name, claims.filter((c) => c.category_id === k.id)))
    .filter((r) => (r[1] as number) > 0)
  const none = claims.filter((c) => !c.category_id)
  if (none.length) rows.push(rowFor('No category', none))
  return {
    name: 'By category',
    columns: [
      { label: 'Category', width: 24 },
      { label: 'Claims', width: 8 },
      { label: 'Paid (£)', width: 12 },
      { label: 'Approved, to pay (£)', width: 18 },
      { label: 'Waiting (£)', width: 12 },
      { label: 'Not approved (£)', width: 16 },
    ],
    rows,
  }
}
