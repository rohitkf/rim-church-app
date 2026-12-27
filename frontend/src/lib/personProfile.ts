import { z } from 'zod'
import { supabase } from './supabaseClient'
import { userRoleSchema, type UserRole } from '../auth/types'
import { fetchBirthDates, type BirthDate } from './birthDates'
import { fetchPeopleDetails } from './volunteerExportData'
import { householdSchema, type Household } from './family'
import { sensitiveByUserSchema, type SensitiveByUser } from './types'
import { ROLE_NAME } from './roleNames'
import type { ExportDetails } from './volunteerExport'

/*
 * One person, whole (the Owner, 4 December 2026: "in the PEOPLE page,
 * let's modify it to be a full fledged view. which means, we'll be able
 * to view the entire details of every person's profile").
 *
 * A card on People says who somebody is and what they hold. Everything
 * else the church knows about them was in six other places: the export,
 * Families, DBS checks, the rota, Getting set up, their own profile. This
 * reads it for one person, to be shown on one page.
 *
 * NOTHING HERE IS A NEW RIGHT. Each part is read the way it already was,
 * by the function or the policy that already decided who may have it:
 * contact details and the address by `people.contacts`, the whole date of
 * birth by `people.ages`, visa and DBS by `people.compliance`, the family
 * by `people.family`. The page asks for a part only when the reader holds
 * its right, and the database refuses it regardless if they do not. So
 * the page is as full as the reader's rights and no fuller: the Owner
 * sees all of it, and somebody who can only open People sees the name,
 * the teams and the roles the card already showed them.
 */

/** Under People's own key, so a name, a role or a team changing reads it again (lib/liveTables). */
export const personKey = (id: string | undefined) => ['volunteers', 'person', id ?? ''] as const

const coreSchema = z.object({
  id: z.string(),
  first_name: z.string(),
  last_name: z.string(),
  anniversary: z.string().nullable(),
  avatar_url: z.string().nullable().optional(),
  /** When they finished the joining form. Null until then, when a no on their record is not their answer. */
  onboarded_at: z.string().nullable().optional(),
})

const membershipSchema = z.object({
  department_id: z.string(),
  member_type: z.enum(['core', 'guest']),
})
export type PersonMembership = z.infer<typeof membershipSchema>

export interface PersonCore {
  person: z.infer<typeof coreSchema>
  /** The whole date where it is the reader's to see; the day and month for everybody. */
  birth: BirthDate | undefined
  roles: UserRole[]
  memberships: PersonMembership[]
}

/** Who they are, what they hold and the teams they are on. Null for nobody by that id. */
export async function fetchPersonCore(id: string): Promise<PersonCore | null> {
  const [profile, roles, teams, dates] = await Promise.all([
    supabase.from('profiles').select('id, first_name, last_name, anniversary, avatar_url, onboarded_at').eq('id', id).maybeSingle(),
    supabase.from('user_roles').select('id, role_type, department_id, service_id').eq('user_id', id),
    supabase.from('department_members').select('department_id, member_type').eq('user_id', id),
    fetchBirthDates([id]),
  ])
  if (profile.error) throw profile.error
  if (roles.error) throw roles.error
  if (teams.error) throw teams.error
  if (!profile.data) return null
  return {
    person: coreSchema.parse(profile.data),
    birth: dates.get(id),
    roles: z.array(userRoleSchema).parse(roles.data ?? []),
    memberships: z.array(membershipSchema).parse(teams.data ?? []),
  }
}

const contactSchema = z.object({
  id: z.string(),
  email: z.string().nullable(),
  phone: z.string().nullable(),
  emergency_contact_name: z.string().nullable().optional(),
  emergency_contact_phone: z.string().nullable().optional(),
  emergency_contact_relation: z.string().nullable().optional(),
})
export type PersonContact = z.infer<typeof contactSchema>

export interface PersonContacts {
  contact: PersonContact | null
  /** Marital status and the account's dates, which go with contact details (0322). */
  details: ExportDetails | null
}

