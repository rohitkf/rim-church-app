import { z } from 'zod'
import { checkInCounts, checkInDayName, checkInDays, checkInsOf } from './checkInDays'
import type { ExportSheet } from './volunteerExport'
import { invokeEdgeFunction } from './edgeFunction'
import { supabase } from './supabaseClient'
import { registerUrl } from './registrationLinks'
import { deliveryWord } from './emailDelivery'
import { READER_LOCALE } from './readerLocale'

/*
 * Registration events (0244): events anybody can sign up for from a link.
 *
 * Whoever runs registrations (`reg.manage`: the Owner, and whoever the
 * grid adds) reads and writes the tables directly; the public pages go
 * through functions anyone may call, each answering only about a
 * published event or the order whose code the caller holds.
 */

export const REGISTRATIONS_KEY = ['registrations'] as const
export const REGISTRATION_IMAGES_BUCKET = 'registration-images'

/* ------------------------------------------------------------------ */
/* The rows, as whoever runs registrations reads them                   */
/* ------------------------------------------------------------------ */

export const paymentLinkSchema = z.object({ label: z.string(), url: z.string() })
export type PaymentLink = z.infer<typeof paymentLinkSchema>

export const paymentAccountSchema = z.object({
  label: z.string(),
  account_name: z.string(),
  bank_name: z.string().nullable().optional(),
  sort_code: z.string().nullable().optional(),
  account_number: z.string().nullable().optional(),
  iban: z.string().nullable().optional(),
  bic: z.string().nullable().optional(),
})
export type PaymentAccount = z.infer<typeof paymentAccountSchema>

/** Where the picture's subject is, 0–100 each way: the point kept in view when it is cropped (0248). */
export const imageFocusSchema = z.object({ x: z.number(), y: z.number() })
export type ImageFocus = z.infer<typeof imageFocusSchema>
export const CENTRE: ImageFocus = { x: 50, y: 50 }

/** The CSS object-position that keeps the focal point in view. */
export function imagePosition(focus: ImageFocus | null | undefined): string {
  const clamp = (n: number) => Math.min(100, Math.max(0, Math.round(n)))
  const f = focus ?? CENTRE
  return `${clamp(f.x)}% ${clamp(f.y)}%`
}

export type Attendance = 'in_person' | 'online' | 'both'
export const ATTENDANCE_WORDS: Record<Attendance, string> = { in_person: 'In person', online: 'Online', both: 'In person and online' }

export const registrationEventSchema = z.object({
  id: z.string(),
  slug: z.string(),
  title: z.string(),
  description: z.string().nullable(),
  image_path: z.string().nullable(),
  image_focus_x: z.number().optional(),
  image_focus_y: z.number().optional(),
  attendance: z.enum(['in_person', 'online', 'both']).optional(),
  cancelled_at: z.string().nullable().optional(),
  cancel_note: z.string().nullable().optional(),
  join_url: z.string().nullable().optional(),
  join_details: z.string().nullable().optional(),
  status: z.enum(['draft', 'published', 'closed']),
  date_mode: z.enum(['all', 'choose']),
  location_name: z.string().nullable(),
  address: z.string().nullable(),
  latitude: z.number().nullable(),
  longitude: z.number().nullable(),
  registration_opens_at: z.string().nullable(),
  registration_closes_at: z.string().nullable(),
  min_per_order: z.number(),
  max_per_order: z.number(),
  payment_links: z.array(paymentLinkSchema),
  payment_accounts: z.array(paymentAccountSchema),
  payment_use_church_giving: z.boolean(),
  payment_note: z.string().nullable(),
  allow_pay_at_reception: z.boolean(),
  add_to_diary: z.boolean(),
  created_at: z.string(),
  updated_at: z.string(),
})
export type RegistrationEvent = z.infer<typeof registrationEventSchema>
export type EventStatus = RegistrationEvent['status']
export type DateMode = RegistrationEvent['date_mode']

/** What an event's status says on its pill, and the pill's colour. */
export const STATUS_WORDS: Record<EventStatus, string> = { draft: 'Draft', published: 'Taking registrations', closed: 'Closed' }
export const STATUS_TONE: Record<EventStatus, 'neutral' | 'green' | 'orange'> = { draft: 'neutral', published: 'green', closed: 'orange' }

export const eventDateSchema = z.object({
  id: z.string(),
  event_id: z.string(),
  starts_at: z.string(),
  ends_at: z.string().nullable(),
  label: z.string().nullable(),
  sort_order: z.number(),
  diary_event_id: z.string().nullable(),
})
export type EventDate = z.infer<typeof eventDateSchema>

export const ticketKinds = ['free', 'paid', 'donation'] as const
export type TicketKind = (typeof ticketKinds)[number]

export const ticketTypeSchema = z.object({
  id: z.string(),
  event_id: z.string(),
  name: z.string(),
  description: z.string().nullable(),
  kind: z.enum(ticketKinds),
  price_pence: z.number(),
  min_donation_pence: z.number().nullable(),
  quantity: z.number().nullable(),
  sort_order: z.number(),
})
export type TicketType = z.infer<typeof ticketTypeSchema>

export const promoCodeSchema = z.object({
  id: z.string(),
  event_id: z.string(),
  code: z.string(),
  kind: z.enum(['amount', 'percent']),
  value: z.number(),
  ticket_type_ids: z.array(z.string()),
  max_uses: z.number().nullable(),
  uses: z.number(),
  active: z.boolean(),
  /** How many of an order's tickets the discount is worked out on, the dearest first (0296). Null: every ticket. */
  tickets_covered: z.number().nullable().optional(),
})
export type PromoCode = z.infer<typeof promoCodeSchema>

/**
 * One line of an event's agenda (0303): what happens, and whatever else is
 * known — when it starts and ends ("HH:MM", the venue's own clock), a line
 * of detail, and which of the event's days when it has several.
 */
export const agendaItemSchema = z.object({
  id: z.string(),
  event_id: z.string(),
  date_id: z.string().nullable(),
  sort_order: z.number(),
  title: z.string(),
  details: z.string().nullable(),
  // Postgres says a time with its seconds; the app keeps the minutes.
  starts: z.string().nullable().transform((t) => (t ? t.slice(0, 5) : null)),
  ends: z.string().nullable().transform((t) => (t ? t.slice(0, 5) : null)),
})
export type AgendaItem = z.infer<typeof agendaItemSchema>

export interface RegistrationEventFull {
  event: RegistrationEvent
  dates: EventDate[]
  ticketTypes: TicketType[]
  promoCodes: PromoCode[]
  /** In the order it was arranged. Absent from a caller that never asked for it. */
  agenda?: AgendaItem[]
}

const EVENT_COLUMNS =
  'id, slug, title, description, image_path, image_focus_x, image_focus_y, attendance, join_url, join_details, cancelled_at, cancel_note, status, date_mode, location_name, address, latitude, longitude, registration_opens_at, registration_closes_at, min_per_order, max_per_order, payment_links, payment_accounts, payment_use_church_giving, payment_note, allow_pay_at_reception, add_to_diary, created_at, updated_at'

/** Every event, newest first, with how its orders stand. */
export interface EventSummary extends RegistrationEvent {
  /** Confirmed orders, and the tickets on them. */
  orders: number
  tickets: number
  /**
   * Pence. `received` is money that came in, and only that; `waived` is
   * what the church let go, which is not money and is never added to it;
   * `expected` is what came in plus what is still to come.
   */
  expected_pence: number
  received_pence: number
  waived_pence: number
  /** Live orders still to pay (awaiting or reported), and of those, the ones that sent a receipt to check. */
  awaiting: number
  reported: number
  /** Refunds owed and not yet sent (0250). */
  owed: number
  first_starts_at: string | null
  /** When its last date ends (or starts, with no end): the door works an event until then. */
  last_ends_at: string | null
  /** Whether the nightly clear-up has already taken people's details off its registrations (lib/registrationClearing). */
  anonymised: boolean
}

const orderStatSchema = z.object({
  event_id: z.string(),
  status: z.enum(['confirmed', 'cancelled']),
  quantity: z.number(),
  total_pence: z.number(),
  payment_status: z.enum(['not_needed', 'awaiting', 'reported', 'received', 'waived']),
  refund_status: z.enum(['owed', 'refunded']).nullable().optional(),
  anonymised_at: z.string().nullable().optional(),
})

export async function fetchRegistrationEvents(): Promise<EventSummary[]> {
  const [events, orders, dates] = await Promise.all([
    supabase.from('registration_events').select(EVENT_COLUMNS).order('created_at', { ascending: false }),
    supabase.from('registration_orders').select('event_id, status, quantity, total_pence, payment_status, refund_status, anonymised_at'),
    supabase.from('registration_event_dates').select('event_id, starts_at, ends_at').order('starts_at'),
  ])
  if (events.error) throw events.error
  if (orders.error) throw orders.error
  if (dates.error) throw dates.error
  const stats = z.array(orderStatSchema).parse(orders.data ?? [])
  const firstDate = new Map<string, string>()
  const lastEnd = new Map<string, string>()
  for (const d of (dates.data ?? []) as { event_id: string; starts_at: string; ends_at: string | null }[]) {
    if (!firstDate.has(d.event_id)) firstDate.set(d.event_id, d.starts_at)
    const end = d.ends_at ?? d.starts_at
    if ((lastEnd.get(d.event_id) ?? '') < end) lastEnd.set(d.event_id, end)
  }
  return z
    .array(registrationEventSchema)
    .parse(events.data ?? [])
    .map((event) => {
      const mine = stats.filter((o) => o.event_id === event.id && o.status === 'confirmed')
      const sums = orderMoney(mine)
      return {
        ...event,
        orders: mine.length,
        tickets: mine.reduce((n, o) => n + o.quantity, 0),
        expected_pence: sums.expected,
        received_pence: sums.received,
        waived_pence: sums.waived,
        awaiting: mine.filter((o) => o.payment_status === 'awaiting' || o.payment_status === 'reported').length,
        reported: mine.filter((o) => o.payment_status === 'reported').length,
        owed: stats.filter((o) => o.event_id === event.id && o.refund_status === 'owed').length,
        first_starts_at: firstDate.get(event.id) ?? null,
        last_ends_at: lastEnd.get(event.id) ?? null,
        anonymised: stats.some((o) => o.event_id === event.id && !!o.anonymised_at),
      }
    })
}

export type EventGroup = { key: 'open' | 'draft' | 'done' | 'cancelled'; title: string; events: EventSummary[] }

/** Where each event is, in the order the office wants them: the live ones first, the dead ones last. */
export function groupEvents(rows: EventSummary[], now: Date): EventGroup[] {
  const past = (e: EventSummary) => !!e.last_ends_at && new Date(e.last_ends_at) < now
  const groups: EventGroup[] = [
    { key: 'open', title: 'Taking registrations', events: [] },
    { key: 'draft', title: 'Drafts', events: [] },
    { key: 'done', title: 'Closed or past', events: [] },
    { key: 'cancelled', title: 'Cancelled', events: [] },
  ]
  for (const e of rows) {
    const key = e.cancelled_at ? 'cancelled' : e.status === 'draft' ? 'draft' : e.status === 'published' && !past(e) ? 'open' : 'done'
    groups.find((g) => g.key === key)!.events.push(e)
  }
  // Soonest first among the live ones; the rest as they came (newest first).
  groups[0].events.sort((a, b) => (a.first_starts_at ?? '9').localeCompare(b.first_starts_at ?? '9'))
  return groups.filter((g) => g.events.length > 0)
}

