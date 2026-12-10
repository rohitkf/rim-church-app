import { z } from 'zod'
import { supabase } from './supabaseClient'
import { slotSchema, type CallSlot } from './callSlots'

/**
 * Call Requests (0353): somebody asks the Pastor to call them — at a time
 * he cannot pick up, so nothing is missed. Anybody signed in asks
 * (`calls.ask`); whoever takes calls (`calls.take`, a Pastor out of the box)
 * is pushed at once and sees every request, with the steps that deal with
 * it. The database decides who may do what; this decides which buttons to
 * draw, and reads what somebody types into the shape the database holds.
 *
 * Since 0383 a request has a category from the church's own list; whoever
 * oversees calls (`calls.oversee`) hands a request to somebody
 * (`calls.help`: they see only what they are handed); "Called" from
 * anybody but an overseer comes with a report, and the request is then
 * `reported` until an overseer closes it or sends it back for a
 * follow-up. A report is read by whoever wrote it and whoever oversees
 * calls, nobody else.
 */

export const CALL_REQUESTS_KEY = ['call-requests'] as const

export const URGENCIES = ['now', 'today', 'week'] as const
export type Urgency = (typeof URGENCIES)[number]
export const URGENCY_LABEL: Record<Urgency, string> = { now: 'As soon as possible', today: 'Today', week: 'This week' }
/** The soonest first, when the list is put in the order to deal with it. */
const URGENCY_ORDER: Record<Urgency, number> = { now: 0, today: 1, week: 2 }

/** `reported` (0383): called, the report is in, and whoever oversees calls has not yet closed it. */
export const CALL_STATUSES = ['waiting', 'taken', 'reported', 'done', 'withdrawn'] as const
export type CallStatus = (typeof CALL_STATUSES)[number]

const eventSchema = z.object({
  id: z.string(),
  kind: z.string(),
  by_name: z.string().nullable(),
  note: z.string().nullable(),
  at: z.string(),
})

const requestSchema = z.object({
  id: z.string(),
  number: z.number(),
  asked_by: z.string(),
  asked_by_name: z.string(),
  phone: z.string(),
  about: z.string(),
  urgency: z.enum(URGENCIES),
  best_times: z.string().nullable(),
  // 0386. A list this page cannot read (a kind of day from a later build) is shown as none; the words beside it still are.
  best_slots: z.array(slotSchema).nullable().optional().catch(null),
  status: z.enum(CALL_STATUSES),
  taken_by: z.string().nullable(),
  taken_by_name: z.string().nullable(),
  taken_at: z.string().nullable(),
  called: z.boolean().nullable(),
  close_reason: z.string().nullable(),
  finished_at: z.string().nullable(),
  created_at: z.string(),
  // 0383. Absent from an answer older than that.
  category: z.object({ id: z.string(), name: z.string() }).nullable().optional(),
  assigned_by_name: z.string().nullable().optional(),
  reported_at: z.string().nullable().optional(),
  // The takers' own history; whoever asked reads none of it (row security), so it is empty for them.
  events: z.array(eventSchema),
})
export type CallRequest = z.infer<typeof requestSchema>
export type CallEvent = z.infer<typeof eventSchema>

/** Every request this person may read: their own, or every one for whoever takes calls. */
export async function fetchCallRequests(): Promise<CallRequest[]> {
  const { data, error } = await supabase
    .from('call_requests')
    .select(
      'id, number, asked_by, asked_by_name, phone, about, urgency, best_times, best_slots, status, taken_by, taken_by_name, taken_at, called, close_reason, finished_at, created_at, assigned_by_name, reported_at, category:call_categories(id, name), events:call_request_events(id, kind, by_name, note, at)',
    )
    .order('created_at', { ascending: false })
  if (error) throw error
  return z
    .array(requestSchema)
    .parse(data)
    .map((r) => ({ ...r, events: [...r.events].sort((a, b) => a.at.localeCompare(b.at)) }))
}

// -- what somebody types ---------------------------------------------------------------

/**
 * A phone number as typed, kept as typed but tidied: spaces run together,
 * nothing that is not part of a number. Null for what cannot be called —
 * fewer than six digits, more than fifteen, or letters in it.
 */
