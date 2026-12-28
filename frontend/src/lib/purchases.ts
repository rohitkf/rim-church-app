import { z } from 'zod'
import { supabase } from './supabaseClient'
import { CLAIM_STATUSES, eitherOf, formatPounds, leftOutLine, leftOutSchema, uploadPaper, type ClaimStart } from './expenses'
import type { usePermissions } from './usePermissions'
import { REQUEST_COLUMNS, STEP_LABEL, itemFromRequest, requestSchema, type PurchaseRequest, type PurchaseStep } from './purchaseRequest'
import type { ExportSheet } from './volunteerExport'

/**
 * Purchase requests (0417): a wish on a team's list, sent to be bought. The team's Head checks its price, a
 * Secondary Approver (`buy.approve`) approves it, and the Purchasing Team (`buy.purchase`) buys it. The database
 * decides who may do what and tells people; this decides which buttons to draw.
 */

/** Under the wishlist's own key, so whatever refreshes one refreshes the other. */
export const PURCHASES_KEY = ['purchase-requests', 'flow'] as const
export const PURCHASE_BUCKET = 'purchase-files'

const FILE_KINDS = ['detail', 'price_check', 'receipt'] as const
export type PurchaseFileKind = (typeof FILE_KINDS)[number]

const money = z
  .union([z.number(), z.string()])
  .nullable()
  .transform((v) => (v === null ? null : Number(v)))

const purchaseSchema = requestSchema.extend({
  submitted_by: z.string().nullable(),
  submitted_at: z.string().nullable(),
  head_at: z.string().nullable(),
  head_total: money,
  head_url: z.string().nullable(),
  head_note: z.string().nullable(),
  second_at: z.string().nullable(),
  second_note: z.string().nullable(),
  bought_by: z.string().nullish(),
  bought_at: z.string().nullable(),
  paid_total: money,
  bought_note: z.string().nullable(),
  updated_at: z.string(),
  /** A question waiting for whoever asked for it (0420); its words are in the history. */
  question_at: z.string().nullable(),
  /** Who it was put to by name (0426); nobody named is whoever asked for it or is responsible for it. */
  question_to: z.array(z.string()).nullish(),
  files: z.array(z.object({ id: z.string(), kind: z.enum(FILE_KINDS), path: z.string(), file_name: z.string(), mime: z.string(), created_at: z.string() })),
  events: z.array(z.object({ id: z.string(), kind: z.string(), by_name: z.string().nullable(), note: z.string().nullable(), at: z.string(), to_names: z.array(z.string()).nullish() })),
})

/** Who each stage goes to, by name, and whether it waits on whoever is asking. */
const stageSchema = z.object({
  request_id: z.string(),
  head_people: z.array(z.string()),
  second_people: z.array(z.string()),
  buy_people: z.array(z.string()),
  mine: z.boolean(),
  left_out: leftOutSchema.nullish(),
  /** The expense claim that asks for it back (0427), and whether whoever is asking may open it. */
  claim: z.object({ id: z.string(), number: z.number(), by: z.string().nullable(), status: z.enum(CLAIM_STATUSES), opens: z.boolean() }).nullish(),
})
export type PurchaseStage = z.infer<typeof stageSchema>
export type Purchase = z.infer<typeof purchaseSchema> & { stage?: PurchaseStage }

const PURCHASE_COLUMNS = `${REQUEST_COLUMNS}, updated_at, question_at, question_to, submitted_by, submitted_at, head_at, head_total, head_url, head_note, second_at, second_note, bought_by, bought_at, paid_total, bought_note, files:purchase_request_files(id, kind, path, file_name, mime, created_at), events:purchase_request_events(id, kind, by_name, note, at, to_names)`

/** Every purchase request this person may read, newest first; a wish not sent yet is the wishlist's. */
export async function fetchPurchases(): Promise<Purchase[]> {
  const [rows, stages] = await Promise.all([
    supabase.from('purchase_requests').select(PURCHASE_COLUMNS).not('step', 'is', null).order('submitted_at', { ascending: false }),
    supabase.rpc('purchase_stages'),
  ])
  const error = rows.error ?? stages.error
  if (error) throw error
  const stageOf = new Map(z.array(stageSchema).parse(stages.data ?? []).map((s) => [s.request_id, s]))
  return z.array(purchaseSchema).parse(rows.data ?? []).map((r) => ({
    ...r,
    stage: stageOf.get(r.id),
    files: [...r.files].sort((a, b) => a.created_at.localeCompare(b.created_at)),
    events: [...r.events].sort((a, b) => a.at.localeCompare(b.at)),
  }))
}

