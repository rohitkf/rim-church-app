import { z } from 'zod'
import { supabase } from './supabaseClient'
import type { Occasion, OccasionKind } from './celebrations'

/*
 * A wish on the day (0342): happy birthday, happy anniversary.
 *
 * On somebody's day anybody signed in may wish them once. The Dashboard
 * says how many have, and whether you did; never who. Whoever is wished is
 * told who in a notification, and both of a couple are. The wishes go
 * overnight.
 */

const rowSchema = z.object({
  kind: z.enum(['birthday', 'anniversary']),
  /** Who it is for: one person, or both of a couple. */
  people: z.array(z.string()).nullable().catch(null),
  count: z.number().int().nonnegative().catch(0),
  mine: z.boolean().catch(false),
})
export type WishRow = z.infer<typeof rowSchema>

export const WISHES_KEY = ['celebration-wishes'] as const

export async function fetchWishesToday(): Promise<WishRow[]> {
  const { data, error } = await supabase.rpc('celebration_wishes_today')
  if (error) throw error
  return z.array(rowSchema).parse(data ?? [])
}

/** Wish them; answers how many have now. */
export async function sendWish(kind: OccasionKind, personId: string): Promise<number> {
  const { data, error } = await supabase.rpc('celebration_wish', { p_kind: kind, p_person: personId })
  if (error) throw error
  return typeof data === 'number' ? data : 0
}

/** Who an occasion is for: the couple, or the one person. */
export function peopleOf(occasion: Occasion): string[] {
  return occasion.couple ? [...occasion.couple.ids] : [occasion.personId]
}

/** Today's wishes for one occasion: how many, and whether you did. */
export function wishesFor(occasion: Occasion, rows: readonly WishRow[]): { count: number; mine: boolean } {
  const them = peopleOf(occasion)
  const row = rows.find((r) => r.kind === occasion.kind && (r.people ?? []).some((id) => them.includes(id)))
  return { count: row?.count ?? 0, mine: row?.mine ?? false }
}

/** Whether you may wish them: on the day, and not your own. */
export function mayWish(occasion: Occasion, myId: string | null | undefined): boolean {
  return occasion.daysAway === 0 && !!myId && !peopleOf(occasion).includes(myId)
}

/** "3 wished", or for your own day "3 people wished you". */
export function wishCountWords(count: number, isMe: boolean): string | null {
  if (count <= 0) return null
  if (isMe) return `${count} ${count === 1 ? 'person' : 'people'} wished you`
  return `${count} wished`
}
