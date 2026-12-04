import { z } from 'zod'
import { formatPhoneInternational } from './phone'

/**
 * The church's "Guest Pastors' To Do Form" (0366), as the app holds it:
 * what it asks, in the form's own order, what each answer may be, and how
 * a filled one reads back. One description, used three times — by the page
 * a guest pastor fills in from their link, with no account; by the sheet
 * the church fills in for a pastor who sent it on paper (0367); and by the
 * visit card that shows whoever keeps the directory what was sent.
 *
 * The headings, the questions and the confirmation are the paper's own
 * words (the Owner sent a picture of it, 3 December 2026: "we aren't
 * collecting all the data as per the image"). Two questions are the app's
 * and not the paper's, kept because whoever meets a train needs them: the
 * flight or train number, and what help with travel would be best.
 *
 * The database cleans and checks every answer again (guest_form_clean(),
 * guest_form_submit()); the checks here are the same ones, said before the
 * form is sent rather than after.
 */

export const TRAVEL_MODES = ['airplane', 'train', 'car', 'other'] as const
export type TravelMode = (typeof TRAVEL_MODES)[number]
export const TRAVEL_LABEL: Record<TravelMode, string> = { airplane: 'Airplane', train: 'Train', car: 'Car', other: 'Other' }

export const STAYS = ['hotel', 'pastors_house', 'member', 'other'] as const
export type Stay = (typeof STAYS)[number]
export const STAY_LABEL: Record<Stay, string> = { hotel: 'Hotel', pastors_house: 'Pastor’s house', member: 'Hosted by a church member', other: 'Other' }

/** The two kinds of help the paper offers, in its words. */
export const ASSIST_LABEL = { assist_booking: 'Booking assistance', assist_local: 'Local transportation (e.g., from airport to accommodation)' } as const

export const DIETS = ['vegetarian', 'non_vegetarian', 'gluten_free', 'allergies'] as const
export type Diet = (typeof DIETS)[number]
export const DIET_LABEL: Record<Diet, string> = { vegetarian: 'Vegetarian', non_vegetarian: 'Non-Vegetarian', gluten_free: 'Gluten-free', allergies: 'Allergies' }

/** What a pastor's other numbers may be (0369). The main one is the paper's "Phone Number" and is none of these. */
export const PHONE_KINDS = ['mobile', 'whatsapp', 'office', 'home', 'other'] as const
export type PhoneKind = (typeof PHONE_KINDS)[number]
export const PHONE_KIND_LABEL: Record<PhoneKind, string> = { mobile: 'Mobile', whatsapp: 'WhatsApp', office: 'Office', home: 'Home', other: 'Other' }
/** How many numbers besides the main one: the database refuses a third. */
export const MORE_PHONES_MOST = 2
export const morePhoneSchema = z.object({
  // A label this page has never heard of is still a number worth showing.
  label: z.enum(PHONE_KINDS).catch('other'),
  number: z.string(),
})
export type MorePhone = z.infer<typeof morePhoneSchema>

/** A list of other numbers as it is sent: the ones with a number, trimmed, two at most. */
export function tidyPhones(list: MorePhone[] | undefined): MorePhone[] {
  return (list ?? [])
    .map((p) => ({ label: p.label, number: p.number.trim() }))
    .filter((p) => p.number !== '')
    .slice(0, MORE_PHONES_MOST)
}

/** What they agree to at the foot of the form: the paper's words, as they are. */
export const CONFIRMATION = 'I confirm that the above information is accurate and authorize the organizing team to arrange my travel and stay based on this information.'

/** The pad a signature is drawn on, in its own units: the database refuses a pen path that leaves it. */
export const SIGNATURE_PAD = { width: 600, height: 160, most: 12000 } as const

