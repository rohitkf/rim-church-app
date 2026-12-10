import { z } from 'zod'
import { supabase } from './supabaseClient'
import { GIFT_METHODS, GIVING_RECORDS_KEY, type Gift, type GiftMethod } from './givingRecords'

/**
 * What a giver says they gave (0395). The Owner, 10 December 2026, having
 * given through the PayPal link and found nothing recorded: "What if
 * someone clicks PayPal and when they come back they're asked if they paid
 * and how much etc ?"
 *
 * A giving link opens the provider's page and nothing comes back, so the
 * app asks. What is said is a report, kept beside the gifts and never
 * among them: it is in no total and no Gift Aid claim until whoever keeps
 * the records has seen the money and confirms it, which is when there is a
 * gift. Where the bank statement had already brought the same money in,
 * the report is tied to that gift and no second one is made.
 */
export const GIFT_REPORTS_KEY = [...GIVING_RECORDS_KEY, 'reports'] as const

export const REPORT_STATES = ['waiting', 'confirmed', 'declined', 'withdrawn'] as const
export type ReportState = (typeof REPORT_STATES)[number]

const reportSchema = z.object({
  id: z.string(),
  giver_id: z.string(),
  amount_pence: z.number(),
  given_on: z.string(),
  method: z.enum(GIFT_METHODS),
  fund: z.string(),
  via: z.string().nullable(),
  note: z.string().nullable(),
  status: z.enum(REPORT_STATES),
  gift_id: z.string().nullable(),
  decided_by_name: z.string().nullable(),
  decided_at: z.string().nullable(),
  reason: z.string().nullable(),
  created_at: z.string(),
})
export type GiftReport = z.infer<typeof reportSchema>
const COLUMNS = 'id, giver_id, amount_pence, given_on, method, fund, via, note, status, gift_id, decided_by_name, decided_at, reason, created_at'
const GIFT_COLUMNS = 'id, giver_id, amount_pence, given_on, method, fund, aidable, note, bank_text, claim_id, created_at'

/** One giver's own reports, the newest first. */
export async function fetchMyGiftReports(giverId: string): Promise<GiftReport[]> {
  const { data, error } = await supabase.from('gift_reports').select(COLUMNS).eq('giver_id', giverId).order('created_at', { ascending: false }).limit(50)
  if (error) throw error
  return z.array(reportSchema).parse(data ?? [])
}

export interface WaitingReports {
  reports: GiftReport[]
  /** Gifts already on the records for the same givers around the same days: what a report may already be. */
  near: Pick<Gift, 'id' | 'giver_id' | 'amount_pence' | 'given_on' | 'method' | 'fund'>[]
  /** Gifts some report is already tied to: not offered again. */
  tied: string[]
}

const shiftDay = (iso: string, days: number) => {
  const [y, m, d] = iso.split('-').map(Number)
  return new Date(Date.UTC(y, m - 1, d + days)).toISOString().slice(0, 10)
}
/** How many days either side of the day somebody said a gift on the records may be and still be the same money. */
export const NEAR_DAYS = 5

/** Every report still waiting, the oldest first, for whoever keeps the records; with the gifts each might already be. */
export async function fetchWaitingReports(): Promise<WaitingReports> {
  const waiting = await supabase.from('gift_reports').select(COLUMNS).eq('status', 'waiting').order('created_at')
  if (waiting.error) throw waiting.error
  const reports = z.array(reportSchema).parse(waiting.data ?? [])
  if (reports.length === 0) return { reports, near: [], tied: [] }
  const days = reports.map((r) => r.given_on).sort()
  const givers = [...new Set(reports.map((r) => r.giver_id))]
  const [near, tied] = await Promise.all([
    supabase.from('gifts').select(GIFT_COLUMNS).in('giver_id', givers).gte('given_on', shiftDay(days[0], -NEAR_DAYS)).lte('given_on', shiftDay(days[days.length - 1], NEAR_DAYS)),
    supabase.from('gift_reports').select('gift_id').not('gift_id', 'is', null).in('giver_id', givers),
  ])
  for (const r of [near, tied]) if (r.error) throw r.error
  return {
    reports,
    near: z.array(z.object({ id: z.string(), giver_id: z.string().nullable(), amount_pence: z.number(), given_on: z.string(), method: z.enum(GIFT_METHODS), fund: z.string() })).parse(near.data ?? []),
    tied: z.array(z.object({ gift_id: z.string() })).parse(tied.data ?? []).map((t) => t.gift_id),
  }
}