export async function fetchRegistrationEvent(id: string): Promise<RegistrationEventFull | null> {
  const [event, dates, types, promos, agenda] = await Promise.all([
    supabase.from('registration_events').select(EVENT_COLUMNS).eq('id', id).maybeSingle(),
    supabase.from('registration_event_dates').select('id, event_id, starts_at, ends_at, label, sort_order, diary_event_id').eq('event_id', id).order('starts_at'),
    supabase
      .from('registration_ticket_types')
      .select('id, event_id, name, description, kind, price_pence, min_donation_pence, quantity, sort_order')
      .eq('event_id', id)
      .order('sort_order'),
    supabase.from('registration_promo_codes').select('id, event_id, code, kind, value, ticket_type_ids, max_uses, uses, active, tickets_covered').eq('event_id', id).order('code'),
    supabase.from('registration_event_agenda').select('id, event_id, date_id, sort_order, title, details, starts, ends').eq('event_id', id).order('sort_order'),
  ])
  if (event.error) throw event.error
  if (!event.data) return null
  if (dates.error) throw dates.error
  if (types.error) throw types.error
  if (promos.error) throw promos.error
  if (agenda.error) throw agenda.error
  return {
    event: registrationEventSchema.parse(event.data),
    dates: z.array(eventDateSchema).parse(dates.data ?? []),
    ticketTypes: z.array(ticketTypeSchema).parse(types.data ?? []),
    promoCodes: z.array(promoCodeSchema).parse(promos.data ?? []),
    agenda: z.array(agendaItemSchema).parse(agenda.data ?? []),
  }
}

/* ------------------------------------------------------------------ */
/* The editor's draft, and saving it                                    */
/* ------------------------------------------------------------------ */

export interface DateDraft {
  id: string | null
  /** "YYYY-MM-DD" and "HH:MM", in the church's own clock (the browser's). */
  date: string
  start: string
  endDate: string
  end: string
  label: string
}

export interface TicketTypeDraft {
  /** Given at once, so a promo code can name a type before the first save. */
  id: string
  /** Not in the database yet: insert, with that id. */
  isNew: boolean
  name: string
  description: string
  kind: TicketKind
  /** As typed: "12.50". */
  price: string
  minDonation: string
  /** As typed; "" is no limit. */
  quantity: string
}

export interface PromoDraft {
  id: string | null
  code: string
  kind: 'amount' | 'percent'
  /** As typed: pounds off, or percent off. */
  value: string
  ticketTypeIds: string[]
  /** Only the tickets ticked, rather than every paid ticket. */
  limited: boolean
  maxUses: string
  /** How many tickets of an order it covers, as typed; blank is every ticket (0296). */
  covered: string
  active: boolean
}

/** One line of the agenda as the editor holds it (0303). */
export interface AgendaDraft {
  /** Null until it has been saved. */
  id: string | null
  title: string
  /** "HH:MM", or "" for no time. */
  start: string
  end: string
  details: string
  /**
   * Which of the draft's dates it is on, by its place in `dates` — a date
   * not saved yet has no id to name — or null for each day.
   */
  day: number | null
}

/**
 * How an event's agenda is kept, as the editor asks it (the Owner's ask,
 * November 2026): none at all, one for the whole event, or one for each of
 * its days — where a day may be left with nothing. It is a way of writing
 * the agenda down, not something the database stores: an item names a day
 * or it does not, and the mode is read back off the items.
 */
export type AgendaMode = 'none' | 'all' | 'days'

export interface EventDraft {
  title: string
  slug: string
  slugTouched: boolean
  description: string
  imagePath: string | null
  /** The part of the picture that must stay in view (0248). */
  imageFocus: ImageFocus
  dateMode: DateMode
  /** One start and end time for every date, rather than each its own. */
  sameTimes: boolean
  start: string
  end: string
  dates: DateDraft[]
  /** The running order of the day, in the order it is shown (0303). */
  agenda: AgendaDraft[]
  /**
   * None, one for the whole event, or one a day. With `none` the items stay
   * in the draft, out of sight, so choosing it by mistake loses nothing —
   * until the event is saved, which saves no agenda.
   */
  agendaMode: AgendaMode
  ticketTypes: TicketTypeDraft[]
  promoCodes: PromoDraft[]
  locationName: string
  address: string
  latitude: number | null
  longitude: number | null
  opensAt: { date: string; time: string }
  closesAt: { date: string; time: string }
  minPerOrder: string
  maxPerOrder: string
  paymentLinks: PaymentLink[]
  paymentAccounts: PaymentAccount[]
  useChurchGiving: boolean
  paymentNote: string
  allowPayAtReception: boolean
  addToDiary: boolean
  /** In the hall, online, or both (0249); an online one has the way in. */
  attendance: Attendance
  joinUrl: string
  joinDetails: string
}

export const newDateDraft = (): DateDraft => ({ id: null, date: '', start: '', endDate: '', end: '', label: '' })
export const newAgendaDraft = (day: number | null = null): AgendaDraft => ({ id: null, title: '', start: '', end: '', details: '', day })

/** What the database's columns hold (0303). */
export const AGENDA_LIMITS = { title: 120, details: 300, items: 60 } as const

/** The agenda a day at a time: what is on no day first, then each day in turn; within a day, as it stood. */
export function agendaByDay(agenda: readonly AgendaDraft[]): AgendaDraft[] {
  const place = (a: AgendaDraft) => (a.day === null ? -1 : a.day)
  return agenda
    .map((a, i) => ({ a, i }))
    .sort((x, y) => place(x.a) - place(y.a) || x.i - y.i)
    .map(({ a }) => a)
}

/**
 * The agenda rewritten for another way of keeping it. Nothing is ever
 * dropped by choosing:
 *
 *   one for the whole event — every item is on no day, in the order the
 *       days had them;
 *   one for each day — what was on no day goes onto the first day, to be
 *       moved from there, and the list is set out a day at a time;
 *   none — the items are left exactly as they are, out of sight.
 */
export function agendaInMode(draft: Pick<EventDraft, 'agenda' | 'dates'>, mode: AgendaMode): Pick<EventDraft, 'agenda' | 'agendaMode'> {
  if (mode === 'none') return { agenda: draft.agenda, agendaMode: 'none' }
  if (mode === 'all') return { agenda: agendaByDay(draft.agenda).map((a) => (a.day === null ? a : { ...a, day: null })), agendaMode: 'all' }
  // A day a time needs days to be on: with one date there is only the one agenda.
  if (draft.dates.length < 2) return agendaInMode(draft, 'all')
  return {
    agenda: agendaByDay(draft.agenda.map((a) => (a.day === null || !draft.dates[a.day] ? { ...a, day: 0 } : a))),
    agendaMode: 'days',
  }
}

/** How a saved agenda was kept, read back off its items. */
export function agendaModeOf(agenda: readonly AgendaDraft[], dates: number): AgendaMode {
  if (agenda.length === 0) return 'none'
  return dates > 1 && agenda.some((a) => a.day !== null) ? 'days' : 'all'
}

/** What saving writes: nothing for an event that has no agenda, whatever is still in the draft. */
export function agendaToSave(draft: Pick<EventDraft, 'agenda' | 'agendaMode'>): AgendaDraft[] {
  if (draft.agendaMode === 'none') return []
  return draft.agendaMode === 'all' ? draft.agenda.map((a) => (a.day === null ? a : { ...a, day: null })) : draft.agenda
}

/**
 * A date taken out of the draft, and the agenda brought into step: what
 * was on that day goes with it — as it does in the database — and what was
 * on a later day still names the same day. An event left with one date has
 * one agenda: a day at a time means nothing with a single day.
 */
export function withoutDate(draft: EventDraft, index: number): Pick<EventDraft, 'dates' | 'agenda' | 'agendaMode'> {
  const dates = draft.dates.filter((_, i) => i !== index)
  const agenda = draft.agenda
    .filter((a) => a.day !== index)
    .map((a) => (a.day !== null && a.day > index ? { ...a, day: a.day - 1 } : a))
  if (draft.agendaMode === 'days' && dates.length < 2) return { dates, ...agendaInMode({ agenda, dates }, 'all') }
  return { dates, agenda, agendaMode: draft.agendaMode }
}

/**
 * An item moved one place up (-1) or down (+1) among the items of its own
 * day; the same list when it is already first or last there.
 */
export function movedAgenda(agenda: AgendaDraft[], index: number, by: -1 | 1): AgendaDraft[] {
  const day = agenda[index]?.day
  let to = index + by
  while (to >= 0 && to < agenda.length && agenda[to].day !== day) to += by
  if (!agenda[index] || to < 0 || to >= agenda.length) return agenda
  const next = [...agenda]
  ;[next[index], next[to]] = [next[to], next[index]]
  return next
}
export const newTicketTypeDraft = (): TicketTypeDraft => ({ id: crypto.randomUUID(), isNew: true, name: '', description: '', kind: 'free', price: '', minDonation: '', quantity: '' })
export const newPromoDraft = (): PromoDraft => ({ id: null, code: '', kind: 'percent', value: '', ticketTypeIds: [], limited: false, maxUses: '', covered: '', active: true })

export function emptyDraft(): EventDraft {
  return {
    title: '',
    slug: '',
    slugTouched: false,
    description: '',
    imagePath: null,
    imageFocus: CENTRE,
    dateMode: 'all',
    sameTimes: false,
    start: '',
    end: '',
    dates: [newDateDraft()],
    agenda: [],
    agendaMode: 'none',
    ticketTypes: [{ ...newTicketTypeDraft(), name: 'General admission' }],
    promoCodes: [],
    locationName: '',
    address: '',
    latitude: null,
    longitude: null,
    opensAt: { date: '', time: '' },
    closesAt: { date: '', time: '' },
    minPerOrder: '1',
    maxPerOrder: '10',
    paymentLinks: [],
    paymentAccounts: [],
    useChurchGiving: true,
    paymentNote: '',
    allowPayAtReception: true,
    addToDiary: false,
    attendance: 'in_person',
    joinUrl: '',
    joinDetails: '',
  }
}

/** "Pastors & Leaders Conference 2026" → "pastors-leaders-conference-2026". */
export function slugify(title: string): string {
  return slugTyping(title).replace(/-+$/g, '')
}

/**
 * The link as it is being typed: the same letters, digits and dashes, but
 * a dash at the end is left — it is how the next word gets typed. Finished
 * links go through slugify().
 */
export function slugTyping(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+/, '')
    .slice(0, 80)
}

const pad = (n: number) => String(n).padStart(2, '0')

/** A moment as the two boxes hold it, in the browser's clock. */
export function localParts(iso: string | null): { date: string; time: string } {
  if (!iso) return { date: '', time: '' }
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return { date: '', time: '' }
  return {
    date: `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`,
    time: `${pad(d.getHours())}:${pad(d.getMinutes())}`,
  }
}

/** The two boxes as a moment, or null when either is empty or wrong. */
export function localIso(date: string, time: string): string | null {
  if (!date || !time) return null
  const d = new Date(`${date}T${time}:00`)
  return Number.isNaN(d.getTime()) ? null : d.toISOString()
}

