/**
 * The fields a purchase request carries, and what they become.
 *
 * A request and an inventory item are the same thing at two points in
 * time: somebody asks for a radio mic, and later a radio mic is on the
 * shelf. The request used to carry six of the item's fields and the rest
 * arrived blank, so approving one meant a second person typing in the
 * brand, the model and the serial number — facts they were not in the room
 * for and had to go and find out.
 *
 * `kind` was worse than blank. It was inferred from the count: more than
 * one meant "consumable". That makes three identical cameras a consumable
 * and a single box of screws an asset. It is a question with two answers
 * and nobody was asked it.
 *
 * So the draft below mirrors the add-item form, and these functions are
 * the two crossings — a row into a form, and a form into a row. They live
 * here rather than inside the component because a field quietly missing
 * from one of them is exactly the bug this set out to fix, and a test can
 * hold every field at once.
 */

import { z } from 'zod'
import { supabase } from './supabaseClient'

export interface RequestDraft {
  itemName: string
  kind: 'asset' | 'consumable'
  quantity: string
  cost: string
  url: string
  reason: string
  brand: string
  model: string
  serial: string
  location: string
  /** The tag word: three letters of it become the middle of the asset tag. */
  category: string
  /** The shelf it will be filed on. '' is Uncategorised. */
  categoryId: string
  reorder: string
}

/** What the row looks like coming back from the database. */
export interface RequestRowFields {
  item_name: string
  kind?: string | null
  quantity: number
  estimated_cost?: number | string | null
  product_url?: string | null
  reason?: string | null
  brand?: string | null
  model?: string | null
  serial_number?: string | null
  location?: string | null
  category?: string | null
  category_id?: string | null
  reorder_level?: number | null
}

export function emptyDraft(): RequestDraft {
  return {
    itemName: '',
    // Most of what a church asks for is a thing rather than a supply, and
    // an asset is the answer that costs least to be wrong about: it keeps
    // its own tag and history either way.
    kind: 'asset',
    quantity: '1',
    cost: '',
    url: '',
    reason: '',
    brand: '',
    model: '',
    serial: '',
    location: '',
    category: '',
    categoryId: '',
    reorder: '',
  }
}

const text = (value: string | null | undefined) => value ?? ''

/** A saved request, opened for editing. */
export function draftFrom(row: RequestRowFields): RequestDraft {
  return {
    itemName: row.item_name,
    kind: row.kind === 'consumable' ? 'consumable' : 'asset',
    quantity: String(row.quantity ?? 1),
    cost: row.estimated_cost == null ? '' : String(row.estimated_cost),
    url: text(row.product_url),
    reason: text(row.reason),
    brand: text(row.brand),
    model: text(row.model),
    serial: text(row.serial_number),
    location: text(row.location),
    category: text(row.category),
    categoryId: text(row.category_id),
    reorder: row.reorder_level == null ? '' : String(row.reorder_level),
  }
}

const trimmed = (value: string) => value.trim() || null
const number = (value: string) => (value.trim() === '' ? null : Number(value))

/** The form, on its way to the database. */
export function draftToRow(draft: RequestDraft): RequestRowFields {
  return {
    item_name: draft.itemName.trim(),
    kind: draft.kind,
    quantity: Math.max(1, Number(draft.quantity) || 1),
    estimated_cost: number(draft.cost),
    product_url: trimmed(draft.url),
    reason: trimmed(draft.reason),
    brand: trimmed(draft.brand),
    model: trimmed(draft.model),
    serial_number: trimmed(draft.serial),
    location: trimmed(draft.location),
    category: trimmed(draft.category),
    category_id: draft.categoryId || null,
    // Only meaningful for something bought by the box.
    reorder_level: draft.kind === 'consumable' ? number(draft.reorder) : null,
  }
}

/**
 * The request, as the inventory item it becomes.
 *
 * Everything the request was asked for crosses over. What it cannot carry
 * is the asset tag, which is minted by the database at the moment the item
 * exists so two people buying at once cannot be handed the same number —
 * the caller passes it in.
 */
export function itemFromRequest(
  row: RequestRowFields & { department_id: string },
  assetTag: string | null,
) {
  return {
    department_id: row.department_id,
    name: row.item_name,
    // Asked at request time now, rather than guessed from the count.
    kind: row.kind === 'consumable' ? 'consumable' : 'asset',
    quantity: row.quantity,
    estimated_cost: row.estimated_cost == null ? null : Number(row.estimated_cost),
    product_url: row.product_url ?? null,
    notes: row.reason ?? null,
    brand: row.brand ?? null,
    model: row.model ?? null,
    serial_number: row.serial_number ?? null,
    location: row.location ?? null,
    category: row.category ?? null,
    category_id: row.category_id ?? null,
    reorder_level: row.kind === 'consumable' ? (row.reorder_level ?? null) : null,
    asset_tag: assetTag,
  }
}

/* ------------------------------------------------------------------ *
 * The wishlist, one team at a time
 * ------------------------------------------------------------------ */