/** How to reach them, and what the account's dates are. Refused without `people.contacts`. */
export async function fetchPersonContacts(id: string): Promise<PersonContacts> {
  const [contacts, details] = await Promise.all([supabase.rpc('people_contacts', { p_ids: [id] }), fetchPeopleDetails()])
  if (contacts.error) throw contacts.error
  return {
    contact: z.array(contactSchema).parse(contacts.data ?? [])[0] ?? null,
    details: details.get(id) ?? null,
  }
}

const ownRowSchema = z.object({
  household_id: z.string(),
  kind: z.enum(['adult', 'child']),
  gender: z.enum(['male', 'female']).nullable(),
})

export interface PersonHome {
  /** Where they live: their own household, or their parents' while they are a child of one. */
  home: Household | null
  /** Whether the address is their parents' household's. */
  withParents: boolean
  /** What has been said of them through a family word (0328): null until one is. */
  gender: 'male' | 'female' | null
}

/**
 * Which of somebody's households is home. A grown-up child can be an adult
 * of one household and still a child of their parents': theirs is the one
 * they are an adult of.
 */
export function homeAmong(rows: readonly z.infer<typeof ownRowSchema>[], households: readonly Household[]): PersonHome {
  const own = rows.find((r) => r.kind === 'adult')
  const parents = rows.find((r) => r.kind === 'child')
  const at = own ?? parents
  return {
    home: (at && households.find((h) => h.id === at.household_id)) ?? null,
    withParents: !own && !!parents,
    gender: rows.find((r) => r.gender)?.gender ?? null,
  }
}

/** Their address. The policy on households shows it to whoever holds `people.contacts`. */
export async function fetchPersonHome(id: string): Promise<PersonHome> {
  const rows = await supabase.from('household_members').select('household_id, kind, gender').eq('user_id', id)
  if (rows.error) throw rows.error
  const own = z.array(ownRowSchema).parse(rows.data ?? [])
  if (own.length === 0) return homeAmong([], [])
  const homes = await supabase
    .from('households')
    .select('id, address_line1, address_line2, town, postcode, has_children')
    .in('id', own.map((r) => r.household_id))
  if (homes.error) throw homes.error
  return homeAmong(own, z.array(householdSchema).parse(homes.data ?? []))
}

/** An address as lines, with nothing for a line left blank. */
export function addressLines(home: Household | null | undefined): string[] {
  if (!home) return []
  return [home.address_line1, home.address_line2, home.town, home.postcode].map((l) => (l ?? '').trim()).filter(Boolean)
}

/** Their status in the UK and whether they said they have a DBS. Shown to whoever holds `people.compliance`. */
export async function fetchPersonSensitive(id: string): Promise<SensitiveByUser | null> {
  const { data, error } = await supabase
    .from('profile_sensitive')
    .select('visa_type, has_dbs, visa_expiry, visa_has_expiry, visa_note')
    .eq('user_id', id)
    .maybeSingle()
  if (error) throw error
  return data ? sensitiveByUserSchema.parse(data) : null
}

const servingSchema = z.array(
  z.object({
    department_id: z.string(),
    role_label: z.string().nullable(),
    is_shadow: z.boolean().nullable().optional(),
    service: z.object({ date: z.string(), service_type: z.string() }).nullable(),
  }),
)

export interface PersonServing {
  department_id: string
  role_label: string | null
  is_shadow: boolean
  date: string
  service_type: string
}

/** Every time they are on the rota, past and coming. */
export async function fetchPersonServing(id: string): Promise<PersonServing[]> {
  const { data, error } = await supabase
    .from('rota_assignments')
    .select('department_id, role_label, is_shadow, service:services(date, service_type)')
    .eq('user_id', id)
  if (error) throw error
  return servingSchema.parse(data ?? []).flatMap((r) =>
    r.service
      ? [{ department_id: r.department_id, role_label: r.role_label, is_shadow: r.is_shadow === true, date: r.service.date, service_type: r.service.service_type }]
      : [],
  )
}

