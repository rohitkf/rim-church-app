import { CHURCH_NAME } from './churchName'
import { z } from 'zod'
import { supabase } from './supabaseClient'
import { invokeEdgeFunction } from './edgeFunction'
import { PlainRefusal } from './humanError'
import { fitWithin, loadImage } from './logoImage'
import type { ExportSheet } from './volunteerExport'

/**
 * Expense claims (0343): money somebody spent for the church, asked back.
 * Raised by anybody on a team (`claims.raise`, 0416) and approved twice:
 * first by the team's Head or an Assisting Head, or whoever a final
 * approver chose to stand in for them; then by a final approver
 * (`claims.decide`, who also reject and close). The accounts
 * (`claims.handle`) ask and pay.
 *
 * The database decides who may do what; this decides which buttons to
 * draw, and reads what somebody types into the shape the database holds.
 */

export const EXPENSE_CLAIMS_KEY = ['expense-claims'] as const
export const RECEIPT_BUCKET = 'expense-receipts'
/** Receipts a person attaches to one item when raising; the database holds thirty a claim (0403), so the accounts can add a transfer’s screenshot. */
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
  // The first approval, given by the team (0416).
  checked: 'Approved by the team',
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
  // The item it is for (0403); none, the claim's. Absent from an answer older than that.
  item_id: z.string().nullable().optional(),
  /** A receipt, or proof the claim was paid (0416). Absent or null, a receipt. */
  kind: z.string().nullable().optional(),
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
  /** Who approves a claim under it before the raiser's own Team Head, any one of them (0421): teams' Heads, the Pastors, people by name. */
  approver_teams: z.array(z.string()).optional().default([]),
  approver_people: z.array(z.string()).optional().default([]),
  approver_pastors: z.boolean().optional().default(false),
})
export type ClaimCategory = z.infer<typeof categorySchema>

/** Miles come back from the database as a number, or as text when it chooses to keep a numeric exact. */
const milesSchema = z
  .union([z.number(), z.string()])
  .nullable()
  .transform((v) => (v === null ? null : Number(v)))

/** One thing on a claim (0403): something bought, or a journey by the mile. */
const itemSchema = z.object({
  id: z.string(),
  position: z.number(),
  kind: z.enum(['spend', 'journey']),
  spent_on: z.string(),
  what_for: z.string(),
  category_id: z.string().nullable(),
  category: z.object({ id: z.string(), name: z.string(), receipt_expected: z.boolean(), tax_declaration: z.boolean().optional() }).nullable().optional(),
  department_id: z.string().nullable(),
  team_name: z.string().nullable(),
  amount_pence: z.number(),
  no_receipt_reason: z.string().nullable(),
  from_place: z.string().nullable(),
  to_place: z.string().nullable(),
  miles: milesSchema,
  return_trip: z.boolean(),
  vehicle: z.enum(['car', 'motorcycle', 'bicycle']).nullable(),
  passengers: z.number(),
  rate_note: z.string().nullable(),
})
export type ClaimItem = z.infer<typeof itemSchema>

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
  // The church's own card paid (0413): nobody is owed it, and the account's fields are ''. Absent from an answer older than that.
  church_card: z.boolean().optional(),
  // Which kind of nothing to pay back (0434): whoever paid does not want it back. `church_card` is true on it as well.
  self_sponsored: z.boolean().optional(),
  bank_wiped_at: z.string().nullable(),
  status: z.enum(CLAIM_STATUSES),
  held_status: z.enum(['raised', 'checked', 'approved']).nullable(),
  reject_reason: z.string().nullable(),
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
  /** Its raiser's word that it is true, as they ticked it, with who and when (0404). Absent from an answer older than that. */
  certification: z.string().nullable().optional(),
  certified_by_name: z.string().nullable().optional(),
  certified_at: z.string().nullable().optional(),
  /** When the guest confirmed their details and the declaration from their link (0360); not needed to pay it. */
  payee_confirmed_at: z.string().nullable().optional(),
  created_at: z.string(),
  paid_at: z.string().nullable(),
  files: z.array(fileSchema),
  events: z.array(eventSchema),
  // What it is for, item by item (0403). Absent from an answer older than that: claimItems() makes its one.
  items: z.array(itemSchema).optional(),
  /** Who gave the first approval (0416): not who gives the final one. */
  checked_by: z.string().nullable().optional(),
  /** The purchase request it pays somebody back for (0427); its number only for whoever may read that request. */
  purchase_id: z.string().nullish(),
  purchase: z.object({ number: z.number() }).nullish(),
})

/** A list the step at hand passes over, the person on it who is ruled out, and why (0432); `for` is the category whose list it is (0433). */
export const leftOutSchema = z.array(z.object({ list: z.string(), name: z.string(), why: z.enum(['first', 'raised', 'owed', 'checked', 'asked', 'sent']), for: z.string().nullish() }))
export type LeftOut = z.infer<typeof leftOutSchema>

/** Who each stage of a claim goes to, by name, and whether somebody stands in for the Head (0416). */
const stageSchema = z.object({
  claim_id: z.string(),
  first_people: z.array(z.string()),
  /** Whether the first approval is this person's to give. */
  first_mine: z.boolean(),
  final_people: z.array(z.string()),
  pay_people: z.array(z.string()),
  stand_in_status: z.enum(['asked', 'set']).nullable(),
  stand_in_reason: z.string().nullable(),
  stand_in_suggested: z.string().nullable(),
  stand_in_suggested_name: z.string().nullable(),
  stand_in_name: z.string().nullable(),
  /** Its categories with approvers of their own, in turn (0421), and whether its own team has somebody to ask after them. */
  categories: z.array(z.object({ id: z.string(), name: z.string(), done: z.boolean(), whole_teams: z.array(z.string()).optional() })).optional(),
  own_team: z.boolean().optional(),
  left_out: leftOutSchema.nullish(),
})
export type ClaimStages = z.infer<typeof stageSchema>

