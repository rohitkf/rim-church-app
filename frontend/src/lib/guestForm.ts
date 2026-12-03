import { z } from 'zod'

/**
 * The church's "Guest Pastors' To Do Form" (0366), as the app holds it:
 * what it asks, in the form's own order, what each answer may be, and how
 * a filled one reads back. One description, used twice — by the page a
 * guest pastor fills in from their link, with no account, and by the visit
 * card that shows whoever keeps the directory what was sent.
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

export const DIETS = ['vegetarian', 'non_vegetarian', 'gluten_free', 'allergies'] as const
export type Diet = (typeof DIETS)[number]
export const DIET_LABEL: Record<Diet, string> = { vegetarian: 'Vegetarian', non_vegetarian: 'Non-vegetarian', gluten_free: 'Gluten-free', allergies: 'Allergies' }

/** What they agree to at the foot of the form. */
export const CONFIRMATION = 'I confirm that the details above are correct, and I will let the church know if anything changes before my visit.'

export const guestAnswersSchema = z.object({
  full_name: z.string().optional(),
  phone: z.string().optional(),
  email: z.string().optional(),
  home_church: z.string().optional(),
  place: z.string().optional(),
  meeting_times: z.string().optional(),
  /** As their own clock says it: "2026-12-03T14:30". */
  arrival: z.string().optional(),
  departure: z.string().optional(),
  travel_mode: z.enum(TRAVEL_MODES).optional(),
  travel_other: z.string().optional(),
  travel_details: z.string().optional(),
  assist_booking: z.boolean().optional(),
  assist_local: z.boolean().optional(),
  assist_notes: z.string().optional(),
  accommodation: z.enum(STAYS).optional(),
  accommodation_other: z.string().optional(),
  accessibility: z.string().optional(),
  special_other: z.string().optional(),
  diet: z.array(z.enum(DIETS)).optional(),
  allergies: z.string().optional(),
  other_needs: z.string().optional(),
  confirmed: z.boolean().optional(),
  signed_name: z.string().optional(),
  signed_on: z.string().optional(),
})
export type GuestAnswers = z.infer<typeof guestAnswersSchema>

/** The most each written answer may be: the database refuses longer. */
export const ANSWER_MAX: Partial<Record<keyof GuestAnswers, number>> = {
  full_name: 120,
  phone: 30,
  email: 254,
  home_church: 160,
  place: 160,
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

/** What stops the form being sent, in the form's order: the same rules the database holds it to. */
export function formProblems(a: GuestAnswers): FormProblem[] {
  const out: FormProblem[] = []
  const has = (v: string | undefined) => !!v && v.trim() !== ''
  if (!has(a.full_name)) out.push({ spot: 'full_name', text: 'Give your name.' })
  if (!has(a.phone) && !has(a.email)) out.push({ spot: 'phone', text: 'Give a phone number or an email, so the church can reach you.' })
  if (has(a.phone) && a.phone!.trim().length < 5) out.push({ spot: 'phone', text: 'That phone number looks too short.' })
  if (has(a.email) && !EMAIL.test(a.email!.trim())) out.push({ spot: 'email', text: 'That email does not look right.' })
  if (has(a.arrival) && has(a.departure) && a.departure! < a.arrival!) out.push({ spot: 'departure', text: 'Your departure is before your arrival.' })
  if (!a.confirmed) out.push({ spot: 'confirmed', text: 'Tick the confirmation.' })
  if (!has(a.signed_name)) out.push({ spot: 'signed_name', text: 'Type your name to sign.' })
  return out
}

/** The answers as they are sent: trimmed, blanks left out, what a choice no longer needs dropped. */
export function tidyAnswers(a: GuestAnswers): GuestAnswers {
  const out: Record<string, unknown> = {}
  for (const [k, v] of Object.entries(a)) {
    if (typeof v === 'string') {
      if (v.trim() !== '') out[k] = v.trim()
    } else if (Array.isArray(v)) {
      if (v.length) out[k] = v
    } else if (v === true) out[k] = true
  }
  if (out.travel_mode !== 'other') delete out.travel_other
  if (out.accommodation !== 'other') delete out.accommodation_other
  if (!((out.diet as string[] | undefined) ?? []).includes('allergies')) delete out.allergies
  delete out.signed_on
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

/**
 * A filled form, read back in the form's own sections. A question nobody
 * answered is left out, and a section with nothing in it too.
 */
export function answerSections(a: GuestAnswers): AnswerSection[] {
  const row = (label: string, value: string | null | undefined) => (value && value.trim() !== '' ? [{ label, value: value.trim() }] : [])
  const help = [a.assist_booking ? 'Booking the travel' : null, a.assist_local ? 'Local transport' : null].filter(Boolean).join(', ')
  const diet = (a.diet ?? []).map((d) => DIET_LABEL[d]).join(', ')
  const sections: AnswerSection[] = [
    {
      title: 'Who they are',
      rows: [...row('Name', a.full_name), ...row('Phone', a.phone), ...row('Email', a.email), ...row('Home church or organisation', a.home_church), ...row('Place', a.place)],
    },
    { title: 'Meeting', rows: row('Preferred meeting times', a.meeting_times) },
    {
      title: 'Travel',
      rows: [
        ...row('Arrival', whenWords(a.arrival)),
        ...row('Departure', whenWords(a.departure)),
        ...row('Travelling by', a.travel_mode ? (a.travel_mode === 'other' && a.travel_other ? a.travel_other : TRAVEL_LABEL[a.travel_mode]) : null),
        ...row('Travel details', a.travel_details),
        ...row('Help needed', help),
        ...row('About that help', a.assist_notes),
      ],
    },
    {
      title: 'Where they stay',
      rows: row('Accommodation', a.accommodation ? (a.accommodation === 'other' && a.accommodation_other ? a.accommodation_other : STAY_LABEL[a.accommodation]) : null),
    },
    { title: 'Special requests', rows: [...row('Accessibility', a.accessibility), ...row('Other', a.special_other)] },
    { title: 'Food', rows: [...row('Diet', diet), ...row('Allergies', a.allergies)] },
    { title: 'Anything else', rows: row('Other needs', a.other_needs) },
    {
      title: 'Confirmation',
      rows: a.confirmed ? row('Signed', [a.signed_name, a.signed_on ? whenWords(a.signed_on) : null].filter(Boolean).join(', ')) : [],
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