// -- where it is, and who does what ---------------------------------------------------------

/** The line every request goes along. */
export const PURCHASE_STAGES: { key: string; label: string }[] = [
  { key: 'sent', label: 'Sent' },
  { key: 'head', label: 'Team check' },
  { key: 'second', label: 'Approve' },
  { key: 'buying', label: 'Buying' },
  { key: 'bought', label: 'Bought' },
]

/** Where a request has got to as a line of steps, who it goes to next, and the same in a few words for one shown shut. */
export function purchaseProgress(
  request: Pick<Purchase, 'step' | 'head_at' | 'second_at' | 'question_at' | 'events' | 'responsible_name'>,
  stage: PurchaseStage | undefined,
): { steps: { key: string; label: string; state: 'done' | 'current' | 'todo' }[]; caption: string; status: string } {
  if (request.step === 'declined') {
    const past = PURCHASE_STAGES.slice(0, request.second_at ? 3 : request.head_at ? 2 : 1)
    return {
      steps: [...past.map((s) => ({ ...s, state: 'done' as const })), { key: 'declined', label: STEP_LABEL.declined, state: 'current' }],
      caption: 'This request was sent back. It can be changed and sent again.',
      status: STEP_LABEL.declined,
    }
  }
  const now = request.step === 'bought' ? PURCHASE_STAGES.length : PURCHASE_STAGES.findIndex((s) => s.key === request.step)
  const goes = (people: string[] | undefined, what: string, nobody = 'waits') => `This request ${people?.length ? `goes to ${eitherOf(people)}` : nobody} ${what}.`
  // Whoever sent it, and whoever is responsible: the people a question goes to.
  const answerers = request.events.findLast((e) => e.kind === 'asked')?.to_names ?? [...new Set([request.events.findLast((e) => e.kind === 'sent')?.by_name, request.responsible_name].filter((n): n is string => !!n))]
  const caption = request.question_at ? `There is a question about this request. It waits for an answer${answerers.length ? ` from ${eitherOf(answerers)}` : ''}.` : {
    head: goes(stage?.head_people, 'to check the price') + leftOutLine(stage?.left_out, 'checks it'),
    // With nobody else to approve it, the database asks the Owner.
    second: goes(stage?.second_people, 'to be approved', stage ? 'goes to the Owner' : 'waits') + leftOutLine(stage?.left_out, 'approves it'),
    buying: goes(stage?.buy_people, 'to be bought'),
    bought: 'Bought. Nothing more to do.',
  }[request.step ?? 'head']
  const status = request.question_at
    ? 'Waiting for an answer'
    : { head: 'Waiting for the team’s price check', second: 'Waiting for secondary approval', buying: 'Approved, waiting to be bought', bought: STEP_LABEL.bought }[request.step ?? 'head']
  return { status, steps: PURCHASE_STAGES.map((s, i) => ({ ...s, state: i < now ? 'done' : i === now ? 'current' : 'todo' })), caption }
}

export interface PurchaseViewer {
  me: string | null
  isOwner: boolean
  can: ReturnType<typeof usePermissions>['can']
  /** The teams they are Head or Assisting Head of. */
  leads: string[]
  /** Of those, the ones they are the Head of: a Head checks the price on their own request (0424), an Assisting Head does not. */
  headOf: string[]
  /** View as: the database answers for the real person, so whose turn it is comes from the previewed standing. */
  previewing: boolean
  /** Overwatch reads every team's (0425). */
  overwatch?: boolean
}