export type ExpenseClaim = z.infer<typeof claimSchema> & { stage?: ClaimStages }
export type ClaimFile = z.infer<typeof fileSchema>
export type ClaimEvent = z.infer<typeof eventSchema>

const CLAIM_COLUMNS =
  'id, number, raised_by, raised_by_name, owed_to, owed_guest, owed_to_name, department_id, team_name, amount_pence, spent_on, what_for, account_name, sort_code, account_number, account_last4, church_card, self_sponsored, bank_wiped_at, status, held_status, reject_reason, checked_by, no_receipt_reason, category_id, category:expense_claim_categories(id, name, receipt_expected, tax_declaration), tax_declaration, tax_declared_by_name, tax_declared_at, payee_email, status_token, payee_confirmed_at, certification, certified_by_name, certified_at, created_at, paid_at, purchase_id, purchase:purchase_requests(number), files:expense_claim_files(id, path, file_name, mime, bytes, created_at, item_id, kind), events:expense_claim_events(id, kind, by_id, by_name, note, at), items:expense_claim_items(id, position, kind, spent_on, what_for, category_id, category:expense_claim_categories(id, name, receipt_expected, tax_declaration), department_id, team_name, amount_pence, no_receipt_reason, from_place, to_place, miles, return_trip, vehicle, passengers, rate_note)'

/**
 * Every claim this person may read: their own, and every one for the accounts
 * and the final approvers, from the table; and the ones their team waits for
 * them to approve first (0416), which come without the bank details.
 */
export async function fetchExpenseClaims(): Promise<ExpenseClaim[]> {
  const [table, team, stages] = await Promise.all([
    supabase.from('expense_claims').select(CLAIM_COLUMNS).order('created_at', { ascending: false }),
    supabase.rpc('expense_claims_to_approve').select(CLAIM_COLUMNS),
    supabase.rpc('expense_claim_stages'),
  ])
  const error = table.error ?? team.error ?? stages.error
  if (error) throw error
  const stageOf = new Map(z.array(stageSchema).parse(stages.data ?? []).map((s) => [s.claim_id, s]))
  const own = z.array(claimSchema).parse(table.data ?? [])
  const have = new Set(own.map((c) => c.id))
  return [...own, ...z.array(claimSchema).parse(team.data ?? []).filter((c) => !have.has(c.id))]
    .sort((a, b) => b.created_at.localeCompare(a.created_at))
    .map((c) => ({
      ...c,
      stage: stageOf.get(c.id),
      files: [...c.files].sort((a, b) => a.created_at.localeCompare(b.created_at)),
      events: [...c.events].sort((a, b) => a.at.localeCompare(b.at)),
      items: [...(c.items ?? [])].sort((a, b) => a.position - b.position),
    }))
}

// -- items and journeys (0403) -----------------------------------------------------------

/**
 * What a claim is for, item by item. A claim read from before items were
 * kept is its own one item, so everything below can ask the same question
 * of every claim.
 */
export function claimItems(claim: ExpenseClaim): ClaimItem[] {
  if (claim.items && claim.items.length > 0) return claim.items
  return [
    {
      id: '',
      position: 1,
      kind: 'spend',
      spent_on: claim.spent_on,
      what_for: claim.what_for,
      category_id: claim.category_id ?? null,
      category: claim.category ?? null,
      department_id: claim.department_id,
      team_name: claim.team_name,
      amount_pence: claim.amount_pence,
      no_receipt_reason: claim.no_receipt_reason ?? null,
      from_place: null,
      to_place: null,
      miles: null,
      return_trip: false,
      vehicle: null,
      passengers: 0,
      rate_note: null,
    },
  ]
}

/** Whether a claim is set out item by item: more than one, or a journey. One thing bought reads as the claim itself. */
export function hasItemList(claim: ExpenseClaim): boolean {
  const items = claimItems(claim)
  return items.length > 1 || items.some((i) => i.kind === 'journey')
}

/** What was bought, shown: every file but the proof it was paid (0416). */
export const claimReceipts = (claim: Pick<ExpenseClaim, 'files'>): ClaimFile[] => claim.files.filter((f) => f.kind !== 'payment_proof')
/** Proof the claim was paid (0416): a transfer's screenshot, say. */
export const paymentProofs = (claim: Pick<ExpenseClaim, 'files'>): ClaimFile[] => claim.files.filter((f) => f.kind === 'payment_proof')

/** The receipts for one item: its own, and — on a claim of one item — any that name no item. */
export function itemFiles(claim: ExpenseClaim, item: ClaimItem): ClaimFile[] {
  const lone = claimItems(claim).length === 1
  return claimReceipts(claim).filter((f) => (item.id && f.item_id === item.id) || (lone && !f.item_id))
}

/** An item still wanting its receipt (0403), as expense_claim_receipt_missing() has it. */
export function itemWaitsForReceipt(claim: ExpenseClaim, item: ClaimItem): boolean {
  return item.kind === 'spend' && (item.category?.receipt_expected ?? true) && !item.no_receipt_reason && itemFiles(claim, item).length === 0
}

/** How an item is named on a list: what was bought, or where the journey went. */
export function itemLabel(item: Pick<ClaimItem, 'kind' | 'what_for' | 'from_place' | 'to_place' | 'return_trip'>): string {
  return item.kind === 'journey' ? `${item.from_place} to ${item.to_place}${item.return_trip ? ' and back' : ''}` : item.what_for
}

export type Vehicle = 'car' | 'motorcycle' | 'bicycle'
export const VEHICLES: { value: Vehicle; label: string }[] = [
  { value: 'car', label: 'Car or van' },
  { value: 'motorcycle', label: 'Motorcycle' },
  { value: 'bicycle', label: 'Bicycle' },
]

