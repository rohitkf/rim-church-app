import { z } from 'zod'
import { supabase } from './supabaseClient'
import { pounds } from './money'
import { addDays } from './dateRange'
import { everyRow } from './everyRow'

/**
 * Giving records and Gift Aid (0364).
 *
 * The app takes no money. Gifts reach the church's bank or its card
 * provider as before; this is the record of them, kept by whoever holds
 * "Keep the giving records" (a Pastor and an Admin out of the box), and
 * what HMRC needs before the church may claim Gift Aid: 25p on every £1
 * given by a UK taxpayer who has said so in a declaration.
 *
 * A member sees their own: their giving reference (to put on a bank
 * transfer, which is how a statement line finds them), their declaration,
 * and what they have given in each tax year. Everything here is written
 * through the database's functions; this file reads, and does the sums.
 */
export const GIVING_RECORDS_KEY = ['giving-records'] as const

export const GIFT_METHODS = ['bank', 'standing_order', 'card', 'cash', 'cheque', 'other'] as const
export type GiftMethod = (typeof GIFT_METHODS)[number]
export const METHOD_LABEL: Record<GiftMethod, string> = {
  bank: 'Bank transfer',
  standing_order: 'Standing order',
  card: 'Card',
  cash: 'Cash',
  cheque: 'Cheque',
  other: 'Other',
}

/** What gifts are usually for. A gift may be for anything; these are offered first. */
export const COMMON_FUNDS = ['Tithe', 'Offering', 'Building fund', 'Missions', 'Thanksgiving', 'General'] as const

export const DECLARATION_HOWS = ['app', 'paper', 'spoken'] as const
export type DeclarationHow = (typeof DECLARATION_HOWS)[number]
export const HOW_LABEL: Record<DeclarationHow, string> = { app: 'In the app', paper: 'On paper', spoken: 'Said out loud' }

export const STANDINGS = ['claimable', 'claimed', 'not_aidable', 'no_giver', 'no_declaration', 'no_written_record', 'no_address'] as const
export type Standing = (typeof STANDINGS)[number]
export const STANDING_LABEL: Record<Standing, string> = {
  claimable: 'Gift Aid can be claimed',
  claimed: 'In a claim',
  not_aidable: 'No Gift Aid on this gift',
  no_giver: 'Nobody matched yet',
  no_declaration: 'No declaration',
  // 0390. A declaration made out loud counts only once its written record has gone to the giver.
  no_written_record: 'Written record not sent',
  no_address: 'Address missing',
}

/**
 * Where a giver's home is (0390). HMRC lets somebody living outside the UK Gift Aid if they pay UK
 * tax; their declaration says "non-UK donor", their address is given in full, and for the Channel
 * Islands and the Isle of Man no postcode is kept at all.
 */
export const RESIDENCES = ['uk', 'islands', 'abroad'] as const
export type Residence = (typeof RESIDENCES)[number]
export const RESIDENCE_LABEL: Record<Residence, string> = {
  uk: 'In the UK',
  islands: 'Channel Islands or Isle of Man',
  abroad: 'Outside the UK',
}

const giverSchema = z.object({
  id: z.string(),
  number: z.number(),
  reference: z.string(),
  // 0387. References they had before a remake, which a statement still matches; and what the name
  // on the record would give today, which is the reference unless the name was changed since.
  reference_was: z.array(z.string()).optional(),
  reference_from_name: z.string().nullable().optional(),
  // 0390. Absent from an answer older than that: a home in the UK.
  residence: z.enum(RESIDENCES).optional(),
  country: z.string().nullable().optional(),
  user_id: z.string().nullable(),
  title: z.string().nullable(),
  first_name: z.string(),
  last_name: z.string(),
  house: z.string().nullable(),
  postcode: z.string().nullable(),
  address: z.string().nullable(),
  email: z.string().nullable(),
  phone: z.string().nullable(),
  notes: z.string().nullable(),
  created_at: z.string(),
})
export type Giver = z.infer<typeof giverSchema>

const declarationSchema = z.object({
  id: z.string(),
  giver_id: z.string(),
  made_on: z.string(),
  covers_from: z.string(),
  how: z.enum(DECLARATION_HOWS),
  wording: z.string(),
  cancelled_on: z.string().nullable(),
  // 0390. For one made out loud, the day its written record went; and the last day it was said to be still right.
  written_sent_on: z.string().nullable().optional(),
  confirmed_on: z.string().nullable().optional(),
  // 0439. Cancelled within 30 days of its written record: as if it had never been made.
  voided: z.boolean().optional(),
})
export type Declaration = z.infer<typeof declarationSchema>

const giftSchema = z.object({
  id: z.string(),
  giver_id: z.string().nullable(),
  amount_pence: z.number(),
  given_on: z.string(),
  method: z.enum(GIFT_METHODS),
  fund: z.string(),
  aidable: z.boolean(),
  note: z.string().nullable(),
  bank_text: z.string().nullable(),
  claim_id: z.string().nullable(),
  created_at: z.string(),
})
export type Gift = z.infer<typeof giftSchema>