export function draftFromEvent(full: RegistrationEventFull): EventDraft {
  const { event, dates, ticketTypes, promoCodes } = full
  const dateDrafts: DateDraft[] = dates.map((d) => {
    const s = localParts(d.starts_at)
    const e = localParts(d.ends_at)
    return { id: d.id, date: s.date, start: s.time, endDate: e.date === s.date ? '' : e.date, end: e.time, label: d.label ?? '' }
  })
  const sameTimes =
    dateDrafts.length > 0 && dateDrafts.every((d) => d.start === dateDrafts[0].start && d.end === dateDrafts[0].end && !d.endDate)
  return {
    title: event.title,
    slug: event.slug,
    slugTouched: true,
    description: event.description ?? '',
    imagePath: event.image_path,
    imageFocus: { x: event.image_focus_x ?? CENTRE.x, y: event.image_focus_y ?? CENTRE.y },
    dateMode: event.date_mode,
    sameTimes,
    start: sameTimes ? dateDrafts[0].start : '',
    end: sameTimes ? dateDrafts[0].end : '',
    dates: dateDrafts.length ? dateDrafts : [newDateDraft()],
    ...agendaOf(full),
    ticketTypes: ticketTypes.map((t) => ({
      id: t.id,
      isNew: false,
      name: t.name,
      description: t.description ?? '',
      kind: t.kind,
      price: t.price_pence ? (t.price_pence / 100).toFixed(2) : '',
      minDonation: t.min_donation_pence ? (t.min_donation_pence / 100).toFixed(2) : '',
      quantity: t.quantity === null ? '' : String(t.quantity),
    })),
    promoCodes: promoCodes.map((p) => ({
      id: p.id,
      code: p.code,
      kind: p.kind,
      value: p.kind === 'amount' ? (p.value / 100).toFixed(2) : String(p.value),
      ticketTypeIds: p.ticket_type_ids,
      limited: p.ticket_type_ids.length > 0,
      maxUses: p.max_uses === null ? '' : String(p.max_uses),
      covered: p.tickets_covered == null ? '' : String(p.tickets_covered),
      active: p.active,
    })),
    locationName: event.location_name ?? '',
    address: event.address ?? '',
    latitude: event.latitude,
    longitude: event.longitude,
    opensAt: localParts(event.registration_opens_at),
    closesAt: localParts(event.registration_closes_at),
    minPerOrder: String(event.min_per_order),
    maxPerOrder: String(event.max_per_order),
    paymentLinks: event.payment_links,
    paymentAccounts: event.payment_accounts,
    useChurchGiving: event.payment_use_church_giving,
    paymentNote: event.payment_note ?? '',
    allowPayAtReception: event.allow_pay_at_reception,
    addToDiary: event.add_to_diary,
    attendance: event.attendance ?? 'in_person',
    joinUrl: event.join_url ?? '',
    joinDetails: event.join_details ?? '',
  }
}

/** A saved agenda as the editor holds it: its items, and how it was kept. */
function agendaOf(full: RegistrationEventFull): Pick<EventDraft, 'agenda' | 'agendaMode'> {
  const several = full.dates.length > 1
  const items: AgendaDraft[] = (full.agenda ?? []).map((a) => {
    const day = several && a.date_id ? full.dates.findIndex((d) => d.id === a.date_id) : -1
    return { id: a.id, title: a.title, start: a.starts ?? '', end: a.ends ?? '', details: a.details ?? '', day: day >= 0 ? day : null }
  })
  const agendaMode = agendaModeOf(items, full.dates.length)
  // Set out a day at a time, as the editor shows it, so an item's number is its place on the page.
  return { agenda: agendaMode === 'days' ? agendaByDay(items) : items, agendaMode }
}

const parsePence = (text: string): number | null => {
  const cleaned = text.replace(/[£,\s]/g, '')
  if (!/^\d+(\.\d{1,2})?$/.test(cleaned)) return null
  const [whole, frac = ''] = cleaned.split('.')
  return Number(whole) * 100 + Number(frac.padEnd(2, '0'))
}

/** The dates a draft means, each with its own start and end; a problem instead when one is not a date. */
export function datesOf(draft: EventDraft): { starts: string; ends: string | null; label: string | null }[] | string {
  const out: { starts: string; ends: string | null; label: string | null }[] = []
  for (const [i, d] of draft.dates.entries()) {
    const start = draft.sameTimes ? draft.start : d.start
    const end = draft.sameTimes ? draft.end : d.end
    const starts = localIso(d.date, start)
    if (!starts) return `Date ${i + 1} needs a day and a start time.`
    const endDay = draft.sameTimes ? d.date : d.endDate || d.date
    const ends = end ? localIso(endDay, end) : null
    if (end && !ends) return `Date ${i + 1} has an end time that is not a time.`
    if (ends && ends <= starts) return `Date ${i + 1} ends before it starts.`
    out.push({ starts, ends, label: d.label.trim() || null })
  }
  return out
}

/** Everything that stops a draft being saved, in the order the form shows it. */
export function draftProblems(draft: EventDraft): string[] {
  const problems: string[] = []
  if (!draft.title.trim()) problems.push('Give the event a title.')
  if (draft.attendance !== 'in_person' && draft.joinUrl.trim() && !/^https:\/\/\S+$/.test(draft.joinUrl.trim())) {
    problems.push('The link to join must start with https://.')
  }
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(draft.slug) || draft.slug.length < 3) problems.push('The link needs at least three letters or digits, joined by dashes.')
  if (draft.dates.length === 0) problems.push('Add at least one date.')
  const dates = datesOf(draft)
  if (typeof dates === 'string') problems.push(dates)
  // Only what would be saved is held to anything: an agenda put away with "No agenda" is not asked about.
  const agenda = agendaToSave(draft)
  if (agenda.length > AGENDA_LIMITS.items) problems.push(`An agenda holds ${AGENDA_LIMITS.items} items at most.`)
  for (const [i, a] of agenda.entries()) {
    const n = i + 1
    // Only the title is asked for: the times and the detail are there when they are known.
    if (!a.title.trim()) problems.push(`Agenda item ${n} needs a title, or remove it.`)
    if (a.end && !a.start) problems.push(`Agenda item ${n} has an end time and no start time.`)
    if (a.end && a.end === a.start) problems.push(`Agenda item ${n} ends when it starts.`)
    if (a.day !== null && !draft.dates[a.day]) problems.push(`Agenda item ${n} is on a day that is no longer one of the dates.`)
  }
  if (draft.ticketTypes.length === 0) problems.push('Add at least one ticket type.')
  for (const [i, t] of draft.ticketTypes.entries()) {
    const n = i + 1
    if (!t.name.trim()) problems.push(`Ticket ${n} needs a name.`)
    if (t.kind === 'paid' && !(parsePence(t.price) ?? 0)) problems.push(`Ticket ${n} needs a price.`)
    if (t.kind === 'donation' && t.minDonation && parsePence(t.minDonation) === null) problems.push(`Ticket ${n}: the least to give is not a price.`)
    if (t.quantity && !/^\d+$/.test(t.quantity)) problems.push(`Ticket ${n}: the quantity is not a number.`)
  }
  const codes = new Set<string>()
  for (const [i, p] of draft.promoCodes.entries()) {
    const n = i + 1
    const code = p.code.trim().toUpperCase()
    if (!/^[A-Z0-9][A-Z0-9-]{1,29}$/.test(code)) problems.push(`Promo code ${n} needs 2 to 30 letters, digits or dashes.`)
    if (codes.has(code)) problems.push(`Promo code ${code} is listed twice.`)
    codes.add(code)
    const value = p.kind === 'amount' ? parsePence(p.value) : /^\d+$/.test(p.value) ? Number(p.value) : null
    if (!value || value <= 0 || (p.kind === 'percent' && value > 100)) problems.push(`Promo code ${n} needs ${p.kind === 'amount' ? 'an amount off' : 'a percentage from 1 to 100'}.`)
    if (p.maxUses && !/^\d+$/.test(p.maxUses)) problems.push(`Promo code ${n}: the number of uses is not a number.`)
    if (p.covered.trim() && !(/^\d+$/.test(p.covered.trim()) && Number(p.covered) >= 1 && Number(p.covered) <= 100))
      problems.push(`Promo code ${n}: tickets covered is a number from 1 to 100, or blank for every ticket.`)
    if (p.limited) {
      const paidIds = new Set(draft.ticketTypes.filter((t) => t.kind === 'paid').map((t) => t.id))
      if (!p.ticketTypeIds.some((id) => paidIds.has(id))) problems.push(`Promo code ${n}: tick the tickets it is for, or choose every paid ticket.`)
    }
  }
  const min = Number(draft.minPerOrder)
  const max = Number(draft.maxPerOrder)
  if (!Number.isInteger(min) || min < 1 || min > 100) problems.push('The fewest tickets per order must be from 1 to 100.')
  if (!Number.isInteger(max) || max < 1 || max > 100) problems.push('The most tickets per order must be from 1 to 100.')
  if (Number.isInteger(min) && Number.isInteger(max) && max < min) problems.push('The most tickets per order is fewer than the fewest.')
  if (draft.opensAt.date && !localIso(draft.opensAt.date, draft.opensAt.time || '00:00')) problems.push('Registration opens on a day that is not a date.')
  if (draft.closesAt.date && !localIso(draft.closesAt.date, draft.closesAt.time || '23:59')) problems.push('Registration closes on a day that is not a date.')
  for (const l of draft.paymentLinks) {
    if (!/^https:\/\/\S+$/i.test(l.url.trim())) problems.push(`The payment link "${l.label || l.url}" must start with https://`)
  }
  return problems
}

/**
 * Save the draft: the event row, then its dates, ticket types and promo
 * codes brought into step (rows gone from the draft are deleted, which the
 * database refuses for a date or a ticket type with orders). Returns the
 * event's id. The status is left as it is; publishing is its own step.
 */