/** Pence a mile, as the church has set them (0403); out of the box HMRC's approved mileage rates. */
export interface MileageRates {
  car: number
  carAfter: number
  carAfterMiles: number
  passenger: number
  motorcycle: number
  bicycle: number
}
export const HMRC_RATES: MileageRates = { car: 45, carAfter: 25, carAfterMiles: 10000, passenger: 5, motorcycle: 24, bicycle: 20 }

export function mileageRates(s: {
  mileage_car_pence?: number
  mileage_car_after_pence?: number
  mileage_car_after_miles?: number
  mileage_passenger_pence?: number
  mileage_motorcycle_pence?: number
  mileage_bicycle_pence?: number
}): MileageRates {
  return {
    car: s.mileage_car_pence ?? HMRC_RATES.car,
    carAfter: s.mileage_car_after_pence ?? HMRC_RATES.carAfter,
    carAfterMiles: s.mileage_car_after_miles ?? HMRC_RATES.carAfterMiles,
    passenger: s.mileage_passenger_pence ?? HMRC_RATES.passenger,
    motorcycle: s.mileage_motorcycle_pence ?? HMRC_RATES.motorcycle,
    bicycle: s.mileage_bicycle_pence ?? HMRC_RATES.bicycle,
  }
}

/** "16", "12.5", "1,000" → miles, one place after the point; nothing for 0, or for more than 1,000 one way. */
export function parseMiles(text: string): number | null {
  const t = text.trim().replace(/,/g, '').replace(/\s*(miles?|mi)\.?$/i, '')
  if (!/^(\d+(\.\d*)?|\.\d+)$/.test(t)) return null
  const m = Math.round(Number(t) * 10) / 10
  return m > 0 && m <= 1000 ? m : null
}

/** 32, 12.5, 10,000. */
export function milesWords(m: number): string {
  return Number.isInteger(m) ? m.toLocaleString('en-GB') : m.toLocaleString('en-GB', { minimumFractionDigits: 1, maximumFractionDigits: 1 })
}

/**
 * What a journey comes to, and how, as expense_journey_price() works it out
 * — the database's figure is the one kept. `miles` is the whole journey
 * (doubled when there and back); `before`, the car miles already claimed in
 * the tax year. Worked in tenths of a mile so the pennies round as the
 * database rounds them.
 */
export function journeyPrice(rates: MileageRates, vehicle: Vehicle, miles: number, passengers = 0, before = 0): { pence: number; note: string } {
  const tenths = Math.round(miles * 10)
  if (vehicle !== 'car') {
    const rate = vehicle === 'motorcycle' ? rates.motorcycle : rates.bicycle
    return { pence: Math.max(1, Math.round((tenths * rate) / 10)), note: `${milesWords(miles)} miles by ${vehicle} at ${rate}p` }
  }
  const fullTenths = Math.max(0, Math.min(tenths, Math.round((rates.carAfterMiles - before) * 10)))
  const lowTenths = tenths - fullTenths
  const pass = Math.max(0, passengers)
  const raw = fullTenths * rates.car + lowTenths * rates.carAfter + pass * tenths * rates.passenger
  const line = milesWords(rates.carAfterMiles)
  const note =
    (lowTenths === 0
      ? `${milesWords(miles)} miles at ${rates.car}p`
      : fullTenths === 0
        ? `${milesWords(miles)} miles at ${rates.carAfter}p, past ${line} this tax year`
        : `${milesWords(fullTenths / 10)} miles at ${rates.car}p and ${milesWords(lowTenths / 10)} at ${rates.carAfter}p, past ${line} this tax year`) +
    (pass > 0 && rates.passenger > 0 ? `, and ${pass} ${pass === 1 ? 'passenger' : 'passengers'} at ${rates.passenger}p a mile` : '')
  return { pence: Math.max(1, Math.round(raw / 10)), note }
}

/** Put a claim's item under a category (0403): as for a claim, its raiser while it waits, whoever deals with it until closed. */
export async function setItemCategory(itemId: string, categoryId: string | null): Promise<void> {
  const { error } = await supabase.rpc('expense_claim_item_set_category', { p_item: itemId, p_category: categoryId })
  if (error) throw error
}

/** Why one item has no receipt (0403); its raiser's, until the claim is decided. Null takes it off. */
export async function setItemNoReceiptReason(itemId: string, reason: string | null): Promise<void> {
  const { error } = await supabase.rpc('expense_claim_item_no_receipt', { p_item: itemId, p_reason: reason })
  if (error) throw error
}

// -- what somebody types ---------------------------------------------------------------

/** "£12.50", "12.5", "1,200" → pence. Nothing for what is not an amount, for 0, or for more than the most it may be. */
export function parsePounds(text: string, most = 100_000): number | null {
  const t = text.trim().replace(/^£/, '').replace(/,/g, '').trim()
  if (!/^(\d+(\.\d{0,2})?|\.\d{1,2})$/.test(t)) return null
  const pence = Math.round(Number(t) * 100)
  return pence >= 1 && pence <= most * 100 ? pence : null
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
  check: { label: 'Approve for the team', note: 'none', tone: 'primary' },
  pay: { label: 'Mark paid', note: 'optional', tone: 'primary' },
  close: { label: 'Close', note: 'none', tone: 'primary' },
  ask: { label: 'Ask a question', note: 'required', tone: 'quiet' },
  reject: { label: 'Reject', note: 'required', tone: 'danger' },
  answer: { label: 'Answer', note: 'required', tone: 'primary' },
}

/**
 * The buttons a claim gets for this person, the one that moves it on
 * first. The same rules as expense_claim_step(): the team's Head approves,
 * asks or rejects first (0416); then a final approver, who is not the same
 * person, approves, rejects and closes; the accounts ask and pay;
 * nobody deals with a claim they raised or are owed, bar the Owner; and
 * whoever raised it answers a question. What the church card paid has
 * nothing to pay back (0413): once approved, it is closed.
 */
