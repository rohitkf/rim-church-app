import { z } from 'zod'
import { supabase } from './supabaseClient'
import { PlainRefusal } from './humanError'
import { LABEL_ORIGIN } from './qrLink'
import { shrinkReceipt } from './expenses'
import { guestAnswersSchema, morePhoneSchema, tidyPhones, type MorePhone, type GuestAnswers } from './guestForm'

/**
 * The directory of guest pastors (0366): every pastor who has visited or
 * is to visit, and under each a card a visit — what they sent on the
 * church's form at the time, and what the church adds: private notes, the
 * services they spoke at, money given, files.
 *
 * Read by whoever holds "Keep the guest pastors directory" (a Pastor and an
 * Admin out of the box, and the Owner); written only through the database's
 * functions. The pastor themself has no account: they fill the form in from
 * a link of their own (FORM_PATH), which lib/guestForm describes.
 */
export const GUEST_PASTORS_KEY = ['guest-pastors'] as const
export const GUEST_BUCKET = 'guest-pastors'

/**
 * Where a visit's form lives — and, once a link has been emailed, a
 * promise: the email says this path. Pinned by guestPastors.test.ts, as
 * the claim's status page and a ticket's are.
 */
export const FORM_PATH = '/guest-form'

/** The form's address for a visit, at the lasting address (see qrLink's LABEL_ORIGIN). */
export function formUrl(token: string, origin: string = LABEL_ORIGIN): string {
  return `${origin.replace(/\/+$/, '')}${FORM_PATH}/${token}`
}

const pastorSchema = z.object({
  id: z.string(),
  number: z.number(),
  title: z.string().nullable(),
  name: z.string(),
  email: z.string().nullable(),
  phone: z.string().nullable(),
  /** Their other numbers, two at most, each with what it is (0369). Never what a returning pastor is matched by. */
  more_phones: z.array(morePhoneSchema).default([]),
  home_church: z.string().nullable(),
  place: z.string().nullable(),
  photo_path: z.string().nullable(),
  notes: z.string().nullable(),
  guest_id: z.string().nullable(),
  /** Registered through the open link and not yet approved (0384): in the waiting list, not the directory. */
  pending: z.boolean().default(false),
  created_at: z.string(),
})
export type GuestPastor = z.infer<typeof pastorSchema>

/**
 * What the church has arranged for a visit (0384), which the pastor sees on
 * their link and in the email that carries it: each a few words of its own,
 * any of them missing.
 */
const planSchema = z.object({
  stay: z.string().optional(),
  contact_name: z.string().optional(),
  contact_phone: z.string().optional(),
  travel: z.string().optional(),
  meals: z.string().optional(),
  schedule: z.string().optional(),
  note: z.string().optional(),
})
export type GuestPlan = z.infer<typeof planSchema>
export type PlanKey = keyof GuestPlan

/** What the sheet asks for, in its order: the key, what it is called, an example, how much it holds, and whether it runs to lines. */
export const PLAN_FIELDS: { key: PlanKey; label: string; hint: string; max: number; lines: boolean }[] = [
  { key: 'stay', label: 'Where they are staying', hint: 'The Grange Hotel, 4 Mill Lane. Check in from 3pm, booked in your name.', max: 600, lines: true },
  { key: 'contact_name', label: 'Who to call', hint: 'Ada Admin', max: 120, lines: false },
  { key: 'contact_phone', label: 'Their number', hint: '07700 900111', max: 30, lines: false },
  { key: 'travel', label: 'Travel and pickup', hint: 'Kofi meets you at Arrivals at 14:30 and drives you to the hotel.', max: 1000, lines: true },
  { key: 'meals', label: 'Meals', hint: 'Dinner on Saturday with the Pastor’s family; lunch after the service on Sunday.', max: 600, lines: true },
  { key: 'schedule', label: 'Also planned', hint: 'Leaders’ meeting, Saturday 10am. Sunday afternoon is free.', max: 2000, lines: true },
  { key: 'note', label: 'A note from the church', hint: 'We are so glad you are coming. Dress is smart casual.', max: 2000, lines: true },
]

/** A service they speak at, as their link has it: when it starts is known where the service has a running order. */
const talkViewSchema = z.object({ on: z.string(), name: z.string(), time: z.string().optional(), topic: z.string().optional() })
export type GuestTalkView = z.infer<typeof talkViewSchema>

