import { z } from 'zod'
import { supabase } from './supabaseClient'

/*
 * A poll answered in the person's own words (0407).
 *
 * The Owner, 21 December 2026: "ask a question then allow a free text field
 * where people can send their inputs". A written poll has no options: each
 * person writes one answer, which they can change or take back until the
 * deadline. Who reads the answers is the asker's choice (the asker, or
 * everybody it is for); whose they are follows the poll's Anonymous / Named.
 * The database applies both; this only reads what it hands back.
 */

/** As the database holds it: char_length(answer) between 1 and 2000. */
export const POLL_ANSWER_MAX = 2000

const answerSchema = z.object({
  id: z.string(),
  answer: z.string(),
  /** Null where this reader may not see whose it is. */
  name: z.string().nullable(),
  mine: z.boolean(),
  at: z.string(),
})
export type WrittenAnswer = z.infer<typeof answerSchema>

const writtenSchema = z.object({
  /** How many have answered: everybody the poll is for sees this. */
  count: z.number(),
  /** This person's own answer, or null. */
  mine: z.string().nullable(),
  /** Every answer, for whoever may read them; null for anybody else. */
  answers: z.array(answerSchema).nullable(),
})
export type PollWritten = z.infer<typeof writtenSchema>

export const NO_WRITTEN: PollWritten = { count: 0, mine: null, answers: null }

/** What this person may see of each written poll's answers, by poll id. */
export async function fetchPollWritten(pollIds: string[]): Promise<Map<string, PollWritten>> {
  if (pollIds.length === 0) return new Map()
  const { data, error } = await supabase.rpc('poll_written', { p_polls: pollIds })
  if (error) throw error
  return new Map(Object.entries(z.record(z.string(), writtenSchema).catch({}).parse(data ?? {})))
}

/** Give, change, or (with nothing) take back this person's answer. */
export async function setPollAnswer(pollId: string, answer: string): Promise<void> {
  const { error } = await supabase.rpc('poll_answer_set', { p_poll: pollId, p_answer: answer.trim() })
  if (error) throw error
}

/** Why an answer cannot be sent as it is, or null. */
export function answerProblem(answer: string): string | null {
  const words = answer.trim()
  if (!words) return 'Write something first.'
  if (words.length > POLL_ANSWER_MAX) {
    return `Keep it to ${POLL_ANSWER_MAX.toLocaleString('en-GB')} characters; this is ${words.length.toLocaleString('en-GB')}.`
  }
  return null
}