export function stepsFor(claim: ExpenseClaim, viewer: ClaimViewer): StepButton[] {
  const out: ClaimStep[] = []
  const own = !!viewer.me && (claim.raised_by === viewer.me || claim.owed_to === viewer.me)
  if (claim.status === 'question' && claim.raised_by === viewer.me) out.push('answer')
  const team = waitsForTeam(claim)
  const first = team && (!!claim.stage?.first_mine || viewer.isOwner)
  const deals = (viewer.handles || viewer.decides || first) && (!own || viewer.isOwner)
  if (deals) {
    const s = claim.status
    if (first && s === 'raised' && !waitsForReceipt(claim)) out.push('check')
    const gaveFirst = !!viewer.me && claim.checked_by === viewer.me && !viewer.isOwner
    if (viewer.decides && !team && !gaveFirst && (s === 'raised' || s === 'checked') && !waitsForReceipt(claim) && !waitsForTaxDeclaration(claim)) out.push('approve')
    if ((viewer.handles || viewer.decides) && s === 'approved' && !claim.church_card) out.push('pay')
    if (viewer.decides && s === (claim.church_card ? 'approved' : 'paid')) out.push('close')
    if (s === 'raised' || s === 'checked' || s === 'approved') out.push('ask')
    if ((viewer.decides || first) && (s === 'raised' || s === 'checked' || s === 'approved' || s === 'question')) out.push('reject')
  }
  const category = categoryNow(claim)
  return out.map((step) => ({ step, ...BUTTON[step], ...(step === 'check' && category ? { label: `Approve for ${category.name}` } : {}) }))
}

/** Whether a claim still waits for its team's approval (0416), one asked about meanwhile included. No Head to give it: no. */
export function waitsForTeam(claim: ExpenseClaim): boolean {
  return (claim.stage?.first_people.length ?? 0) > 0 && (claim.status === 'raised' || (claim.status === 'question' && claim.held_status === 'raised'))
}

/** The category whose approvers a claim is with now (0421), before the raiser's own team; null when it is with none. */
export function categoryNow(claim: ExpenseClaim): NonNullable<NonNullable<ExpenseClaim['stage']>['categories']>[number] | null {
  return claim.stage?.categories?.find((t) => !t.done) ?? null
}

/** Who a claim's first approval is asked of, in words: "the Team Head", or "whoever approves Gifts". */
export function firstApprover(claim: ExpenseClaim): string {
  const category = categoryNow(claim)
  return category ? `whoever approves ${category.name}` : 'the Team Head'
}

/** "Asha", "Asha or Ben", "Asha, Ben or Chris"; past five, how many more. */
export function eitherOf(names: string[], most = 5): string {
  const shown = names.length > most ? [...names.slice(0, most - 1), `${names.length - most + 1} others`] : names
  return shown.length < 2 ? shown.join('') : `${shown.slice(0, -1).join(', ')} or ${shown[shown.length - 1]}`
}

const RULED_OUT: Record<LeftOut[number]['why'], (who: string, whom: string) => string> = {
  first: (who) => `${who} gave the first approval`,
  raised: (who) => `${who} raised it`,
  owed: (_, whom) => `it is owed to ${whom}`,
  checked: (who) => `${who} checked the price`,
  asked: (who) => `${who} asked for it`,
  sent: (who) => `${who} sent it`,
}

/** Why a list that has this step is not named for it: " Not Church Office this time: Dariya raised it, so somebody else approves it." */
export function leftOutLine(out: LeftOut | null | undefined, does: string): string {
  const label = (o: LeftOut[number]) => (o.for ? `${o.list} for ${o.for}` : o.list)
  return [...new Set((out ?? []).map(label))]
    .map((list) => {
      const those = out!.filter((o) => label(o) === list)
      const why = those.map((o) => (o.name === o.list ? RULED_OUT[o.why]('they', 'them') : RULED_OUT[o.why](o.name, o.name))).join(', and ')
      return ` Not ${list} this time: ${why}, so somebody else ${those[0].for ? 'approves it' : does}.`
    })
    .join('')
}

/**
 * Where a claim has got to, as a line of steps, and who it goes to next
 * (0416). A claim with no Head to approve it, or approved before the team
 * had a say, has no team's step to show. `status` is the same in a few
 * words, for a claim shown shut.
 */
