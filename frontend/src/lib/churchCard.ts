import { z } from 'zod'
import { supabase } from './supabaseClient'
import { churchToday } from './callSlots'
import { everyRow } from './everyRow'
import { READER_LOCALE } from './readerLocale'

/*
 * The Church Card Tracker (0447): who has the church's bank card, handed on
 * by scanning the other person's code or choosing their name, and theirs only
 * once they say yes. The database moves the card and writes the record; this
 * reads both and works out who had it on a given day.
 */

/** Every query here starts with this, so one live message refreshes them all. */
export const CHURCH_CARD_KEY = ['church-card'] as const

const cardSchema = z.object({
  id: z.string(),
  name: z.string(),
  last_four: z.string(),
  name_on_card: z.string().nullable(),
  safe_name: z.string(),
  in_safe: z.boolean(),
  holder_id: z.string().nullable(),
  holder_name: z.string(),
  held_since: z.string(),
  lost_at: z.string().nullable(),
  lost_by_name: z.string().nullable(),
  active: z.boolean(),
})
const offerSchema = z.object({
  id: z.string(),
  card_id: z.string(),
  kind: z.enum(['scan', 'name', 'claim']),
  from_id: z.string(),
  from_name: z.string(),
  to_id: z.string(),
  to_name: z.string(),
  /** What the card is for, in the words of whoever asked (0448). */
  reason: z.string().nullable(),
})
const eventSchema = z.object({
  id: z.string(),
  seq: z.number(),
  card_id: z.string(),
  at: z.string(),
  kind: z.string(),
  moves: z.boolean(),
  in_safe: z.boolean(),
  person_id: z.string().nullable(),
  person_name: z.string().nullable(),
  from_id: z.string().nullable(),
  from_name: z.string().nullable(),
  by_name: z.string().nullable(),
  note: z.string().nullable(),
})
const purchaseSchema = z.object({
  id: z.string(),
  claim_id: z.string(),
  number: z.number(),
  people: z.array(z.string()),
  spent_on: z.string(),
  amount_pence: z.number(),
  what_for: z.string(),
  status: z.string(),
  receipt: z.boolean(),
})

export type ChurchCard = z.infer<typeof cardSchema>
export type CardOffer = z.infer<typeof offerSchema>
export type CardEvent = z.infer<typeof eventSchema>
export type CardPurchase = z.infer<typeof purchaseSchema>
export interface CardPerson {
  id: string
  name: string
}

// -- reading --------------------------------------------------------------------------------

/** The cards, and any handover waiting for an answer that this person may see. */
export async function fetchCards(): Promise<{ cards: ChurchCard[]; offers: CardOffer[] }> {
  const [cards, offers] = await Promise.all([
    supabase.from('church_cards').select('id, name, last_four, name_on_card, safe_name, in_safe, holder_id, holder_name, held_since, lost_at, lost_by_name, active').order('created_at'),
    supabase.from('church_card_offers').select('id, card_id, kind, from_id, from_name, to_id, to_name, reason'),
  ])
  const error = cards.error ?? offers.error
  if (error) throw error
  return { cards: z.array(cardSchema).parse(cards.data ?? []), offers: z.array(offerSchema).parse(offers.data ?? []) }
}

/** The whole record, every card's: what was bought is set beside whoever had a card that day, whichever card. */
export async function fetchRecord(): Promise<CardEvent[]> {
  const rows = await everyRow((first, last) =>
    supabase.from('church_card_events').select('id, seq, card_id, at, kind, moves, in_safe, person_id, person_name, from_id, from_name, by_name, note').order('seq').range(first, last),
  )
  return z.array(eventSchema).parse(rows)
}

export async function fetchCardPurchases(): Promise<CardPurchase[]> {
  const { data, error } = await supabase.rpc('church_card_purchases')
  if (error) throw error
  return z.array(purchaseSchema).parse(data ?? [])
}

export async function fetchCardPeople(): Promise<CardPerson[]> {
  const { data, error } = await supabase.rpc('church_card_people')
  if (error) throw error
  return z.array(z.object({ id: z.string(), name: z.string() })).parse(data ?? [])
}

// -- doing ----------------------------------------------------------------------------------

async function call(name: string, args: Record<string, unknown>): Promise<unknown> {
  const { data, error } = await supabase.rpc(name, args)
  if (error) throw error
  return data
}