const claimSchema = z.object({
  id: z.string(),
  number: z.number(),
  period_from: z.string(),
  period_to: z.string(),
  gifts: z.number(),
  total_pence: z.number(),
  aid_pence: z.number(),
  made_by_name: z.string().nullable(),
  made_at: z.string(),
  sent_on: z.string().nullable(),
  hmrc_reference: z.string().nullable(),
})
export type GiftAidClaim = z.infer<typeof claimSchema>

const GIVER_COLUMNS = 'id, number, reference, reference_was, reference_from_name, user_id, title, first_name, last_name, house, postcode, address, residence, country, email, phone, notes, created_at'
const DECLARATION_COLUMNS = 'id, giver_id, made_on, covers_from, how, wording, cancelled_on, written_sent_on, confirmed_on, voided'
const GIFT_COLUMNS = 'id, giver_id, amount_pence, given_on, method, fund, aidable, note, bank_text, claim_id, created_at'

// ---- tax years -------------------------------------------------------------------------

/** "2026-04-06": the day as the church writes it, without a time zone moving it. */
export function isoDay(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

export interface TaxYear {
  /** The year it starts in: 2026 for 6 April 2026 to 5 April 2027. */
  start: number
  from: string
  to: string
  label: string
}

/** The UK tax year a day is in: 6 April to 5 April. */
export function taxYearOf(day: string): TaxYear {
  const [y, m, d] = day.split('-').map(Number)
  const start = m > 4 || (m === 4 && d >= 6) ? y : y - 1
  return taxYear(start)
}

export function taxYear(start: number): TaxYear {
  return { start, from: `${start}-04-06`, to: `${start + 1}-04-05`, label: `${start}–${String((start + 1) % 100).padStart(2, '0')}` }
}

/** This tax year and the six before it: HMRC wants the records kept six years. */
export function recentTaxYears(today: string, count = 7): TaxYear[] {
  const now = taxYearOf(today).start
  return Array.from({ length: count }, (_, i) => taxYear(now - i))
}

/** Gift Aid on a sum: 25p in the pound, rounded down to the penny as HMRC does. */
export function giftAidOn(pence: number): number {
  return Math.floor(pence / 4)
}

// ---- reading ---------------------------------------------------------------------------

export interface GivingBook {
  givers: Giver[]
  declarations: Declaration[]
  gifts: Gift[]
  claims: GiftAidClaim[]
  standings: Record<string, Standing>
}

const standingRows = z.array(z.object({ gift_id: z.string(), standing: z.enum(STANDINGS) }))
const fetchStandings = async (from: string, to: string) =>
  standingRows.parse(await everyRow((first, last) => supabase.rpc('gift_aid_standings', { p_from: from, p_to: to }).order('gift_id').range(first, last)))

/** What a claim for these days would take in, asked of the records themselves: the days may reach outside the tax year on screen. */
export async function fetchClaimable(from: string, to: string): Promise<{ gifts: number; pence: number }> {
  const [gifts, standings] = await Promise.all([
    everyRow((first, last) => supabase.from('gifts').select('id, amount_pence').gte('given_on', from).lte('given_on', to).order('id').range(first, last)),
    fetchStandings(from, to),
  ])
  const ready = new Set(standings.filter((s) => s.standing === 'claimable').map((s) => s.gift_id))
  const taken = z.array(z.object({ id: z.string(), amount_pence: z.number() })).parse(gifts).filter((g) => ready.has(g.id))
  return { gifts: taken.length, pence: taken.reduce((n, g) => n + g.amount_pence, 0) }
}

/** A claim's own gifts, whatever tax year they fell in: what its schedule is made from. */
export async function fetchClaimGifts(claimId: string): Promise<Gift[]> {
  return z.array(giftSchema).parse(await everyRow((first, last) => supabase.from('gifts').select(GIFT_COLUMNS).eq('claim_id', claimId).order('id').range(first, last)))
}

/** Everything for one tax year, for whoever keeps the records. */
export async function fetchGivingBook(year: TaxYear): Promise<GivingBook> {
  const [givers, declarations, gifts, claims, standings] = await Promise.all([
    everyRow((first, last) => supabase.from('givers').select(GIVER_COLUMNS).order('last_name').order('first_name').order('id').range(first, last)),
    everyRow((first, last) => supabase.from('gift_aid_declarations').select(DECLARATION_COLUMNS).order('made_on', { ascending: false }).order('id').range(first, last)),
    everyRow((first, last) =>
      supabase
        .from('gifts')
        .select(GIFT_COLUMNS)
        .gte('given_on', year.from)
        .lte('given_on', year.to)
        .order('given_on', { ascending: false })
        .order('created_at', { ascending: false })
        .order('id')
        .range(first, last),
    ),
    supabase.from('gift_aid_claims').select('id, number, period_from, period_to, gifts, total_pence, aid_pence, made_by_name, made_at, sent_on, hmrc_reference').order('number', { ascending: false }),
    fetchStandings(year.from, year.to),
  ])
  if (claims.error) throw claims.error
  return {
    givers: z.array(giverSchema).parse(givers),
    declarations: z.array(declarationSchema).parse(declarations),
    gifts: z.array(giftSchema).parse(gifts),
    claims: z.array(claimSchema).parse(claims.data ?? []),
    standings: Object.fromEntries(standings.map((s) => [s.gift_id, s.standing])),
  }
}

export interface MyGiving {
  /** Null until they ask for a reference or make a declaration: nobody is put on the records for opening a page. */
  giver: Giver | null
  declaration: Declaration | null
  gifts: Gift[]
}

/** Your own: your record, your declaration, your gifts. Row security keeps it to yours. */
export async function fetchMyGiving(me: string): Promise<MyGiving> {
  const giver = await supabase.from('givers').select(GIVER_COLUMNS).eq('user_id', me).maybeSingle()
  if (giver.error) throw giver.error
  if (!giver.data) return { giver: null, declaration: null, gifts: [] }
  const id = giver.data.id as string
  const [declarations, gifts] = await Promise.all([
    supabase.from('gift_aid_declarations').select(DECLARATION_COLUMNS).eq('giver_id', id).order('made_on', { ascending: false }),
    everyRow((first, last) => supabase.from('gifts').select(GIFT_COLUMNS).eq('giver_id', id).order('given_on', { ascending: false }).order('id').range(first, last)),
  ])
  if (declarations.error) throw declarations.error
  const all = z.array(declarationSchema).parse(declarations.data ?? [])
  return {
    giver: giverSchema.parse(giver.data),
    declaration: all.find((d) => !d.cancelled_on) ?? null,
    gifts: z.array(giftSchema).parse(gifts),
  }
}

/** Put yourself on the records, for a giving reference to use. */
export const becomeGiver = () => call<string>('giving_me', {})

export async function fetchWording(past: boolean, nonUk = false): Promise<string> {
  const { data, error } = await supabase.rpc('gift_aid_wording', { p_past: past, p_non_uk: nonUk })
  if (error) throw error
  return String(data)
}

// ---- writing ---------------------------------------------------------------------------

async function call<T = unknown>(fn: string, args: Record<string, unknown>): Promise<T> {
  const { data, error } = await supabase.rpc(fn, args)
  if (error) throw error
  return data as T
}

export interface AddressParts {
  title: string
  first: string
  last: string
  house: string
  postcode: string
  /** 0390. Where the home is; the rest of the address and the country, which a home outside the UK needs. */
  residence: Residence
  address: string
  country: string
}

/** What a declaration still needs of somebody's name and address, in words for under the form; null when it has it all. */
export function addressProblem(a: AddressParts): string | null {
  if (!a.first.trim() || !a.last.trim()) return 'HMRC needs your first and last name.'
  if (a.residence === 'uk') return a.house.trim() && a.postcode.trim() ? null : 'HMRC needs your house name or number and your postcode.'
  if (!a.house.trim()) return 'HMRC needs your house name or number.'
  if (!a.address.trim()) return 'HMRC needs the rest of your home address: street, town and region.'
  if (a.residence === 'abroad' && !a.country.trim()) return 'HMRC needs the country your home is in.'
  return null
}

/**
 * Make a declaration; or, under one that stands, put a name or address right, which HMRC asks no
 * new declaration for and which counts as saying it is still right.
 */
export const declareMine = (a: AddressParts, past: boolean) =>
  call('gift_aid_declare_mine', {
    p_title: a.title,
    p_first: a.first,
    p_last: a.last,
    p_house: a.house,
    p_postcode: a.residence === 'islands' ? null : a.postcode,
    p_past: past,
    p_residence: a.residence,
    p_address: a.address,
    p_country: a.residence === 'abroad' ? a.country : null,
  })
export const cancelMine = () => call('gift_aid_cancel_mine', {})
/** "Yes, it is still right": the yearly check (0390). */
export const confirmMine = () => call('gift_aid_confirm_mine', {})

export interface GiverDraft extends AddressParts {
  id: string | null
  user: string | null
  email: string
  phone: string
  notes: string
}

export const saveGiver = (g: GiverDraft) =>
  call<string>('giver_save', {
    p_id: g.id,
    p_user: g.user,
    p_title: g.title,
    p_first: g.first,
    p_last: g.last,
    p_house: g.house,
    p_postcode: g.postcode,
    p_address: g.address,
    p_email: g.email,
    p_phone: g.phone,
    p_notes: g.notes,
    p_residence: g.residence,
    p_country: g.residence === 'abroad' || g.residence === 'islands' ? g.country : null,
  })
export const removeGiver = (id: string) => call('giver_remove', { p_id: id })

/**
 * Make a giver's reference again from the name the record holds now (0387). The one it had still
 * finds them on a statement. Returns the reference as it now is.
 */
export async function remakeReference(id: string): Promise<string> {
  const { data, error } = await supabase.rpc('giver_reference_remake', { p_giver: id })
  if (error) throw error
  return z.string().parse(data)
}

/** The reference a giver's saved name would give, where that is not the one they have; null where it is. */
export function referenceToRemake(giver: Pick<Giver, 'reference' | 'reference_from_name'>): string | null {
  return giver.reference_from_name && giver.reference_from_name !== giver.reference ? giver.reference_from_name : null
}
export const declareFor = (giver: string, madeOn: string, how: DeclarationHow, past: boolean) =>
  call('gift_aid_declare_for', { p_giver: giver, p_made_on: madeOn, p_how: how, p_past: past })
export const cancelDeclaration = (id: string, on: string) => call('gift_aid_cancel', { p_declaration: id, p_on: on })
/** The written record of a declaration made out loud went to the giver on this day; null: it has not after all (0390). */
export const writtenSent = (id: string, on: string | null) => call('gift_aid_written_sent', { p_declaration: id, p_on: on })
/** A check made with the giver in person or by letter, recorded by whoever keeps the records (0390). */
export const confirmDeclaration = (id: string, on: string) => call('gift_aid_confirm', { p_declaration: id, p_on: on })

// ---- a declaration, as HMRC counts it (0390) -------------------------------------------------

/**
 * Whether HMRC counts the declaration yet. One made out loud does not until a written record of
 * it has been sent to the giver; every other kind does from the day it is made.
 */
export const inForce = (d: Pick<Declaration, 'how' | 'written_sent_on'>): boolean => d.how !== 'spoken' || !!d.written_sent_on

/**
 * Whether cancelling it today is as if it had never been made (0439): one made out loud, whose written
 * record has not gone yet or went no more than 30 days ago (HMRC, 3.10.1). `gift_aid_cancel_one()` in the
 * database decides the same way: one rule written twice, change both.
 */
export const cancelVoids = (d: Pick<Declaration, 'how' | 'written_sent_on'>, today: string): boolean =>
  d.how === 'spoken' && (!d.written_sent_on || today <= addDays(d.written_sent_on, 30))

/** The day a declaration was last said to be right: when it was confirmed, else when it was made. */
export const lastChecked = (d: Pick<Declaration, 'made_on' | 'confirmed_on'>): string => d.confirmed_on ?? d.made_on

/** How often a member is asked whether their declaration is still right, and how long before whoever keeps the records is told nobody has checked. */
export const CHECK_MONTHS_MEMBER = 12
export const CHECK_MONTHS_KEEPER = 24

/** "2026-12-10" less so many months, as a date. */
function monthsBefore(day: string, months: number): string {
  const [y, m, d] = day.split('-').map(Number)
  const at = new Date(Date.UTC(y, m - 1 - months, d))
  // The 31st less a month is the last day of the month before, not the 1st of the one after.
  if (at.getUTCDate() !== d) at.setUTCDate(0)
  return at.toISOString().slice(0, 10)
}

/** Whether an open declaration has gone so many months without anybody saying it is still right. */
export function checkDue(d: Pick<Declaration, 'made_on' | 'confirmed_on' | 'cancelled_on'>, today: string, months: number): boolean {
  return !d.cancelled_on && lastChecked(d) <= monthsBefore(today, months)
}

/** A giver's home address on one line, as much of it as the record holds. */
export function addressLine(v: Pick<Giver, 'house' | 'address' | 'postcode' | 'country'>): string {
  return [v.house, v.address, v.postcode, v.country].map((p) => (p ?? '').trim()).filter(Boolean).join(', ')
}

/**
 * The written record HMRC asks a charity to send for a declaration made out loud (chapter 3,
 * 3.10.1): everything the giver said, what they must have paid in tax, their right to cancel
 * within 30 days as if it had never been made, the day it was given and the day this is sent.
 * Plain text, for a letter or an email.
 */
export function writtenRecord(giver: Giver, d: Declaration, sentOn: string): string {
  const day = (iso: string) => new Date(`${iso}T12:00:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })
  return [
    `Dear ${giverName(giver)},`,
    '',
    `On ${day(d.made_on)} you told us you would like Gift Aid claimed on your gifts. HM Revenue and Customs asks us to send you a written record of a declaration made out loud. This is that record.`,
    '',
    'What you declared:',
    `"${d.wording}"`,
    '',
    'Your details as we hold them:',
    `Name: ${giverName(giver)}`,
    `Home address: ${addressLine(giver) || 'not yet given'}`,
    `Gifts covered: from ${day(d.covers_from)}`,
    '',
    'You must pay at least as much Income Tax and/or Capital Gains Tax in each tax year as the Gift Aid claimed on all your donations in that year. If you pay less, it is your responsibility to pay any difference.',
    '',
    'You may cancel this declaration within 30 days of this record, and it will be as if it had never been made. After that you can still cancel it at any time, and it stops from the day you tell us.',
    '',
    'Please tell us if you want to cancel this declaration, if you change your name or home address, or if you no longer pay enough tax on your income or capital gains.',
    '',
    `Declaration given: ${day(d.made_on)}`,
    `This record sent: ${day(sentOn)}`,
  ].join('\n')
}

export interface GiftDraft {
  id: string | null
  giver: string | null
  pence: number
  on: string
  method: GiftMethod
  fund: string
  aidable: boolean
  note: string
}
export const saveGift = (g: GiftDraft) =>
  call<string>('gift_save', { p_id: g.id, p_giver: g.giver, p_amount_pence: g.pence, p_given_on: g.on, p_method: g.method, p_fund: g.fund, p_aidable: g.aidable, p_note: g.note })
export const removeGift = (id: string) => call('gift_remove', { p_id: id })

export interface ImportResult {
  lines: number
  added: number
  matched: number
  skipped: number
}
export async function importLines(lines: StatementLine[], method: GiftMethod, fund: string): Promise<ImportResult> {
  const r = await call<ImportResult>('gifts_import', { p_rows: lines, p_method: method, p_fund: fund })
  return r
}

export const makeClaim = (from: string, to: string) => call<string>('gift_aid_claim_make', { p_from: from, p_to: to })
export const markClaimSent = (id: string, on: string, reference: string) => call('gift_aid_claim_sent', { p_claim: id, p_on: on, p_reference: reference })
export const undoClaim = (id: string) => call('gift_aid_claim_undo', { p_claim: id })

// ---- bank statements -------------------------------------------------------------------

/** A CSV file as rows of cells: quoted cells, doubled quotes, commas and line breaks inside quotes. */
export function parseCsv(text: string): string[][] {
  const rows: string[][] = []
  let row: string[] = []
  let cell = ''
  let quoted = false
  const src = text.replace(/^﻿/, '')
  for (let i = 0; i < src.length; i++) {
    const c = src[i]
    if (quoted) {
      if (c === '"' && src[i + 1] === '"') {
        cell += '"'
        i++
      } else if (c === '"') quoted = false
      else cell += c
    } else if (c === '"') quoted = true
    else if (c === ',') {
      row.push(cell)
      cell = ''
    } else if (c === '\n' || c === '\r') {
      if (c === '\r' && src[i + 1] === '\n') i++
      row.push(cell)
      rows.push(row)
      row = []
      cell = ''
    } else cell += c
  }
  if (cell !== '' || row.length) {
    row.push(cell)
    rows.push(row)
  }
  return rows.filter((r) => r.some((c) => c.trim() !== ''))
}

const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec']

/** A bank's date as "2026-12-03": 03/12/2026, 3/12/26, 2026-12-03, 03 Dec 2026, 3-Dec-26. Null when it is not one. */
export function parseBankDate(raw: string): string | null {
  const s = raw.trim()
  let y: number, m: number, d: number
  let hit: RegExpMatchArray | null
  if ((hit = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/))) [y, m, d] = [Number(hit[1]), Number(hit[2]), Number(hit[3])]
  else if ((hit = s.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{2}|\d{4})$/))) [d, m, y] = [Number(hit[1]), Number(hit[2]), Number(hit[3])]
  else if ((hit = s.match(/^(\d{1,2})[\s-]([A-Za-z]{3})[A-Za-z]*[\s-](\d{2}|\d{4})$/))) {
    const month = MONTHS.indexOf(hit[2].toLowerCase())
    if (month < 0) return null
    ;[d, m, y] = [Number(hit[1]), month + 1, Number(hit[3])]
  } else return null
  if (y < 100) y += 2000
  const date = new Date(y, m - 1, d)
  if (date.getFullYear() !== y || date.getMonth() !== m - 1 || date.getDate() !== d) return null
  return isoDay(date)
}

/** A bank's amount in pence: "1,250.00", "£12.50", "-3.00", "(3.00)". Null when it is not one. */
export function parseBankAmount(raw: string): number | null {
  let s = raw.trim().replace(/[£,\s]/g, '')
  if (!s) return null
  let sign = 1
  if (/^\(.*\)$/.test(s)) {
    sign = -1
    s = s.slice(1, -1)
  }
  if (s.startsWith('-')) {
    sign = -sign
    s = s.slice(1)
  } else if (s.startsWith('+')) s = s.slice(1)
  if (!/^\d+(\.\d{1,2})?$/.test(s)) return null
  const [whole, frac = ''] = s.split('.')
  return sign * (Number(whole) * 100 + Number(frac.padEnd(2, '0')))
}

export interface StatementColumns {
  date: number
  /** One column of amounts, money in positive; or the "paid in" column when the bank splits them. */
  amount: number
  /** The bank's words for the line: reference, description, payee. More than one is joined. */
  text: number[]
}

/** The columns a statement's heading row most likely means. Null for any it cannot place. */
export function guessColumns(header: string[]): { date: number | null; amount: number | null; text: number[] } {
  const h = header.map((c) => c.trim().toLowerCase())
  const find = (...words: RegExp[]) => {
    for (const w of words) {
      const at = h.findIndex((c) => w.test(c))
      if (at >= 0) return at
    }
    return null
  }
  const date = find(/^date$/, /date/)
  const amount = find(/paid in|money in|credit|^in$|deposit/, /^amount$/, /amount|value/)
  const text = h
    .map((c, i) => ({ c, i }))
    .filter(({ c, i }) => i !== date && i !== amount && /reference|description|details|narrative|memo|payee|name|transaction/.test(c) && !/type|balance|date/.test(c))
    .map(({ i }) => i)
  return { date, amount, text }
}

export interface StatementLine {
  on: string
  pence: number
  text: string
}

/**
 * The money that came in, from a statement's rows (the heading row left
 * out): each line with a day, an amount above nothing, and the bank's words.
 * Money going out, and rows that are not lines (an opening balance with no
 * date), are left out and counted.
 */
export function statementLines(rows: string[][], cols: StatementColumns): { lines: StatementLine[]; left: number } {
  const lines: StatementLine[] = []
  let left = 0
  for (const row of rows) {
    const on = parseBankDate(row[cols.date] ?? '')
    const pence = parseBankAmount(row[cols.amount] ?? '')
    if (!on || pence === null || pence <= 0) {
      left++
      continue
    }
    const text = cols.text.map((i) => (row[i] ?? '').trim()).filter(Boolean).join(' · ').slice(0, 200)
    lines.push({ on, pence, text })
  }
  return { lines, left }
}

/**
 * The giving reference in a statement line's words: "RIM-GRACEF-0042", "RIM GRACEF 0042" or
 * "RIMGRACEF0042", banks keeping or dropping the hyphens as they like. The number is the giver's;
 * the name is theirs to read: their first name and their surname's initial since 0389, the first
 * name alone in 0388, the surname in 0386. "RIM-0042" as references read before that, and "GIVE0042"
 * before 0365, carry no name. Only where it stands on its own: not the tail of another word, nor
 * the head of a longer number.
 */
export function referenceIn(text: string): { number: number; name: string | null } | null {
  const hit = text.toUpperCase().match(/(?:^|[^A-Z0-9])(?:RIM|GIVE)[^A-Z0-9]{0,3}(?:([A-Z]{1,8})[^A-Z0-9]{0,3})?(\d{4})(?:$|[^0-9])/)
  return hit ? { number: Number(hit[2]), name: hit[1] ?? null } : null
}

/** The name in a giver's own reference: "RIM-GRACEF-0042" → "GRACEF"; null where it has none. */
const referenceName = (reference: string): string | null => /^RIM-([A-Z]+)-/.exec(reference)?.[1] ?? null

/**
 * The giver a statement line is from, by its reference: found by the number, and where the line
 * also carries a name, only if the name is that giver's. A mistyped number under somebody else's
 * name is left to be matched by hand, not put with the wrong person.
 * `gifts_import()` in the database decides the same way: one rule written twice, change both.
 */
export function giverIn<G extends { number: number; reference: string; reference_was?: string[] }>(text: string, givers: G[]): G | null {
  const ref = referenceIn(text)
  if (!ref) return null
  const giver = givers.find((v) => v.number === ref.number)
  if (!giver) return null
  if (ref.name === null) return giver
  // The name in the reference they have, or in one they had before it was remade (0387).
  return [giver.reference, ...(giver.reference_was ?? [])].some((r) => referenceName(r) === ref.name) ? giver : null
}

// ---- HMRC ------------------------------------------------------------------------------

/** The columns of HMRC's Charities Online Gift Aid schedule, in its order. */
export const HMRC_SCHEDULE_HEADINGS = [
  'Title',
  'First name or initial',
  'Last name',
  'House name or number',
  'Postcode',
  'Aggregated donations',
  'Sponsored event',
  'Donation date',
  'Amount',
] as const

/** HMRC's dates are DD/MM/YY. */
export function hmrcDate(day: string): string {
  const [y, m, d] = day.split('-')
  return `${d}/${m}/${y.slice(2)}`
}

/**
 * One row per gift in a claim, in HMRC's columns. Their spreadsheet takes
 * at most 35 characters of a name and 40 of a house, no punctuation in a
 * name bar hyphens, apostrophes and spaces; amounts with two decimals and
 * no pound sign.
 */
export function hmrcScheduleRows(gifts: Gift[], givers: Map<string, Giver>): string[][] {
  const name = (s: string, n: number) => s.replace(/[^A-Za-z0-9 '-]/g, '').trim().slice(0, n)
  return [...gifts]
    .sort((a, b) => a.given_on.localeCompare(b.given_on))
    .flatMap((g) => {
      const v = g.giver_id ? givers.get(g.giver_id) : undefined
      if (!v) return []
      // HMRC's spreadsheet: "For donors living abroad, enter their address and put X in the
      // 'Postcode' column." The Channel Islands and the Isle of Man are abroad to it, and their
      // postcodes are never sent (0390).
      const abroad = (v.residence ?? 'uk') !== 'uk'
      return [[
        name(v.title ?? '', 4),
        // "up to 35 characters with no spaces, or just enter an initial": the first of two names.
        name(v.first_name, 35).split(' ')[0],
        name(v.last_name, 35),
        (abroad ? [v.house, v.address, v.country].map((p) => (p ?? '').trim()).filter(Boolean).join(', ') : (v.house ?? '').trim()).slice(0, 40),
        abroad ? 'X' : (v.postcode ?? '').toUpperCase(),
        '',
        '',
        hmrcDate(g.given_on),
        (g.amount_pence / 100).toFixed(2),
      ]]
    })
}

/** Rows as a CSV file, every cell quoted where it has to be. */
export function toCsv(rows: (string | number)[][]): string {
  const cell = (v: string | number) => {
    const s = String(v)
    // A cell a spreadsheet would read as a formula is written as text.
    const safe = /^[=+\-@]/.test(s) && !/^-?\d+(\.\d+)?$/.test(s) ? `'${s}` : s
    return /[",\n\r]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe
  }
  return rows.map((r) => r.map(cell).join(',')).join('\r\n') + '\r\n'
}

// ---- the sums --------------------------------------------------------------------------

export interface GivingSummary {
  total: number
  count: number
  givers: number
  unmatched: number
  claimable: number
  claimed: number
  byMonth: { month: string; pence: number }[]
  byFund: { fund: string; pence: number }[]
  byMethod: { method: GiftMethod; pence: number }[]
  /**
   * Cash gifts of £30 or less that Gift Aid is not claimed on: what the
   * Gift Aid Small Donations Scheme may cover (up to £8,000 a year).
   */
  smallCash: number
}

/** The year's gifts added up every way the Pastor asked to see them. */
export function summarise(gifts: Gift[], standings: Record<string, Standing>, year: TaxYear): GivingSummary {
  const add = <K extends string>(m: Map<K, number>, k: K, p: number) => m.set(k, (m.get(k) ?? 0) + p)
  const months = new Map<string, number>()
  // Every month of the tax year, April first, even a month with nothing in it.
  for (let i = 0; i < 12; i++) {
    const d = new Date(year.start, 3 + i, 1)
    months.set(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`, 0)
  }
  const funds = new Map<string, number>()
  const methods = new Map<GiftMethod, number>()
  const people = new Set<string>()
  const out: GivingSummary = { total: 0, count: 0, givers: 0, unmatched: 0, claimable: 0, claimed: 0, byMonth: [], byFund: [], byMethod: [], smallCash: 0 }
  for (const g of gifts) {
    out.total += g.amount_pence
    out.count++
    if (g.giver_id) people.add(g.giver_id)
    else out.unmatched++
    const s = standings[g.id]
    if (s === 'claimable') out.claimable += g.amount_pence
    if (s === 'claimed' || g.claim_id) out.claimed += g.amount_pence
    else if (g.method === 'cash' && g.amount_pence <= 3000) out.smallCash += g.amount_pence
    const month = g.given_on.slice(0, 7)
    if (months.has(month)) add(months, month, g.amount_pence)
    add(funds, g.fund, g.amount_pence)
    add(methods, g.method, g.amount_pence)
  }
  out.givers = people.size
  out.byMonth = [...months].map(([month, pence]) => ({ month, pence }))
  out.byFund = [...funds].map(([fund, pence]) => ({ fund, pence })).sort((a, b) => b.pence - a.pence)
  out.byMethod = [...methods].map(([method, pence]) => ({ method, pence })).sort((a, b) => b.pence - a.pence)
  return out
}

/** Each giver's year: what they gave, how many gifts, and whether Gift Aid stands behind it. */
export function giverTotals(gifts: Gift[]): Map<string, { pence: number; count: number; last: string }> {
  const m = new Map<string, { pence: number; count: number; last: string }>()
  for (const g of gifts) {
    if (!g.giver_id) continue
    const t = m.get(g.giver_id) ?? { pence: 0, count: 0, last: g.given_on }
    t.pence += g.amount_pence
    t.count++
    if (g.given_on > t.last) t.last = g.given_on
    m.set(g.giver_id, t)
  }
  return m
}

/** The declaration standing behind a giver now: the open one, if any. */
export function openDeclaration(declarations: Declaration[], giver: string): Declaration | null {
  return declarations.find((d) => d.giver_id === giver && !d.cancelled_on) ?? null
}

// ---- who has made a declaration (December 2026) -------------------------------------------------

/**
 * Where a declaration stands, for the list of them: cancelled; made out
 * loud and waiting on its written record; due the two-yearly check; or in
 * force with nothing to do. The first that is true, in that order: a
 * declaration that does not count yet has nothing to check.
 */
export const DECLARATION_STATES = ['in_force', 'record_to_send', 'check_due', 'cancelled'] as const
export type DeclarationState = (typeof DECLARATION_STATES)[number]
export const DECLARATION_STATE_LABEL: Record<DeclarationState, string> = { in_force: 'In force', record_to_send: 'Record to send', check_due: 'Check due', cancelled: 'Cancelled' }

export function declarationState(d: Declaration, today: string): DeclarationState {
  if (d.cancelled_on) return 'cancelled'
  if (!inForce(d)) return 'record_to_send'
  return checkDue(d, today, CHECK_MONTHS_KEEPER) ? 'check_due' : 'in_force'
}

export interface DeclarationRow {
  declaration: Declaration
  giver: Giver
  state: DeclarationState
}
/**
 * Every declaration with whose it is and where it stands, by surname and
 * then the newest first; one whose giver is no longer on the records is
 * left out, since there is nobody to show it against.
 */
export function declarationRows(book: Pick<GivingBook, 'givers' | 'declarations'>, today: string): DeclarationRow[] {
  const givers = new Map(book.givers.map((g) => [g.id, g]))
  return book.declarations
    .flatMap((declaration) => {
      const giver = givers.get(declaration.giver_id)
      return giver ? [{ declaration, giver, state: declarationState(declaration, today) }] : []
    })
    .sort((a, b) => a.giver.last_name.localeCompare(b.giver.last_name) || a.giver.first_name.localeCompare(b.giver.first_name) || b.declaration.made_on.localeCompare(a.declaration.made_on))
}

/** Givers with no declaration that is still open: who Gift Aid cannot be claimed for yet. */
export function undeclaredGivers(book: Pick<GivingBook, 'givers' | 'declarations'>): Giver[] {
  const open = new Set(book.declarations.filter((d) => !d.cancelled_on).map((d) => d.giver_id))
  return book.givers.filter((g) => !open.has(g.id)).sort((a, b) => a.last_name.localeCompare(b.last_name) || a.first_name.localeCompare(b.first_name))
}

/** The list as a spreadsheet: one line a declaration, with what HMRC asks a charity to be able to show. */
export const DECLARATION_SHEET_HEADINGS = ['Giver', 'Reference', 'Status', 'Made on', 'How', 'Covers gifts from', 'Written record sent', 'Last said to be right', 'Cancelled on', 'House', 'Postcode', 'Lives']
export function declarationSheetRows(rows: DeclarationRow[]): string[][] {
  return rows.map(({ declaration: d, giver: g, state }) => [
    giverName(g),
    g.reference,
    DECLARATION_STATE_LABEL[state],
    d.made_on,
    HOW_LABEL[d.how],
    d.voided ? 'None: as if never made' : d.covers_from,
    d.how === 'spoken' ? (d.written_sent_on ?? 'Not yet') : '',
    lastChecked(d),
    d.cancelled_on ?? '',
    g.house ?? '',
    g.postcode ?? '',
    RESIDENCE_LABEL[g.residence ?? 'uk'],
  ])
}

export const giverName = (v: Pick<Giver, 'title' | 'first_name' | 'last_name'>) => [v.title, v.first_name, v.last_name].filter(Boolean).join(' ')

/** "March 2027" for "2027-03". */
export function monthWords(month: string): string {
  const [y, m] = month.split('-').map(Number)
  return new Date(y, m - 1, 1).toLocaleDateString('en-GB', { month: 'short', year: '2-digit' })
}

/** "3 Dec 2026". */
export function dayWords(day: string): string {
  const [y, m, d] = day.split('-').map(Number)
  return new Date(y, m - 1, d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
}

/** A member's statement for one tax year, as a CSV they can keep. */
export function statementCsv(giver: Giver, gifts: Gift[], year: TaxYear): string {
  const mine = gifts.filter((g) => g.given_on >= year.from && g.given_on <= year.to).sort((a, b) => a.given_on.localeCompare(b.given_on))
  const total = mine.reduce((n, g) => n + g.amount_pence, 0)
  return toCsv([
    ['Giving statement', `Tax year ${year.label}`],
    ['Giver', giverName(giver), giver.reference],
    [],
    ['Date', 'Amount', 'How', 'For'],
    ...mine.map((g) => [dayWords(g.given_on), pounds(g.amount_pence), METHOD_LABEL[g.method], g.fund]),
    [],
    ['Total', pounds(total)],
  ])
}