/**
 * What the church has arranged, as headed parts in the order somebody
 * arriving needs them; only the parts that have something in them. The same
 * rule as planParts() in the email (supabase/functions/push-notify/
 * guestPastor.ts), which guestPastorEmail.test.ts holds this to: written
 * twice because the function cannot import the app.
 */
export function planParts(plan: GuestPlan | null | undefined, talks: GuestTalkView[], day: (iso: string) => string): { heading: string; lines: string[] }[] {
  const p = plan ?? {}
  const contact = [p.contact_name, p.contact_phone].filter(Boolean).join(', ')
  const split = (text: string | undefined) => (text ?? '').split(/\r?\n/).map((l) => l.trim()).filter(Boolean)
  return [
    { heading: 'When you are speaking', lines: talks.map((t) => `${day(t.on)}${t.time ? `, ${t.time}` : ''}: ${t.name}${t.topic ? ` (${t.topic})` : ''}`) },
    { heading: 'Where you are staying', lines: split(p.stay) },
    { heading: 'Who to call', lines: contact ? [contact] : [] },
    { heading: 'Travel and pickup', lines: split(p.travel) },
    { heading: 'Meals', lines: split(p.meals) },
    { heading: 'Also planned', lines: split(p.schedule) },
    { heading: 'From the church', lines: split(p.note) },
  ].filter((part) => part.lines.length > 0)
}

/** "Sunday 6 June 2027": one day, as the visit's parts have it. */
export function oneDay(iso: string): string {
  const [y, m, d] = iso.slice(0, 10).split('-').map(Number)
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).replace(',', '')
}

const visitSchema = z.object({
  id: z.string(),
  pastor_id: z.string(),
  occasion: z.string().nullable(),
  /** Null while the days are the pastor's to say on the form, and they have not yet (0368). */
  from_date: z.string().nullable(),
  to_date: z.string().nullable(),
  /** The visit takes its days from the arrival and departure on their form. False once the church sets them. */
  days_theirs: z.boolean().default(false),
  token: z.string(),
  answers: guestAnswersSchema.nullable(),
  /** Whoever at the church filled the form in for them (0367). Null: they sent it from their link, or nobody has. */
  answers_by: z.string().nullish(),
  submitted_at: z.string().nullable(),
  answered_at: z.string().nullable(),
  notes: z.string().nullable(),
  maybe_same_as: z.string().nullable(),
  /** What the church has arranged, for the pastor to see (0384). */
  plan: planSchema.nullish(),
  created_at: z.string(),
})
export type GuestVisit = z.infer<typeof visitSchema>

const talkSchema = z.object({ id: z.string(), visit_id: z.string(), service_id: z.string().nullable(), on_date: z.string(), service_name: z.string(), topic: z.string().nullable() })
export type GuestTalk = z.infer<typeof talkSchema>

export const MONEY_KINDS = ['honorarium', 'travel', 'accommodation', 'meals', 'gift', 'other'] as const
export type MoneyKind = (typeof MONEY_KINDS)[number]
export const MONEY_LABEL: Record<MoneyKind, string> = { honorarium: 'Honorarium', travel: 'Travel', accommodation: 'Accommodation', meals: 'Meals', gift: 'Gift', other: 'Other' }

const moneySchema = z.object({ id: z.string(), visit_id: z.string(), kind: z.enum(MONEY_KINDS), amount_pence: z.number(), note: z.string().nullable(), paid_on: z.string().nullable() })
export type GuestMoney = z.infer<typeof moneySchema>

const fileSchema = z.object({ id: z.string(), pastor_id: z.string(), visit_id: z.string().nullable(), path: z.string(), file_name: z.string(), mime: z.string(), bytes: z.number(), created_at: z.string() })
export type GuestFile = z.infer<typeof fileSchema>

const mailSchema = z.object({ id: z.string(), visit_id: z.string().nullable(), kind: z.enum(['invite', 'reminder', 'received', 'plan']), email: z.string(), created_at: z.string(), sent_at: z.string().nullable(), failed: z.string().nullable() })
export type GuestMail = z.infer<typeof mailSchema>

/** A claim raised for them on the guest list (0343), as far as this person may read claims at all. */
const claimSchema = z.object({ id: z.string(), number: z.number(), amount_pence: z.number(), spent_on: z.string(), what_for: z.string(), status: z.string() })
export type GuestClaim = z.infer<typeof claimSchema>