export async function saveRegistrationEvent(draft: EventDraft, existing: RegistrationEventFull | null): Promise<string> {
  const problems = draftProblems(draft)
  if (problems.length) throw new Error(problems[0])
  const dates = datesOf(draft)
  if (typeof dates === 'string') throw new Error(dates)

  const row = {
    slug: draft.slug,
    title: draft.title.trim(),
    description: draft.description.trim() || null,
    image_path: draft.imagePath,
    image_focus_x: Math.min(100, Math.max(0, Math.round(draft.imageFocus.x))),
    image_focus_y: Math.min(100, Math.max(0, Math.round(draft.imageFocus.y))),
    date_mode: draft.dateMode,
    location_name: draft.attendance === 'online' ? null : draft.locationName.trim() || null,
    address: draft.attendance === 'online' ? null : draft.address.trim() || null,
    latitude: draft.attendance === 'online' ? null : draft.latitude,
    longitude: draft.attendance === 'online' ? null : draft.longitude,
    registration_opens_at: draft.opensAt.date ? localIso(draft.opensAt.date, draft.opensAt.time || '00:00') : null,
    registration_closes_at: draft.closesAt.date ? localIso(draft.closesAt.date, draft.closesAt.time || '23:59') : null,
    min_per_order: Number(draft.minPerOrder),
    max_per_order: Number(draft.maxPerOrder),
    payment_links: draft.paymentLinks.map((l) => ({ label: l.label.trim() || 'Pay online', url: l.url.trim() })),
    payment_accounts: draft.paymentAccounts,
    payment_use_church_giving: draft.useChurchGiving,
    payment_note: draft.paymentNote.trim() || null,
    allow_pay_at_reception: draft.allowPayAtReception,
    add_to_diary: draft.addToDiary,
    attendance: draft.attendance,
    join_url: draft.attendance === 'in_person' ? null : draft.joinUrl.trim() || null,
    join_details: draft.attendance === 'in_person' ? null : draft.joinDetails.trim() || null,
  }

  // Nothing is written until what is being taken away is known to be free
  // of registrations. The database refuses too, but only at the end, in
  // its own words, with the event's other changes already made.
  const keptDates = new Set(draft.dates.map((d) => d.id).filter((id): id is string => !!id))
  const keptTypes = new Set(draft.ticketTypes.filter((t) => !t.isNew).map((t) => t.id))
  if (existing) {
    const goneTypes = existing.ticketTypes.filter((t) => !keptTypes.has(t.id))
    if (goneTypes.length > 0) {
      const { data, error } = await supabase
        .from('registration_order_tickets')
        .select('ticket_type_id')
        .in('ticket_type_id', goneTypes.map((t) => t.id))
        .limit(1)
      if (error) throw error
      const used = (data as { ticket_type_id: string }[] | null)?.[0]
      if (used) {
        const t = goneTypes.find((x) => x.id === used.ticket_type_id)
        throw new Error(`“${t?.name ?? 'That ticket'}” has registrations on it, so it cannot be removed. Set how many there are to what is sold instead.`)
      }
    }
    const goneDates = existing.dates.filter((d) => !keptDates.has(d.id))
    if (goneDates.length > 0) {
      const { data, error } = await supabase
        .from('registration_orders')
        .select('date_id')
        .in('date_id', goneDates.map((d) => d.id))
        .limit(1)
      if (error) throw error
      const used = (data as { date_id: string }[] | null)?.[0]
      if (used) {
        const d = goneDates.find((x) => x.id === used.date_id)
        throw new Error(`${d ? whenWords(d.starts_at, d.ends_at) : 'That date'} has registrations on it, so it cannot be removed.`)
      }
    }
  }

  let eventId: string
  if (existing) {
    const { error } = await supabase.from('registration_events').update(row).eq('id', existing.event.id)
    if (error) throw error
    eventId = existing.event.id
  } else {
    const { data, error } = await supabase
      .from('registration_events')
      .insert({ ...row, created_by: (await supabase.auth.getUser()).data.user?.id ?? null })
      .select('id')
      .single()
    if (error) throw error
    eventId = (data as { id: string }).id
  }

  // Dates.
  for (const d of existing?.dates ?? []) {
    if (!keptDates.has(d.id)) {
      const { error } = await supabase.from('registration_event_dates').delete().eq('id', d.id)
      if (error) throw error
    }
  }
  // Each date's id, in the draft's order: an agenda item names its day by it.
  const dateIds: string[] = []
  for (const [i, d] of draft.dates.entries()) {
    const values = { event_id: eventId, starts_at: dates[i].starts, ends_at: dates[i].ends, label: dates[i].label, sort_order: i }
    if (d.id) {
      const { error } = await supabase.from('registration_event_dates').update(values).eq('id', d.id)
      if (error) throw error
      dateIds.push(d.id)
    } else {
      const { data, error } = await supabase.from('registration_event_dates').insert(values).select('id').single()
      if (error) throw error
      dateIds.push((data as { id: string }).id)
    }
  }

  // The agenda (0303): what is gone from the draft is deleted, the rest is
  // written in the order it stands. After the dates, because an item may
  // name one — and an item on a removed date went with it just above.
  const agenda = agendaToSave(draft)
  const keptAgenda = new Set(agenda.map((a) => a.id).filter((id): id is string => !!id))
  const removedDates = new Set((existing?.dates ?? []).filter((d) => !keptDates.has(d.id)).map((d) => d.id))
  for (const a of existing?.agenda ?? []) {
    // One on a date just removed has already gone with it: the database took it.
    if (!keptAgenda.has(a.id) && !(a.date_id && removedDates.has(a.date_id))) {
      const { error } = await supabase.from('registration_event_agenda').delete().eq('id', a.id)
      if (error) throw error
    }
  }
  for (const [i, a] of agenda.entries()) {
    const values = {
      event_id: eventId,
      date_id: a.day === null ? null : (dateIds[a.day] ?? null),
      sort_order: i,
      title: a.title.trim(),
      details: a.details.trim() || null,
      starts: a.start || null,
      ends: a.start && a.end ? a.end : null,
    }
    const { error } = a.id
      ? await supabase.from('registration_event_agenda').update(values).eq('id', a.id)
      : await supabase.from('registration_event_agenda').insert(values)
    if (error) throw error
  }

  // Ticket types. A new one is inserted with the id the draft gave it, which
  // is how a promo code can already name it.
  for (const t of existing?.ticketTypes ?? []) {
    if (!keptTypes.has(t.id)) {
      const { error } = await supabase.from('registration_ticket_types').delete().eq('id', t.id)
      if (error) throw error
    }
  }
  const typeIds: string[] = []
  for (const [i, t] of draft.ticketTypes.entries()) {
    const values = {
      event_id: eventId,
      name: t.name.trim(),
      description: t.description.trim() || null,
      kind: t.kind,
      price_pence: t.kind === 'paid' ? (parsePence(t.price) ?? 0) : 0,
      min_donation_pence: t.kind === 'donation' && t.minDonation ? parsePence(t.minDonation) : null,
      quantity: t.quantity.trim() === '' ? null : Number(t.quantity),
      sort_order: i,
    }
    const { error } = t.isNew
      ? await supabase.from('registration_ticket_types').insert({ id: t.id, ...values })
      : await supabase.from('registration_ticket_types').update(values).eq('id', t.id)
    if (error) throw error
    typeIds.push(t.id)
  }

  // Promo codes.
  const keptPromos = new Set(draft.promoCodes.map((p) => p.id).filter((id): id is string => !!id))
  for (const p of existing?.promoCodes ?? []) {
    if (!keptPromos.has(p.id)) {
      const { error } = await supabase.from('registration_promo_codes').delete().eq('id', p.id)
      if (error) throw error
    }
  }
  const knownTypes = new Set(typeIds)
  for (const p of draft.promoCodes) {
    const values = {
      event_id: eventId,
      code: p.code.trim().toUpperCase(),
      kind: p.kind,
      value: p.kind === 'amount' ? (parsePence(p.value) ?? 0) : Number(p.value),
      ticket_type_ids: p.limited ? p.ticketTypeIds.filter((id) => knownTypes.has(id)) : [],
      max_uses: p.maxUses.trim() === '' ? null : Number(p.maxUses),
      tickets_covered: p.covered.trim() === '' ? null : Number(p.covered),
      active: p.active,
    }
    const { error } = p.id
      ? await supabase.from('registration_promo_codes').update(values).eq('id', p.id)
      : await supabase.from('registration_promo_codes').insert(values)
    if (error) throw error
  }

  return eventId
}

/** Draft → published → closed, and the diary brought into step. */
export async function setRegistrationStatus(event: Pick<RegistrationEvent, 'id' | 'slug'>, status: EventStatus): Promise<void> {
  const { error } = await supabase.from('registration_events').update({ status }).eq('id', event.id)
  if (error) throw error
  await syncRegistrationDiary(event)
}

export async function syncRegistrationDiary(event: Pick<RegistrationEvent, 'id' | 'slug'>): Promise<void> {
  const { error } = await supabase.rpc('registration_sync_diary', { p_event: event.id, p_register_url: registerUrl(event.slug) })
  if (error) throw error
}

/**
 * Delete an event and everything on it. Its orders go first, on purpose:
 * an order's tickets point at their ticket type and an order at its date,
 * and the event's own cascade reaches those tables before it reaches the
 * orders (0246 made the two links wait until commit, but the order of
 * work here is right whatever the database does).
 *
 * Then its files (0287). The rows go by themselves — the messages people
 * sent with them — but a payment screenshot and the event's picture are
 * files in storage, which the database cannot remove; left to itself a
 * deleted event kept every receipt it was ever sent. Which files were
 * its is read before the rows go, and they are removed after, so an
 * event that refuses to be deleted keeps its files. Removing them is
 * best effort here: the event is gone either way, and whatever this
 * misses `sweepRegistrationFiles` finds later.
 */
export async function deleteRegistrationEvent(id: string): Promise<void> {
  const [proofs, event] = await Promise.all([
    supabase.from('registration_orders').select('proof_path').eq('event_id', id).not('proof_path', 'is', null),
    supabase.from('registration_events').select('image_path').eq('id', id).maybeSingle(),
  ])
  const orders = await supabase.from('registration_orders').delete().eq('event_id', id)
  if (orders.error) throw orders.error
  const { error } = await supabase.from('registration_events').delete().eq('id', id)
  if (error) throw error
  const receipts = (proofs.data ?? []).flatMap((r) => (r.proof_path ? [r.proof_path as string] : []))
  const picture = event.data?.image_path as string | null | undefined
  await removeRegistrationFiles([
    ...receipts.map((name) => ({ bucket: REGISTRATION_PROOFS_BUCKET, name })),
    ...(picture ? [{ bucket: REGISTRATION_IMAGES_BUCKET, name: picture }] : []),
  ])
}

type StoredFile = { bucket: string; name: string }

/** Remove files through the Storage API, a bucket at a time. Never throws: returns how many went. */
async function removeRegistrationFiles(files: readonly StoredFile[]): Promise<number> {
  let gone = 0
  for (const bucket of new Set(files.map((f) => f.bucket))) {
    const names = files.filter((f) => f.bucket === bucket).map((f) => f.name)
    try {
      const { data, error } = await supabase.storage.from(bucket).remove(names)
      if (!error) gone += data?.length ?? 0
    } catch {
      // Left for the sweep.
    }
  }
  return gone
}

/**
 * Remove the receipts and pictures that nothing points at any more (0287):
 * a deleted event's, an anonymised order's, a picture or receipt that was
 * replaced. The database names them (`registration_orphan_files`, which
 * answers nothing for somebody who could not remove them, and leaves a
 * file alone for its first day); this takes them away. Quiet by design —
 * it is housekeeping run when the Registrations page opens, and a failure
 * is tried again the next time.
 */
export async function sweepRegistrationFiles(): Promise<number> {
  try {
    const { data, error } = await supabase.rpc('registration_orphan_files')
    if (error || !Array.isArray(data)) return 0
    const files = data.flatMap((row: unknown) => {
      const r = (row ?? {}) as { bucket?: unknown; name?: unknown }
      return typeof r.bucket === 'string' && typeof r.name === 'string' ? [{ bucket: r.bucket, name: r.name }] : []
    })
    return files.length === 0 ? 0 : await removeRegistrationFiles(files)
  } catch {
    return 0
  }
}

/* ------------------------------------------------------------------ */
/* Messages to the organisers (0287)                                    */
/* ------------------------------------------------------------------ */

export const messageSchema = z.object({
  id: z.string(),
  event_id: z.string(),
  order_id: z.string().nullable(),
  name: z.string(),
  email: z.string(),
  message: z.string(),
  created_at: z.string(),
  handled_at: z.string().nullable(),
  handled_by: z.string().nullable(),
})
export type RegistrationMessage = z.infer<typeof messageSchema>

export const MESSAGE_MAX = 2000