export function claimProgress(claim: ExpenseClaim): { steps: { key: string; label: string; state: 'done' | 'current' | 'todo' }[]; caption: string; status: string } {
  const at = claim.status === 'question' ? (claim.held_status ?? 'raised') : claim.status
  const byTeam = !!standingStep(claim, 'first_approved') || !!standingStep(claim, 'checked')
  // Whoever approves its category first (0421), then the raiser's own team.
  const category = claim.stage?.categories ?? []
  const withCategory = categoryNow(claim)
  const team = byTeam || (at === 'checked' && category.length === 0) || (withCategory ? !!claim.stage?.own_team : waitsForTeam(claim))
  const keys = ['sent', ...(category.length ? ['category'] : []), ...(team ? ['team'] : []), 'final', claim.church_card ? 'closed' : 'paid']
  // Before 0416 the accounts checked a claim, and no team approved it.
  const LABEL: Record<string, string> = { sent: 'Sent', team: standingStep(claim, 'checked') && !standingStep(claim, 'first_approved') ? 'Checked' : 'Team', final: 'Final', paid: 'Paid', closed: 'Closed' }
  // "Food", not "Food and hospitality": a fifth of a phone is one short word, and several share the one step. The caption names them.
  const word = category[0]?.name.split(/\s+/)[0] ?? ''
  LABEL.category = category.length === 1 && word.length <= 8 ? word : 'Category'
  if (at === 'rejected') {
    const past = ['sent', ...(category.length && !withCategory ? ['category'] : []), ...(byTeam ? ['team'] : [])]
    return {
      steps: [...past.map((key) => ({ key, label: LABEL[key], state: 'done' as const })), { key: 'rejected', label: 'Not approved', state: 'current' }],
      caption: 'This request was not approved, and goes no further.',
      status: 'Not approved',
    }
  }
  const now = at === 'raised' ? keys.indexOf(withCategory ? 'category' : team ? 'team' : 'final') : at === 'checked' ? keys.indexOf('final') : at === 'approved' ? keys.length - 1 : keys.length
  const steps = keys.map((key, i) => ({ key, label: LABEL[key], state: i < now ? ('done' as const) : i === now ? ('current' as const) : ('todo' as const) }))
  const s = claim.stage
  const goes = (people: string[] | undefined, what: string) => (people?.length ? `This request goes to ${eitherOf(people)} ${what}.` : `This request waits ${what}.`)
  const caption =
    claim.status === 'question'
      ? `Waiting for ${claim.raised_by_name} to answer a question.`
      : at === 'raised' && (withCategory || team)
        ? goes(s?.first_people, withCategory ? `to approve for ${withCategory.name}` : 'for the team’s approval') + leftOutLine(s?.left_out, 'approves it') + (s?.stand_in_status === 'asked' ? ' The final approvers have been asked to choose somebody to stand in.' : '')
        : at === 'raised' || at === 'checked'
          ? goes(s?.final_people, 'for the final approval') + leftOutLine(s?.left_out, 'approves it')
          : at === 'approved'
            ? claim.church_card
              ? `Approved. ${claim.self_sponsored ? 'It is self sponsored' : 'The church card paid'}, so there is nothing to pay back.`
              : goes(s?.pay_people, 'to be paid') + leftOutLine(s?.left_out, 'pays it')
            : claim.church_card
              ? 'Approved and closed.'
              : 'Paid. Nothing more to do.'
  const status =
    claim.status === 'question'
      ? 'Waiting for an answer'
      : at === 'raised' || at === 'checked'
        ? `Waiting for ${at === 'raised' && withCategory ? withCategory.name : at === 'raised' && team ? 'Team Head' : 'final'} approval`
        : at === 'approved'
          ? `Approved, waiting to be ${claim.church_card ? 'closed' : 'paid'}`
          : STATUS_LABEL[at]
  return { steps, caption, status }
}

/** Where a claim not sent yet would go (0416): the team's Head first, if there is one to ask, then the final approvers. */
export async function fetchClaimRoute(departmentId: string, owedTo: string | null, categoryIds: string[] = []): Promise<ClaimRoute | null> {
  const { data, error } = await supabase.rpc('expense_claim_route', { p_department: departmentId, p_owed_to: owedTo, p_categories: categoryIds })
  if (error) throw error
  return routeSchema.nullable().parse(data)
}

const routeSchema = z.object({
  /** Its categories with approvers of their own, and who they are (0421). */
  category: z.array(z.object({ name: z.string(), people: z.array(z.string()) })).optional().default([]),
  first: z.array(z.string()),
  final: z.array(z.string()),
  left_out: leftOutSchema.nullish(),
  not_owed: z.array(z.string()),
})
export type ClaimRoute = z.infer<typeof routeSchema>

/** That route as a sentence, for the form. */
export function routeLine(route: Pick<ClaimRoute, 'category' | 'first' | 'final' | 'left_out'>): string {
  const not = leftOutLine(route.left_out, 'gives the final approval')
  const final = eitherOf(route.final) || 'the final approvers'
  if (route.category.length === 0 && route.first.length === 0) return `This team has nobody else to approve it first, so this request goes to ${final}.${not}`
  const [start, ...rest] = [...route.category.map((t) => `${eitherOf(t.people)} (${t.name})`), ...(route.first.length ? [eitherOf(route.first)] : []), final]
  return `This request goes to ${start} first, ${rest.map((who) => `then to ${who}`).join(', ')}.${not}`
}

/** The raiser says the Team Head is not available, and may suggest somebody (0416): the final approvers choose. */
export async function askStandIn(claimId: string, reason: string, suggested: string | null): Promise<void> {
  const { error } = await supabase.rpc('expense_claim_ask_stand_in', { p_claim: claimId, p_reason: reason, p_suggested: suggested })
  if (error) throw error
}

/** A final approver chooses who gives the first approval; null leaves it with the Team Head (0416). */
export async function setStandIn(claimId: string, who: string | null): Promise<void> {
  const { error } = await supabase.rpc('expense_claim_set_stand_in', { p_claim: claimId, p_who: who })
  if (error) throw error
}

/**
 * A claim with no receipt and no reason for it waits on its raiser before it
 * can be approved (0351), as expense_claim_step() has it.
 */
export function waitsForReceipt(claim: ExpenseClaim): boolean {
  // Item by item (0403): each thing bought has its receipt or its reason; a journey needs neither.
  return claimItems(claim).some((item) => itemWaitsForReceipt(claim, item))
}

/** Whether a claim's category expects a receipt (0352): an honorarium does not; no category, as before, does. */
export function receiptExpected(claim: Pick<ExpenseClaim, 'category'>): boolean {
  return claim.category?.receipt_expected ?? true
}

/**
 * Whether a claim is this person's to move on: a step that is more than a
 * question or a refusal — or, for whoever approves, a waiting claim with
 * nothing to show for it, whose next move is to ask for a receipt.
 */