const PASTOR_COLUMNS = 'id, number, title, name, email, phone, more_phones, home_church, place, photo_path, notes, guest_id, pending, created_at'
const VISIT_COLUMNS = 'id, pastor_id, occasion, from_date, to_date, days_theirs, token, answers, answers_by, submitted_at, answered_at, notes, maybe_same_as, plan, created_at'

// ---- reading ---------------------------------------------------------------------------

export interface GuestDirectory {
  pastors: GuestPastor[]
  visits: GuestVisit[]
}

/** Everybody in the directory and every visit: enough for the list, and to find one by anything on it. */
export async function fetchDirectory(): Promise<GuestDirectory> {
  const [pastors, visits] = await Promise.all([
    supabase.from('guest_pastors').select(PASTOR_COLUMNS).order('name'),
    supabase.from('guest_pastor_visits').select(VISIT_COLUMNS).order('from_date', { ascending: false }),
  ])
  for (const r of [pastors, visits]) if (r.error) throw r.error
  return { pastors: z.array(pastorSchema).parse(pastors.data ?? []), visits: z.array(visitSchema).parse(visits.data ?? []) }
}

export interface GuestRecord {
  pastor: GuestPastor
  visits: GuestVisit[]
  talks: GuestTalk[]
  money: GuestMoney[]
  files: GuestFile[]
  mail: GuestMail[]
  claims: GuestClaim[]
  /** Other entries a visit's form pointed at, by id, for "may be the same person as …". */
  others: Record<string, string>
}

/** One pastor and everything under them. Null when they are not in the directory (any more). */
export async function fetchGuestRecord(id: string): Promise<GuestRecord | null> {
  const found = await supabase.from('guest_pastors').select(PASTOR_COLUMNS).eq('id', id).maybeSingle()
  if (found.error) throw found.error
  if (!found.data) return null
  const pastor = pastorSchema.parse(found.data)
  const visitsQ = await supabase.from('guest_pastor_visits').select(VISIT_COLUMNS).eq('pastor_id', id).order('from_date', { ascending: false })
  if (visitsQ.error) throw visitsQ.error
  const visits = z.array(visitSchema).parse(visitsQ.data ?? [])
  const ids = visits.map((v) => v.id)
  const none = Promise.resolve({ data: [], error: null })
  const sameAs = [...new Set(visits.flatMap((v) => (v.maybe_same_as ? [v.maybe_same_as] : [])))]
  const [talks, money, files, mail, claims, others] = await Promise.all([
    ids.length ? supabase.from('guest_pastor_talks').select('id, visit_id, service_id, on_date, service_name, topic').in('visit_id', ids).order('on_date') : none,
    ids.length ? supabase.from('guest_pastor_money').select('id, visit_id, kind, amount_pence, note, paid_on').in('visit_id', ids).order('created_at') : none,
    supabase.from('guest_pastor_files').select('id, pastor_id, visit_id, path, file_name, mime, bytes, created_at').eq('pastor_id', id).order('created_at'),
    ids.length ? supabase.from('guest_pastor_mail').select('id, visit_id, kind, email, created_at, sent_at, failed').in('visit_id', ids).order('created_at', { ascending: false }) : none,
    // Row security hands back only the claims this person may read: none, for somebody who handles no claims.
    pastor.guest_id ? supabase.from('expense_claims').select('id, number, amount_pence, spent_on, what_for, status').eq('owed_guest', pastor.guest_id).order('spent_on') : none,
    sameAs.length ? supabase.from('guest_pastors').select('id, title, name').in('id', sameAs) : none,
  ])
  for (const r of [talks, money, files, mail, claims, others]) if (r.error) throw r.error
  return {
    pastor,
    visits,
    talks: z.array(talkSchema).parse(talks.data ?? []),
    money: z.array(moneySchema).parse(money.data ?? []),
    files: z.array(fileSchema).parse(files.data ?? []),
    mail: z.array(mailSchema).parse(mail.data ?? []),
    claims: z.array(claimSchema).parse(claims.data ?? []),
    others: Object.fromEntries(
      z
        .array(z.object({ id: z.string(), title: z.string().nullable(), name: z.string() }))
        .parse(others.data ?? [])
        .map((o) => [o.id, pastorName(o)]),
    ),
  }
}