/** Why a message was not taken, as the person who wrote it should hear it. */
export const CONTACT_REFUSALS: Record<string, string> = {
  not_found: 'This event is no longer taking messages.',
  name: 'Please give your name.',
  email: 'That email address doesn’t look right. It should be like name@example.com.',
  message: `Please write your message, in ${MESSAGE_MAX.toLocaleString('en-GB')} characters or fewer.`,
  too_many: 'Several messages have just been sent. Please wait a few minutes before sending another.',
}

/** A refusal the person who wrote the message should read as it is. */
export class ContactRefused extends Error {}

/**
 * Send a message to the people running an event, from its public page or
 * from a ticket. Anybody may; the database checks everything again.
 * Throws with words for the person when it is refused.
 */
export async function sendRegistrationMessage(
  slug: string,
  message: { name: string; email: string; message: string; code?: string | null },
): Promise<void> {
  const { data, error } = await supabase.rpc('registration_contact', {
    p_slug: slug,
    p_name: message.name,
    p_email: message.email,
    p_message: message.message,
    p_code: message.code ?? null,
  })
  if (error) throw error
  const answer = data as { ok?: boolean; reason?: string } | null
  if (!answer?.ok) throw new ContactRefused(CONTACT_REFUSALS[answer?.reason ?? ''] ?? 'That could not be sent. Please try again.')
}

/** An event's messages, newest first. */
export async function fetchRegistrationMessages(eventId: string): Promise<RegistrationMessage[]> {
  const { data, error } = await supabase
    .from('registration_messages')
    .select('id, event_id, order_id, name, email, message, created_at, handled_at, handled_by')
    .eq('event_id', eventId)
    .order('created_at', { ascending: false })
    .limit(500)
  if (error) throw error
  return z.array(messageSchema).parse(data ?? [])
}

/** Put a message away as dealt with, or back as waiting. */
export async function markRegistrationMessage(id: string, handled: boolean): Promise<void> {
  const { error } = await supabase.rpc('registration_message_mark', { p_message: id, p_handled: handled })
  if (error) throw error
}

/** Waiting first, then dealt with; newest first within each. */
export function sortMessages(messages: readonly RegistrationMessage[]): RegistrationMessage[] {
  return [...messages].sort(
    (a, b) => Number(a.handled_at !== null) - Number(b.handled_at !== null) || b.created_at.localeCompare(a.created_at),
  )
}

/** The picture's address, for an <img>: the bucket is public. */
export function registrationImageUrl(path: string | null | undefined): string | null {
  if (!path) return null
  return supabase.storage.from(REGISTRATION_IMAGES_BUCKET).getPublicUrl(path).data.publicUrl
}

export async function uploadRegistrationImage(file: File): Promise<string> {
  const ext = file.type === 'image/png' ? 'png' : file.type === 'image/webp' ? 'webp' : 'jpg'
  const path = `events/${crypto.randomUUID()}.${ext}`
  const { error } = await supabase.storage.from(REGISTRATION_IMAGES_BUCKET).upload(path, file, { contentType: file.type })
  if (error) throw error
  return path
}

/* ------------------------------------------------------------------ */
/* The public pages                                                     */
/* ------------------------------------------------------------------ */

export const publicDateSchema = z.object({
  id: z.string(),
  starts_at: z.string(),
  ends_at: z.string().nullable(),
  label: z.string().nullable(),
  open: z.boolean().optional(),
})
export type PublicDate = z.infer<typeof publicDateSchema>

export const publicTicketTypeSchema = z.object({
  id: z.string(),
  name: z.string(),
  description: z.string().nullable(),
  kind: z.enum(ticketKinds),
  price_pence: z.number(),
  min_donation_pence: z.number().nullable(),
  quantity: z.number().nullable(),
  remaining: z.number().nullable(),
  remaining_by_date: z.record(z.string(), z.number()),
})
export type PublicTicketType = z.infer<typeof publicTicketTypeSchema>

export const locationSchema = z.object({
  name: z.string().nullable(),
  address: z.string().nullable(),
  latitude: z.number().nullable(),
  longitude: z.number().nullable(),
})

/** A line of the agenda as the public page is handed it (0303). */
export const publicAgendaItemSchema = z.object({
  id: z.string(),
  date_id: z.string().nullable(),
  title: z.string(),
  details: z.string().nullable(),
  starts: z.string().nullable(),
  ends: z.string().nullable(),
})
export type PublicAgendaItem = z.infer<typeof publicAgendaItemSchema>

export const publicEventSchema = z.object({
  id: z.string(),
  slug: z.string(),
  title: z.string(),
  description: z.string().nullable(),
  image_path: z.string().nullable(),
  image_focus: imageFocusSchema.optional(),
  attendance: z.enum(['in_person', 'online', 'both']).optional(),
  status: z.enum(['draft', 'published', 'closed']),
  date_mode: z.enum(['all', 'choose']),
  location: locationSchema,
  opens_at: z.string().nullable(),
  closes_at: z.string().nullable(),
  open: z.boolean(),
  closed_reason: z.enum(['draft', 'closed', 'not_yet', 'over', 'cancelled']).nullable(),
  cancelled_at: z.string().nullable().optional(),
  cancel_note: z.string().nullable().optional(),
  min_per_order: z.number(),
  max_per_order: z.number(),
  allow_pay_at_reception: z.boolean(),
  payment_note: z.string().nullable(),
  dates: z.array(publicDateSchema),
  ticket_types: z.array(publicTicketTypeSchema),
  // Absent from a database that has not had 0303: an event with no agenda.
  agenda: z.array(publicAgendaItemSchema).optional().default([]),
  logo_path: z.string().nullable(),
})
export type PublicEvent = z.infer<typeof publicEventSchema>

/**
 * The agenda as it is read: one block for each day that has something on
 * it, the event's days in their own order, and before them whatever is on
 * no day in particular. An event whose agenda names no day at all is one
 * block with no heading.
 */
export interface AgendaDay {
  /** The date it is on; null is each day, or an event with one. */
  date: PublicDate | null
  items: PublicAgendaItem[]
}

export function agendaDays(agenda: readonly PublicAgendaItem[], dates: readonly PublicDate[]): AgendaDay[] {
  const known = new Set(dates.map((d) => d.id))
  // A day that is no longer one of the dates reads as no day, rather than vanish.
  const general = agenda.filter((a) => !a.date_id || !known.has(a.date_id))
  const days: AgendaDay[] = []
  if (general.length > 0) days.push({ date: null, items: general })
  for (const date of dates) {
    const items = agenda.filter((a) => a.date_id === date.id)
    if (items.length > 0) days.push({ date, items })
  }
  return days
}

/**
 * The agenda as a ticket shows it.
 *
 * A ticket for the whole event shows the whole agenda, a day at a time. A
 * ticket for one date — an event where people pick one — shows that day:
 * what is on it and what is on every day, as one list in the order it was
 * arranged, with no day headings, because the ticket has already said
 * which day it is for. What is on the other days is not this ticket's.
 */
export function agendaForTicket(
  agenda: readonly PublicAgendaItem[],
  dates: { booked: PublicDate | null; all: readonly PublicDate[] },
): { agenda: PublicAgendaItem[]; dates: PublicDate[] } {
  if (!dates.booked) return { agenda: [...agenda], dates: [...dates.all] }
  const day = dates.booked.id
  return {
    agenda: agenda.filter((a) => !a.date_id || a.date_id === day).map((a) => (a.date_id ? { ...a, date_id: null } : a)),
    dates: [dates.booked],
  }
}

/** The key a ticket keeps its event's public page under: the agenda reads it, and so does the team's way back (StaffBackBar). */
export const ticketEventKey = (slug: string) => ['ticket-agenda', slug] as const

export async function fetchPublicEvent(slug: string): Promise<PublicEvent | null> {
  const { data, error } = await supabase.rpc('registration_public_event', { p_slug: slug })
  if (error) throw error
  if (!data) return null
  return publicEventSchema.parse(data)
}

export const promoCheckSchema = z.union([
  z.object({ ok: z.literal(false) }),
  z.object({
    ok: z.literal(true),
    code: z.string(),
    kind: z.enum(['amount', 'percent']),
    value: z.number(),
    ticket_type_ids: z.array(z.string()),
    /** How many of the order's tickets it covers, the dearest first (0296). Null, or not said: every ticket. */
    tickets_covered: z.number().nullable().optional(),
  }),
])
export type PromoCheck = z.infer<typeof promoCheckSchema>

export async function checkPromoCode(slug: string, code: string): Promise<PromoCheck> {
  const { data, error } = await supabase.rpc('registration_promo_check', { p_slug: slug, p_code: code })
  if (error) throw error
  return promoCheckSchema.parse(data ?? { ok: false })
}

export interface OrderLine {
  ticket_type_id: string
  quantity: number
  attendee_names: string[]
  donation_pence?: number
}

export interface OrderRequest {
  name: string
  email: string
  phone: string
  date_id: string | null
  promo_code: string
  /**
   * The token of the invitation link the page was opened with (0295), when
   * it still works. Left out — not sent empty — when there is none.
   */
  invite?: string
  lines: OrderLine[]
  /** The trap for bots: a person never sees it, so it stays empty. */
  website: string
}

/**
 * What an invitation link takes off (0295): like a code, but worked out on
 * only as many of the order's tickets as it covers, the dearest first.
 */
export interface InviteDiscount {
  kind: 'amount' | 'percent'
  value: number
  /** Empty: every paid ticket type. */
  ticket_type_ids: string[]
  tickets_covered: number
}

/**
 * What registering answers. Usually the order's code, and the page goes to
 * its ticket. For an order made by an invitation kept to one address
 * (0297) there is no code: `byEmail` says the ticket has gone to that
 * address instead, which is the one place only the invitee can open.
 * Neither: the trap for bots, which says yes and does nothing.
 */
export interface RegisterAnswer {
  code: string | null
  byEmail: boolean
}

export async function registerForEvent(slug: string, order: OrderRequest): Promise<RegisterAnswer> {
  const { data, error } = await supabase.rpc('registration_register', { p_slug: slug, p_order: order })
  if (error) throw error
  const answer = data as { code?: string | null; by_email?: boolean | null } | null
  return { code: answer?.code ?? null, byEmail: answer?.by_email === true }
}

/**
 * What a discount comes to on the tickets it applies to: `prices` is one
 * price a ticket, already kept to the ticket types it is for. Worked out
 * on as many as it covers, the dearest first (null: all of them), and
 * rounded as the database rounds — `(… / 100.0)::int` — because a page
 * that says £2.99 for what the database charges £3.00 is a page nobody
 * trusts. The one sum, for registering (orderTotals) and for a code put
 * on afterwards (lib/promoLater).
 */
export function discountOn(prices: readonly number[], off: { kind: 'amount' | 'percent'; value: number; tickets_covered: number | null }): number {
  const covered = off.tickets_covered === null ? prices : [...prices].sort((a, b) => b - a).slice(0, Math.max(0, off.tickets_covered))
  const discountable = covered.reduce((sum, price) => sum + price, 0)
  return off.kind === 'amount' ? Math.min(off.value, discountable) : Math.round((discountable * off.value) / 100)
}

/**
 * Money on an event's live registrations, told apart. Waiving a payment
 * used to be added to "received", so £30 let go read as £30 in the bank.
 */