export function tidyPhone(text: string): string | null {
  const t = text.trim().replace(/\s+/g, ' ')
  if (!/^[0-9+() .-]+$/.test(t)) return null
  const digits = t.replace(/\D/g, '')
  if (digits.length < 6 || digits.length > 15 || t.length > 30) return null
  return t
}

/** What a phone dials: the digits, with a leading + kept. */
export function dialable(phone: string): string {
  return `${phone.trim().startsWith('+') ? '+' : ''}${phone.replace(/\D/g, '')}`
}

// -- who presses what ------------------------------------------------------------------

export interface CallViewer {
  me: string | null
  /** Sees every request, and may say "I'll call" (`calls.take`). */
  takes: boolean
  isOwner: boolean
  /** Hands requests to people, reads the reports, closes or sends back (`calls.oversee`, 0383). */
  oversees?: boolean
  /** May be handed a request, and sees only those (`calls.help`, 0383). */
  helps?: boolean
}

export type CallStep = 'take' | 'called' | 'tried' | 'close' | 'finish' | 'follow_up'

export interface CallButton {
  step: CallStep
  label: string
  note: 'none' | 'optional' | 'required'
  tone: 'primary' | 'quiet' | 'danger'
}

const BUTTON: Record<CallStep, Omit<CallButton, 'step'>> = {
  take: { label: 'I’ll call', note: 'none', tone: 'primary' },
  called: { label: 'Called', note: 'optional', tone: 'primary' },
  tried: { label: 'Couldn’t reach', note: 'optional', tone: 'quiet' },
  close: { label: 'Close without calling', note: 'required', tone: 'danger' },
  finish: { label: 'Close the request', note: 'optional', tone: 'primary' },
  follow_up: { label: 'Ask for a follow-up', note: 'required', tone: 'quiet' },
}

/**
 * The buttons a request gets for this person, the one that moves it on
 * first. The same rules as call_request_step(): never on a request of
 * their own (bar the Owner). While it is open, whoever takes or oversees
 * calls has every step; somebody only handed it rings and reports. Called
 * needs a report from anybody who does not oversee calls. Once the report
 * is in, whoever oversees calls closes it or asks for a follow-up.
 */
export function stepsForCall(r: CallRequest, viewer: CallViewer): CallButton[] {
  if (!viewer.me) return []
  if (r.asked_by === viewer.me && !viewer.isOwner) return []
  const all = viewer.takes || !!viewer.oversees
  const handed = r.taken_by === viewer.me && !!viewer.helps
  let steps: CallStep[] = []
  if (r.status === 'reported') steps = viewer.oversees ? ['finish', 'follow_up'] : []
  else if (r.status === 'waiting') steps = all ? ['take', 'called', 'tried', 'close'] : []
  else if (r.status === 'taken') steps = all ? ['called', 'tried', 'close'] : handed ? ['called', 'tried'] : []
  return steps.map((step) => {
    let b: CallButton = { step, ...BUTTON[step] }
    // The report: the Pastor reads it, so it is asked for unless it is the overseer's own call.
    if (step === 'called' && !viewer.oversees) b = { ...b, note: 'required' }
    // Only one primary: while it waits, that is "I'll call", and Called is the quieter one beside it.
    return r.status === 'waiting' && step === 'called' ? { ...b, tone: 'quiet' as const } : b
  })
}

/** Whether a request is this person's to move on: any waiting one, one they are to call, or a report for them to read. */
export function callNeedsMe(r: CallRequest, viewer: CallViewer): boolean {
  if (stepsForCall(r, viewer).length === 0) return false
  return r.status === 'waiting' || r.status === 'reported' || r.taken_by === viewer.me
}

/** Open requests in the order to deal with them: the most urgent, then the longest waiting. */
export function inCallOrder(list: CallRequest[]): CallRequest[] {
  return [...list].sort((a, b) => URGENCY_ORDER[a.urgency] - URGENCY_ORDER[b.urgency] || a.created_at.localeCompare(b.created_at))
}

/** Still to be called. A reported one has been: it waits on whoever oversees calls, not on a call. */
export function isOpen(r: Pick<CallRequest, 'status'>): boolean {
  return r.status === 'waiting' || r.status === 'taken'
}

