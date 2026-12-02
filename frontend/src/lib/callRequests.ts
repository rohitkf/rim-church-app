import { z } from 'zod'
import { supabase } from './supabaseClient'

/**
 * Call Requests (0353): somebody asks the Pastor to call them — at a time
 * he cannot pick up, so nothing is missed. Anybody signed in asks
 * (`calls.ask`); whoever takes calls (`calls.take`, a Pastor out of the box)
 * is pushed at once and sees every request, with the steps that deal with
 * it. The database decides who may do what; this decides which buttons to
 * draw, and reads what somebody types into the shape the database holds.
 */

export const CALL_REQUESTS_KEY = ['call-requests'] as const

export const URGENCIES = ['now', 'today', 'week'] as const
export type Urgency = (typeof URGENCIES)[number]
export const URGENCY_LABEL: Record<Urgency, string> = { now: 'As soon as possible', today: 'Today', week: 'This week' }
/** The soonest first, when the list is put in the order to deal with it. */
const URGENCY_ORDER: Record<Urgency, number> = { now: 0, today: 1, week: 2 }

export const CALL_STATUSES = ['waiting', 'taken', 'done', 'withdrawn'] as const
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
  status: z.enum(CALL_STATUSES),
  taken_by: z.string().nullable(),
  taken_by_name: z.string().nullable(),
  taken_at: z.string().nullable(),
  called: z.boolean().nullable(),
  close_reason: z.string().nullable(),
  finished_at: z.string().nullable(),
  created_at: z.string(),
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
      'id, number, asked_by, asked_by_name, phone, about, urgency, best_times, status, taken_by, taken_by_name, taken_at, called, close_reason, finished_at, created_at, events:call_request_events(id, kind, by_name, note, at)',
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
  takes: boolean
  isOwner: boolean
}

export type CallStep = 'take' | 'called' | 'tried' | 'close'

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
}

/**
 * The buttons a request gets for this person, the one that moves it on
 * first. The same rules as call_request_step(): whoever takes calls, never
 * on a request of their own (bar the Owner), while it is open. Waiting, the
 * first move is to say you will call; once somebody has, it is to say it is done.
 */
export function stepsForCall(r: CallRequest, viewer: CallViewer): CallButton[] {
  if (!viewer.takes || !viewer.me) return []
  if (r.asked_by === viewer.me && !viewer.isOwner) return []
  const steps: CallStep[] = r.status === 'waiting' ? ['take', 'called', 'tried', 'close'] : r.status === 'taken' ? ['called', 'tried', 'close'] : []
  return steps.map((step) => {
    const b = { step, ...BUTTON[step] }
    // Only one primary: while it waits, that is "I'll call", and Called is the quieter one beside it.
    return r.status === 'waiting' && step === 'called' ? { ...b, tone: 'quiet' as const } : b
  })
}

/** Whether a request is this person's to move on: any waiting one, or one they said they would call. */
export function callNeedsMe(r: CallRequest, viewer: CallViewer): boolean {
  if (stepsForCall(r, viewer).length === 0) return false
  return r.status === 'waiting' || r.taken_by === viewer.me
}

/** Open requests in the order to deal with them: the most urgent, then the longest waiting. */
export function inCallOrder(list: CallRequest[]): CallRequest[] {
  return [...list].sort((a, b) => URGENCY_ORDER[a.urgency] - URGENCY_ORDER[b.urgency] || a.created_at.localeCompare(b.created_at))
}

export function isOpen(r: Pick<CallRequest, 'status'>): boolean {
  return r.status === 'waiting' || r.status === 'taken'
}

/** Where a request stands, said to whoever asked. */
export function standingWords(r: CallRequest): string {
  switch (r.status) {
    case 'waiting':
      return 'Waiting. The Pastor has been told.'
    case 'taken':
      return `${r.taken_by_name ?? 'Somebody'} will call you.`
    case 'done':
      return r.called ? `Called${r.taken_by_name ? ` by ${r.taken_by_name}` : ''}.` : `Closed without a call${r.close_reason ? `: ${r.close_reason}` : '.'}`
    case 'withdrawn':
      return 'You withdrew it.'
  }
}

// -- doing it --------------------------------------------------------------------------

export interface CallDraft {
  phone: string
  about: string
  urgency: Urgency
  bestTimes: string
}

export async function askForCall(d: CallDraft): Promise<string> {
  const { data, error } = await supabase.rpc('call_request_ask', {
    p_phone: d.phone,
    p_about: d.about,
    p_urgency: d.urgency,
    p_best_times: d.bestTimes.trim() || null,
  })
  if (error) throw error
  return z.string().parse(data)
}

export async function takeCallStep(id: string, step: CallStep, note: string | null): Promise<void> {
  const { error } = await supabase.rpc('call_request_step', { p_request: id, p_step: step, p_note: note })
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
