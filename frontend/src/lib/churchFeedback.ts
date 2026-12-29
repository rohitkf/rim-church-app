import { z } from 'zod'
import { supabase } from './supabaseClient'
import type { PillTone } from '../components/Surface'

/**
 * Feedback about the church, with a name on it or without one (0459). Not
 * lib/feedback, which is about the app.
 *
 * The topics and statuses are the database's check constraints, word for
 * word: `churchFeedback.test.ts` holds the two together.
 */

export const CHURCH_TOPICS = [
  { value: 'services', label: 'Sunday services' },
  { value: 'worship', label: 'Worship and music' },
  { value: 'teaching', label: 'Preaching and teaching' },
  { value: 'children', label: 'Children and youth' },
  { value: 'welcome', label: 'Welcome and fellowship' },
  { value: 'events', label: 'Events' },
  { value: 'building', label: 'Building and facilities' },
  { value: 'other', label: 'Something else' },
] as const
export type ChurchTopic = (typeof CHURCH_TOPICS)[number]['value']

export const CHURCH_STATUSES = [
  { value: 'new', label: 'New', tone: 'blue' },
  { value: 'looking', label: 'Looking into it', tone: 'orange' },
  { value: 'done', label: 'Dealt with', tone: 'green' },
] as const satisfies readonly { value: string; label: string; tone: PillTone }[]
export type ChurchStatus = (typeof CHURCH_STATUSES)[number]['value']

export const topicLabel = (value: string) => CHURCH_TOPICS.find((t) => t.value === value)?.label ?? 'Something else'
export const churchStatus = (value: string) => CHURCH_STATUSES.find((s) => s.value === value) ?? CHURCH_STATUSES[0]

const schema = z.object({
  id: z.string(),
  topic: z.string(),
  body: z.string(),
  anonymous: z.boolean(),
  mine: z.boolean(),
  /** Null where it is anonymous and whoever is reading is neither the Owner nor its sender. */
  sender: z.string().nullable(),
  created_at: z.string(),
  status: z.enum(CHURCH_STATUSES.map((s) => s.value) as [ChurchStatus, ...ChurchStatus[]]),
  reply: z.string().nullable(),
  replier: z.string().nullable(),
  status_changed_at: z.string().nullable(),
})
export type ChurchFeedback = z.infer<typeof schema>

export const CHURCH_FEEDBACK_KEY = ['church-feedback']

export async function fetchChurchFeedback(): Promise<ChurchFeedback[]> {
  const { data, error } = await supabase.rpc('church_feedback_list')
  if (error) throw error
  return z.array(schema).parse(data ?? [])
}

/** `id` is made as the form opens and changed once it is sent, so a second try sends nothing twice. */
export async function sendChurchFeedback(d: { id: string; topic: ChurchTopic; body: string; anonymous: boolean }): Promise<void> {
  const { error } = await supabase.rpc('church_feedback_send', { p_id: d.id, p_topic: d.topic, p_body: d.body.trim(), p_anonymous: d.anonymous })
  if (error) throw error
}

export async function answerChurchFeedback(id: string, status: ChurchStatus, reply: string): Promise<void> {
  const { error } = await supabase.rpc('church_feedback_answer', { p_id: id, p_status: status, p_reply: reply })
  if (error) throw error
}

export async function removeChurchFeedback(id: string): Promise<void> {
  const { error } = await supabase.rpc('church_feedback_remove', { p_id: id })
  if (error) throw error
}

/**
 * Whose it says it is. The Owner is sent every name; `seesNames` is off while
 * they preview somebody else, so the preview shows what that person would see.
 */
export function senderOf(f: ChurchFeedback, seesNames: boolean): string {
  if (f.mine) return 'You'
  if (f.anonymous && !seesNames) return 'Anonymous'
  return f.sender || 'Somebody'
}