/**
 * What the timeline and the overview add to the directory: every service
 * spoken at, every sum written on a visit, and the paid claims raised for
 * somebody on the guest list (row security hands back only the claims this
 * person may read: none, for somebody who handles no claims).
 */
export interface GuestLedger {
  talks: GuestTalk[]
  money: GuestMoney[]
  claims: GuestPaidClaim[]
}
const paidClaimSchema = z.object({ id: z.string(), owed_guest: z.string(), amount_pence: z.number(), spent_on: z.string() })
export type GuestPaidClaim = z.infer<typeof paidClaimSchema>

/** Every row of a table, a thousand at a time: the API hands back no more than that in one answer. */
async function everyRow(table: string, columns: string, narrow: (q: ReturnType<ReturnType<typeof supabase.from>['select']>) => ReturnType<ReturnType<typeof supabase.from>['select']> = (q) => q): Promise<unknown[]> {
  const rows: unknown[] = []
  for (let from = 0; ; from += 1000) {
    const { data, error } = await narrow(supabase.from(table).select(columns)).order('id').range(from, from + 999)
    if (error) throw error
    rows.push(...(data ?? []))
    if ((data ?? []).length < 1000) return rows
  }
}

export async function fetchGuestLedger(): Promise<GuestLedger> {
  const [talks, money, claims] = await Promise.all([
    everyRow('guest_pastor_talks', 'id, visit_id, service_id, on_date, service_name, topic'),
    everyRow('guest_pastor_money', 'id, visit_id, kind, amount_pence, note, paid_on'),
    everyRow('expense_claims', 'id, owed_guest, amount_pence, spent_on', (q) => q.not('owed_guest', 'is', null).in('status', ['paid', 'closed'])),
  ])
  return { talks: z.array(talkSchema).parse(talks), money: z.array(moneySchema).parse(money), claims: z.array(paidClaimSchema).parse(claims) }
}

/** A signed address for a file in the bucket, good for an hour. Null when it cannot be read. */
export async function signedGuestFile(path: string): Promise<string | null> {
  const { data, error } = await supabase.storage.from(GUEST_BUCKET).createSignedUrl(path, 3600)
  return error ? null : data.signedUrl
}

/** The services around a visit, to pick what they spoke at from. */
export async function fetchServicesAround(from: string, to: string): Promise<{ id: string; date: string; service_type: string }[]> {
  const { data, error } = await supabase.from('services').select('id, date, service_type').gte('date', from).lte('date', to).order('date')
  if (error) throw error
  return z.array(z.object({ id: z.string(), date: z.string(), service_type: z.string() })).parse(data ?? [])
}

/** The guest list (0343), to link a pastor to the entry claims are raised for. */
export async function fetchGuestList(): Promise<{ id: string; name: string; title: string | null }[]> {
  const { data, error } = await supabase.from('guests').select('id, name, title').order('name')
  if (error) throw error
  return z.array(z.object({ id: z.string(), name: z.string(), title: z.string().nullable() })).parse(data ?? [])
}

// ---- writing ---------------------------------------------------------------------------

async function call<T = unknown>(fn: string, args: Record<string, unknown>): Promise<T> {
  const { data, error } = await supabase.rpc(fn, args)
  if (error) throw error
  return data as T
}

export interface PastorDraft {
  id: string | null
  title: string
  name: string
  email: string
  phone: string
  /** Their other numbers. Left out, the ones they have stay as they are. */
  more_phones?: MorePhone[]
  home_church: string
  place: string
  notes: string
}

/**
 * What saving a pastor comes back with: the entry saved or made; the one
 * already there with that email or phone (`found`); or, for a name alone,
 * the entries to ask about (`ask`) before making another.
 */
export type SaveAnswer = { id: string; made?: boolean; found?: 'email' | 'phone' } | { ask: string[] }

export const savePastor = (d: PastorDraft, anyway = false) =>
  call<SaveAnswer>('guest_pastor_save', {
    p_id: d.id,
    p_title: d.title,
    p_name: d.name,
    p_email: d.email,
    p_phone: d.phone,
    p_home_church: d.home_church,
    p_place: d.place,
    p_notes: d.notes,
    p_anyway: anyway,
    p_more_phones: d.more_phones ? tidyPhones(d.more_phones) : null,
  })