export const guestAnswersSchema = z.object({
  full_name: z.string().optional(),
  phone: z.string().optional(),
  /** Their other numbers, each with what it is (0369). */
  more_phones: z.array(morePhoneSchema).optional(),
  email: z.string().optional(),
  home_church: z.string().optional(),
  place: z.string().optional(),
  meeting_times: z.string().optional(),
  /** As their own clock says it: "2026-12-03T14:30". */
  arrival: z.string().optional(),
  /** "19.00 from Newtown": where they are coming from. */
  arrival_from: z.string().optional(),
  departure: z.string().optional(),
  /** "18.00 to Leicester": where they go on to. */
  departure_to: z.string().optional(),
  travel_mode: z.enum(TRAVEL_MODES).optional(),
  travel_other: z.string().optional(),
  travel_details: z.string().optional(),
  assist_booking: z.boolean().optional(),
  assist_local: z.boolean().optional(),
  assist_notes: z.string().optional(),
  accommodation: z.enum(STAYS).optional(),
  accommodation_other: z.string().optional(),
  /** The paper's box, ticked. What they need is `accessibility`. */
  accessibility_needed: z.boolean().optional(),
  accessibility: z.string().optional(),
  special_other: z.string().optional(),
  diet: z.array(z.enum(DIETS)).optional(),
  allergies: z.string().optional(),
  other_needs: z.string().optional(),
  confirmed: z.boolean().optional(),
  signed_name: z.string().optional(),
  signed_on: z.string().optional(),
  /** A signature drawn on the form: the pen's path on SIGNATURE_PAD ("M10 20 L30 40"). */
  signature: z.string().optional(),
})
export type GuestAnswers = z.infer<typeof guestAnswersSchema>

/** The most each written answer may be: the database refuses longer. */
export const ANSWER_MAX: Partial<Record<keyof GuestAnswers, number>> = {
  full_name: 120,
  phone: 30,
  email: 254,
  home_church: 160,
  place: 160,
  arrival_from: 160,
  departure_to: 160,
  meeting_times: 500,
  travel_other: 120,
  travel_details: 300,
  assist_notes: 500,
  accommodation_other: 160,
  accessibility: 500,
  special_other: 500,
  allergies: 500,
  other_needs: 1000,
  signed_name: 120,
}

export interface FormProblem {
  /** The id of the field to go to. */
  spot: keyof GuestAnswers
  text: string
}

const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/

/**
 * An arrival or a departure is a day, with a time where it is known:
 * "2026-12-03T14:30" or "2026-12-03" (0368). Set against each other, a day
 * alone is its start for an arrival and its end for a departure: arriving
 * at ten and leaving "that day" is not leaving before arriving.
 */
function leavesBeforeArriving(a: GuestAnswers): boolean {
  const [from, to] = [a.arrival?.trim(), a.departure?.trim()]
  if (!from || !to) return false
  const at = (v: string, end: boolean) => (v.includes('T') ? v : `${v}T${end ? '23:59' : '00:00'}`)
  return at(to, true) < at(from, false)
}

/** The day and the time of an arrival or departure, apart: what the two boxes on the form hold. */
export function dayAndTime(when: string | undefined): { day: string; time: string } {
  const [day = '', time = ''] = (when ?? '').split('T')
  return { day, time }
}

/** Put back together: the day alone where no time is given, nothing where there is no day. */
export function joinDayAndTime(day: string, time: string): string {
  if (!day) return ''
  return time ? `${day}T${time}` : day
}

