import { z } from 'zod'
import { formatPhoneInternational, splitPhone, type PhoneStatus } from './phone'
import { supabase } from './supabaseClient'
import type { Fault } from './usePutRight'
import type { ExportSheet } from './volunteerExport'

/**
 * People new to the church (0460): the form they fill in on a phone handed
 * to them, or on their own from the church's QR code, and the list the
 * church keeps of them.
 *
 * The form reads nothing about anybody: `newcomer_form_view()` hands back
 * what it says and no more. The list is read through `newcomers_list()`,
 * by whoever may see or keep it.
 */

export const NEWCOMERS_KEY = ['newcomers']
export const NEWCOMER_FORM_KEY = ['newcomer-form']

/** Where the form lives, outside the app's own frame. */
export const FORM_PATH = '/welcome'
/** The form's address: with a pass or the open link's code on the end, or bare for a window that is signed in. */
export const formAddress = (code?: string | null, origin: string = window.location.origin) =>
  `${origin}${FORM_PATH}${code ? `/${encodeURIComponent(code)}` : ''}`

/** The two ways of hearing that the form always ends with, each with a box of its own. The database knows them by these words. */
export const FRIEND = 'Friend'
export const OTHER = 'Other'
/** What the form offers: the church's own choices, then the two it always has. */
export const heardChoices = (own: readonly string[]) => [...own.filter((c) => c !== FRIEND && c !== OTHER), FRIEND, OTHER]
export const heardLabel = (value: string) => (value === FRIEND ? 'A friend' : value)

// ---- what may be answered ----------------------------------------------------------------------

/**
 * The three questions with a short list of answers (0464). The values are the database's own
 * (newcomer_services(), newcomer_contact_ways(), newcomer_age_groups()): change one there and here together.
 */
export const SERVICES = [
  { value: 'english', label: 'English service' },
  { value: 'malayalam', label: 'Malayalam service' },
] as const
export const CONTACT_WAYS = [
  { value: 'call', label: 'Phone call' },
  { value: 'whatsapp', label: 'WhatsApp' },
  { value: 'email', label: 'Email' },
] as const
export const AGE_GROUPS = [
  { value: 'under18', label: 'Under 18' },
  { value: '18-25', label: '18 to 25' },
  { value: '26-35', label: '26 to 35' },
  { value: '36-50', label: '36 to 50' },
  { value: '51-65', label: '51 to 65' },
  { value: 'over65', label: 'Over 65' },
] as const
type Choices = readonly { value: string; label: string }[]

/** An answer in words, or '' for none. One the list no longer has is shown as it is kept. */
export const choiceLabel = (of: Choices, value: string | null | undefined) => (value ? (of.find((c) => c.value === value)?.label ?? value) : '')

const plain = (text: string) => text.toLowerCase().replace(/[^a-z0-9]/g, '')
/** An answer out of a file, by its own word or as the export writes it ("Malayalam service", "malayalam", "Malayalam"), or '' where it is neither. */
export function choiceFromCell(of: Choices, text: string): string {
  const typed = plain(text)
  if (!typed) return ''
  return of.find((c) => typed === plain(c.value) || typed === plain(c.label) || typed === plain(c.label).replace(/service$|call$/, ''))?.value ?? ''
}

/** Whether it was their first visit, with the service they come to where it was not. */
export function visitWords(n: Pick<Newcomer, 'first_visit' | 'attends_service'>): string {
  if (n.first_visit === null || n.first_visit === undefined) return ''
  if (n.first_visit) return 'Yes'
  const service = choiceLabel(SERVICES, n.attends_service)
  return service ? `No, they come to the ${service}` : 'No'
}
/** Whether they may be contacted, and how. */
export function contactWords(n: Pick<Newcomer, 'contact_ok' | 'contact_by'>): string {
  if (n.contact_ok === null || n.contact_ok === undefined) return ''
  if (!n.contact_ok) return 'No'
  const by = choiceLabel(CONTACT_WAYS, n.contact_by)
  return by ? `Yes, by ${by === 'Phone call' ? 'phone call' : by === 'Email' ? 'email' : by}` : 'Yes'
}

// ---- the list ----------------------------------------------------------------------------------

export const SOURCES = ['form', 'link', 'hand', 'import'] as const
export type NewcomerSource = (typeof SOURCES)[number]