const asked = (r: Purchase, v: PurchaseViewer) => !!v.me && (r.requested_by === v.me || r.submitted_by === v.me)
/** Whoever a question about it goes to, as purchase_answer() has them. */
const theirs = (r: Purchase, v: PurchaseViewer) => asked(r, v) || (!!v.me && r.responsible_id === v.me)
/** Whether the open question is theirs to answer; to anybody else it is somebody's they may still write about. */
export const mayAnswer = (r: Purchase, v: PurchaseViewer) => !!r.question_at && (r.question_to ? !!v.me && r.question_to.includes(v.me) : theirs(r, v))
const at = (r: Purchase, ...steps: PurchaseStep[]) => !!r.step && steps.includes(r.step)

function isMine(r: Purchase, v: PurchaseViewer): boolean {
  if (!v.previewing) return !!r.stage?.mine
  if (r.step === 'buying') return v.can('buy.purchase')
  if (r.step === 'head') {
    if (!v.leads.includes(r.department_id) || !v.can('inv.purchase_decide', { departmentId: r.department_id })) return false
    // One a Head sent goes to that Head alone.
    const people = r.stage?.head_people ?? []
    return asked(r, v) ? v.headOf.includes(r.department_id) : !(people.length === 1 && people[0] === purchaseBy(r, 'sent'))
  }
  return r.step === 'second' && !asked(r, v) && v.can('buy.approve')
}

/** What a preview may see, as purchase_readable() has it; without one the database has narrowed it already. */
export function mayReadPurchase(r: Purchase, v: PurchaseViewer): boolean {
  const where = { departmentId: r.department_id }
  return (
    !v.previewing ||
    !!v.overwatch ||
    asked(r, v) ||
    r.responsible_id === v.me ||
    v.can('inv.purchase_ask', where) ||
    v.can('inv.purchase_decide', where) ||
    v.can('buy.approve') ||
    (at(r, 'buying', 'bought') && v.can('buy.purchase')) ||
    (at(r, 'bought') && v.can('buy.office'))
  )
}

export type PurchaseButton = 'check' | 'approve' | 'buy' | 'answer' | 'ask' | 'decline' | 'edit' | 'inventory' | 'claim' | 'receipt' | 'delete'
const MOVES: Partial<Record<PurchaseStep, PurchaseButton>> = { head: 'check', second: 'approve', buying: 'buy' }

/** The buttons a request gets for this person, the one that moves it on first. */
export function purchaseButtons(r: Purchase, v: PurchaseViewer): PurchaseButton[] {
  const where = { departmentId: r.department_id }
  const out: PurchaseButton[] = []
  const move = isMine(r, v) && r.step ? MOVES[r.step] : undefined
  if (move) out.push(move)
  const moving = at(r, 'head', 'second', 'buying')
  // Their own to check, as its team's Head: nobody else has it, to ask, to write to or to send it back.
  const alone = move === 'check' && asked(r, v) && v.headOf.includes(r.department_id)
  if (moving && (mayAnswer(r, v) || (theirs(r, v) && !alone))) out.push('answer')
  const withThem = (!!move && !alone) || (at(r, 'buying') && v.can('buy.approve'))
  if (withThem || (moving && v.isOwner && !theirs(r, v))) out.push('ask')
  if (withThem) out.push('decline')
  const open = at(r, 'head', 'declined')
  // One sent back is changed by sending it again, which is for whoever may ask.
  if (open && (asked(r, v) || v.can('inv.purchase_decide', where)) && (at(r, 'head') || v.can('inv.purchase_ask', where))) out.push('edit')
  if (at(r, 'bought') && !r.inventory_item_id && v.can('inv.items', where) && v.can('inv.purchase_decide', where)) out.push('inventory')
  // Bought with their own money (0427): once, by whoever had a part in it, as purchase_claimable() has it.
  if (at(r, 'bought') && !r.self_sponsored && !r.stage?.claim && (theirs(r, v) || (!!v.me && r.bought_by === v.me) || v.isOwner) && v.can('claims.raise')) out.push('claim')
  // One more receipt, for the one that was wrong or could not be read.
  if (at(r, 'bought') && v.can('buy.purchase')) out.push('receipt')
  if (v.isOwner || (open && asked(r, v) && !r.events.some((e) => e.kind === 'approved'))) out.push('delete')
  return out
}

