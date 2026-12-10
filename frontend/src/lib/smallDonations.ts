import { z } from 'zod'
import { supabase } from './supabaseClient'
import { GIVING_RECORDS_KEY, type TaxYear } from './givingRecords'

/**
 * The Gift Aid Small Donations Scheme (0391): 25% on cash, and on contactless
 * card gifts, of £30 or less, with no declaration. The plate on a Sunday.
 *
 * A collection is a total and not anybody's gift, so it is kept beside the
 * gifts and not among them. HMRC asks for what is kept here: how much, each
 * note and coin, the day it was collected and the day it was paid in, that
 * no single gift was over £30, and where and at what it was collected.
 *
 * A claim is for one tax year. The database works out what may be claimed
 * on after the two limits (`small_donations_year()`): the lower of £8,000 a
 * year and ten times the Gift Aid donations claimed on for that year. This
 * file reads that answer and says it; it does not work it out again.
 */
export const SMALL_DONATIONS_KEY = [...GIVING_RECORDS_KEY, 'small-donations'] as const

/** No single small donation is more than this. */
export const SMALL_DONATION_MOST = 3000

export const COLLECTION_KINDS = ['cash', 'contactless'] as const
export type CollectionKind = (typeof COLLECTION_KINDS)[number]
export const KIND_LABEL: Record<CollectionKind, string> = { cash: 'Cash', contactless: 'Contactless' }

const collectionSchema = z.object({
  id: z.string(),
  number: z.number(),
  collected_on: z.string(),
  kind: z.enum(COLLECTION_KINDS),
  amount_pence: z.number(),
  banked_on: z.string().nullable(),
  place: z.string(),
  event: z.string().nullable(),
  attendance: z.number().nullable(),
  counted_by: z.string().nullable(),
  /** How many of each note and coin, keyed by its value in pence. */
  denominations: z.record(z.string(), z.number()).nullable(),
  note: z.string().nullable(),
  claim_id: z.string().nullable(),
  created_at: z.string(),
})
export type Collection = z.infer<typeof collectionSchema>

const smallClaimSchema = z.object({
  id: z.string(),
  number: z.number(),
  tax_year: z.number(),
  collections: z.number(),
  collected_pence: z.number(),
  total_pence: z.number(),
  top_up_pence: z.number(),
  limited_by: z.enum(['none', 'yearly', 'matching']),
  made_by_name: z.string().nullable(),
  made_at: z.string(),
  sent_on: z.string().nullable(),
  hmrc_reference: z.string().nullable(),
})
export type SmallClaim = z.infer<typeof smallClaimSchema>

/** What of a tax year's small donations may be claimed on now, as the database works it out. */
const yearSchema = z.object({
  tax_year: z.number(),
  /** Every collection of the year. */
  collected: z.number(),
  /** Cash not yet paid into the bank. */
  waiting: z.number(),
  /** Unclaimed and claimable, before the limits. */
  ready: z.number(),
  ready_collections: z.number(),
  /** What claims already made took. */
  claimed: z.number(),
  /** The Gift Aid donations of the year that are in a Gift Aid claim. */
  gift_aided: z.number(),
  yearly_limit: z.number(),
  /** The lower of ready, what is left of the yearly limit, and what is left of ten times gift_aided. */
  claimable: z.number(),
  limited_by: z.enum(['none', 'yearly', 'matching']),
  claim_by: z.string(),
})
export type SmallYear = z.infer<typeof yearSchema>

export interface SmallDonations {
  collections: Collection[]
  claims: SmallClaim[]
  year: SmallYear
}

export async function fetchSmallDonations(year: TaxYear): Promise<SmallDonations> {
  const [collections, claims, sums] = await Promise.all([
    supabase
      .from('giving_collections')
      .select('id, number, collected_on, kind, amount_pence, banked_on, place, event, attendance, counted_by, denominations, note, claim_id, created_at')
      .gte('collected_on', year.from)
      .lte('collected_on', year.to)
      .order('collected_on', { ascending: false })
      .order('created_at', { ascending: false }),
    supabase
      .from('giving_small_claims')
      .select('id, number, tax_year, collections, collected_pence, total_pence, top_up_pence, limited_by, made_by_name, made_at, sent_on, hmrc_reference')
      .eq('tax_year', year.start)
      .order('number', { ascending: false }),
    supabase.rpc('small_donations_year', { p_tax_year: year.start }),
  ])
  for (const r of [collections, claims, sums]) if (r.error) throw r.error
  return {
    collections: z.array(collectionSchema).parse(collections.data ?? []),
    claims: z.array(smallClaimSchema).parse(claims.data ?? []),
    year: yearSchema.parse(sums.data),
  }
}

