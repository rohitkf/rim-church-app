import { z } from 'zod'
import { supabase } from './supabaseClient'

/*
 * Your sessions (0339).
 *
 * Somebody put on a session of a service found out by opening the running
 * order and reading down it for their name. This is the answer brought to
 * them: the sessions they are on in services still to come — taking it,
 * standing in, or translating — with when, how long, who else is on it,
 * the session's own note, and the note written for them alone.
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
  /** The note written for this person: theirs, and whoever wrote it. */
  my_note: z.string().nullable().default(null),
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

/** What they are on it as, in the words a card says. Taking it is the plain case and is said by the heading. */
export const PART_WORDS: Record<MySessionPart, { tag: string | null; tone: 'orange' | 'indigo' }> = {
  lead: { tag: null, tone: 'indigo' },
  substitute: { tag: 'Standing in', tone: 'orange' },
  translator: { tag: 'Translating', tone: 'indigo' },
}

export interface MyServiceDay {
  service: MySession['service']
  sessions: MySession[]
}

/** The sessions, service by service, in the order they come. */
export function byService(sessions: readonly MySession[]): MyServiceDay[] {
  const days: MyServiceDay[] = []
  for (const session of [...sessions].sort((a, b) => Date.parse(a.starts_at) - Date.parse(b.starts_at))) {
    const day = days.find((d) => d.service.id === session.service.id)
    if (day) day.sessions.push(session)
    else days.push({ service: session.service, sessions: [session] })
  }
  return days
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
export function withWords(session: Pick<MySession, 'with' | 'part'>): string | null {
  const list = (names: string[]) => (names.length <= 1 ? names.join('') : `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`)
  const of = (part: MySessionPart) => session.with.filter((w) => w.part === part).map((w) => w.name)
  const leads = of('lead')
  const parts: string[] = []
  if (leads.length > 0) parts.push(session.part === 'lead' ? `with ${list(leads)}` : `${list(leads)} ${leads.length === 1 ? 'is' : 'are'} taking it`)
  const subs = of('substitute')
  if (subs.length > 0) parts.push(`${list(subs)} standing in`)
  const translators = of('translator')
  if (translators.length > 0) parts.push(`${list(translators)} translating`)
  return parts.length > 0 ? parts.join(' · ') : null
}