export const myCardCode = async (renew = false) => z.string().parse(await call('my_church_card_code', { p_new: renew }))
export const offerCard = (cardId: string, to: string, reason: string) => call('church_card_offer', { p_card: cardId, p_to: to, p_reason: reason })
export const scanToGive = async (cardId: string, code: string, reason: string) => z.string().parse(await call('church_card_scan', { p_card: cardId, p_code: code, p_reason: reason }))
export const claimCard = async (cardId: string, reason: string) => z.enum(['asked', 'moved']).parse(await call('church_card_claim', { p_card: cardId, p_reason: reason }))
/** `reason` is for a no (0465): it goes into the card's record, and to whoever is told of the no. */
export const answerOffer = (offerId: string, yes: boolean, reason = '') => call('church_card_answer', { p_offer: offerId, p_yes: yes, ...(!yes && reason ? { p_reason: reason } : {}) })
export const cancelOffer = (offerId: string) => call('church_card_cancel', { p_offer: offerId })
export const putInSafe = (cardId: string) => call('church_card_safe', { p_card: cardId, p_in: true, p_reason: null })
export const takeFromSafe = (cardId: string, reason: string) => call('church_card_safe', { p_card: cardId, p_in: false, p_reason: reason })
export const cardLost = (cardId: string, lost: boolean) => call('church_card_lost', { p_card: cardId, p_lost: lost })
export const setCardInUse = (cardId: string, active: boolean) => call('church_card_use', { p_card: cardId, p_active: active })
export const correctCard = (cardId: string, inSafe: boolean, holder: string | null, note: string) =>
  call('church_card_correct', { p_card: cardId, p_in_safe: inSafe, p_holder: holder, p_note: note })
export const rememberHolder = (cardId: string, at: Date, who: { inSafe: boolean; id: string | null; name: string | null }, note: string) =>
  call('church_card_remember', { p_card: cardId, p_at: at.toISOString(), p_in_safe: who.inSafe, p_holder: who.id, p_name: who.name, p_note: note.trim() || null })

export interface CardDraft {
  name: string
  lastFour: string
  nameOnCard: string
  safeName: string
  inSafe: boolean
  holder: string | null
  since: Date | null
}
export const saveCard = (cardId: string | null, d: CardDraft) =>
  call('church_card_save', {
    p_card: cardId, p_name: d.name, p_last_four: d.lastFour, p_name_on_card: d.nameOnCard, p_safe_name: d.safeName,
    p_in_safe: d.inSafe, p_holder: d.holder, p_since: d.since?.toISOString() ?? null,
  })

// -- the code -------------------------------------------------------------------------------

const CODE = /^RIM-CARD-([0-9a-f]{32})$/i

/** What somebody's own code says: nothing anybody else's scanner can open or use. */
export const cardCodeText = (code: string): string => `RIM-CARD-${code}`

/** The code in something scanned, or null for a code that is not one of these. */
export function cardCodeOf(scanned: string): string | null {
  return scanned.trim().match(CODE)?.[1].toLowerCase() ?? null
}

// -- the record -----------------------------------------------------------------------------

/** One turn with the card: from when, and until when (null while they still have it). */
export interface Stay {
  event: CardEvent
  from: string
  until: string | null
}

/**
 * Every turn with one card, first to last. A handover written in from memory
 * is a line written late about an earlier time, so the order is when it
 * happened, and only then when it was written.
 */
export function staysOf(events: CardEvent[], cardId: string): Stay[] {
  const moves = events
    .filter((e) => e.card_id === cardId && e.moves)
    .sort((a, b) => Date.parse(a.at) - Date.parse(b.at) || a.seq - b.seq)
  return moves.map((event, i) => ({ event, from: event.at, until: moves[i + 1]?.at ?? null }))
}

// -- how long it is kept (0448) -------------------------------------------------------------

/** What the Owner may choose, in months; for ever is null. */
export const KEEP_CHOICES = [6, 12, 24, 36, 60, 84, 120]

export function keptWords(months: number | null): string {
  if (months === null) return 'ever'
  const [n, unit] = months % 12 === 0 ? [months / 12, 'year'] : [months, 'month']
  return `${n} ${unit}${n === 1 ? '' : 's'}`
}

/**
 * The lines that go when the record is kept for this long: what `church_card_line_past()` answers in the database.
 * Whoever had the card when the kept time starts stays, so the record never opens with nobody.
 */
export function linesPast(events: CardEvent[], months: number | null, now = new Date()): CardEvent[] {
  if (months === null) return []
  const from = new Date(now)
  from.setUTCMonth(from.getUTCMonth() - months)
  // The 31st of a month with 30 days: the last day of it, as Postgres has it, and not the first of the next.
  if (from.getUTCDate() !== now.getUTCDate()) from.setUTCDate(0)
  const start = new Map([...new Set(events.map((e) => e.card_id))].map((id) => [id, whoHadIt(staysOf(events, id), from)?.event.id]))
  return events.filter((e) => Date.parse(e.at) < from.getTime() && start.get(e.card_id) !== e.id)
}

