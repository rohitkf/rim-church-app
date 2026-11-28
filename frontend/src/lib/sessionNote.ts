/**
 * A session's note (0316): one piece of text about the session for
 * everybody who reads the running order. "Communion follows, elements on
 * the table by 10:40."
 *
 * Not a comment (lib/sessionComments): that is a Pastor's word to whoever
 * runs the church, private, and never on the Preview or the sheet. A note
 * is part of the plan and goes wherever the session goes.
 */

/** The most a note runs to: what a card, and a row of the exported sheet, can carry and still be read. The database holds the same line. */
export const NOTE_MAX = 500

/**
 * What was typed, as it is kept: its lines, each tidied, no run of blank
 * ones, nothing either end, no longer than the most. Null when that leaves
 * nothing — which is how a note is taken off.
 *
 * It was one line until the Owner found Enter did nothing in it
 * (28 November 2026): a note says a few things ("Communion follows.",
 * "Elements on the table by 10:40."), and a line each is how they read.
 * The same tidying as a person's description (lib/sessionPersonNotes).
 */
export function tidyNote(typed: string | null | undefined): string | null {
  const text = (typed ?? '')
    .replace(/\r\n?/g, '\n')
    .replace(/[ \t]+/g, ' ')
    .replace(/ ?\n ?/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .replace(/^[ \n]+|[ \n]+$/g, '')
    .slice(0, NOTE_MAX)
    .replace(/[ \n]+$/g, '')
  return text || null
}

/** The note a session carries, or null: a row read before 0316 has none. */
export const noteOf = (session: { note?: string | null }): string | null => tidyNote(session.note)