/** Theirs to answer or to move on, or their own sent back to put right. A question asked is waiting on whoever answers it. */
export function purchaseNeedsMe(r: Purchase, v: PurchaseViewer): boolean {
  if (r.question_at) return mayAnswer(r, v)
  return isMine(r, v) || (at(r, 'declined') && asked(r, v))
}

/** Files that count now: proof of a price is for this sending, not one before it. */
export function hasPurchaseFile(r: Purchase, kind: 'price_check' | 'receipt'): boolean {
  return r.files.some((f) => f.kind === kind && (kind === 'receipt' || new Date(f.created_at) >= new Date(r.submitted_at ?? 0)))
}

/** The files to show: proof of the price from before it was sent again gives way to the new one, or the same picture is there twice. */
export function purchaseFilesOf(r: Purchase, kind: PurchaseFileKind): Purchase['files'] {
  const files = r.files.filter((f) => f.kind === kind)
  if (kind !== 'price_check' || !hasPurchaseFile(r, kind)) return files
  return files.filter((f) => new Date(f.created_at) >= new Date(r.submitted_at ?? 0))
}

/** Whoever did the last of this, by name as it was then. */
export const purchaseBy = (r: Purchase, kind: 'sent' | 'head_approved' | 'approved' | 'bought') => r.events.findLast((e) => e.kind === kind)?.by_name ?? null

/** The most a purchase request may come to, as 0417 has it. */
export const MOST_POUNDS = 1_000_000

export const pounds = (amount: number) => formatPounds(Math.round(amount * 100))
export const purchaseTotal = (r: Pick<PurchaseRequest, 'estimated_cost' | 'quantity'>) => Number(r.estimated_cost ?? 0) * r.quantity

// -- doing it -------------------------------------------------------------------------------

/** What a purchase request has to say, as purchase_send() reads it. */
export interface PurchaseDetails {
  item_name: string
  quantity: number
  estimated_cost: number
  product_url: string | null
  supplier: string | null
  specs: string
  reason: string
  location: string
  insurance: string
  responsible_id: string
  self_sponsored: boolean
  other_links: string[]
}

/** The row a purchase request starts as: a wish that says everything already. */
export async function addWish(departmentId: string, me: string, kind: 'asset' | 'consumable', details: PurchaseDetails): Promise<string> {
  const { data, error } = await supabase.from('purchase_requests').insert({ department_id: departmentId, requested_by: me, kind, ...details }).select('id').single()
  if (error) throw error
  return z.object({ id: z.string() }).parse(data).id
}

/** One agreed before there were steps goes back to being a wish, so it can be sent; whoever decides for the team may. */
export async function reopenWish(id: string): Promise<void> {
  const { error } = await supabase.from('purchase_requests').update({ status: 'requested' }).eq('id', id).select('id').single()
  if (error) throw error
}

export async function sendPurchase(id: string, details: PurchaseDetails): Promise<void> {
  const { error } = await supabase.rpc('purchase_send', { p_request: id, p_details: details })
  if (error) throw error
}

/** Correct one still with the Head. A row the rules will not let them change answers nothing, and that is said. */
export async function savePurchase(id: string, details: PurchaseDetails): Promise<void> {
  const { error } = await supabase.from('purchase_requests').update(details).eq('id', id).select('id').single()
  if (error) throw error
}

export async function attachPurchaseFile(id: string, file: File, kind: PurchaseFileKind): Promise<void> {
  const path = await uploadPaper(PURCHASE_BUCKET, id, file)
  const { error } = await supabase.rpc('purchase_add_file', { p_request: id, p_path: path, p_name: file.name, p_kind: kind })
  if (error) throw error
}

/** A link to look at a file, good for five minutes. */
export async function purchaseFileUrl(path: string): Promise<string> {
  const { data, error } = await supabase.storage.from(PURCHASE_BUCKET).createSignedUrl(path, 300)
  if (error) throw error
  return data.signedUrl
}

/** `r` as it was read: one corrected since is refused, so what is approved is what was checked. */
export async function checkPurchase(r: Pick<Purchase, 'id' | 'updated_at'>, total: number, url: string | null, note: string): Promise<void> {
  const { error } = await supabase.rpc('purchase_head_approve', { p_request: r.id, p_total: total, p_url: url, p_note: note, p_seen: r.updated_at })
  if (error) throw error
}