/** What stops the form being sent, in the form's order: the same rules the database holds it to. */
export function formProblems(a: GuestAnswers, phoneWrong = false, asksDays = false, otherPhoneWrong = false): FormProblem[] {
  const out: FormProblem[] = []
  const has = (v: string | undefined) => !!v && v.trim() !== ''
  if (!has(a.full_name)) out.push({ spot: 'full_name', text: 'Give your name.' })
  // A number typed and not a number of that country is not "no number": say which it is.
  if (phoneWrong) out.push({ spot: 'phone', text: 'That phone number does not look right for the country chosen.' })
  else if (!has(a.phone) && !has(a.email)) out.push({ spot: 'phone', text: 'Give a phone number or an email, so the church can reach you.' })
  if (has(a.phone) && a.phone!.trim().length < 5) out.push({ spot: 'phone', text: 'That phone number looks too short.' })
  if (otherPhoneWrong) out.push({ spot: 'more_phones', text: 'One of the other phone numbers does not look right for its country.' })
  if (has(a.email) && !EMAIL.test(a.email!.trim())) out.push({ spot: 'email', text: 'That email does not look right.' })
  // The church asked them for the days (0368): the visit takes them from these two.
  if (asksDays && !has(a.arrival)) out.push({ spot: 'arrival', text: 'Give the day you arrive.' })
  if (asksDays && !has(a.departure)) out.push({ spot: 'departure', text: 'Give the day you leave.' })
  if (leavesBeforeArriving(a)) out.push({ spot: 'departure', text: 'Your departure is before your arrival.' })
  if (!a.confirmed) out.push({ spot: 'confirmed', text: 'Tick the confirmation.' })
  if (!has(a.signed_name)) out.push({ spot: 'signed_name', text: 'Type your name to sign.' })
  return out
}

/**
 * What stops the church saving a form it is filling in for a pastor: less
 * than the pastor is held to, because a paper form comes back half filled
 * and the confirmation is not the church's to give.
 */
export function entryProblems(a: GuestAnswers, phoneWrong = false, otherPhoneWrong = false): FormProblem[] {
  const out: FormProblem[] = []
  const has = (v: string | undefined) => !!v && v.trim() !== ''
  if (phoneWrong) out.push({ spot: 'phone', text: 'That phone number does not look right for the country chosen.' })
  if (otherPhoneWrong) out.push({ spot: 'more_phones', text: 'One of the other phone numbers does not look right for its country.' })
  if (has(a.email) && !EMAIL.test(a.email!.trim())) out.push({ spot: 'email', text: 'That email does not look right.' })
  if (leavesBeforeArriving(a)) out.push({ spot: 'departure', text: 'The departure is before the arrival.' })
  if (Object.keys(tidyAnswers(a, 'church')).length === 0) out.push({ spot: 'full_name', text: 'Nothing is filled in yet.' })
  return out
}

/**
 * The answers as they are sent: trimmed, blanks left out, what a choice no
 * longer needs dropped. Filled in by the church, the confirmation and the
 * signature are left out too: they are the pastor's to give.
 */
export function tidyAnswers(a: GuestAnswers, by: 'pastor' | 'church' = 'pastor'): GuestAnswers {
  const out: Record<string, unknown> = {}
  for (const [k, v] of Object.entries(a)) {
    if (typeof v === 'string') {
      if (v.trim() !== '') out[k] = v.trim()
    } else if (Array.isArray(v)) {
      if (v.length) out[k] = v
    } else if (v === true) out[k] = true
  }
  // A row added and left empty is not a number.
  const others = tidyPhones(a.more_phones)
  if (others.length) out.more_phones = others
  else delete out.more_phones
  if (out.travel_mode !== 'other') delete out.travel_other
  if (out.accommodation !== 'other') delete out.accommodation_other
  if (!((out.diet as string[] | undefined) ?? []).includes('allergies')) delete out.allergies
  if (!out.accessibility_needed) delete out.accessibility
  delete out.signed_on
  if (by === 'church') for (const k of ['confirmed', 'signed_name', 'signature']) delete out[k]
  return out as GuestAnswers
}

const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']

/** "Thursday 3 December 2026, 14:30" for "2026-12-03T14:30": their own clock, never moved to ours. */
export function whenWords(local: string | undefined): string | null {
  if (!local) return null
  const [day, time] = local.split('T')
  const [y, m, d] = day.split('-').map(Number)
  if (!y || !m || !d) return null
  // Written out, not left to the device: one phone says "Friday, 4 June" and the next "Friday 4 June".
  const date = `${WEEKDAYS[new Date(y, m - 1, d).getDay()]} ${d} ${MONTHS[m - 1]} ${y}`
  return time ? `${date}, ${time}` : date
}