export function claimNeedsMe(claim: ExpenseClaim, viewer: ClaimViewer): boolean {
  const steps = stepsFor(claim, viewer)
  if (waitsForTeam(claim)) {
    // With its team: theirs, and a final approver's only once somebody has to be chosen to stand in (0416).
    if (claim.stage?.stand_in_status === 'asked' && mayChooseStandIn(claim, viewer)) return true
    return !!claim.stage?.first_mine && steps.some((s) => s.step === 'check' || s.step === 'ask')
  }
  if (steps.some((s) => s.step !== 'ask' && s.step !== 'reject')) return true
  return viewer.decides && waitsForReceipt(claim) && (claim.status === 'raised' || claim.status === 'checked') && steps.some((s) => s.step === 'ask')
}

/** Whether this person may choose who stands in for the Team Head (0416), as expense_claim_set_stand_in() has it. */
export function mayChooseStandIn(claim: ExpenseClaim, viewer: ClaimViewer): boolean {
  const own = !!viewer.me && (claim.raised_by === viewer.me || claim.owed_to === viewer.me)
  return viewer.decides && waitsForTeam(claim) && (!own || viewer.isOwner)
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
  // What the church card paid has gone out already, so it is kept from its approval (0413).
  if (claim.church_card && claim.status === 'approved') return false
  return viewer.decides && claim.owed_to !== viewer.me && claim.status !== 'paid' && claim.status !== 'closed'
}

// -- doing it --------------------------------------------------------------------------

/** One thing on a claim, as the form gives it (0403). */
export interface ItemDraft {
  /** An item already on the claim; none for a new one. */
  id?: string | null
  kind: 'spend' | 'journey'
  spentOn: string
  /** What it was for; for a journey, why it was made. */
  whatFor: string
  categoryId: string | null
  /** Its team; none for the claim's. */
  departmentId: string | null
  /** Something bought: how much. A journey's amount is the database's to work out. */
  amountPence?: number | null
  /** Why there is no receipt (0351), when there is none. */
  noReceiptReason?: string | null
  fromPlace?: string
  toPlace?: string
  /** One way. */
  miles?: number
  returnTrip?: boolean
  vehicle?: Vehicle
  passengers?: number
}

export interface ClaimDraft {
  departmentId: string | null
  owedTo: string | null
  /** A guest on the roll, when the money is theirs: then `owedTo` is null. */
  owedGuest?: string | null
  /** The church's own card paid (0413): nobody is owed it, and the account is left ''. */
  churchCard?: boolean
  /** Whoever paid does not want it back (0434): sent with `churchCard`, as nothing is owed. */
  selfSponsored?: boolean
  /** What it is for, item by item (0403), in order. */
  items: ItemDraft[]
  accountName: string
  sortCode: string
  accountNumber: string
  /** The tax declaration its raiser accepted, word for word (0355); null when it needs none or has one. */
  taxDeclaration?: string | null
  /** A guest's email, for their status emails (0358); '' or null for none. */
  payeeEmail?: string | null
  /** Its raiser's word that it is true, word for word (0404). */
  certification?: string | null
  /** The bought purchase request it claims back (0427). */
  purchaseId?: string | null
}

/** A claim filled in to start with, from a purchase request that was bought (0427). */
export interface ClaimStart {
  purchaseId: string
  number: number
  /** The claim that has it already. */
  claimed: number | null
  /** The request's team, which the claim is for whether or not they are on it. */
  team: { id: string; name: string }
  pounds: number
  spentOn: string
  whatFor: string
  /** Its receipts, and how many of them could not be copied. */
  files: File[]
  missed: number
}

/**
 * The raiser's word that a claim is true (0404), as a paper form's
 * claimant signs it: for their own claim, or — for somebody else's, a
 * guest's or a teammate's — as far as they know. Kept on the claim as
 * ticked, so a change here never rewrites an old one.
 */
export function certificationText(payee: string | null, church: string = CHURCH_NAME, churchCard = false, selfSponsored = false): string {
  if (selfSponsored) return `I confirm this claim is true: the money was my own, spent for ${church} on church business, and I am not asking for any of it back.`
  if (churchCard) return `I confirm this claim is true: the money was spent on the church card, for ${church} on church business, and none of it is being claimed back by anybody.`
  return payee
    ? `I confirm this claim is true, as far as I know: the money was spent, and any journey made, by ${payee} for ${church} on church business, and none of it has been paid back or claimed anywhere else.`
    : `I confirm this claim is true: the money was spent, and any journey made, by me for ${church} on church business, and none of it has been paid back to me or claimed anywhere else.`
}

/** An item as the database takes it. */
function itemJson(i: ItemDraft): Record<string, unknown> {
  return {
    id: i.id ?? null,
    kind: i.kind,
    spent_on: i.spentOn,
    what_for: i.whatFor,
    category_id: i.categoryId,
    department_id: i.departmentId,
    no_receipt_reason: i.kind === 'spend' ? (i.noReceiptReason ?? null) : null,
    ...(i.kind === 'spend'
      ? { amount_pence: i.amountPence }
      : { from_place: i.fromPlace, to_place: i.toPlace, miles: i.miles, return_trip: !!i.returnTrip, vehicle: i.vehicle ?? 'car', passengers: i.vehicle === 'car' || !i.vehicle ? (i.passengers ?? 0) : 0 }),
  }
}

const raisedSchema = z.object({ claim: z.string(), items: z.array(z.string()) })