export async function approvePurchase(id: string): Promise<void> {
  const { error } = await supabase.rpc('purchase_approve', { p_request: id })
  if (error) throw error
}

export type SendBackTo = 'asked' | 'head' | 'second'

/** Where it may be sent back to: whoever asked, or a step it has been through already. */
export function sendBackChoices(r: Purchase): { to: SendBackTo; label: string; hint: string }[] {
  const by = (people: string[] | undefined) => (people?.length ? `${eitherOf(people)}. ` : '')
  return [
    { to: 'asked' as const, label: 'Whoever asked for it', hint: `${by([purchaseBy(r, 'sent')].filter((n) => n !== null))}They can change it and send it again, from the start.` },
    ...(at(r, 'second', 'buying') ? [{ to: 'head' as const, label: 'The Team Head', hint: `${by(r.stage?.head_people)}To check the price again. The rest of the request stays as it is.` }] : []),
    ...(at(r, 'buying') ? [{ to: 'second' as const, label: 'The Secondary Approvers', hint: `${by(r.stage?.second_people)}To look at it again before it is bought.` }] : []),
  ]
}

export async function declinePurchase(id: string, note: string, to: SendBackTo): Promise<void> {
  const { error } = await supabase.rpc('purchase_decline', { p_request: id, p_note: note, p_to: to })
  if (error) throw error
}

const personSchema = z.object({ id: z.string(), name: z.string(), part: z.string(), asked: z.boolean(), has_it: z.boolean() })
/** Somebody who may be written to about a request, and what their part in it is (0426). */
export type PurchasePerson = z.infer<typeof personSchema>

export async function fetchPurchasePeople(id: string): Promise<PurchasePerson[]> {
  const { data, error } = await supabase.rpc('purchase_people', { p_request: id })
  if (error) throw error
  return z.array(personSchema).parse(data ?? [])
}

/** A question for whoever is chosen (0420, 0426). */
export async function askAboutPurchase(id: string, note: string, to: string[]): Promise<void> {
  const { error } = await supabase.rpc('purchase_ask', { p_request: id, p_note: note, p_to: to })
  if (error) throw error
}

/** The answer to it, which goes to whoever asked; or a message, to whoever is chosen. */
export async function answerPurchase(id: string, note: string, to: string[] | null): Promise<void> {
  const { error } = await supabase.rpc('purchase_answer', { p_request: id, p_note: note, p_to: to })
  if (error) throw error
}

export async function markPurchaseBought(id: string, paid: number, note: string | null): Promise<void> {
  const { error } = await supabase.rpc('purchase_bought', { p_request: id, p_paid: paid, p_note: note })
  if (error) throw error
}

/**
 * A bought request as the start of an expense claim (0427): its team, what was paid and when, and its receipts, copied
 * to go on the claim. One that would not copy is counted, so the form can say so. Null when it is not theirs to read.
 */
export async function fetchClaimStart(id: string): Promise<ClaimStart | null> {
  const r = (await fetchPurchases()).find((p) => p.id === id)
  if (!r || r.step !== 'bought' || !r.number) return null
  const files: File[] = []
  let missed = 0
  for (const f of purchaseFilesOf(r, 'receipt')) {
    const { data } = await supabase.storage.from(PURCHASE_BUCKET).download(f.path)
    if (data) files.push(new File([data], f.file_name, { type: f.mime }))
    else missed += 1
  }
  return {
    purchaseId: r.id,
    number: r.number,
    claimed: r.stage?.claim?.number ?? null,
    team: { id: r.department_id, name: r.department?.name ?? 'Its team' },
    pounds: r.paid_total ?? 0,
    spentOn: new Date(r.bought_at ?? Date.now()).toLocaleDateString('en-CA'),
    whatFor: `${r.item_name}${r.quantity > 1 ? ` × ${r.quantity}` : ''} (purchase request ${r.number})`,
    files,
    missed,
  }
}