/**
 * The gifts on the records that a report most likely already is: the same
 * giver, the same amount, within a few days, and tied to no other report.
 * The nearest day first. A different amount is never offered: the keeper
 * confirms at the right amount instead.
 */
export function likelyGifts(report: Pick<GiftReport, 'giver_id' | 'amount_pence' | 'given_on'>, w: Pick<WaitingReports, 'near' | 'tied'>): WaitingReports['near'] {
  const from = shiftDay(report.given_on, -NEAR_DAYS)
  const to = shiftDay(report.given_on, NEAR_DAYS)
  const gap = (day: string) => Math.abs(Date.parse(day) - Date.parse(report.given_on))
  return w.near
    .filter((g) => g.giver_id === report.giver_id && g.amount_pence === report.amount_pence && g.given_on >= from && g.given_on <= to && !w.tied.includes(g.id))
    .sort((a, b) => gap(a.given_on) - gap(b.given_on))
}

async function call<T = unknown>(fn: string, args: Record<string, unknown>): Promise<T> {
  const { data, error } = await supabase.rpc(fn, args)
  if (error) throw error
  return data as T
}

export interface ReportDraft {
  pence: number
  on: string
  method: GiftMethod
  fund: string
  /** The giving link it went through, by the name on its button. */
  via: string | null
  note: string
}
export const reportGift = (d: ReportDraft) =>
  call<string>('gift_report_mine', { p_amount_pence: d.pence, p_given_on: d.on, p_method: d.method, p_fund: d.fund, p_via: d.via, p_note: d.note.trim() || null })
export const withdrawGiftReport = (id: string) => call('gift_report_withdraw', { p_report: id })
/** The money has been seen: make the gift, at what it really was. */
export const confirmGiftReport = (id: string, as: { pence: number; on: string; method: GiftMethod; fund: string }) =>
  call<string>('gift_report_confirm', { p_report: id, p_amount_pence: as.pence, p_given_on: as.on, p_method: as.method, p_fund: as.fund, p_gift: null })
/** It is already on the records: tie the report to that gift, and make no second one. */
export const tieGiftReport = (id: string, gift: string) =>
  call<string>('gift_report_confirm', { p_report: id, p_amount_pence: null, p_given_on: null, p_method: null, p_fund: null, p_gift: gift })
export const declineGiftReport = (id: string, reason: string) => call('gift_report_decline', { p_report: id, p_reason: reason })

// ---- coming back from a giving link ---------------------------------------------------------

/** Where the press of a giving link is remembered until the giver is asked about it: this tab only. */
export const PRESSED_KEY = 'rim.giving.pressed'
/** Long enough to have paid and come back; after it, the press is forgotten and nobody is asked out of the blue. */
export const PRESSED_FOR_MS = 60 * 60_000
/** Sooner than this and they cannot have paid: the page only lost and regained the eye. */
export const PRESSED_AFTER_MS = 4_000

export interface Pressed {
  label: string
  at: number
}
export function rememberPress(label: string, now: number, store: Pick<Storage, 'setItem'> | null = safeStore()): void {
  try {
    store?.setItem(PRESSED_KEY, JSON.stringify({ label, at: now } satisfies Pressed))
  } catch {
    // No storage (a private window): the button under "What you have given" is still there.
  }
}
export function forgetPress(store: Pick<Storage, 'removeItem'> | null = safeStore()): void {
  try {
    store?.removeItem(PRESSED_KEY)
  } catch {
    // Nothing to forget.
  }
}
/** The link somebody pressed and has had time to pay through, if they are to be asked now. */
export function pressToAskAbout(now: number, store: Pick<Storage, 'getItem'> | null = safeStore()): Pressed | null {
  try {
    const raw = store?.getItem(PRESSED_KEY)
    if (!raw) return null
    const p = z.object({ label: z.string().min(1).max(60), at: z.number() }).parse(JSON.parse(raw))
    const age = now - p.at
    return age >= PRESSED_AFTER_MS && age <= PRESSED_FOR_MS ? p : null
  } catch {
    return null
  }
}
function safeStore(): Storage | null {
  try {
    return typeof sessionStorage === 'undefined' ? null : sessionStorage
  } catch {
    return null
  }
}

/** What a report's state is called, said to the giver. */
export const REPORT_STATE_WORDS: Record<ReportState, string> = {
  waiting: 'Waiting to be confirmed',
  confirmed: 'Confirmed',
  declined: 'Not found',
  withdrawn: 'Withdrawn',
}
