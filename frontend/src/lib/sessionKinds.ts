import { z } from 'zod'
import { supabase } from './supabaseClient'

/**
 * The church's list of sessions to pick from (0402), and how a running
 * order numbers the ones that come more than once.
 *
 * The Owner, 13 December 2026: "the sessions that we add are free text,
 * such as intercessory, offering, and gospel sharing ... why not have it
 * like a pre-filled one, and then we can drag and drop it? ... if we have
 * a session named worship, and it's occurring in multiple places. It
 * should be numbered automatically, like worship 1, worship 2, worship 3."
 *
 * The number is kept in the name, so everything that shows a session
 * (the Countdown, the export, Your sessions) reads it as it is. Only a
 * name on the list is numbered; anything typed that is not on it is left
 * exactly as it was typed.
 */
export const sessionKindSchema = z.object({
  id: z.string(),
  name: z.string(),
  minutes: z.number(),
  sort_order: z.number(),
})
export type SessionKind = z.infer<typeof sessionKindSchema>

export const SESSION_KINDS_KEY = ['session-kinds'] as const

export async function fetchSessionKinds(): Promise<SessionKind[]> {
  const { data, error } = await supabase.from('session_kinds').select('id, name, minutes, sort_order').order('sort_order').order('name')
  if (error) throw error
  return z.array(sessionKindSchema).parse(data ?? [])
}

export const KIND_NAME_MAX = 60
const TRAILING_NUMBER = /\s+\d+$/
const plain = (name: string) => name.trim().replace(/\s+/g, ' ').toLowerCase()

/** The list's spelling of the session this name is, or null for a name not on the list. */
export function kindOf(name: string, kinds: { name: string }[]): string | null {
  const said = plain(name)
  if (!said) return null
  const byName = new Map(kinds.map((k) => [plain(k.name), k.name]))
  return byName.get(said) ?? (TRAILING_NUMBER.test(said) ? (byName.get(said.replace(TRAILING_NUMBER, '')) ?? null) : null)
}

/**
 * The names a running order should have, in its order: a session on the
 * list that comes once is its plain name; one that comes more than once is
 * numbered 1, 2, 3 from the top. Every other name is returned untouched.
 */
export function numberedNames(names: string[], kinds: { name: string }[]): string[] {
  const kindAt = names.map((n) => kindOf(n, kinds))
  const total = new Map<string, number>()
  for (const k of kindAt) if (k) total.set(k, (total.get(k) ?? 0) + 1)
  const seen = new Map<string, number>()
  return names.map((name, i) => {
    const k = kindAt[i]
    if (!k) return name
    const n = (seen.get(k) ?? 0) + 1
    seen.set(k, n)
    return total.get(k)! > 1 ? `${k} ${n}` : k
  })
}

/** Only the sessions whose names change, for saving. */
export function renames(sessions: { id: string; session_name: string }[], kinds: { name: string }[]): { id: string; name: string }[] {
  const next = numberedNames(
    sessions.map((s) => s.session_name),
    kinds,
  )
  return sessions.flatMap((s, i) => (next[i] !== s.session_name ? [{ id: s.id, name: next[i] }] : []))
}

/** The list with one more at that place; anything past either end goes at the foot. */
export function insertAt<T>(list: T[], item: T, index: number): T[] {
  const at = index < 0 || index > list.length ? list.length : index
  return [...list.slice(0, at), item, ...list.slice(at)]
}

/** A name for the list as it is kept, or why it cannot be. */
export function tidyKindName(raw: string): { name: string } | { error: string } {
  const name = raw.trim().replace(/\s+/g, ' ')
  if (!name) return { error: 'Give it a name.' }
  if (name.length > KIND_NAME_MAX) return { error: `Keep it to ${KIND_NAME_MAX} letters.` }
  if (TRAILING_NUMBER.test(name)) return { error: 'Leave the number off: the running order numbers it.' }
  return { name }
}

/** What a drag from the list carries, so a drop knows it is one of these and not a file or a link. */
export const KIND_DRAG_TYPE = 'application/x-rim-session-kind'
