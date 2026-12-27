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

/** Who reads the words in a poll besides its asker, and may always see whose they are: as may_see_poll_voters() has it. */
export function alsoRead(setting: 'owner' | 'admins' | 'leads', teamPoll: boolean): string {
  if (setting === 'owner') return 'the Owner'
  return setting === 'leads' && teamPoll ? 'the Owner, the Admins and the team’s Heads' : 'the Owner and the Admins'
}

/** Said under the box, so nobody writes something private thinking it is, or the other way round. */
export function whoReadsAnswers(poll: { seenBy: 'asker' | 'everyone'; anonymous: boolean; also: string }): string {
  const { also, anonymous } = poll
  const names = anonymous ? 'without names' : 'with names'
  const Also = also[0].toUpperCase() + also.slice(1)
  if (poll.seenBy === 'everyone') {
    return `Everybody it is for reads the answers, ${names}.${anonymous ? ` ${Also} can see whose they are.` : ''}`
  }
  return `Whoever asked reads the answers, ${names}. ${Also} can read them too${anonymous ? ', and see whose they are' : ''}.`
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

/*
 * A note under an option (0409).
 *
 * An option can ask for a detail: "Saturday", and under it "What time are
 * you free?". Whoever picks it may add a short note, optional, changed or
 * cleared while the poll is open; taking the pick back takes the note with
 * it. Who reads the notes is the poll's answers_seen_by, and whose they are
 * follows Anonymous / Named, both applied by the database.
 */

/** As the database holds it: char_length(note) between 1 and 200. */
export const POLL_NOTE_MAX = 200
/** And an option's own prompt for it: 120. */
export const POLL_NOTE_PROMPT_MAX = 120

const optionNoteSchema = z.object({
  option_id: z.string(),
  note: z.string(),
  /** Null where this reader may not see whose it is. */
  name: z.string().nullable(),
  mine: z.boolean(),
})
export type OptionNote = z.infer<typeof optionNoteSchema>

const optionNotesSchema = z.object({
  /** This person's own notes, by option id. */
  mine: z.record(z.string(), z.string()).catch({}),
  /** Every note, for whoever may read them; null for anybody else. */
  notes: z.array(optionNoteSchema).nullable(),
})
export type PollOptionNotes = z.infer<typeof optionNotesSchema>

export const NO_OPTION_NOTES: PollOptionNotes = { mine: {}, notes: null }

/** What this person may see of the notes on each poll's options, by poll id. Only polls with something to say come back. */
export async function fetchPollOptionNotes(pollIds: string[]): Promise<Map<string, PollOptionNotes>> {
  if (pollIds.length === 0) return new Map()
  const { data, error } = await supabase.rpc('poll_option_notes', { p_polls: pollIds })
  if (error) throw error
  return new Map(Object.entries(z.record(z.string(), optionNotesSchema).catch({}).parse(data ?? {})))
}

/** Add, change, or (with nothing) clear this person's note on an option they picked. */
export async function setPollOptionNote(optionId: string, note: string): Promise<void> {
  const { error } = await supabase.rpc('poll_option_note_set', { p_option: optionId, p_note: note.trim() })
  if (error) throw error
}

/** Why a note cannot be saved as it is, or null. An empty one is fine: it clears the note. */
export function noteProblem(note: string): string | null {
  const words = note.trim()
  return words.length > POLL_NOTE_MAX ? `Keep a note to ${POLL_NOTE_MAX} characters; this is ${words.length}.` : null
}