const newcomerSchema = z.object({
  id: z.string(),
  registered_on: z.string(),
  first_name: z.string(),
  last_name: z.string().nullable(),
  phone: z.string(),
  /** A second number, where they gave one (0463). */
  phone_2: z.string().nullable().optional(),
  email: z.string().nullable(),
  heard_from: z.string().nullable(),
  referrer: z.string().nullable(),
  other_details: z.string().nullable(),
  location: z.string().nullable(),
  other_church: z.boolean().nullable(),
  /** Null: not recorded. The people brought over from the old site, and anybody typed in by hand. */
  photo_consent: z.boolean().nullable(),
  consent_text: z.string().nullable(),
  consent_at: z.string().nullable(),
  prayer_request: z.string().nullable(),
  source: z.enum(SOURCES),
  taken_by_name: z.string().nullable(),
  created_at: z.string(),
  updated_at: z.string().nullable(),
  /** The six answers of 0464, each of which may be left out. Null: not said. */
  first_visit: z.boolean().nullable().optional(),
  /** Only for somebody whose first visit it was not. */
  attends_service: z.string().nullable().optional(),
  contact_ok: z.boolean().nullable().optional(),
  /** Only for somebody who said yes. */
  contact_by: z.string().nullable().optional(),
  age_group: z.string().nullable().optional(),
  with_children: z.boolean().nullable().optional(),
})
export type Newcomer = z.infer<typeof newcomerSchema>

export async function fetchNewcomers(): Promise<Newcomer[]> {
  const { data, error } = await supabase.rpc('newcomers_list')
  if (error) throw error
  return z.array(newcomerSchema).parse(data ?? [])
}

/** Everybody who registered on one day (0461), the latest first. The prayer request comes empty to whoever holds only that tab. */
export async function fetchNewcomersOn(day: string): Promise<Newcomer[]> {
  const { data, error } = await supabase.rpc('newcomers_on', { p_day: day })
  if (error) throw error
  return z.array(newcomerSchema).parse(data ?? [])
}

const daySchema = z.object({ day: z.string(), people: z.number() })
export type NewcomerDay = z.infer<typeof daySchema>

/** The days anybody registered on, the latest first, with how many. */
export async function fetchNewcomerDays(): Promise<NewcomerDay[]> {
  const { data, error } = await supabase.rpc('newcomers_days')
  if (error) throw error
  return z.array(daySchema).parse(data ?? [])
}

/** A day out of an address (`?day=`), or `today` where it names none there is, or one still to come. */
export function dayOrToday(asked: string | null, today: string): string {
  return asked && dayFromCell(asked) === asked && asked <= today ? asked : today
}

/** The nearest day somebody registered on before this one, and after it: what the arrows go to. `days` is latest first. */
export function daysEitherSide(days: readonly NewcomerDay[], day: string): { earlier: NewcomerDay | null; later: NewcomerDay | null } {
  return { earlier: days.find((d) => d.day < day) ?? null, later: [...days].reverse().find((d) => d.day > day) ?? null }
}

export const fullName = (n: Pick<Newcomer, 'first_name' | 'last_name'>) => [n.first_name, n.last_name].filter(Boolean).join(' ')
/** A number for people to read: with its country where it is a whole one ("+44 7700 900123"), else as it was written. */
export const showPhone = (phone: string | null | undefined) => formatPhoneInternational(phone)
const digits = (text: string) => text.replace(/\D/g, '')
/** A number every way somebody might type it into the search: as kept, its digits alone, and as it is dialled at home (07…). */
export function phoneWords(phone: string | null | undefined): string {
  if (!phone) return ''
  return [...new Set([phone, digits(phone), digits(splitPhone(phone).national)])].join(' ')
}
export const consentWord = (consent: boolean | null) => (consent === null ? 'Not recorded' : consent ? 'Yes' : 'No')
export const yesNo = (value: boolean | null) => (value === null ? '' : value ? 'Yes' : 'No')

/** How they came to be on the list, in a sentence. */
export function sourceWords(n: Pick<Newcomer, 'source' | 'taken_by_name'>): string {
  const by = n.taken_by_name ? ` by ${n.taken_by_name}` : ''
  if (n.source === 'form') return `On a phone handed to them${by}`
  if (n.source === 'link') return 'On their own phone, from the QR code'
  if (n.source === 'hand') return `Typed in${by}`
  return `Brought in from a file${by}`
}