/** A wish or a purchase request, for good. Its files first: once the row is gone nobody may take them out of the bucket. */
export async function deletePurchase(id: string): Promise<void> {
  const files = await supabase.from('purchase_request_files').select('path').eq('request_id', id)
  if (files.error) throw files.error
  const paths = z.array(z.object({ path: z.string() })).parse(files.data ?? []).map((f) => f.path)
  if (paths.length) {
    const { error } = await supabase.storage.from(PURCHASE_BUCKET).remove(paths)
    if (error) throw error
  }
  const { error } = await supabase.from('purchase_requests').delete().eq('id', id).select('id').single()
  if (error) throw error
}

/**
 * What was bought, on the team's inventory. The item takes the request's own id, so pressing again after half of it
 * failed, on this phone or another, cannot put it there twice.
 */
export async function putInInventory(r: Purchase): Promise<void> {
  const { data: tag, error: tagError } = await supabase.rpc('next_asset_tag', { dept_id: r.department_id, category: r.category?.trim() || r.item_name.trim() })
  if (tagError) throw tagError
  const each = r.paid_total === null ? r.estimated_cost : Math.round((r.paid_total / r.quantity) * 100) / 100
  const item = itemFromRequest({ ...r, estimated_cost: each, product_url: r.head_url ?? r.product_url }, tag)
  const { error } = await supabase.from('inventory_items').insert({ id: r.id, ...item })
  if (error && !(error.code === '23505' && error.message.includes('inventory_items_pkey'))) throw error
  const { error: linkError } = await supabase.from('purchase_requests').update({ inventory_item_id: r.id }).eq('id', r.id).select('id').single()
  if (linkError) throw linkError
}

// -- the spreadsheet ------------------------------------------------------------------------

const day = (iso: string | null) => iso?.slice(0, 10) ?? ''

/** One row a request, the money as numbers. */
export function purchasesSheet(requests: Purchase[]): ExportSheet {
  return {
    name: 'Purchase requests',
    columns: [
      { label: 'Request', width: 8 },
      { label: 'Sent', width: 11 },
      { label: 'Team', width: 16 },
      { label: 'Asked for by', width: 20 },
      { label: 'What', width: 28 },
      { label: 'How many', width: 9 },
      { label: 'Specification', width: 40 },
      { label: 'Why', width: 30 },
      { label: 'Responsible', width: 20 },
      { label: 'Kept at', width: 18 },
      { label: 'Insurance or protection', width: 24 },
      { label: 'Link', width: 30 },
      { label: 'Other links', width: 40 },
      { label: 'Expected (£)', width: 12 },
      { label: 'Who is paying', width: 16 },
      { label: 'Stage', width: 18 },
      { label: 'Price checked by', width: 20 },
      { label: 'Price checked (£)', width: 14 },
      { label: 'Best place to buy', width: 30 },
      { label: 'Why there', width: 30 },
      { label: 'Approved by', width: 20 },
      { label: 'Approved', width: 11 },
      { label: 'Bought by', width: 20 },
      { label: 'Bought', width: 11 },
      { label: 'Paid (£)', width: 11 },
      { label: 'Receipts', width: 9 },
      { label: 'Sent back because', width: 30 },
    ],
    rows: requests.map((r) => [
      r.number ?? '',
      day(r.submitted_at),
      r.department?.name ?? '',
      purchaseBy(r, 'sent') ?? '',
      r.item_name,
      r.quantity,
      r.specs ?? '',
      r.reason ?? '',
      r.responsible_name ?? '',
      r.location ?? '',
      r.insurance ?? '',
      r.product_url ?? '',
      (r.other_links ?? []).join('\n'),
      purchaseTotal(r),
      r.self_sponsored ? 'Self sponsored' : 'The church',
      r.step ? STEP_LABEL[r.step] : '',
      r.head_at ? (purchaseBy(r, 'head_approved') ?? '') : '',
      r.head_total ?? '',
      r.head_url ?? (r.head_at ? (r.supplier ?? '') : ''),
      r.head_note ?? '',
      r.second_at ? (purchaseBy(r, 'approved') ?? '') : '',
      day(r.second_at),
      r.bought_at ? (purchaseBy(r, 'bought') ?? '') : '',
      day(r.bought_at),
      r.paid_total ?? '',
      r.files.filter((f) => f.kind === 'receipt').length,
      r.step === 'declined' ? (r.decision_note ?? '') : '',
    ]),
  }
}