/** Into Recently deleted with every visit of theirs (0373): put back whole, for as many days as the church keeps the bin. */
export const removePastor = (id: string) => call('guest_pastor_remove', { p_id: id })
export const mergePastors = (keep: string, gone: string) => call('guest_pastor_merge', { p_keep: keep, p_gone: gone })
export const linkGuestList = (id: string, guest: string | null) => call('guest_pastor_link_guest', { p_id: id, p_guest: guest })
export const visitIsDifferent = (visit: string) => call('guest_visit_is_different', { p_id: visit })

export interface VisitDraft {
  id: string | null
  pastor: string
  occasion: string
  /** Null with `ask`: the pastor says the days on the form (0368). */
  from: string | null
  to: string | null
  notes: string
  /** The days are theirs to say: the visit is added without them, and takes them from the form. */
  ask?: boolean
}
export const saveVisit = (v: VisitDraft) =>
  call<string>('guest_visit_save', { p_id: v.id, p_pastor: v.pastor, p_occasion: v.occasion, p_from: v.ask ? null : v.from, p_to: v.ask ? null : v.to, p_notes: v.notes, p_ask: !!v.ask })
/** Into Recently deleted with its form, notes, services, money and files (0373). */
export const removeVisit = (id: string) => call('guest_visit_remove', { p_id: id })
/** Emails the pastor their link: "invite" the first time, "reminder" after. */
export const sendVisitLink = (id: string) => call<'invite' | 'reminder'>('guest_visit_send', { p_id: id })

/** What the church has arranged for a visit (0384): shown to the pastor on their link. An empty plan clears it. */
export const savePlan = (visitId: string, plan: GuestPlan) => call('guest_visit_plan_save', { p_id: visitId, p_plan: plan })
/** Emails the pastor the visit as arranged: the services, the plan, and the link. */
export const sendVisitPlan = (visitId: string) => call('guest_visit_send_plan', { p_id: visitId })
/** Somebody who registered through the open link, looked at and kept (0384). */
export const approvePastor = (id: string) => call('guest_pastor_approve', { p_id: id })

// ---- the open link (0384) ----------------------------------------------------------------

/** Where the open link's page is served. */
export const OPEN_PATH = '/guest-register'
export function openUrl(token: string, origin: string = LABEL_ORIGIN): string {
  return `${origin.replace(/\/+$/, '')}${OPEN_PATH}/${token}`
}
export const GUEST_OPEN_LINK_KEY = [...GUEST_PASTORS_KEY, 'open-link'] as const

/** The open link's token while it is on; null while it is off. */
export async function fetchOpenLink(): Promise<string | null> {
  const { data, error } = await supabase.from('guest_open_link').select('token').maybeSingle()
  if (error) throw error
  return data ? z.object({ token: z.string() }).parse(data).token : null
}
/** On: a new link, and any old one stops working. Off: no link. */
export const setOpenLink = (on: boolean) => call<string | null>('guest_open_link_set', { p_on: on })

export const saveTalk = (t: { id: string | null; visit: string; service: string | null; on: string | null; name: string; topic: string }) =>
  call<string>('guest_talk_save', { p_id: t.id, p_visit: t.visit, p_service: t.service, p_on: t.on, p_service_name: t.name, p_topic: t.topic })
export const removeTalk = (id: string) => call('guest_talk_remove', { p_id: id })

export const saveMoney = (m: { id: string | null; visit: string; kind: MoneyKind; pence: number; note: string; paidOn: string | null }) =>
  call<string>('guest_money_save', { p_id: m.id, p_visit: m.visit, p_kind: m.kind, p_amount_pence: m.pence, p_note: m.note, p_paid_on: m.paidOn })
export const removeMoney = (id: string) => call('guest_money_remove', { p_id: id })

export const PHOTO_TYPES = ['image/jpeg', 'image/png', 'image/webp']
export const FILE_TYPES = [...PHOTO_TYPES, 'application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document']
export const FILE_MAX_BYTES = 10 * 1024 * 1024

const extOf = (type: string, name: string) =>
  type === 'image/jpeg' ? 'jpg' : type === 'image/png' ? 'png' : type === 'image/webp' ? 'webp' : type === 'application/pdf' ? 'pdf' : (name.split('.').pop() ?? 'bin').toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 5) || 'bin'