/** Who had it at a moment; null is before the record begins. */
export function whoHadIt(stays: Stay[], at: Date): Stay | null {
  const t = at.getTime()
  return stays.findLast((s) => Date.parse(s.from) <= t) ?? null
}

/**
 * What was bought during each turn. A claim says a day and not an hour, so on
 * a day the card changed hands it goes to whoever raised it or paid, and where
 * that settles nothing it is left out rather than guessed at.
 */
export function purchasesByStay(stays: Stay[], purchases: CardPurchase[], timeZone: string): { of: Map<string, CardPurchase[]>; loose: CardPurchase[] } {
  const day = (iso: string) => churchToday(new Date(iso), timeZone)
  const days = stays.map((s) => ({ stay: s, from: day(s.from), until: s.until ? day(s.until) : null }))
  const of = new Map<string, CardPurchase[]>()
  const loose: CardPurchase[] = []
  for (const p of purchases) {
    const on = days.filter((d) => !d.stay.event.in_safe && d.from <= p.spent_on && (!d.until || p.spent_on <= d.until)).map((d) => d.stay)
    const theirs = on.filter((s) => s.event.person_id && p.people.includes(s.event.person_id))
    const stay = theirs.at(-1) ?? (on.length === 1 ? on[0] : null)
    if (!stay) loose.push(p)
    else of.set(stay.event.id, [...(of.get(stay.event.id) ?? []), p])
  }
  return { of, loose }
}

/** "In the office safe", from a safe called "The office safe"; any other name as it is given. */
export function inSafeWords(safe: string): string {
  return /^the /i.test(safe) ? `In the ${safe.slice(4)}` : `In the safe: ${safe}`
}

/** The lines whose note is what the card was for, and not why something was put right (0448). */
const ASKED_FOR = new Set(['scan', 'name', 'claim', 'unasked', 'safe_out', 'declined', 'disputed'])

/** What is written under a line: "For: food for Sunday lunch", or the note as it was given. */
export function noteWords(e: CardEvent): string | null {
  if (!e.note) return null
  if (ASKED_FOR.has(e.kind)) return `For: ${e.note}`
  // The app wrote the note on a changed detail; a person wrote why something was put right.
  return e.moves ? `“${e.note}”` : e.note
}

/** How a line came about, in words. */
export function eventWords(e: CardEvent): string {
  const by = e.by_name ?? 'Somebody'
  const who = e.person_name ?? 'somebody'
  const from = e.from_name ?? 'somebody'
  switch (e.kind) {
    case 'start':
      return `The record starts here. Added by ${by}.`
    case 'scan':
      return `${from} scanned their code, and they said yes.`
    case 'name':
      return `${from} chose their name, and they said yes.`
    case 'claim':
      return `They said they had it, and ${from} agreed.`
    case 'unasked':
      return `They said they had it. ${from} was no longer on the card list, so was not asked.`
    case 'safe_in':
      return `${from} put it back.`
    case 'safe_out':
      return 'Taken from the safe.'
    case 'correct':
      return `Put right by ${by}. The tracker had ${from}.`
    case 'memory':
      return `Written in from memory by ${by}.`
    case 'declined':
      return `${who} said they did not have it. It stayed with ${from}.`
    case 'disputed':
      return `${who} said they had it, and ${from} said no.`
    case 'lost':
      return `Reported lost by ${by}.`
    case 'found':
      return `Found, said ${by}.`
    case 'details':
      return `Changed by ${by}.`
    case 'retired':
      return `Put away by ${by}. No longer used.`
    case 'back':
      return `Back in use, said ${by}.`
    default:
      return `Recorded by ${by}.`
  }
}

/** "Sun 27 Dec, 14:05", with the year when it is not this one. On the church's clock. */
export function cardTime(iso: string, timeZone: string, now = new Date()): string {
  const at = new Date(iso)
  const year = (d: Date) => churchToday(d, timeZone).slice(0, 4)
  return `${at.toLocaleDateString(READER_LOCALE, { weekday: 'short', day: 'numeric', month: 'short', ...(year(at) === year(now) ? {} : { year: 'numeric' }), timeZone })}, ${at.toLocaleTimeString(READER_LOCALE, { hour: '2-digit', minute: '2-digit', hour12: false, timeZone })}`
}
