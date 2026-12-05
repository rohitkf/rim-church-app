import { z } from 'zod'
import { supabase } from './supabaseClient'
import type { TeamSession } from './sessionFollow'

/*
 * Your sessions (0339).
 *
 * Somebody put on a session of a service found out by opening the running
 * order and reading down it for their name. This is the answer brought to
 * them: the sessions they are on in services still to come — taking it,
 * standing in, or translating — with when, how long, who else is on it,
 * the session's own note, and what they should do: written for them alone,
 * or else said once in the template the service was made from (0341).
 *
 * The database answers for whoever asks and nobody else (`my_sessions()`),
 * so there is nothing here to narrow.
 */

export const SESSION_PARTS = ['lead', 'substitute', 'translator'] as const
export type MySessionPart = (typeof SESSION_PARTS)[number]

const withSchema = z.object({ name: z.string(), part: z.enum(SESSION_PARTS).catch('lead') })

export const mySessionSchema = z.object({
  assignee_id: z.string(),
  part: z.enum(SESSION_PARTS).catch('lead'),
  session_id: z.string(),
  session_name: z.string(),
  starts_at: z.string(),
  minutes: z.number().default(0),
  /** The session's own note (0316): for everybody who reads the running order. */
  note: z.string().nullable().default(null),
  /** What they should do: written for this person, or else said in the service's template (0341). */
  my_note: z.string().nullable().default(null),
  /** Which of the two it is, so the card can say who else reads it. */
  my_note_from: z.enum(['person', 'template']).nullable().catch(null).default(null),
  service: z.object({ id: z.string(), date: z.string(), service_type: z.string() }),
  with: z.array(withSchema).default([]),
})
export type MySession = z.infer<typeof mySessionSchema>

export const MY_SESSIONS_KEY = ['my-sessions'] as const

export async function fetchMySessions(): Promise<MySession[]> {
  const { data, error } = await supabase.rpc('my_sessions')
  if (error) throw error
  return z.array(mySessionSchema).parse(data ?? [])
}

/** What they are on it as, said to them: the first line of each session on the card. */
export const PART_WORDS: Record<MySessionPart, { says: string; tone: 'blue' | 'orange' | 'indigo' }> = {
  lead: { says: 'You are leading', tone: 'blue' },
  substitute: { says: 'You are standing in', tone: 'orange' },
  translator: { says: 'You are translating', tone: 'indigo' },
}

/**
 * A session as the card shows it: one they are on, or one the team they
 * are on the rota of is in (0376) — the band and the singers with whoever
 * leads. Those are not theirs to take, so they are said by their own part
 * in it ("You are on Keys 1") and carry no word written for them.
 */
export type ShownPart = MySessionPart | 'team'
export interface ShownSession extends Omit<MySession, 'part'> {
  part: ShownPart
  /** Their role on the team's rota, for a session their team is in. */
  role?: string
}

/** A team's session in the card's own shape. Its key cannot meet an assignee's: it is not a uuid. */
export function teamAsShown(t: TeamSession): ShownSession {
  return {
    assignee_id: `team:${t.rota_id}:${t.session_id}`,
    part: 'team',
    role: t.role,
    session_id: t.session_id,
    session_name: t.session_name,
    starts_at: t.starts_at,
    minutes: t.minutes,
    note: t.note,
    my_note: null,
    my_note_from: null,
    service: t.service,
    with: t.leaders.map((name) => ({ name, part: 'lead' as const })),
  }
}

/** The first line of a session on the card: what they are on it as. */
export function saysOf(s: Pick<ShownSession, 'part' | 'role'>): { says: string; tone: 'blue' | 'orange' | 'indigo' | 'teal' } {
  if (s.part === 'team') return { says: s.role ? `You are on ${s.role}` : 'Your team is on', tone: 'teal' }
  return PART_WORDS[s.part]
}

/** "30 min", "1 hr", "1 hr 15 min"; nothing for a session with no length. */
export function lengthWords(minutes: number): string | null {
  if (!Number.isFinite(minutes) || minutes <= 0) return null
  if (minutes < 60) return `${minutes} min`
  const hours = Math.floor(minutes / 60)
  const rest = minutes % 60
  return rest === 0 ? `${hours} hr` : `${hours} hr ${rest} min`
}

/**
 * Who else is on it, in a line: "with Grace Mensah and Sam Varghese", and
 * the substitute or translator said as that. Null when it is theirs alone.
 */
export function withWords(session: Pick<ShownSession, 'with' | 'part'>): string | null {
  const list = (names: string[]) => (names.length <= 1 ? names.join('') : `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`)
  const of = (part: MySessionPart) => session.with.filter((w) => w.part === part).map((w) => w.name)
  const leads = of('lead')
  const parts: string[] = []
  if (leads.length > 0)
    parts.push(
      session.part === 'lead' ? `with ${list(leads)}` : session.part === 'team' ? `led by ${list(leads)}` : `${list(leads)} ${leads.length === 1 ? 'is' : 'are'} taking it`,
    )
  const subs = of('substitute')
  if (subs.length > 0) parts.push(`${list(subs)} standing in`)
  const translators = of('translator')
  if (translators.length > 0) parts.push(`${list(translators)} translating`)
  return parts.length > 0 ? parts.join(' · ') : null
}

/** One service, and the sessions this person is on in it, in the order they come. */
export interface ServiceGroup<T extends ShownSession = MySession> {
  service: MySession['service']
  sessions: T[]
}

/**
 * Their sessions, service by service. Somebody on three sessions of one
 * service, or on two services in a day, reads each service as one thing
 * with its sessions under it, and not the same day and service name said
 * again on every row. The Owner: "If person is assigned for multiple
 * sessions or services in a day, group by this leading thing based on
 * services."
 *
 * Services in the order their first session comes; sessions inside in the
 * order they come.
 */
export function groupByService<T extends ShownSession = MySession>(sessions: readonly T[]): ServiceGroup<T>[] {
  const inOrder = [...sessions].sort((a, b) => Date.parse(a.starts_at) - Date.parse(b.starts_at))
  const groups = new Map<string, ServiceGroup<T>>()
  for (const s of inOrder) {
    const group = groups.get(s.service.id)
    if (group) group.sessions.push(s)
    else groups.set(s.service.id, { service: s.service, sessions: [s] })
  }
  return [...groups.values()]
}