export interface AnswerSection {
  title: string
  rows: { label: string; value: string }[]
}

/** "Friday 23 August 2026, 19:00, from Newtown": a day and time, and the place that goes with it. */
function journey(when: string | undefined, place: string | undefined, word: 'from' | 'to'): string | null {
  const day = whenWords(when)
  const where = place && place.trim() !== '' ? `${word} ${place.trim()}` : null
  return [day, where].filter(Boolean).join(', ') || null
}

/**
 * A filled form, read back under the paper's own headings and labels. A
 * question nobody answered is left out, and a section with nothing in it too.
 */
export function answerSections(a: GuestAnswers): AnswerSection[] {
  const row = (label: string, value: string | null | undefined) => (value && value.trim() !== '' ? [{ label, value: value.trim() }] : [])
  const help = [a.assist_booking ? 'Booking assistance' : null, a.assist_local ? 'Local transportation' : null].filter(Boolean).join(', ')
  const diet = (a.diet ?? []).filter((d) => d !== 'allergies' || !a.allergies).map((d) => DIET_LABEL[d]).join(', ')
  // A form from before the box (0366) has the words and no tick: the words say it.
  const access = a.accessibility ?? (a.accessibility_needed ? 'Yes' : null)
  const sections: AnswerSection[] = [
    {
      title: 'Personal Information',
      rows: [
        ...row('Full Name', a.full_name),
        ...row('Phone Number', a.phone ? formatPhoneInternational(a.phone) || a.phone : null),
        ...tidyPhones(a.more_phones).flatMap((p) => row(`${PHONE_KIND_LABEL[p.label]} number`, formatPhoneInternational(p.number) || p.number)),
        ...row('Email Address', a.email),
        ...row('Organization Name', a.home_church),
        ...row('Place', a.place),
      ],
    },
    { title: 'Meeting Schedule', rows: row('Preferred Meeting Times', a.meeting_times) },
    {
      title: 'Travel Details',
      rows: [
        ...row('Arrival Date', journey(a.arrival, a.arrival_from, 'from')),
        ...row('Departure Date', journey(a.departure, a.departure_to, 'to')),
        ...row('Preferred Mode of Travel', a.travel_mode ? (a.travel_mode === 'other' && a.travel_other ? a.travel_other : TRAVEL_LABEL[a.travel_mode]) : null),
        ...row('Flight or train number', a.travel_details),
        ...row('Travel Assistance Required', help),
        ...row('About that help', a.assist_notes),
      ],
    },
    {
      title: 'Accommodation Preferences',
      rows: [
        ...row('Type of Accommodation Preferred', a.accommodation ? (a.accommodation === 'other' && a.accommodation_other ? a.accommodation_other : STAY_LABEL[a.accommodation]) : null),
        ...row('Accessibility requirements', access),
        ...row('Other special requests', a.special_other),
      ],
    },
    { title: 'Dietary Requirements', rows: [...row('Dietary Restrictions', diet), ...row('Allergies', a.allergies)] },
    { title: 'Additional Needs or Preferences', rows: row('Other Requirements or Preferences', a.other_needs) },
    {
      title: 'Confirmation',
      rows: a.confirmed ? [...row('Date', a.signed_on ? whenWords(a.signed_on) : null), ...row('Signature', a.signed_name)] : [],
    },
  ]
  return sections.filter((s) => s.rows.length > 0)
}

/** What whoever hosts them most needs at a glance, off a filled form: a line for the top of the card. */
export function answerHeadline(a: GuestAnswers): string {
  const bits = [
    a.arrival ? `Arrives ${whenWords(a.arrival)}` : null,
    a.accommodation ? (a.accommodation === 'other' ? a.accommodation_other : STAY_LABEL[a.accommodation]) : null,
    (a.diet ?? []).length ? (a.diet ?? []).map((d) => DIET_LABEL[d]).join(', ') : null,
  ].filter(Boolean)
  return bits.join(' · ')
}