export interface OrderMoney {
  /** Marked received: money that came in. */
  received: number
  /** Let go by the church. Not money. */
  waived: number
  /** Awaiting, or reported and not yet confirmed. */
  toCome: number
  /** What came in and what is still to come. */
  expected: number
}
export function orderMoney(orders: readonly { status: string; total_pence: number; payment_status: string }[]): OrderMoney {
  const sum = (statuses: string[]) => orders.filter((o) => o.status === 'confirmed' && statuses.includes(o.payment_status)).reduce((n, o) => n + o.total_pence, 0)
  const received = sum(['received'])
  const toCome = sum(['awaiting', 'reported'])
  return { received, waived: sum(['waived']), toCome, expected: received + toCome }
}

/**
 * The tickets wanted, priced as the database will price them.
 *
 * An invitation, when there is one, takes the place of the code — the two
 * are never both taken (registration_register drops the code). Either is
 * worked out on its `tickets_covered` dearest tickets when it says a
 * number (an invitation always does; a code may, 0296), and on every
 * ticket it applies to when it does not.
 */
export function orderTotals(
  types: PublicTicketType[],
  lines: OrderLine[],
  promo: PromoCheck | null,
  invite: InviteDiscount | null = null,
): { quantity: number; subtotal: number; discount: number; total: number } {
  // What takes money off, if anything: the invitation, or else the code.
  const off = invite ?? (promo?.ok ? { kind: promo.kind, value: promo.value, ticket_type_ids: promo.ticket_type_ids, tickets_covered: promo.tickets_covered ?? null } : null)
  let quantity = 0
  let subtotal = 0
  /** The price of each ticket it could take money off, one a ticket. */
  const eligible: number[] = []
  for (const line of lines) {
    const t = types.find((x) => x.id === line.ticket_type_id)
    if (!t || line.quantity <= 0) continue
    const unit = t.kind === 'free' ? 0 : t.kind === 'paid' ? t.price_pence : (line.donation_pence ?? 0)
    quantity += line.quantity
    subtotal += unit * line.quantity
    if (t.kind === 'paid' && off && (off.ticket_type_ids.length === 0 || off.ticket_type_ids.includes(t.id))) {
      for (let i = 0; i < line.quantity; i++) eligible.push(unit)
    }
  }
  if (!off) return { quantity, subtotal, discount: 0, total: subtotal }
  const discount = discountOn(eligible, off)
  return { quantity, subtotal, discount, total: subtotal - discount }
}

/** How many of a type are left, on a date or overall; null is no limit. */
export function remainingOf(type: PublicTicketType, dateMode: DateMode, dateId: string | null): number | null {
  if (type.quantity === null) return null
  if (dateMode === 'choose') return dateId ? (type.remaining_by_date[dateId] ?? type.quantity) : type.quantity
  return type.remaining ?? type.quantity
}

export const orderTicketSchema = z.object({
  type_name: z.string(),
  kind: z.enum(ticketKinds),
  attendee_name: z.string().nullable(),
  unit_price_pence: z.number(),
})

export const orderViewSchema = z.object({
  code: z.string(),
  status: z.enum(['confirmed', 'cancelled']),
  name: z.string(),
  email: z.string().nullable(),
  phone: z.string().nullable(),
  quantity: z.number(),
  subtotal_pence: z.number(),
  discount_pence: z.number(),
  total_pence: z.number(),
  promo_code: z.string().nullable(),
  /** The order came by an invitation link (0295): its discount is the invitation's, and there is no code to show. */
  invited: z.boolean().nullish().transform((v) => v === true),
  /** A promo code was used (0296). Which one is not said: `promo_code` is null now, a ticket being a page people pass on. */
  promo: z.boolean().nullish().transform((v) => v === true),
  /** A promo code can still be put on this registration (0298): live, awaiting payment, no discount yet, and the event has one. */
  can_use_promo: z.boolean().nullish().transform((v) => v === true),
  payment_status: z.enum(['not_needed', 'awaiting', 'reported', 'received', 'waived']),
  payment_method: z.enum(['paypal', 'bank', 'reception']).nullable(),
  proof_at: z.string().nullable().optional(),
  proof_reference: z.string().nullable().optional(),
  source: z.enum(['online', 'walk_in']).optional(),
  checked_in_at: z.string().nullable(),
  created_at: z.string(),
  can_cancel: z.boolean(),
  /** A refund (0250): owed once the money is in and the order or the event is cancelled. */
  refund_status: z.enum(['owed', 'refunded']).nullable().optional(),
  refund_at: z.string().nullable().optional(),
  /** Paid at reception, so the church needs to know where to send it. */
  // Before 0252 the database answered null, not false, for an order with no
  // refund — and a ticket page that refused null showed "No such ticket" to
  // everyone. Null is still taken, as false.
  refund_details_wanted: z.boolean().nullish().transform((v) => v === true),
  refund_details_sent: z.boolean().nullish().transform((v) => v === true),
  /** The way in to an online event, once the order has nothing left to pay (0249). */
  join: z.object({ url: z.string().nullable(), details: z.string().nullable() }).nullable().optional(),
  /**
   * What became of the email to the address above (0283): nothing to say,
   * on its way, arrived, or bounced. A word this build does not know reads
   * as nothing to say, and so does a database from before the migration.
   */
  email_state: z.enum(['none', 'waiting', 'delivered', 'bounced']).catch('none').default('none'),
  /** It bounced, and this page may put the address right (three times at most). */
  email_can_fix: z.boolean().nullish().transform((v) => v === true),
  tickets: z.array(orderTicketSchema),
  date: publicDateSchema.nullable(),
  event: z.object({
    slug: z.string(),
    title: z.string(),
    image_path: z.string().nullable(),
    image_focus: imageFocusSchema.optional(),
    attendance: z.enum(['in_person', 'online', 'both']).optional(),
    cancelled_at: z.string().nullable().optional(),
    cancel_note: z.string().nullable().optional(),
    status: z.enum(['draft', 'published', 'closed']),
    date_mode: z.enum(['all', 'choose']),
    location: locationSchema,
    allow_pay_at_reception: z.boolean(),
    payment_note: z.string().nullable(),
    dates: z.array(publicDateSchema),
  }),
  payment: z.object({ links: z.array(paymentLinkSchema), accounts: z.array(paymentAccountSchema) }),
  logo_path: z.string().nullable(),
})
export type OrderView = z.infer<typeof orderViewSchema>
export type PaymentStatus = OrderView['payment_status']

export async function fetchOrder(code: string): Promise<OrderView | null> {
  const { data, error } = await supabase.rpc('registration_order_view', { p_code: code })
  if (error) throw error
  if (!data) return null
  return orderViewSchema.parse(data)
}

/**
 * The attendee says how they are paying, and — for a payment made online —
 * that it is done, with the proof (0247): a receipt in the proofs bucket
 * under the order's code, or the payment reference, or both.
 */
export async function reportPayment(
  code: string,
  method: 'paypal' | 'bank' | 'reception',
  done: boolean,
  proof: { path?: string | null; reference?: string | null } = {},
): Promise<void> {
  const { error } = await supabase.rpc('registration_order_payment', {
    p_code: code,
    p_method: method,
    p_done: done,
    p_proof_path: proof.path ?? null,
    p_reference: proof.reference ?? null,
  })
  if (error) throw error
}

export const REGISTRATION_PROOFS_BUCKET = 'registration-proofs'
const PROOF_EXT: Record<string, string> = { 'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp', 'application/pdf': 'pdf' }

/** A receipt, under the ticket's own code; the bucket refuses anything else. Returns its path. */
export async function uploadProof(code: string, file: File): Promise<string> {
  const ext = PROOF_EXT[file.type]
  if (!ext) throw new Error('A screenshot (PNG, JPEG or WebP) or a PDF, please.')
  const path = `${code}/${crypto.randomUUID()}.${ext}`
  const { error } = await supabase.storage.from(REGISTRATION_PROOFS_BUCKET).upload(path, file, { contentType: file.type, upsert: false })
  if (error) throw error
  return path
}

/** A link to a receipt, for whoever runs registrations or works the door; good for ten minutes. */
export async function proofUrl(path: string): Promise<string> {
  const { data, error } = await supabase.storage.from(REGISTRATION_PROOFS_BUCKET).createSignedUrl(path, 600)
  if (error) throw error
  return data.signedUrl
}

export async function cancelOrder(code: string): Promise<void> {
  const { error } = await supabase.rpc('registration_order_cancel', { p_code: code })
  if (error) throw error
}

/**
 * The attendee puts their own address right, from the ticket page (0283).
 * The database takes it only once the email to the address on the order
 * has bounced, and three times at most; the ticket is then sent to it.
 */
export async function fixOrderEmail(code: string, email: string): Promise<void> {
  const { error } = await supabase.rpc('registration_order_fix_email', { p_code: code, p_email: email.trim().toLowerCase() })
  if (error) throw error
}

/** What a payment status says to the attendee and to reception. */
/** Nothing owed on it: free, or the money is in (or waived). */
export const isPaid = (o: { payment_status: PaymentStatus }) => o.payment_status === 'not_needed' || o.payment_status === 'received' || o.payment_status === 'waived'

/** The colour each is said in, wherever it is said: a card's tag, a table's cell. */
export const PAYMENT_TONE: Record<PaymentStatus, 'neutral' | 'orange' | 'blue' | 'green'> = {
  not_needed: 'neutral',
  awaiting: 'orange',
  reported: 'blue',
  received: 'green',
  waived: 'green',
}

export const PAYMENT_WORDS: Record<PaymentStatus, string> = {
  not_needed: 'Nothing to pay',
  awaiting: 'Awaiting payment',
  reported: 'Receipt sent — being checked',
  received: 'Paid',
  waived: 'Paid (waived)',
}

/** "Sat 21 Nov 2026, 6:30 pm – 9:00 pm", in the reader's clock. */
export function whenWords(startsAt: string, endsAt: string | null): string {
  const s = new Date(startsAt)
  const day = s.toLocaleDateString(READER_LOCALE, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })
  const time = (d: Date) => d.toLocaleTimeString(READER_LOCALE, { hour: 'numeric', minute: '2-digit' })
  if (!endsAt) return `${day}, ${time(s)}`
  const e = new Date(endsAt)
  const sameDay = s.toDateString() === e.toDateString()
  return sameDay
    ? `${day}, ${time(s)} – ${time(e)}`
    : `${day}, ${time(s)} – ${e.toLocaleDateString(READER_LOCALE, { weekday: 'short', day: 'numeric', month: 'short' })}, ${time(e)}`
}

/* ------------------------------------------------------------------ */
/* The orders, as whoever runs registrations sees them                  */
/* ------------------------------------------------------------------ */