export interface NewcomerFilter {
  /** yyyy-mm-dd, or '' for no edge. */
  from: string
  to: string
  /** '' everybody, 'none' whoever did not say, else one way of hearing. */
  heard: string
}
export const NO_FILTER: NewcomerFilter = { from: '', to: '', heard: '' }

export function filterNewcomers(list: readonly Newcomer[], f: NewcomerFilter): Newcomer[] {
  return list.filter(
    (n) =>
      (!f.from || n.registered_on >= f.from) &&
      (!f.to || n.registered_on <= f.to) &&
      (f.heard === '' || (f.heard === 'none' ? !n.heard_from : n.heard_from === f.heard)),
  )
}

/** The ways of hearing that are on the list, most said first: what the filter offers. */
export function heardOnList(list: readonly Newcomer[]): string[] {
  const counts = new Map<string, number>()
  for (const n of list) if (n.heard_from) counts.set(n.heard_from, (counts.get(n.heard_from) ?? 0) + 1)
  return [...counts].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([name]) => name)
}

/** The list as a sheet, with the columns the church's old site gave and what this one keeps besides. */
export function newcomersSheet(list: readonly Newcomer[]): ExportSheet {
  return {
    name: 'Newcomers',
    columns: [
      { label: 'Date Of Registration', width: 14 },
      { label: 'First Name', width: 18 },
      { label: 'Last Name', width: 18 },
      { label: 'Phone', width: 18 },
      { label: 'Email', width: 30 },
      { label: 'Heard From', width: 14 },
      { label: 'Referrer', width: 20 },
      { label: 'Other Details', width: 26 },
      { label: 'Location', width: 20 },
      { label: 'Member Of Another Church', width: 14 },
      { label: 'Photo Consent', width: 14 },
      { label: 'Prayer Request', width: 40 },
      { label: 'Second Phone', width: 18 },
      { label: 'First Visit', width: 12 },
      { label: 'Service', width: 20 },
      { label: 'May Contact', width: 12 },
      { label: 'Contact By', width: 14 },
      { label: 'Age Group', width: 12 },
      { label: 'Came With Children', width: 14 },
      { label: 'How They Registered', width: 34 },
    ],
    rows: list.map((n) => [
      n.registered_on,
      n.first_name,
      n.last_name ?? '',
      n.phone,
      n.email ?? '',
      n.heard_from ?? '',
      n.referrer ?? '',
      n.other_details ?? '',
      n.location ?? '',
      yesNo(n.other_church),
      consentWord(n.photo_consent),
      n.prayer_request ?? '',
      n.phone_2 ?? '',
      yesNo(n.first_visit ?? null),
      choiceLabel(SERVICES, n.attends_service),
      yesNo(n.contact_ok ?? null),
      choiceLabel(CONTACT_WAYS, n.contact_by),
      choiceLabel(AGE_GROUPS, n.age_group),
      yesNo(n.with_children ?? null),
      sourceWords(n),
    ]),
  }
}
export const exportFileName = (now: Date = new Date()) => `newcomers-${now.toLocaleDateString('en-CA')}.xlsx`

// ---- what somebody gives -----------------------------------------------------------------------

export interface NewcomerAnswers {
  first_name: string
  last_name: string
  phone: string
  /** A second number: empty for none. */
  phone_2: string
  email: string
  heard_from: string
  referrer: string
  other_details: string
  location: string
  other_church: boolean | null
  photo_consent: boolean
  prayer_request: string
  first_visit: boolean | null
  /** '' for none. Sent only when it was not their first visit. */
  attends_service: string
  contact_ok: boolean | null
  /** '' for none. Sent only when they may be contacted. */
  contact_by: string
  age_group: string
  with_children: boolean | null
  /** Only where somebody keeping the list sets it: the form's own is today. */
  registered_on?: string
}
export const BLANK_ANSWERS: NewcomerAnswers = {
  first_name: '',
  last_name: '',
  phone: '',
  phone_2: '',
  email: '',
  heard_from: '',
  referrer: '',
  other_details: '',
  location: '',
  other_church: null,
  photo_consent: false,
  prayer_request: '',
  first_visit: null,
  attends_service: '',
  contact_ok: null,
  contact_by: '',
  age_group: '',
  with_children: null,
}

/** How long each answer may be, as the database keeps it. */
export const MOST = { first_name: 80, last_name: 80, phone: 30, email: 160, referrer: 120, other_details: 300, location: 120, prayer_request: 2000 } as const