/** A photo made small enough to keep: a JPEG where shrinking helps, the picture as it is where it does not. */
async function smallPhoto(file: File): Promise<{ body: Blob; ext: string; type: string }> {
  if (!PHOTO_TYPES.includes(file.type)) throw new PlainRefusal('Choose a photo: a JPEG, a PNG or a WebP picture.')
  const body = await shrinkReceipt(file)
  const type = body === file ? file.type : 'image/jpeg'
  if (body.size > FILE_MAX_BYTES) throw new PlainRefusal('That photo is over 10 MB.')
  return { body, ext: extOf(type, file.name), type }
}

/** The church's choice of photo for a pastor: into the bucket under their id, then onto their entry. */
export async function setPastorPhoto(pastorId: string, file: File): Promise<void> {
  const { body, ext, type } = await smallPhoto(file)
  const path = `pastor/${pastorId}/${crypto.randomUUID()}.${ext}`
  const { error: upload } = await supabase.storage.from(GUEST_BUCKET).upload(path, body, { contentType: type })
  if (upload) throw upload
  await call('guest_pastor_set_photo', { p_id: pastorId, p_path: path })
}
export const clearPastorPhoto = (pastorId: string) => call('guest_pastor_set_photo', { p_id: pastorId, p_path: null })

/** A file for a pastor, or for one of their visits: into the bucket, then onto the record. */
export async function addGuestFile(pastorId: string, visitId: string | null, file: File): Promise<void> {
  if (!FILE_TYPES.includes(file.type)) throw new PlainRefusal(`${file.name} is not a picture, a PDF or a Word document.`)
  const body = PHOTO_TYPES.includes(file.type) ? await shrinkReceipt(file) : file
  if (body.size > FILE_MAX_BYTES) throw new PlainRefusal(`${file.name} is over 10 MB.`)
  const type = body === file ? file.type : 'image/jpeg'
  const path = `files/${pastorId}/${crypto.randomUUID()}.${extOf(type, file.name)}`
  const { error: upload } = await supabase.storage.from(GUEST_BUCKET).upload(path, body, { contentType: type })
  if (upload) throw upload
  await call('guest_file_add', { p_pastor: pastorId, p_visit: visitId, p_path: path, p_name: file.name })
}

/** Takes a file off the record, then out of the bucket. */
/**
 * Remove the files of pastors and visits gone for good: out of the directory
 * and out of the bin (0373). A file is removed through storage, not SQL, so
 * the database names them and whoever keeps the directory removes them,
 * quietly, when they open it. Answers how many went.
 */
export async function clearGuestOrphans(): Promise<number> {
  const { data, error } = await supabase.rpc('guest_file_orphans')
  if (error || !Array.isArray(data) || data.length === 0) return 0
  const names = z.array(z.string()).parse(data)
  const { error: gone } = await supabase.storage.from(GUEST_BUCKET).remove(names)
  return gone ? 0 : names.length
}

export async function removeGuestFile(id: string): Promise<void> {
  const path = await call<string | null>('guest_file_remove', { p_id: id })
  if (path) await supabase.storage.from(GUEST_BUCKET).remove([path])
}

// ---- the form, from a link: no account ---------------------------------------------------

const formViewSchema = z.discriminatedUnion('state', [
  z.object({ state: z.literal('closed') }),
  z.object({
    state: z.literal('open'),
    name: z.string(),
    occasion: z.string().nullable(),
    /** Null while the days are theirs to say and they have not yet. */
    from: z.string().nullable(),
    to: z.string().nullable(),
    /** The form must give the day they arrive and the day they leave: the visit takes them (0368). */
    asks_days: z.boolean().default(false),
    sent: z.boolean(),
    /** Filled in for them by the church, and not yet signed and sent by them (0367). */
    by_church: z.boolean().default(false),
    sent_at: z.string().nullable(),
    from_last_time: z.boolean(),
    has_photo: z.boolean(),
    /** What the church has arranged, and the services they speak at (0384). */
    plan: planSchema.nullish(),
    talks: z.array(talkViewSchema).nullish(),
    answers: guestAnswersSchema,
  }),
])
export type GuestFormView = z.infer<typeof formViewSchema>

/** The form behind a link: null for a link that is not one of ours. */
export async function fetchGuestForm(token: string): Promise<GuestFormView | null> {
  if (!/^[0-9a-f]{32}$/.test(token)) return null
  const { data, error } = await supabase.rpc('guest_form_view', { p_token: token })
  if (error) throw error
  return data ? formViewSchema.parse(data) : null
}