export const orderRowSchema = z.object({
  id: z.string(),
  code: z.string(),
  date_id: z.string().nullable(),
  name: z.string(),
  email: z.string().nullable(),
  phone: z.string().nullable(),
  quantity: z.number(),
  subtotal_pence: z.number(),
  discount_pence: z.number(),
  total_pence: z.number(),
  promo_code: z.string().nullable(),
  /** The invitation link it came by (0295), if any; lib/registrationInvites has its name. */
  invite_id: z.string().nullable().optional(),
  payment_status: z.enum(['not_needed', 'awaiting', 'reported', 'received', 'waived']),
  payment_method: z.enum(['paypal', 'bank', 'reception']).nullable(),
  status: z.enum(['confirmed', 'cancelled']),
  checked_in_at: z.string().nullable(),
  notes: z.string().nullable(),
  email_sent_at: z.string().nullable().optional(),
  /** What became of the latest email (0283); lib/emailDelivery reads it. Null: none, or sent before it was kept. */
  email_status: z.string().nullable().optional(),
  email_status_at: z.string().nullable().optional(),
  /** Why it did not arrive, in the receiving server's words. */
  email_status_detail: z.string().nullable().optional(),
  /** The address was changed (0283): when, by whom (nobody: the attendee, from the ticket page), and from what. */
  email_changed_at: z.string().nullable().optional(),
  changer: z.object({ first_name: z.string().nullable(), last_name: z.string().nullable() }).nullable().optional(),
  email_before: z.object({ email: z.string().nullable().optional() }).nullable().optional(),
  source: z.enum(['online', 'walk_in']).optional(),
  proof_path: z.string().nullable().optional(),
  proof_reference: z.string().nullable().optional(),
  proof_at: z.string().nullable().optional(),
  received_at: z.string().nullable().optional(),
  received_by: z.string().nullable().optional(),
  receiver: z.object({ first_name: z.string().nullable(), last_name: z.string().nullable() }).nullable().optional(),
  /** Somebody who can see the bank and PayPal said the money arrived (0267): when, and who. */
  payment_verified_at: z.string().nullable().optional(),
  verifier: z.object({ first_name: z.string().nullable(), last_name: z.string().nullable() }).nullable().optional(),
  refund_status: z.enum(['owed', 'refunded']).nullable().optional(),
  refund_at: z.string().nullable().optional(),
  refunder: z.object({ first_name: z.string().nullable(), last_name: z.string().nullable() }).nullable().optional(),
  anonymised_at: z.string().nullable(),
  created_at: z.string(),
  tickets: z.array(z.object({ ticket_type_id: z.string(), attendee_name: z.string().nullable(), unit_price_pence: z.number() })),
  /** Bank details for the refund have come in (0253): when. Null without the Refunds right, which cannot read them. */
  refund_details: z.object({ created_at: z.string() }).nullable().optional(),
  /** Each day it was checked in on (0314): `checked_in_at` above is only the latest. */
  check_ins: z.array(z.object({ on_date: z.string(), checked_in_at: z.string() })).nullable().optional(),
})
export type OrderRow = z.infer<typeof orderRowSchema>

export const ORDER_ROW_COLUMNS =
  'id, code, date_id, name, email, phone, quantity, subtotal_pence, discount_pence, total_pence, promo_code, invite_id, payment_status, payment_method, status, checked_in_at, notes, email_sent_at, email_status, email_status_at, email_status_detail, email_changed_at, changer:profiles!registration_orders_email_changed_by_fkey(first_name, last_name), email_before, source, proof_path, proof_reference, proof_at, received_at, received_by, receiver:profiles!registration_orders_received_by_fkey(first_name, last_name), payment_verified_at, verifier:profiles!registration_orders_payment_verified_by_fkey(first_name, last_name), refund_status, refund_at, refunder:profiles!registration_orders_refund_by_fkey(first_name, last_name), anonymised_at, created_at, tickets:registration_order_tickets(ticket_type_id, attendee_name, unit_price_pence), refund_details:registration_refund_details(created_at), check_ins:registration_check_ins(on_date, checked_in_at)'

/** Every order on an event, newest first. */
export async function fetchRegistrationOrders(eventId: string): Promise<OrderRow[]> {
  const { data, error } = await supabase
    .from('registration_orders')
    .select(ORDER_ROW_COLUMNS)
    .eq('event_id', eventId)
    .order('created_at', { ascending: false })
  if (error) throw error
  return z.array(orderRowSchema).parse(data ?? [])
}

/* ------------------------------------------------------------------ */
/* Running the event: acting on an order, finding one, the accounts     */
/* ------------------------------------------------------------------ */

/**
 * Reception took the money and let them in: both marks in one go, so they
 * are one thing to undo (0281). Each mark still checks its own right.
 */
export async function payAndCheckIn(id: string): Promise<void> {
  const { error } = await supabase.rpc('registration_order_pay_and_check_in', { p_id: id })
  if (error) throw error
}

/** What registration_order_mark() (0245) does to an order. */
export type OrderAction = 'received' | 'waived' | 'awaiting' | 'check_in' | 'undo_check_in' | 'cancel' | 'restore' | 'refunded'

export async function markOrder(id: string, action: OrderAction): Promise<void> {
  const { error } = await supabase.rpc('registration_order_mark', { p_id: id, p_action: action })
  if (error) throw error
}

/**
 * Say a payment arrived in the bank or PayPal, or take that back (0267).
 * Its own right (reg.verify): the Pastor's and the Owner's out of the box.
 * It does not mark the order received; the office does that.
 */
export async function verifyOrderPayment(id: string, verified: boolean): Promise<void> {
  const { error } = await supabase.rpc('registration_order_verify', { p_id: id, p_verified: verified })
  if (error) throw error
}

/** Whether an order has a payment somebody could verify: live, something to pay, not waived. */
export function canBeVerified(o: Pick<OrderRow, 'status' | 'total_pence' | 'payment_status'>): boolean {
  return o.status === 'confirmed' && o.total_pence > 0 && o.payment_status !== 'waived' && o.payment_status !== 'not_needed'
}

/**
 * Said to be paid by the attendee, and by nobody else: no refund is owed
 * on it (0336), and nothing has been found in the account. On a
 * registration that is not going ahead — cancelled, or at a cancelled
 * event — this is a payment somebody has to go and look for, because the
 * attendee's refund waits on it.
 */
export function saidPaidUnconfirmed(o: Pick<OrderRow, 'total_pence' | 'payment_status' | 'payment_verified_at' | 'refund_status'>): boolean {
  return o.payment_status === 'reported' && o.total_pence > 0 && !o.refund_status && !o.payment_verified_at
}

/** Said to be paid — by them or by the office — and not yet verified against the accounts. */
export function wantsVerifying(o: Pick<OrderRow, 'status' | 'total_pence' | 'payment_status' | 'payment_verified_at'>): boolean {
  return canBeVerified(o) && !o.payment_verified_at && (o.payment_status === 'reported' || o.payment_status === 'received')
}

/**
 * The church puts an attendee's address right (0283). Its own right,
 * reg.email. Answers whether it changed: the same address again changes
 * nothing. The email itself is `sendTicketAgain`, which the page holds
 * back while Undo is on offer.
 */
export async function setOrderEmail(id: string, email: string): Promise<boolean> {
  const { data, error } = await supabase.rpc('registration_order_set_email', { p_id: id, p_email: email.trim().toLowerCase() })
  if (error) throw error
  return data === true
}

/** The church's own note on an order; blank clears it. */
export async function setOrderNotes(id: string, notes: string): Promise<void> {
  const { error } = await supabase.rpc('registration_order_note', { p_id: id, p_notes: notes })
  if (error) throw error
}

/**
 * The addresses more than one live registration is under, lower case. One
 * person registering twice — once at full price, once with the code they
 * were meant to use — is how an event comes to expect money that will
 * never arrive. Registrations whose details have been blanked all share
 * one address and are not counted.
 */
export function duplicateEmails(orders: readonly Pick<OrderRow, 'email' | 'status' | 'anonymised_at'>[]): Set<string> {
  const seen = new Map<string, number>()
  for (const o of orders) {
    if (o.status !== 'confirmed' || !o.email || o.anonymised_at) continue
    const key = o.email.trim().toLowerCase()
    seen.set(key, (seen.get(key) ?? 0) + 1)
  }
  return new Set([...seen].filter(([, n]) => n > 1).map(([email]) => email))
}

/** A live registration under an address another live one is under too. */
export function sharesAnEmail(o: Pick<OrderRow, 'email' | 'status' | 'anonymised_at'>, duplicates: ReadonlySet<string>): boolean {
  return o.status === 'confirmed' && !o.anonymised_at && !!o.email && duplicates.has(o.email.trim().toLowerCase())
}

/** A way of paying, as the office reads it. `paypal` is whatever the event's online link is. */
export const METHOD_WORDS: Record<NonNullable<OrderRow['payment_method']>, string> = { paypal: 'Online link', bank: 'Bank transfer', reception: 'At reception' }

/**
 * The event's orders as sheets for the accounts: every order, every
 * ticket, and the sums — so an event can be deleted once the books have
 * what they need. Money in pounds, as numbers.
 */
