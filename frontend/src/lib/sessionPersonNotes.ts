import { z } from 'zod'
import { supabase } from './supabaseClient'

/*
 * What one person should do in a session they are on (0339, 0340).
 *
 * Not the session's note (lib/sessionNote), which is part of the plan and
 * goes wherever the running order goes, and not a comment
 * (lib/sessionComments), which is a Pastor's word to whoever runs the
 * church. This is the planner's description for the one person: the
 * songs, the order, who to hand over to. They read it on their Dashboard;
 * nobody else does but whoever could have written it.
 *
 * It began as a one-line note. The Owner's word the same day was "what I
 * meant was like a description kinda thing", so it keeps its line breaks
 * and runs to 2,000 characters. The table and its column kept their
 * names (`session_person_notes.note`).
 *
 * It hangs on the row that puts them on the session, so taking them off
 * takes it with them. Somebody with no account yet has nowhere to be shown
 * one, and the database refuses it for a guest.
 */

/** The most a description runs to. The database holds the same line. */
export const PERSON_NOTE_MAX = 2000

/**
 * What was typed, as it is kept: its lines, each tidied, no run of blank
 * ones, nothing either end, no longer than the most. Null when that
 * leaves nothing, which is how a description is taken off. The database
 * tidies it the same way (`session_person_note_set`).
 */
export function tidyPersonNote(typed: string | null | undefined): string | null {
  const text = (typed ?? '')
    .replace(/\r\n?/g, '\n')
    .replace(/[ \t]+/g, ' ')
    .replace(/ ?\n ?/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .replace(/^[ \n]+|[ \n]+$/g, '')
    .slice(0, PERSON_NOTE_MAX)
    .replace(/[ \n]+$/g, '')
  return text || null
}

const rowSchema = z.object({ assignee_id: z.string(), note: z.string() })

/** Under this prefix so a session's people changing reads the notes again (lib/liveTables). */
export const SESSION_PERSON_NOTES_KEY = ['session-person-notes'] as const

/**
 * The notes on these rows that this person may read: all of them for
 * whoever plans the service, their own for anybody else. By the row that
 * puts somebody on a session.
 */
export async function fetchSessionPersonNotes(assigneeIds: readonly string[]): Promise<Map<string, string>> {
  if (assigneeIds.length === 0) return new Map()
  const { data, error } = await supabase.from('session_person_notes').select('assignee_id, note').in('assignee_id', [...assigneeIds])
  if (error) throw error
  return new Map(z.array(rowSchema).parse(data ?? []).map((r) => [r.assignee_id, r.note]))
}

/** Write it, change it, or — with nothing — take it off. Answers with what was kept. */
export async function setSessionPersonNote(assigneeId: string, note: string | null): Promise<string | null> {
  const { data, error } = await supabase.rpc('session_person_note_set', { p_assignee: assigneeId, p_note: tidyPersonNote(note) ?? '' })
  if (error) throw error
  return typeof data === 'string' ? data : null
}