/**
 * Their own photo, from the form. Null when it could not be uploaded: the
 * form is sent without it, and the church can add one.
 */
export async function uploadFormPhoto(token: string, file: File): Promise<string | null> {
  try {
    const { body, ext, type } = await smallPhoto(file)
    const path = `form/${token}/${crypto.randomUUID()}.${ext}`
    const { error } = await supabase.storage.from(GUEST_BUCKET).upload(path, body, { contentType: type })
    return error ? null : path
  } catch {
    return null
  }
}

/**
 * The church fills a visit's form in for the pastor (0367): one that came
 * back on paper, or the record of a visit long over. Never over a form the
 * pastor signed and sent, and without the confirmation, which is theirs.
 */
export async function saveVisitAnswers(visitId: string, answers: GuestAnswers): Promise<void> {
  const { error } = await supabase.rpc('guest_visit_answers_save', { p_id: visitId, p_answers: answers })
  if (error) throw error
}

/** Whether a link is the church's open one (0384). */
export async function fetchOpenForm(token: string): Promise<boolean> {
  if (!/^[0-9a-f]{32}$/.test(token)) return false
  const { data, error } = await supabase.rpc('guest_open_view', { p_token: token })
  if (error) throw error
  return !!data
}

/** Register through the open link: answers their own link's token, to come back to. */
export async function submitOpenForm(token: string, answers: GuestAnswers): Promise<string> {
  const { data, error } = await supabase.rpc('guest_open_submit', { p_token: token, p_answers: answers })
  if (error) throw error
  return z.string().parse(data)
}

export async function submitGuestForm(token: string, answers: GuestAnswers, photo: string | null): Promise<void> {
  const { error } = await supabase.rpc('guest_form_submit', { p_token: token, p_answers: answers, p_photo: photo })
  if (error) throw error
}

// ---- words and sums --------------------------------------------------------------------

export const pastorName = (p: Pick<GuestPastor, 'title' | 'name'>) => [p.title, p.name].filter(Boolean).join(' ')

/** Two letters for a pastor with no photo. */
export function pastorInitials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean)
  return ((words[0]?.[0] ?? '') + (words.length > 1 ? words[words.length - 1][0] : '')).toUpperCase() || '··'
}

const dayOf = (iso: string) => {
  const [y, m, d] = iso.slice(0, 10).split('-').map(Number)
  return new Date(y, m - 1, d)
}

/** What a visit is called while its days are still the pastor's to say. */
export const NO_DAYS_YET = 'No days yet'

/**
 * "26 Jan 2026", or "26 to 28 Jan 2026", "30 Jan to 2 Feb 2026": a visit's
 * days, short enough for a card's title. "No days yet" for a visit the
 * pastor has been asked to date and has not (0368).
 */
export function visitDays(from: string | null, to: string | null): string {
  if (!from || !to) return NO_DAYS_YET
  const a = dayOf(from)
  const b = dayOf(to)
  const last = b.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
  if (from.slice(0, 10) === to.slice(0, 10)) return last
  if (a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth()) return `${a.getDate()} to ${last}`
  if (a.getFullYear() === b.getFullYear()) return `${a.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })} to ${last}`
  return `${a.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })} to ${last}`
}

export type VisitWhen = 'coming' | 'now' | 'past'

/** Whether a visit is still to come, on now, or over. `today` is "2026-12-03". One with no days yet is still to come. */
export function visitWhen(v: Pick<GuestVisit, 'from_date' | 'to_date'>, today: string): VisitWhen {
  if (!v.from_date || !v.to_date) return 'coming'
  if (v.to_date < today) return 'past'
  return v.from_date > today ? 'coming' : 'now'
}

export type FormState = 'received' | 'entered' | 'waiting' | 'not_sent' | 'none'

/**
 * Where a visit's form stands: sent back; filled in by the church for
 * them, unsigned; emailed and awaited; not yet
 * sent to them (and still time to); or never filled in, for a visit that
 * is over — one added after the fact, perhaps.
 */
export function formState(v: GuestVisit, mail: GuestMail[], today: string): FormState {
  // By the signature, which only they can give: who filled it in is forgotten when that account goes (0444).
  if (v.answers) return v.answers.signed_name ? 'received' : 'entered'
  if (visitWhen(v, today) === 'past') return 'none'
  return mail.some((m) => m.visit_id === v.id && isLinkMail(m)) ? 'waiting' : 'not_sent'
}