export type AnswerSpot = 'first_name' | 'phone' | 'phone_2' | 'email' | 'registered_on'

/** What the form's two phone boxes say of what is in them (components/PhoneField): checked there against the country chosen. */
export interface PhoneStates {
  phone: PhoneStatus
  phone_2: PhoneStatus
}

const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/

/**
 * What is wrong with what was typed, in the words of whoever is being asked: a newcomer is asked for "your" name,
 * whoever keeps the list for "their" name. `phones` is what the two phone boxes say of themselves; left out, a number
 * is taken as it is written.
 */
export function answerFaults(a: NewcomerAnswers, whose: 'your' | 'their' = 'your', phones?: PhoneStates): Fault<AnswerSpot>[] {
  const faults: Fault<AnswerSpot>[] = []
  const ask = whose === 'your' ? 'Please give your' : 'Give their'
  const first = phones?.phone ?? (a.phone.trim() ? 'valid' : 'empty')
  if (!a.first_name.trim()) faults.push({ spot: 'first_name', text: `${ask} first name.` })
  if (first === 'invalid') faults.push({ spot: 'phone', text: 'That phone number does not look right for the country chosen.' })
  else if (first === 'empty' || !a.phone.trim()) faults.push({ spot: 'phone', text: `${ask} phone number.` })
  if (phones?.phone_2 === 'invalid') faults.push({ spot: 'phone_2', text: 'The second phone number does not look right. Correct it, or take it off.' })
  if (a.email.trim() && !EMAIL.test(a.email.trim())) faults.push({ spot: 'email', text: 'That email address does not look right. Check it, or leave it empty.' })
  // Asked to be emailed, with nowhere to send it.
  else if (!a.email.trim() && a.contact_ok && a.contact_by === 'email')
    faults.push({ spot: 'email', text: whose === 'your' ? 'Give your email address, or choose another way for us to contact you.' : 'Give their email address, or choose another way to contact them.' })
  return faults
}

/** What is sent: trimmed, and only the box that goes with how they heard. */
export function tidyAnswers(a: NewcomerAnswers): Record<string, string | boolean | null> {
  const heard = a.heard_from.trim()
  return {
    first_name: a.first_name.trim(),
    last_name: a.last_name.trim(),
    phone: a.phone.trim(),
    // The same number twice is one number.
    phone_2: digits(a.phone_2) === digits(a.phone) ? '' : a.phone_2.trim(),
    email: a.email.trim(),
    heard_from: heard,
    referrer: heard === FRIEND ? a.referrer.trim() : '',
    other_details: heard === OTHER ? a.other_details.trim() : '',
    location: a.location.trim(),
    other_church: a.other_church,
    photo_consent: a.photo_consent,
    prayer_request: a.prayer_request.trim(),
    first_visit: a.first_visit,
    attends_service: a.first_visit === false ? a.attends_service : '',
    contact_ok: a.contact_ok,
    contact_by: a.contact_ok ? a.contact_by : '',
    age_group: a.age_group,
    with_children: a.with_children,
    ...(a.registered_on ? { registered_on: a.registered_on } : {}),
  }
}

export const answersOf = (n: Newcomer): NewcomerAnswers => ({
  first_name: n.first_name,
  last_name: n.last_name ?? '',
  phone: n.phone,
  phone_2: n.phone_2 ?? '',
  email: n.email ?? '',
  heard_from: n.heard_from ?? '',
  referrer: n.referrer ?? '',
  other_details: n.other_details ?? '',
  location: n.location ?? '',
  other_church: n.other_church,
  photo_consent: n.photo_consent ?? false,
  prayer_request: n.prayer_request ?? '',
  first_visit: n.first_visit ?? null,
  attends_service: n.attends_service ?? '',
  contact_ok: n.contact_ok ?? null,
  contact_by: n.contact_by ?? '',
  age_group: n.age_group ?? '',
  with_children: n.with_children ?? null,
  registered_on: n.registered_on,
})

// ---- the form ----------------------------------------------------------------------------------

const viewSchema = z.object({
  /** person: in the name of whoever started it. link: on their own, from the QR code. */
  way: z.enum(['person', 'link']),
  welcome: z.string(),
  consent: z.string(),
  heard_from: z.array(z.string()),
  asks_prayer: z.boolean(),
})
export type FormView = z.infer<typeof viewSchema>