export interface ServingSummary {
  /** Still to come, soonest first: today's included. */
  coming: PersonServing[]
  /** The last few times, newest first. */
  recent: PersonServing[]
  /** Days served in the twelve months up to today. Two roles on one Sunday are one day. */
  daysThisYear: number
  /** Days served, ever. */
  daysEver: number
  /** The first day they served, if they have. */
  first: string | null
}

const pad2 = (n: number) => String(n).padStart(2, '0')

/** What the rota says of one person, as of `today` (YYYY-MM-DD). Shadowing counts as coming, not as serving. */
export function servingSummary(rows: readonly PersonServing[], today: string, show = 5): ServingSummary {
  const byDay = (a: PersonServing, b: PersonServing) => a.date.localeCompare(b.date) || a.service_type.localeCompare(b.service_type)
  const coming = rows.filter((r) => r.date >= today).sort(byDay)
  const past = rows.filter((r) => r.date < today).sort((a, b) => byDay(b, a))
  const served = past.filter((r) => !r.is_shadow)
  const [y, m, d] = today.split('-').map(Number)
  const yearAgo = `${y - 1}-${pad2(m)}-${pad2(d)}`
  const days = new Set(served.map((r) => r.date))
  return {
    coming: coming.slice(0, show),
    recent: past.slice(0, show),
    daysThisYear: [...days].filter((day) => day >= yearAgo).length,
    daysEver: days.size,
    first: served.length ? served[served.length - 1].date : null,
  }
}

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']

/** "14 March" from 'MM-DD': the birthday everybody is told, without the year. */
export function dayAndMonth(mmdd: string | null | undefined): string | null {
  const match = /^(\d{2})-(\d{2})$/.exec(mmdd ?? '')
  if (!match) return null
  const month = MONTHS[Number(match[1]) - 1]
  return month ? `${Number(match[2])} ${month}` : null
}

/** "14 March 2023" from 2023-03-14, and never a day out by time zone. Empty for no date. */
export function wholeDate(iso: string | null | undefined): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso ?? '')
  if (!match) return ''
  return `${Number(match[3])} ${MONTHS[Number(match[2]) - 1]} ${match[1]}`
}

/** Whole years from a date to today; null for a date that is not in the past, or has no real year. */
export function yearsSince(iso: string | null | undefined, today: string): number | null {
  const from = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso ?? '')
  const to = /^(\d{4})-(\d{2})-(\d{2})/.exec(today)
  if (!from || !to || Number(from[1]) <= 1900 || (iso ?? '').slice(0, 10) > today) return null
  const years = Number(to[1]) - Number(from[1])
  return `${to[2]}-${to[3]}` < `${from[2]}-${from[3]}` ? years - 1 : years
}

/** What they are on one team, in descending authority. */
export function standingOn(roles: readonly Pick<UserRole, 'role_type' | 'department_id'>[], teamId: string): string {
  if (roles.some((g) => g.role_type === 'department_head' && g.department_id === teamId)) return ROLE_NAME.head
  if (roles.some((g) => g.role_type === 'assisting_head' && g.department_id === teamId)) return ROLE_NAME.assistant
  return ROLE_NAME.member
}

/** The parts of somebody's record, and the right each is read by. */
export interface ProfileRights {
  contacts: boolean
  ages: boolean
  compliance: boolean
  family: boolean
  setup: boolean
}

/**
 * What the page is not showing this reader, in words, so a page with half
 * of it missing says so and says why: it is a right they do not hold, not
 * a thing the person left blank.
 */
export function partsNotShown(rights: ProfileRights): string[] {
  return [
    rights.contacts ? '' : 'how to reach them, their address, marital status and when they last signed in',
    rights.ages ? '' : 'their date of birth and age',
    rights.family ? '' : 'their family',
    rights.compliance ? '' : 'their status in the UK and their DBS check',
    rights.setup ? '' : 'whether their details are finished',
  ].filter(Boolean)
}