/** The report on a request: what whoever called last wrote. Null where there is none, or it is not this person's to read. */
export function reportOf(r: Pick<CallRequest, 'events'>): CallEvent | null {
  return [...r.events].reverse().find((e) => e.kind === 'called' && !!e.note) ?? null
}

/** Where a request stands, said to whoever asked. */
export function standingWords(r: CallRequest): string {
  switch (r.status) {
    case 'waiting':
      return 'Waiting. The Pastor has been told.'
    case 'taken':
      return `${r.taken_by_name ?? 'Somebody'} will call you.`
    case 'reported':
      return `Called${r.taken_by_name ? ` by ${r.taken_by_name}` : ''}.`
    case 'done':
      return r.called ? `Called${r.taken_by_name ? ` by ${r.taken_by_name}` : ''}.` : `Closed without a call${r.close_reason ? `: ${r.close_reason}` : '.'}`
    case 'withdrawn':
      return 'You withdrew it.'
  }
}

// -- where a request with somebody stands, and reminding them (0393) --------------------

/** Four places a request passes through, for whoever deals with calls: one word each, so they fit a phone. */
export interface CallStage {
  key: 'asked' | 'calling' | 'report' | 'closed'
  label: string
  state: 'done' | 'current' | 'todo'
}
/**
 * Where a request stands on its way from asked to closed: with nobody yet,
 * with whoever is to call, called and the report in, closed. Null for one
 * that never got that far (withdrawn, or closed without a call), where a
 * row of steps would say something that did not happen.
 */
export function callStages(r: Pick<CallRequest, 'status' | 'called'>): CallStage[] | null {
  if (r.status === 'withdrawn' || (r.status === 'done' && !r.called)) return null
  const at = { waiting: 0, taken: 1, reported: 2, done: 4, withdrawn: 0 }[r.status]
  const stages: [CallStage['key'], string][] = [
    ['asked', 'Asked'],
    ['calling', 'Calling'],
    ['report', 'Report'],
    ['closed', 'Closed'],
  ]
  return stages.map(([key, label], i) => ({ key, label, state: i < at ? 'done' : i === at ? 'current' : 'todo' }))
}

/** What has happened to a request since it came to whoever has it now. */
export interface CallTracking {
  /** When it came to them: handed over, taken, or sent back for a follow-up, whichever was last. */
  since: string | null
  /** Sent back after a report, with what still needs doing. */
  followUp: string | null
  tries: number
  lastTried: string | null
  reminders: number
  lastReminded: string | null
}
/**
 * How a request with somebody is going, read from its history: how often
 * they tried, and when they were last reminded, counted from when it last
 * came to them so an earlier caller's tries are not theirs. Null unless it
 * is with somebody. Whoever asked reads no history, so for them it is
 * empty, and they are not shown it.
 */
export function trackingOf(r: Pick<CallRequest, 'status' | 'taken_at' | 'events'>): CallTracking | null {
  if (r.status !== 'taken') return null
  const start = [...r.events].reverse().find((e) => e.kind === 'assigned' || e.kind === 'taken' || e.kind === 'follow_up')
  const since = start?.at ?? r.taken_at
  const after = r.events.filter((e) => !since || e.at >= since)
  const tried = after.filter((e) => e.kind === 'tried')
  const reminded = after.filter((e) => e.kind === 'reminded')
  return {
    since,
    followUp: start?.kind === 'follow_up' ? (start.note ?? '') : null,
    tries: tried.length,
    lastTried: tried.at(-1)?.at ?? null,
    reminders: reminded.length,
    lastReminded: reminded.at(-1)?.at ?? null,
  }
}

/** A reminder an hour at most for a request, as the database holds it (0393). */
export const REMIND_EVERY_MS = 60 * 60_000