/** Raise a claim of items (0403): answers it and its items' ids, in the order given, for their receipts. */
export async function raiseClaim(d: ClaimDraft): Promise<{ id: string; itemIds: string[] }> {
  const { data, error } = await supabase.rpc('expense_claim_raise_items', {
    p_department: d.departmentId,
    p_owed_to: d.owedTo,
    p_owed_guest: d.owedGuest ?? null,
    p_items: d.items.map(itemJson),
    p_account_name: d.accountName,
    p_sort_code: d.sortCode,
    p_account_number: d.accountNumber,
    // Held (0347): nobody is told until its receipts are on it, so the first email carries them. See announceClaim.
    p_hold: true,
    p_certification: d.certification ?? null,
    p_church_card: !!d.churchCard,
    p_purchase: d.purchaseId ?? null,
    p_self_sponsored: !!d.selfSponsored,
  })
  if (error) throw error
  const raised = raisedSchema.parse(data)
  return { id: raised.claim, itemIds: raised.items }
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

/** Change a waiting claim and its items (0403): answers the items' ids in the order given. */
export async function editClaim(claimId: string, d: ClaimDraft): Promise<string[]> {
  const { data, error } = await supabase.rpc('expense_claim_edit_items', {
    p_claim: claimId,
    p_items: d.items.map(itemJson),
    p_account_name: d.accountName,
    p_sort_code: d.sortCode,
    p_account_number: d.accountNumber,
    p_certification: d.certification ?? null,
    p_church_card: !!d.churchCard,
    p_self_sponsored: !!d.selfSponsored,
  })
  if (error) throw error
  return z.object({ items: z.array(z.string()) }).parse(data).items
}

export const CLAIM_CATEGORIES_KEY = [...EXPENSE_CLAIMS_KEY, 'categories'] as const

/** The church's categories, in their order; hidden ones too, for the claims that have them. */
export async function fetchClaimCategories(): Promise<ClaimCategory[]> {
  const { data, error } = await supabase
    .from('expense_claim_categories')
    .select('id, name, receipt_expected, tax_declaration, position, hidden, approver_teams, approver_people, approver_pastors')
    .order('position')
    .order('name')
  if (error) throw error
  return z.array(categorySchema).parse(data)
}

/** The categories a new claim can be given, as a picker's options. */
export function categoryOptions(categories: ClaimCategory[], keep?: string | null): { value: string; label: string }[] {
  return categories.filter((c) => !c.hidden || c.id === keep).map((c) => ({ value: c.id, label: c.name }))
}

/** What a category is, as whoever keeps them writes it. */
export type CategoryDraft = Pick<ClaimCategory, 'name' | 'receipt_expected' | 'tax_declaration' | 'approver_teams' | 'approver_people' | 'approver_pastors'>

/** A category added at the end of the list; whoever decides claims (0352). */
export async function addClaimCategory(category: CategoryDraft & { position: number }): Promise<void> {
  const { error } = await supabase.from('expense_claim_categories').insert(category)
  if (error) throw error
}

/** Rename a category, say what it asks for and who approves it first, or hide it from new claims. */
export async function changeClaimCategory(id: string, patch: Partial<CategoryDraft & Pick<ClaimCategory, 'hidden'>>): Promise<void> {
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
export function waitsForTaxDeclaration(claim: Pick<ExpenseClaim, 'owed_guest' | 'category' | 'tax_declared_at'> & { items?: Pick<ClaimItem, 'category'>[] }): boolean {
  return !claim.tax_declared_at && claimNeedsTaxDeclaration(claim)
}

/** The same, of a claim as it is kept. */
export function claimNeedsTaxDeclaration(claim: Pick<ExpenseClaim, 'owed_guest' | 'category'> & { items?: Pick<ClaimItem, 'category'>[] }): boolean {
  return needsTaxDeclaration({ owedGuest: claim.owed_guest, category: claim.category }) || (claim.items ?? []).some((i) => !!i.category?.tax_declaration)
}

/** Who is paid, when the church card paid somebody for their time (0413): the claim owes nobody, so it has no name for them. */
export const PAID_BY_CARD = 'Whoever was paid'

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
    opening: self ? 'I confirm that:' : payee === PAID_BY_CARD ? 'I have shown these words to whoever was paid, and they have agreed that:' : `I have shown these words to ${payee}, and ${payee} has agreed that:`,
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

/**
 * What a guest confirms from their link (0360), in their own words: the
 * account they will be paid into, and the tax declaration as theirs. Kept
 * on the claim as it was confirmed, and printed on its PDF.
 */
export function payeeConfirmationText(v: ClaimStatusView): string {
  const account = v.check
    ? [
        `Name on the account: ${v.check.account_name ?? '-'}`,
        v.check.sort_code ? `Sort code: ${showSortCode(v.check.sort_code)}` : null,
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

/** A photo, a screenshot or a PDF into a private bucket, under the id of what it is for: answers its path. */
export async function uploadPaper(bucket: string, id: string, file: File): Promise<string> {
  const kind = receiptKind(file)
  if (!kind) throw new PlainRefusal(`${file.name} is not a photo, a screenshot or a PDF.`)
  const body = kind === 'image' ? await shrinkReceipt(file) : file
  if (body.size > RECEIPT_MAX_BYTES) throw new PlainRefusal(`${file.name} is over 5 MB.`)
  const ext = kind === 'pdf' ? 'pdf' : body.type === 'image/jpeg' ? 'jpg' : (file.name.split('.').pop() ?? 'jpg').toLowerCase().replace('jpeg', 'jpg')
  const path = `${id}/${crypto.randomUUID()}.${ext}`
  const { error } = await supabase.storage.from(bucket).upload(path, body, { contentType: kind === 'pdf' ? 'application/pdf' : body.type || file.type })
  if (error) throw error
  return path
}

/** Put a receipt on a claim: into the bucket under the claim's id, then onto the claim. */
export async function attachReceipt(claimId: string, file: File, itemId: string | null = null): Promise<void> {
  const path = await uploadPaper(RECEIPT_BUCKET, claimId, file)
  const { error } = await supabase.rpc('expense_claim_add_file', { p_claim: claimId, p_path: path, p_name: file.name, p_item: itemId })
  if (error) throw error
}

/** Proof that a claim was paid (0416), by whoever pays it: once approved, or after. */
export async function attachPaymentProof(claimId: string, file: File): Promise<void> {
  const path = await uploadPaper(RECEIPT_BUCKET, claimId, file)
  const { error } = await supabase.rpc('expense_claim_add_file', { p_claim: claimId, p_path: path, p_name: file.name, p_kind: 'payment_proof' })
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
export function standingStep(c: Pick<ExpenseClaim, 'events'>, kind: 'first_approved' | 'category_approved' | 'checked' | 'approved' | 'paid'): ClaimEvent | null {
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
      { label: 'First approval by', width: 18 },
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
      { label: 'Confirmed true', width: 30 },
      { label: 'Proof of payment', width: 16 },
    ],
    rows: claims.map((c) => {
      // 'checked' is a claim from before the team approved first (0416).
      const checked = standingStep(c, 'first_approved') ?? standingStep(c, 'checked') ?? standingStep(c, 'category_approved')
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
        c.church_card ? '' : `${c.account_name} ••••${c.account_last4}`,
        claimReceipts(c).length,
        claimReceipts(c).length || !receiptExpected(c) ? '' : (c.no_receipt_reason ?? ''),
        c.reject_reason ?? '',
        // Who accepted it and when (0355); 'Not accepted' where one is needed and missing.
        c.tax_declared_at ? `Accepted by ${c.tax_declared_by_name ?? 'the raiser'}, ${day(c.tax_declared_at)}` : claimNeedsTaxDeclaration(c) ? 'Not accepted' : '',
        // Its raiser's word that it is true (0404); a claim from before that has none.
        c.certified_at ? `By ${c.certified_by_name ?? c.raised_by_name}, ${day(c.certified_at)}` : '',
        paymentProofs(c).length ? 'Yes' : '',
      ]
    }),
  }
}

/**
 * What was claimed under each category (0352), for the accounts: paid (what
 * the church card paid counts from its approval, 0413), approved and still to pay, waiting on a decision, not approved, and
 * self sponsored (0434), which is nobody's to pay back and so not the church's spending. One
 * row a category in the church's order, then the claims with none.
 */
export function claimsByCategorySheet(claims: ExpenseClaim[], categories: ClaimCategory[]): ExportSheet {
  // Item by item (0403): a claim of several may be under several categories.
  const pairs = claims.flatMap((c) => claimItems(c).map((item) => ({ c, item })))
  type Pair = (typeof pairs)[number]
  const approved = (c: ExpenseClaim) => c.status === 'approved' || (c.status === 'question' && c.held_status === 'approved')
  const pounds = (list: Pair[]) => list.reduce((sum, p) => sum + p.item.amount_pence, 0) / 100
  const rowFor = (name: string, list: Pair[]) => [
    name,
    new Set(list.map((p) => p.c.id)).size,
    pounds(list.filter(({ c }) => !c.self_sponsored && (c.status === 'paid' || c.status === 'closed' || (c.church_card && approved(c))))),
    pounds(list.filter(({ c }) => !c.church_card && approved(c))),
    pounds(list.filter(({ c }) => c.status === 'raised' || c.status === 'checked' || (c.status === 'question' && c.held_status !== 'approved'))),
    pounds(list.filter(({ c }) => c.status === 'rejected')),
    pounds(list.filter(({ c }) => c.self_sponsored && (c.status === 'closed' || approved(c)))),
  ]
  const rows = categories
    .map((k) => rowFor(k.name, pairs.filter((p) => p.item.category_id === k.id)))
    .filter((r) => (r[1] as number) > 0)
  const none = pairs.filter((p) => !p.item.category_id)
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
      { label: 'Self sponsored (£)', width: 16 },
    ],
    rows,
  }
}