/** What the form says, or null where it is not open to whoever asks: a link turned off, a pass run out. */
export async function fetchFormView(code: string | null): Promise<FormView | null> {
  const { data, error } = await supabase.rpc('newcomer_form_view', { p_link: code })
  if (error) throw error
  return data ? viewSchema.parse(data) : null
}

/** `id` is made as the form opens, so one press sent twice is one newcomer. */
export async function submitForm(code: string | null, id: string, answers: NewcomerAnswers): Promise<void> {
  const { error } = await supabase.rpc('newcomer_form_submit', { p_link: code, p_id: id, p_answers: tidyAnswers(answers) })
  if (error) throw error
}

/** A pass for the form in this person's name, good for the day: the form opens in a window that may not be signed in. */
export async function fetchFormPass(): Promise<string> {
  const { data, error } = await supabase.rpc('newcomer_form_pass')
  if (error) throw error
  return z.string().parse(data)
}

const settingsSchema = z.object({
  welcome_text: z.string(),
  consent_text: z.string(),
  heard_from: z.array(z.string()),
  asks_prayer: z.boolean(),
  /** The open link's code while the QR code is on. */
  link: z.string().nullable(),
})
export type FormSettings = z.infer<typeof settingsSchema>

export async function fetchFormSettings(): Promise<FormSettings | null> {
  const { data, error } = await supabase.from('newcomer_form').select('welcome_text, consent_text, heard_from, asks_prayer, link').maybeSingle()
  if (error) throw error
  return data ? settingsSchema.parse(data) : null
}

export async function saveFormSettings(s: Pick<FormSettings, 'welcome_text' | 'consent_text' | 'heard_from' | 'asks_prayer'>): Promise<void> {
  const { error } = await supabase.rpc('newcomer_form_save', { p_welcome: s.welcome_text, p_consent: s.consent_text, p_heard: s.heard_from, p_prayer: s.asks_prayer })
  if (error) throw error
}

/** On: a new code, which stops any old one at once. Off: none. */
export async function setFormLink(on: boolean): Promise<string | null> {
  const { data, error } = await supabase.rpc('newcomer_form_link_set', { p_on: on })
  if (error) throw error
  return (data as string | null) ?? null
}

/** The choices as somebody types them, one on a line: each once, and never the two the form always has. */
export function choicesFromText(text: string): string[] {
  const seen = new Set<string>()
  const out: string[] = []
  for (const line of text.split(/[\n,]/)) {
    const choice = line.replace(/\s+/g, ' ').trim().slice(0, 40)
    const key = choice.toLowerCase()
    if (!choice || key === 'friend' || key === 'a friend' || key === 'other' || seen.has(key)) continue
    seen.add(key)
    out.push(choice)
  }
  return out
}

// ---- keeping the list --------------------------------------------------------------------------

export async function saveNewcomer(id: string | null, answers: NewcomerAnswers): Promise<string> {
  const { data, error } = await supabase.rpc('newcomer_save', { p_id: id, p_answers: tidyAnswers(answers) })
  if (error) throw error
  return data as string
}

export async function removeNewcomer(id: string): Promise<void> {
  const { error } = await supabase.rpc('newcomer_remove', { p_id: id })
  if (error) throw error
}

// ---- bringing a file in ------------------------------------------------------------------------

export interface ImportRow {
  first_name: string
  last_name: string
  phone: string
  phone_2: string
  email: string
  heard_from: string
  referrer: string
  other_details: string
  location: string
  other_church: boolean | null
  prayer_request: string
  first_visit: boolean | null
  attends_service: string
  contact_ok: boolean | null
  contact_by: string
  age_group: string
  with_children: boolean | null
  /** yyyy-mm-dd, or '' where the file's day could not be read: the database makes that today. */
  registered_on: string
}