// ---- writing ---------------------------------------------------------------------------

async function call<T = unknown>(fn: string, args: Record<string, unknown>): Promise<T> {
  const { data, error } = await supabase.rpc(fn, args)
  if (error) throw error
  return data as T
}

export interface CollectionDraft {
  id: string | null
  on: string
  kind: CollectionKind
  pence: number
  bankedOn: string
  place: string
  event: string
  attendance: number | null
  countedBy: string
  /** Notes and coins counted, keyed by value in pence; empty where nobody counted them out. */
  counts: Record<string, number>
  /** "Every gift in it was £30 or less, and none came with a Gift Aid declaration." */
  smallOnly: boolean
  note: string
}

export const saveCollection = (c: CollectionDraft) =>
  call<string>('collection_save', {
    p_id: c.id,
    p_collected_on: c.on,
    p_kind: c.kind,
    p_amount_pence: c.pence,
    p_banked_on: c.kind === 'cash' && c.bankedOn ? c.bankedOn : null,
    p_place: c.place,
    p_event: c.event,
    p_attendance: c.attendance,
    p_counted_by: c.countedBy,
    p_denominations: c.kind === 'cash' && Object.keys(c.counts).length > 0 ? c.counts : null,
    p_small_only: c.smallOnly,
    p_note: c.note,
  })
export const removeCollection = (id: string) => call('collection_remove', { p_id: id })
export const makeSmallClaim = (taxYear: number) => call<string>('small_claim_make', { p_tax_year: taxYear })
export const undoSmallClaim = (id: string) => call('small_claim_undo', { p_claim: id })
export const markSmallClaimSent = (id: string, on: string, reference: string) => call('small_claim_sent', { p_claim: id, p_on: on, p_reference: reference })

// ---- the count -------------------------------------------------------------------------

/**
 * The notes and coins a small donation can be made in. No £50 note: a
 * single one of those is a gift over £30. The database holds the same list.
 */
export const DENOMINATIONS: { pence: number; label: string }[] = [
  { pence: 2000, label: '£20 notes' },
  { pence: 1000, label: '£10 notes' },
  { pence: 500, label: '£5 notes' },
  { pence: 200, label: '£2 coins' },
  { pence: 100, label: '£1 coins' },
  { pence: 50, label: '50p' },
  { pence: 20, label: '20p' },
  { pence: 10, label: '10p' },
  { pence: 5, label: '5p' },
  { pence: 2, label: '2p' },
  { pence: 1, label: '1p' },
]

/** What was typed in the count boxes, as whole numbers of each; a box left empty or holding nonsense is none. */
export function readCounts(typed: Record<string, string>): Record<string, number> {
  const out: Record<string, number> = {}
  for (const d of DENOMINATIONS) {
    const raw = (typed[String(d.pence)] ?? '').trim()
    if (/^\d{1,6}$/.test(raw) && Number(raw) > 0) out[String(d.pence)] = Number(raw)
  }
  return out
}

/** What a count comes to, in pence. */
export function countTotal(counts: Record<string, number>): number {
  return Object.entries(counts).reduce((n, [pence, many]) => n + Number(pence) * many, 0)
}

// ---- saying it -------------------------------------------------------------------------

export type CollectionStanding = 'claimed' | 'ready' | 'to_bank'

/** Where a collection stands: in a claim, ready for one, or cash still to be paid in. */
export function collectionStanding(c: Pick<Collection, 'claim_id' | 'kind' | 'banked_on'>): CollectionStanding {
  if (c.claim_id) return 'claimed'
  return c.kind === 'cash' && !c.banked_on ? 'to_bank' : 'ready'
}

export const COLLECTION_STANDING_LABEL: Record<CollectionStanding, string> = {
  claimed: 'In a claim',
  ready: 'Ready to claim',
  to_bank: 'To be paid in',
}

/** The top-up on a sum: 25p in the pound, rounded down to the penny as the database does. */
export const topUpOn = (pence: number): number => Math.floor(pence / 4)

/** Whole days from one day to another; negative once it has passed. */
export function daysUntil(from: string, to: string): number {
  const at = (iso: string) => Date.UTC(Number(iso.slice(0, 4)), Number(iso.slice(5, 7)) - 1, Number(iso.slice(8, 10)))
  return Math.round((at(to) - at(from)) / 86400e3)
}