export const FORM_STATE_LABEL: Record<FormState, string> = { received: 'Form received', entered: 'Filled in by the church', waiting: 'Waiting for their form', not_sent: 'Form not sent yet', none: 'No form' }

/** An email that asked for the form: the link, or a reminder of it. Not the thank-you, and not the visit's details (0384). */
const isLinkMail = (m: GuestMail) => m.kind === 'invite' || m.kind === 'reminder'

/** The last time the link was emailed for a visit, and how that went. */
export function lastSend(visitId: string, mail: GuestMail[]): GuestMail | null {
  return mail.find((m) => m.visit_id === visitId && isLinkMail(m)) ?? null
}

/** The last time the visit's details were emailed (0384), and how that went. */
export function lastPlanSend(visitId: string, mail: GuestMail[]): GuestMail | null {
  return mail.find((m) => m.visit_id === visitId && m.kind === 'plan') ?? null
}

/** Neither sent nor refused, and past the day it is tried again for (0443): it did not go, and will not now. */
export function neverWent(mail: GuestMail, now = Date.now()): boolean {
  return !mail.sent_at && !mail.failed && now - new Date(mail.created_at).getTime() > 86_400_000
}

/** What a visit cost that the church wrote down itself, in pence. */
export function moneyTotal(money: GuestMoney[], visitId: string): number {
  return money.filter((m) => m.visit_id === visitId).reduce((n, m) => n + m.amount_pence, 0)
}

/**
 * The claims that belong to a visit: raised for them on the guest list, for
 * a day within the visit or the fortnight either side of it (a ticket is
 * bought before, a claim is often written up after).
 */
export function claimsFor(v: Pick<GuestVisit, 'from_date' | 'to_date'>, claims: GuestClaim[]): GuestClaim[] {
  const shift = (iso: string, days: number) => {
    const d = dayOf(iso)
    d.setDate(d.getDate() + days)
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
  }
  if (!v.from_date || !v.to_date) return []
  const from = shift(v.from_date, -14)
  const to = shift(v.to_date, 14)
  return claims.filter((c) => c.spent_on >= from && c.spent_on <= to)
}

export interface PastorSummary {
  pastor: GuestPastor
  visits: number
  /** The visit on now or next to come; else the last one. */
  nearest: GuestVisit | null
  when: VisitWhen | null
  /** A form has come back with somebody else's email or phone, or a visit that is coming has no form yet. */
  needs: 'merge' | 'form' | null
}

/** The directory as a list: who is coming first (soonest first), then everybody else by their last visit, newest first. */
export function summarise(d: GuestDirectory, today: string): PastorSummary[] {
  const rows = d.pastors.map((pastor): PastorSummary => {
    const mine = d.visits.filter((v) => v.pastor_id === pastor.id)
    // One with no days yet has nothing to be sorted by: after the ones that have.
    const first = (v: GuestVisit) => v.from_date ?? '9999'
    const ahead = mine.filter((v) => visitWhen(v, today) !== 'past').sort((a, b) => first(a).localeCompare(first(b)))
    const nearest = ahead[0] ?? mine[0] ?? null
    return {
      pastor,
      visits: mine.length,
      nearest,
      when: nearest ? visitWhen(nearest, today) : null,
      needs: mine.some((v) => v.maybe_same_as) ? 'merge' : ahead.some((v) => !v.answers) ? 'form' : null,
    }
  })
  const rank = (s: PastorSummary) => (s.when === 'now' ? 0 : s.when === 'coming' ? 1 : s.when === 'past' ? 2 : 3)
  return rows.sort((a, b) => {
    if (rank(a) !== rank(b)) return rank(a) - rank(b)
    if (a.nearest && b.nearest) {
      const [x, y] = [a.nearest.from_date ?? '9999', b.nearest.from_date ?? '9999']
      return a.when === 'past' ? y.localeCompare(x) : x.localeCompare(y)
    }
    return a.pastor.name.localeCompare(b.pastor.name)
  })
}

/** "2026-12-03": today as the church writes it, without a time zone moving it. */
export function todayIso(now: Date = new Date()): string {
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
}

/** "1.2 MB", "340 KB". */
export function fileSize(bytes: number): string {
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
  return `${Math.max(1, Math.round(bytes / 1024))} KB`
}