type Column = keyof ImportRow
/** A heading as the church's files have had it, with everything but letters taken out, to the answer it is. */
const HEADINGS: Record<string, Column> = {
  dateofregistration: 'registered_on',
  registrationdate: 'registered_on',
  registeredon: 'registered_on',
  registered: 'registered_on',
  date: 'registered_on',
  firstname: 'first_name',
  name: 'first_name',
  fullname: 'first_name',
  lastname: 'last_name',
  surname: 'last_name',
  phone: 'phone',
  phonenumber: 'phone',
  mobile: 'phone',
  mobilenumber: 'phone',
  secondphone: 'phone_2',
  secondnumber: 'phone_2',
  secondaryphone: 'phone_2',
  secondarynumber: 'phone_2',
  otherphone: 'phone_2',
  othernumber: 'phone_2',
  alternatephone: 'phone_2',
  phonetwo: 'phone_2',
  email: 'email',
  emailaddress: 'email',
  heardfrom: 'heard_from',
  howdidyouhearaboutus: 'heard_from',
  referrer: 'referrer',
  referrername: 'referrer',
  otherdetails: 'other_details',
  details: 'other_details',
  location: 'location',
  wheredoyoucomefrom: 'location',
  memberofanotherchurch: 'other_church',
  memberofotherchurch: 'other_church',
  areyouamemberofanyotherchurch: 'other_church',
  prayerrequest: 'prayer_request',
  prayer: 'prayer_request',
  firstvisit: 'first_visit',
  firsttime: 'first_visit',
  isthisyourfirstvisit: 'first_visit',
  service: 'attends_service',
  serviceattended: 'attends_service',
  whichservice: 'attends_service',
  maycontact: 'contact_ok',
  maywecontactyou: 'contact_ok',
  cancontact: 'contact_ok',
  contactby: 'contact_by',
  preferredcontact: 'contact_by',
  howtocontact: 'contact_by',
  agegroup: 'age_group',
  age: 'age_group',
  camewithchildren: 'with_children',
  withchildren: 'with_children',
  children: 'with_children',
}
const YES_NO_COLUMNS = ['other_church', 'first_visit', 'contact_ok', 'with_children'] as const
const CHOICE_COLUMNS = { attends_service: SERVICES, contact_by: CONTACT_WAYS, age_group: AGE_GROUPS } as const
const isYesNo = (c: Column): c is (typeof YES_NO_COLUMNS)[number] => (YES_NO_COLUMNS as readonly string[]).includes(c)
const isChoice = (c: Column): c is keyof typeof CHOICE_COLUMNS => c in CHOICE_COLUMNS

/** What a cell of a spreadsheet may hold once it is read. */
export type Cell = string | number | boolean | Date | null | undefined

const pad = (n: number) => String(n).padStart(2, '0')
const isDay = (y: number, m: number, d: number) => {
  const made = new Date(Date.UTC(y, m - 1, d))
  return y >= 2000 && y <= 2100 && made.getUTCFullYear() === y && made.getUTCMonth() === m - 1 && made.getUTCDate() === d
}

/** A day out of a file: 2024-06-22, 22/06/2024 (the day first, as the church writes it), or a spreadsheet's own date. */
export function dayFromCell(cell: Cell): string {
  if (cell instanceof Date) return Number.isNaN(cell.getTime()) ? '' : `${cell.getUTCFullYear()}-${pad(cell.getUTCMonth() + 1)}-${pad(cell.getUTCDate())}`
  const text = String(cell ?? '').trim()
  const iso = /^(\d{4})-(\d{1,2})-(\d{1,2})/.exec(text)
  if (iso) return isDay(+iso[1], +iso[2], +iso[3]) ? `${iso[1]}-${pad(+iso[2])}-${pad(+iso[3])}` : ''
  const uk = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/.exec(text)
  if (uk) return isDay(+uk[3], +uk[2], +uk[1]) ? `${uk[3]}-${pad(+uk[2])}-${pad(+uk[1])}` : ''
  return ''
}

/**
 * A phone number out of a file. A spreadsheet that took a mobile for a number dropped the 0 it starts with: ten
 * digits beginning with 7 get it back. Everything else is left as it was typed.
 */
export function phoneFromCell(cell: Cell): string {
  const text = String(cell ?? '').replace(/\s+/g, ' ').trim()
  return /^7\d{9}$/.test(text) ? `0${text}` : text
}

const YES = new Set(['yes', 'y', 'true', '1'])
const NO = new Set(['no', 'n', 'false', '0'])

/** The same person twice: their first name, and the end of their phone number, as the database has it. */
export const personKey = (first: string, phone: string) => `${first.trim().toLowerCase()}|${phone.replace(/\D/g, '').slice(-10)}`