/**
 * Every item on every claim (0403), one row each: what it was, its
 * category and team, and for a journey the route, miles, vehicle,
 * passengers and how its amount was reached — so the accounts can code
 * spending by line, as a paper form's rows were.
 */
export function claimItemsSheet(claims: ExpenseClaim[]): ExportSheet {
  return {
    name: 'Items',
    columns: [
      { label: 'Claim', width: 7 },
      { label: 'Item', width: 6 },
      { label: 'Date', width: 11 },
      { label: 'Kind', width: 10 },
      { label: 'What for', width: 36 },
      { label: 'From', width: 18 },
      { label: 'To', width: 18 },
      { label: 'Miles', width: 8 },
      { label: 'Vehicle', width: 11 },
      { label: 'Passengers', width: 10 },
      { label: 'Rate', width: 34 },
      { label: 'Category', width: 20 },
      { label: 'Team', width: 14 },
      { label: 'Amount (£)', width: 11 },
      { label: 'Status', width: 14 },
      { label: 'Receipts', width: 9 },
      { label: 'No receipt because', width: 30 },
    ],
    rows: claims.flatMap((c) =>
      claimItems(c).map((item, i) => {
        const journey = item.kind === 'journey'
        const files = itemFiles(c, item).length
        return [
          c.number,
          i + 1,
          item.spent_on,
          journey ? 'Journey' : 'Spent',
          item.what_for,
          journey ? (item.from_place ?? '') : '',
          journey ? (item.to_place ?? '') : '',
          // The whole journey: there and back counts both ways.
          journey && item.miles !== null ? item.miles * (item.return_trip ? 2 : 1) : '',
          journey ? (VEHICLES.find((v) => v.value === item.vehicle)?.label ?? '') : '',
          journey ? item.passengers : '',
          item.rate_note ?? '',
          item.category?.name ?? '',
          item.team_name ?? c.team_name ?? '',
          item.amount_pence / 100,
          STATUS_LABEL[c.status],
          journey ? '' : files,
          journey || files || !(item.category?.receipt_expected ?? true) ? '' : (item.no_receipt_reason ?? ''),
        ]
      }),
    ),
  }
}
