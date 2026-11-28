import { z } from 'zod'
import { supabase } from './supabaseClient'
import { NOTE_MAX, tidyNote } from './sessionNote'

/*
 * A note for one person about a session they are on (0339).
 *
 * Not the session's note (lib/sessionNote), which is part of the plan and
 * goes wherever the running order goes, and not a comment
 * (lib/sessionComments), which is a Pastor's word to whoever runs the
 * church. This is the planner's word to the one person: "Start with the
 * new song, then the offering." They read it on their Dashboard; nobody
 * else does but whoever could have written it.
 *
 * It hangs on the row that puts them on the session, so taking them off
 * takes it with them. Somebody with no account yet has nowhere to be shown
 * one, and the database refuses it for a guest.
 */

export const PERSON_NOTE_MAX = NOTE_MAX
export const tidyPersonNote = tidyNote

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