export function buildRegistrationWorkbook(
  full: RegistrationEventFull,
  orders: OrderRow[],
  /** Each invitation link's name by its id (0295), for the orders that came by one. */
  inviteNames: Record<string, string> = {},
): ExportSheet[] {
  const { event, dates, ticketTypes } = full
  const money = (pence: number) => Math.round(pence) / 100
  const stamp = (iso: string | null) => (iso ? new Date(iso).toLocaleString(READER_LOCALE, { dateStyle: 'medium', timeStyle: 'short' }) : '')
  const typeName = (id: string) => ticketTypes.find((t) => t.id === id)?.name ?? 'Ticket'
  const dateWords = (id: string | null) => {
    const d = dates.find((x) => x.id === id)
    return d ? whenWords(d.starts_at, d.ends_at) : event.date_mode === 'all' ? 'All dates' : ''
  }
  const statusWords = (o: OrderRow) => (o.status === 'cancelled' ? 'Cancelled' : 'Registered')
  const confirmed = orders.filter((o) => o.status === 'confirmed')
  // Who came on which day (0314): a column a day, for an event checked in on more than one.
  const days = checkInDays(orders)
  const dayColumns = days.length > 1 ? days : []
  const inOn = (o: OrderRow, day: string) => stamp(checkInsOf(o).find((c) => c.on_date === day)?.checked_in_at ?? null)

  const ordersSheet: ExportSheet = {
    name: 'Orders',
    columns: [
      { label: 'Code', width: 14 },
      { label: 'Name', width: 24 },
      { label: 'Email', width: 28 },
      { label: 'Email status', width: 20 },
      { label: 'Phone', width: 16 },
      { label: 'Date', width: 30 },
      { label: 'Tickets', width: 8 },
      { label: 'Subtotal (£)', width: 12 },
      { label: 'Discount (£)', width: 12 },
      { label: 'Promo code', width: 12 },
      { label: 'Invitation', width: 22 },
      { label: 'Total (£)', width: 10 },
      { label: 'Payment', width: 30 },
      { label: 'Paid by', width: 14 },
      { label: 'Status', width: 11 },
      { label: 'Checked in', width: 20 },
      ...dayColumns.map((day) => ({ label: `In: ${checkInDayName(day, dates)}`, width: 20 })),
      { label: 'Registered', width: 20 },
      { label: 'How', width: 10 },
      { label: 'Received at', width: 20 },
      { label: 'Received by', width: 20 },
      { label: 'Receipt reference', width: 20 },
      { label: 'Verified at', width: 20 },
      { label: 'Verified by', width: 20 },
      { label: 'Refund', width: 12 },
      { label: 'Refunded at', width: 20 },
      { label: 'Refunded by', width: 20 },
      { label: 'Notes', width: 40 },
    ],
    rows: orders.map((o) => [
      o.code,
      o.name,
      o.email ?? '',
      deliveryWord(o),
      o.phone ?? '',
      dateWords(o.date_id),
      o.quantity,
      money(o.subtotal_pence),
      money(o.discount_pence),
      o.promo_code ?? '',
      o.invite_id ? (inviteNames[o.invite_id] ?? 'Invitation') : '',
      money(o.total_pence),
      PAYMENT_WORDS[o.payment_status],
      o.payment_method ? METHOD_WORDS[o.payment_method] : '',
      statusWords(o),
      stamp(o.checked_in_at),
      ...dayColumns.map((day) => inOn(o, day)),
      stamp(o.created_at),
      o.source === 'walk_in' ? 'At the door' : 'Online',
      stamp(o.received_at ?? null),
      receiverName(o),
      o.proof_reference ?? '',
      stamp(o.payment_verified_at ?? null),
      verifierName(o),
      o.refund_status === 'owed' ? 'Owed' : o.refund_status === 'refunded' ? 'Refunded' : '',
      stamp(o.refund_at ?? null),
      [o.refunder?.first_name, o.refunder?.last_name].filter(Boolean).join(' '),
      o.notes ?? '',
    ]),
  }

  const ticketsSheet: ExportSheet = {
    name: 'Tickets',
    columns: [
      { label: 'Code', width: 14 },
      { label: 'Booked by', width: 24 },
      { label: 'Ticket type', width: 22 },
      { label: 'Attendee', width: 24 },
      { label: 'Price (£)', width: 10 },
      { label: 'Date', width: 30 },
      { label: 'Status', width: 11 },
    ],
    rows: orders.flatMap((o) => o.tickets.map((t) => [o.code, o.name, typeName(t.ticket_type_id), t.attendee_name ?? '', money(t.unit_price_pence), dateWords(o.date_id), statusWords(o)])),
  }

  const soldOf = (typeId: string) => confirmed.reduce((n, o) => n + o.tickets.filter((t) => t.ticket_type_id === typeId).length, 0)
  const takingsOf = (typeId: string) => confirmed.reduce((n, o) => n + o.tickets.filter((t) => t.ticket_type_id === typeId).reduce((m, t) => m + t.unit_price_pence, 0), 0)
  // Money that came in, money let go, and money still to come — never added together.
  const sums = orderMoney(orders)
  const summarySheet: ExportSheet = {
    name: 'Summary',
    columns: [
      { label: 'Ticket type', width: 24 },
      { label: 'Price', width: 12 },
      { label: 'Sold', width: 8 },
      { label: 'Quantity', width: 10 },
      { label: 'Takings before discounts (£)', width: 26 },
    ],
    rows: [
      ...ticketTypes.map((t) => [t.name, t.kind === 'free' ? 'Free' : t.kind === 'paid' ? money(t.price_pence) : 'Donation', soldOf(t.id), t.quantity ?? 'No limit', money(takingsOf(t.id))]),
      ['', '', '', '', ''],
      ['Registered orders', confirmed.length, '', '', ''],
      ['Tickets', confirmed.reduce((n, o) => n + o.quantity, 0), '', '', ''],
      ...checkInCounts(confirmed).map((c) => [`Checked in: ${checkInDayName(c.day, dates)}`, c.registrations, `${c.people} ${c.people === 1 ? 'person' : 'people'}`, '', '']),
      ['Cancelled orders', orders.length - confirmed.length, '', '', ''],
      ['Expected (£)', money(sums.expected), '', '', ''],
      ['Received (£)', money(sums.received), '', '', ''],
      ['Still to come (£)', money(sums.toCome), '', '', ''],
      ['Waived (£)', money(sums.waived), '', '', ''],
      ['Refunds owed (£)', money(orders.filter((o) => o.refund_status === 'owed').reduce((n, o) => n + o.total_pence, 0)), '', '', ''],
      ['Refunded (£)', money(orders.filter((o) => o.refund_status === 'refunded').reduce((n, o) => n + o.total_pence, 0)), '', '', ''],
      ['Exported', stamp(new Date().toISOString()), '', '', ''],
    ],
  }

  return [ordersSheet, ticketsSheet, summarySheet]
}

/** "registrations-pastors-2026-2026-11-03.xlsx" */
export function registrationExportFileName(slug: string, now: Date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0')
  return `registrations-${slug}-${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}.xlsx`
}

/* ------------------------------------------------------------------ */
/* The ticket by email (0247)                                          */
/* ------------------------------------------------------------------ */

/** What the registration-email function answers. */
export interface TicketMailResult {
  ok: boolean
  /**
   * False when nothing went: sent a moment ago, nothing to send, or not set
   * up. Never said of a resend: that is asked about an address by anybody
   * at all, and answers `{ ok: true }` whatever it found (November 2026).
   */
  sent?: boolean
  reason?: string
}

/**
 * The ticket just made, to the address on it. Nothing waits on this: the
 * ticket page is the ticket, the email only carries its link, so a send
 * that fails is swallowed and "Email me this ticket" is there for later.
 */
export function sendTicketEmail(code: string): Promise<TicketMailResult> {
  return invokeEdgeFunction<TicketMailResult>('registration-email', { kind: 'confirm', code }).catch(() => ({ ok: false, reason: 'failed' }))
}

/**
 * "I have lost my ticket": every live ticket that address holds for the
 * event, to that address — or nothing, with the same answer either way.
 * `ok` means the ask was taken, not that anything was found or sent, so a
 * page must not say "sent": it says "if there is one, it is on its way".
 */
export async function resendTickets(slug: string, email: string): Promise<TicketMailResult> {
  return invokeEdgeFunction<TicketMailResult>('registration-email', { kind: 'resend', slug, email: email.trim().toLowerCase() })
}

/* ------------------------------------------------------------------ */
/* The door (0247)                                                     */
/* ------------------------------------------------------------------ */

export interface WalkInRequest {
  name: string
  email: string
  phone: string
  date_id: string | null
  lines: OrderLine[]
  /** The money was taken at reception. */
  paid: boolean
  /** They are here now. */
  checked_in: boolean
}

/** Somebody at the door who did nothing online: registered, paid or not, here or not. Returns the ticket's code. */
export async function walkIn(eventId: string, order: WalkInRequest): Promise<string> {
  const { data, error } = await supabase.rpc('registration_walk_in', { p_event: eventId, p_order: order })
  if (error) throw error
  const code = (data as { code?: string | null } | null)?.code
  if (!code) throw new Error('The registration was not made.')
  return code
}

/**
 * After the church marks a payment: "your ticket is confirmed", or "we
 * could not match your payment" (0247). The function checks the caller
 * may work the door. Nothing waits on it.
 */
/** Who marked the money received or waived, as the page and the export name them. */
export function receiverName(o: Pick<OrderRow, 'receiver'>): string {
  return [o.receiver?.first_name, o.receiver?.last_name].filter(Boolean).join(' ')
}

/** Who verified the payment against the accounts (0267). */
export function verifierName(o: Pick<OrderRow, 'verifier'>): string {
  return [o.verifier?.first_name, o.verifier?.last_name].filter(Boolean).join(' ')
}

export function notifyPayment(kind: 'paid' | 'unmatched', code: string): Promise<TicketMailResult> {
  return invokeEdgeFunction<TicketMailResult>('registration-email', { kind, code }).catch(() => ({ ok: false, reason: 'failed' }))
}

/**
 * The ticket as it stands, once more, from the church (0283): after an
 * address is put right, or because the first never arrived. The function
 * checks the caller may correct addresses, and does not hold it to the
 * quiet ten minutes.
 */
export function sendTicketAgain(code: string): Promise<TicketMailResult> {
  return invokeEdgeFunction<TicketMailResult>('registration-email', { kind: 'again', code }).catch(() => ({ ok: false, reason: 'failed' }))
}

/** The events the door can work today: published or closed, with a date today or still to come, nearest first. */
/**
 * Checked in today — not just ever. An event over two days has a door on
 * each; a ticket checked in on Friday is a ticket to check in again on
 * Saturday, and the count of who is here is today's.
 */
export function checkedInToday(order: Pick<OrderRow, 'checked_in_at'>, now = new Date()): boolean {
  return !!order.checked_in_at && new Date(order.checked_in_at).toDateString() === now.toDateString()
}

/**
 * "Checked in 6:42 PM" today; "Checked in Fri 6:42 PM" any other day. A
 * time alone on the second day of an event reads as today's door.
 */
export function checkedInWords(at: string, now = new Date()): string {
  const when = new Date(at)
  const time = when.toLocaleTimeString(READER_LOCALE, { hour: 'numeric', minute: '2-digit' })
  if (when.toDateString() === now.toDateString()) return `Checked in ${time}`
  return `Checked in ${when.toLocaleDateString(READER_LOCALE, { weekday: 'short' })} ${time}`
}

export function doorEvents(events: EventSummary[], now = new Date()): EventSummary[] {
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime()
  return events
    .filter((e) => e.status !== 'draft' && !e.cancelled_at && e.last_ends_at !== null && new Date(e.last_ends_at).getTime() >= startOfToday)
    .sort((a, b) => (a.first_starts_at ?? '').localeCompare(b.first_starts_at ?? ''))
}

/** The event happening today, if one is: its first date has started by tonight and its last has not passed. */
export function todaysEvent(events: EventSummary[], now = new Date()): EventSummary | null {
  const endOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1).getTime()
  return doorEvents(events, now).find((e) => e.first_starts_at !== null && new Date(e.first_starts_at).getTime() < endOfToday) ?? null
}

/* ------------------------------------------------------------------ */
/* Calling an event off, and refunds (0250)                            */
/* ------------------------------------------------------------------ */

/** Closed for good; every order kept; the paid ones owe a refund. Returns how many. */
export async function cancelRegistrationEvent(id: string, note: string): Promise<number> {
  const { data, error } = await supabase.rpc('registration_event_cancel', { p_event: id, p_note: note.trim() || null })
  if (error) throw error
  return (data as { owed?: number } | null)?.owed ?? 0
}

export interface RefundDetails {
  account_name: string
  sort_code: string | null
  account_number: string | null
  iban: string | null
  note: string | null
  created_at: string
}

/** Where to send a refund that cannot go back the way it was paid; for whoever runs registrations. */
export async function fetchRefundDetails(orderId: string): Promise<RefundDetails | null> {
  const { data, error } = await supabase
    .from('registration_refund_details')
    .select('account_name, sort_code, account_number, iban, note, created_at')
    .eq('order_id', orderId)
    .maybeSingle()
  if (error) throw error
  return (data as RefundDetails | null) ?? null
}

/** The attendee says where to send it: a UK account, or an IBAN. */
export async function requestRefund(
  code: string,
  details: { account_name: string; sort_code?: string; account_number?: string; iban?: string; note?: string },
): Promise<void> {
  const { error } = await supabase.rpc('registration_refund_request', { p_code: code, p_details: details })
  if (error) throw error
}

/** "20-00-00" from what was stored as six digits. */
export function sortCodeWords(digits: string | null): string {
  return digits && /^\d{6}$/.test(digits) ? `${digits.slice(0, 2)}-${digits.slice(2, 4)}-${digits.slice(4)}` : (digits ?? '')
}

/** "The event is off", to everyone on it with an address; the function checks the caller runs registrations. */
export function notifyEventCancelled(eventId: string): Promise<TicketMailResult> {
  return invokeEdgeFunction<TicketMailResult>('registration-email', { kind: 'event_cancelled', event_id: eventId }).catch(() => ({ ok: false, reason: 'failed' }))
}