/** Whether this person may remind whoever has a request: whoever oversees calls, while it is with somebody else. */
export function mayRemind(r: Pick<CallRequest, 'status' | 'taken_by'>, viewer: CallViewer): boolean {
  return !!viewer.oversees && !!viewer.me && r.status === 'taken' && !!r.taken_by && r.taken_by !== viewer.me
}
/** How long until another reminder may go, in minutes; 0 when one may go now. */
export function remindWaitMinutes(t: CallTracking | null, now: number): number {
  if (!t?.lastReminded) return 0
  return Math.max(0, Math.ceil((new Date(t.lastReminded).getTime() + REMIND_EVERY_MS - now) / 60_000))
}
/** Remind whoever is to call: they are told on their bell and their phone, and it is a line in the history. */
export async function remindCall(id: string): Promise<void> {
  const { error } = await supabase.rpc('call_request_remind', { p_request: id })
  if (error) throw error
}

// -- the church's categories (0383) -----------------------------------------------------

export const CALL_CATEGORIES_KEY = [...CALL_REQUESTS_KEY, 'categories'] as const

const categorySchema = z.object({ id: z.string(), name: z.string(), position: z.number(), hidden: z.boolean() })
export type CallCategory = z.infer<typeof categorySchema>

/** The church's categories, in their order; hidden ones too, for the requests that have them. */
export async function fetchCallCategories(): Promise<CallCategory[]> {
  const { data, error } = await supabase.from('call_categories').select('id, name, position, hidden').order('position').order('name')
  if (error) throw error
  return z.array(categorySchema).parse(data)
}

/** A category added at the end of the list; whoever oversees calls. */
export async function addCallCategory(name: string, position: number): Promise<void> {
  const { error } = await supabase.from('call_categories').insert({ name: name.trim(), position })
  if (error) throw error
}

/** Rename a category, or hide it from new requests. */
export async function changeCallCategory(id: string, patch: Partial<Pick<CallCategory, 'name' | 'hidden'>>): Promise<void> {
  const { error } = await supabase.from('call_categories').update(patch).eq('id', id)
  if (error) throw error
}

// -- handing a request to somebody (0383) ------------------------------------------------

export const CALL_ASSIGNABLE_KEY = [...CALL_REQUESTS_KEY, 'assignable'] as const

/** Who a request can be handed to: whoever may be handed one, or takes calls. For whoever oversees calls. */
export async function fetchAssignable(): Promise<{ id: string; name: string }[]> {
  const { data, error } = await supabase.rpc('call_assignable')
  if (error) throw error
  return z.array(z.object({ id: z.string(), name: z.string() })).parse(data ?? [])
}

/** Hand a request to somebody, or take it back to waiting with null. They are told, and so is whoever asked. */
export async function assignCall(id: string, person: string | null): Promise<void> {
  const { error } = await supabase.rpc('call_request_assign', { p_request: id, p_person: person })
  if (error) throw error
}

// -- doing it --------------------------------------------------------------------------

export interface CallDraft {
  phone: string
  about: string
  urgency: Urgency
  bestTimes: string
  /** One of the church's categories (0383); null where it has none to offer. */
  category?: string | null
  /** The times they can be rung (0386), beside the free words in `bestTimes`. */
  slots?: CallSlot[]
}

export async function askForCall(d: CallDraft): Promise<string> {
  const { data, error } = await supabase.rpc('call_request_ask', {
    p_phone: d.phone,
    p_about: d.about,
    p_urgency: d.urgency,
    p_best_times: d.bestTimes.trim() || null,
    p_category: d.category ?? null,
    p_slots: d.slots && d.slots.length > 0 ? d.slots : null,
  })
  if (error) throw error
  return z.string().parse(data)
}

/**
 * Move a request on. With Called, `prayer` is what to pray for (0383): it
 * becomes a private prayer request in the name of whoever asked for the
 * call, saying who added it.
 */
export async function takeCallStep(id: string, step: CallStep, note: string | null, prayer: string | null = null): Promise<void> {
  const { error } = await supabase.rpc('call_request_step', { p_request: id, p_step: step, p_note: note, p_prayer: prayer })
  if (error) throw error
}

/** Delete a request for good, history and all: whoever asked, at any stage (0357). Whoever was to call is told. */
export async function deleteCallRequest(id: string): Promise<void> {
  const { error } = await supabase.rpc('call_request_delete', { p_request: id })
  if (error) throw error
}

export async function withdrawCall(id: string): Promise<void> {
  const { error } = await supabase.rpc('call_request_withdraw', { p_request: id })
  if (error) throw error
}