/**
 * On a team's own page every row belongs to that team and a heading would
 * say nothing. On the Admin's page across every team it ran as one list,
 * so "what is Media waiting on" meant reading past Hospitality — and the
 * only thing marking whose row was whose was the team's name in small
 * type at the end of the line.
 */
export interface TeamRow {
  department_id: string
  quantity: number
  estimated_cost?: number | string | null
  department?: { name: string; color: string | null } | null
}

export interface TeamGroup<T> {
  id: string
  name: string
  color: string | null
  rows: T[]
  /** What the team is asking for, in money. */
  total: number
}

export function groupByTeam<T extends TeamRow>(rows: T[]): TeamGroup<T>[] {
  const groups = new Map<string, TeamGroup<T>>()
  for (const row of rows) {
    const group = groups.get(row.department_id) ?? {
      id: row.department_id,
      name: row.department?.name ?? 'Another team',
      color: row.department?.color ?? null,
      rows: [],
      total: 0,
    }
    group.rows.push(row)
    group.total += row.estimated_cost == null ? 0 : Number(row.estimated_cost) * row.quantity
    groups.set(row.department_id, group)
  }
  return [...groups.values()].sort((a, b) => a.name.localeCompare(b.name))
}

/*
 * A team's wishlist: the things asked for and not bought yet, with what
 * became of each ask. Read by the wishlist itself (components/
 * PurchaseRequests) and by the inventory export, so both read it the same
 * way.
 */

/** Where a purchase request is (0417). A wish has none, nor has a row from before there were steps. */
export const PURCHASE_STEPS = ['head', 'second', 'buying', 'bought', 'declined'] as const
export type PurchaseStep = (typeof PURCHASE_STEPS)[number]

/** `status` stays 'requested' until a request is bought, so what is said of one with a step is this. */
export const STEP_LABEL: Record<PurchaseStep, string> = {
  head: 'Price check',
  second: 'Waiting for approval',
  buying: 'Being bought',
  bought: 'Bought',
  declined: 'Sent back',
}

export const requestSchema = z.object({
  id: z.string(),
  department_id: z.string(),
  requested_by: z.string().nullable(),
  item_name: z.string(),
  /** Asked at request time now, rather than guessed from the count. */
  kind: z.enum(['asset', 'consumable']).nullable().optional(),
  quantity: z.number(),
  estimated_cost: z.union([z.number(), z.string()]).nullable(),
  product_url: z.string().nullable(),
  reason: z.string().nullable(),
  // The rest of what the shelf will need, asked for once, here.
  brand: z.string().nullable().optional(),
  model: z.string().nullable().optional(),
  serial_number: z.string().nullable().optional(),
  location: z.string().nullable().optional(),
  category: z.string().nullable().optional(),
  category_id: z.string().nullable().optional(),
  reorder_level: z.number().nullable().optional(),
  status: z.enum(['requested', 'approved', 'declined', 'purchased']),
  decision_note: z.string().nullable(),
  decided_at: z.string().nullable(),
  created_at: z.string(),
  inventory_item_id: z.string().nullable(),
  step: z.enum(PURCHASE_STEPS).nullable().optional(),
  number: z.number().nullable().optional(),
  specs: z.string().nullable().optional(),
  supplier: z.string().nullable().optional(),
  insurance: z.string().nullable().optional(),
  responsible_id: z.string().nullable().optional(),
  responsible_name: z.string().nullable().optional(),
  /** Links beside `product_url`, for whoever checks the price to look at (0451). */
  other_links: z.array(z.string()).optional(),
  /** Whoever asked is paying, and does not want it back (0434). */
  self_sponsored: z.boolean().optional(),
  requester: z.object({ first_name: z.string(), last_name: z.string() }).nullable(),
  decider: z.object({ first_name: z.string(), last_name: z.string() }).nullable(),
  department: z.object({ name: z.string(), color: z.string().nullable() }).nullable(),
})
export type PurchaseRequest = z.infer<typeof requestSchema>

export const REQUEST_COLUMNS =
  'id, department_id, requested_by, item_name, kind, quantity, estimated_cost, product_url, reason, brand, model, serial_number, location, category, category_id, reorder_level, status, decision_note, decided_at, created_at, inventory_item_id, step, number, specs, supplier, insurance, responsible_id, responsible_name, self_sponsored, other_links, requester:profiles!purchase_requests_requested_by_fkey(first_name, last_name), decider:profiles!purchase_requests_decided_by_fkey(first_name, last_name), department:departments(name, color)'

export async function fetchRequests(departmentId: string | null): Promise<PurchaseRequest[]> {
  let query = supabase
    .from('purchase_requests')
    .select(REQUEST_COLUMNS)
    .order('created_at', { ascending: false })
  if (departmentId) query = query.eq('department_id', departmentId)
  const { data, error } = await query
  if (error) throw error
  return z.array(requestSchema).parse(data)
}