export interface ImportPlan {
  /** Everybody the file names who has a first name and a phone number, each once. */
  rows: ImportRow[]
  /** Lines with no first name or no phone number: not taken. */
  unreadable: number
  /** A second line for somebody already in the file. */
  repeated: number
  /** Of `rows`, the people already on the list: the database leaves them as they are. */
  already: number
  /** The headings it found, by what they are: empty when the file has none it knows. */
  found: Column[]
}

/**
 * A file's rows, read into people. The first row is its headings, under any of the names the church's files have
 * used. `known` is how the list spells the ways of hearing, so "Youtube" and "YouTube" are one.
 */
export function planImport(cells: readonly (readonly Cell[])[], onList: readonly Pick<Newcomer, 'first_name' | 'phone'>[] = [], known: readonly string[] = []): ImportPlan {
  const [head, ...body] = cells
  const columns = (head ?? []).map((h) => HEADINGS[String(h ?? '').toLowerCase().replace(/[^a-z]/g, '')])
  const found = columns.filter((c): c is Column => !!c)
  const plan: ImportPlan = { rows: [], unreadable: 0, repeated: 0, already: 0, found }
  if (!found.includes('first_name') || !found.includes('phone')) return plan

  const spelled = new Map([...known, FRIEND, OTHER].map((k) => [k.toLowerCase(), k]))
  const there = new Set(onList.map((n) => personKey(n.first_name, n.phone)))
  const seen = new Set<string>()
  const fullNames = !found.includes('last_name')
  for (const line of body) {
    if (!line.some((c) => String(c ?? '').trim())) continue
    const row: ImportRow = { first_name: '', last_name: '', phone: '', phone_2: '', email: '', heard_from: '', referrer: '', other_details: '', location: '', other_church: null, prayer_request: '', first_visit: null, attends_service: '', contact_ok: null, contact_by: '', age_group: '', with_children: null, registered_on: '' }
    columns.forEach((column, i) => {
      const cell = line[i]
      if (!column || cell === null || cell === undefined) return
      const text = cell instanceof Date ? '' : String(cell).trim()
      if (column === 'registered_on') row.registered_on = dayFromCell(cell)
      else if (column === 'phone' || column === 'phone_2') row[column] = phoneFromCell(cell)
      else if (isYesNo(column)) row[column] = YES.has(text.toLowerCase()) ? true : NO.has(text.toLowerCase()) ? false : null
      else if (isChoice(column)) row[column] = choiceFromCell(CHOICE_COLUMNS[column], text)
      else if (column === 'heard_from') row.heard_from = spelled.get(text.toLowerCase()) ?? text
      else if (column === 'prayer_request') row.prayer_request = text
      else row[column] = text.replace(/\s+/g, ' ')
    })
    // One column for the whole name: the first word is the first name.
    if (fullNames && row.first_name.includes(' ')) {
      const [first, ...rest] = row.first_name.split(' ')
      row.first_name = first
      row.last_name = rest.join(' ')
    }
    if (!row.first_name || !row.phone) {
      plan.unreadable += 1
      continue
    }
    const key = personKey(row.first_name, row.phone)
    if (seen.has(key)) {
      plan.repeated += 1
      continue
    }
    seen.add(key)
    if (there.has(key)) plan.already += 1
    plan.rows.push(row)
  }
  return plan
}

/** A chosen file as rows of cells: a CSV as it is written, a spreadsheet's first sheet. */
export async function readImportFile(file: File): Promise<Cell[][]> {
  if (/\.xlsx$/i.test(file.name)) {
    const { readSheet } = await import('read-excel-file/universal-single-thread')
    return (await readSheet(file)) as Cell[][]
  }
  const { parseCsv } = await import('./givingRecords')
  return parseCsv(await file.text())
}

const importAnswer = z.object({ added: z.number(), already: z.number(), unreadable: z.number() })
export type ImportAnswer = z.infer<typeof importAnswer>

/** Sent a thousand at a time, as the database takes them. Says how many were added and how many were there already. */
export async function importNewcomers(rows: readonly ImportRow[]): Promise<ImportAnswer> {
  const total: ImportAnswer = { added: 0, already: 0, unreadable: 0 }
  for (let at = 0; at < rows.length; at += 1000) {
    const { data, error } = await supabase.rpc('newcomers_import', { p_rows: rows.slice(at, at + 1000) })
    if (error) throw error
    const got = importAnswer.parse(data)
    total.added += got.added
    total.already += got.already
    total.unreadable += got.unreadable
  }
  return total
}
