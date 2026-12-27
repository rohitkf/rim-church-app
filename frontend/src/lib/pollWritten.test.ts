import { beforeEach, describe, expect, it, vi } from 'vitest'

const { rpc } = vi.hoisted(() => ({ rpc: vi.fn() }))
vi.mock('./supabaseClient', () => ({ supabase: { rpc } }))

import {
  NO_OPTION_NOTES,
  NO_WRITTEN,
  POLL_ANSWER_MAX,
  POLL_NOTE_MAX,
  POLL_NOTE_PROMPT_MAX,
  alsoRead,
  answerProblem,
  fetchPollOptionNotes,
  fetchPollWritten,
  noteProblem,
  setPollAnswer,
  setPollOptionNote,
  whoReadsAnswers,
} from './pollWritten'
import notesMigration from '../../../supabase/migrations/0409_an_option_can_ask_for_a_detail.sql?raw'
import migration from '../../../supabase/migrations/0407_a_poll_answered_in_your_own_words.sql?raw'

beforeEach(() => rpc.mockReset())

describe('a poll answered in the person’s own words (0407)', () => {
  it('reads the answers to several polls in one call', async () => {
    rpc.mockResolvedValue({
      data: {
        p1: { count: 2, mine: 'More songs.', answers: [{ id: 'a1', answer: 'More songs.', name: 'Joel Skaria', mine: true, at: '2026-12-21T10:00:00Z' }, { id: 'a2', answer: 'Shorter notices.', name: null, mine: false, at: '2026-12-21T11:00:00Z' }] },
        p2: { count: 5, mine: null, answers: null },
      },
      error: null,
    })
    const got = await fetchPollWritten(['p1', 'p2'])
    expect(rpc).toHaveBeenCalledWith('poll_written', { p_polls: ['p1', 'p2'] })
    expect(got.get('p1')?.answers?.[1].name).toBeNull()
    expect(got.get('p2')).toEqual({ count: 5, mine: null, answers: null })
  })

  it('asks the database nothing when there is no written poll', async () => {
    expect((await fetchPollWritten([])).size).toBe(0)
    expect(rpc).not.toHaveBeenCalled()
  })

  it('gives a poll with nothing back an empty answer, not a failure', async () => {
    rpc.mockResolvedValue({ data: null, error: null })
    expect((await fetchPollWritten(['p1'])).get('p1')).toBeUndefined()
    expect(NO_WRITTEN).toEqual({ count: 0, mine: null, answers: null })
  })

  it('sends the words, trimmed, and nothing to take an answer back', async () => {
    rpc.mockResolvedValue({ data: null, error: null })
    await setPollAnswer('p1', '  A barbecue  ')
    expect(rpc).toHaveBeenLastCalledWith('poll_answer_set', { p_poll: 'p1', p_answer: 'A barbecue' })
    await setPollAnswer('p1', '')
    expect(rpc).toHaveBeenLastCalledWith('poll_answer_set', { p_poll: 'p1', p_answer: '' })
  })

  it('holds an answer to the length the database does', () => {
    expect(POLL_ANSWER_MAX).toBe(2000)
    expect(migration).toContain('char_length(answer) between 1 and 2000')
    expect(answerProblem('a'.repeat(2000))).toBeNull()
    expect(answerProblem('a'.repeat(2001))).toBe('Keep it to 2,000 characters; this is 2,001.')
    expect(answerProblem('   ')).toBe('Write something first.')
  })
})

describe('a note under an option (0409)', () => {
  it('reads the notes on several polls in one call', async () => {
    rpc.mockResolvedValue({
      data: {
        p1: { mine: { o1: 'after 2pm' }, notes: [{ option_id: 'o1', note: 'after 2pm', name: 'Joel Skaria', mine: true }, { option_id: 'o1', note: 'mornings', name: null, mine: false }] },
        p2: { mine: {}, notes: null },
      },
      error: null,
    })
    const got = await fetchPollOptionNotes(['p1', 'p2', 'p3'])
    expect(rpc).toHaveBeenCalledWith('poll_option_notes', { p_polls: ['p1', 'p2', 'p3'] })
    expect(got.get('p1')?.mine.o1).toBe('after 2pm')
    expect(got.get('p1')?.notes?.[1].name).toBeNull()
    expect(got.get('p2')).toEqual({ mine: {}, notes: null })
    // A poll with no option that asks and no note is not sent back at all.
    expect(got.get('p3')).toBeUndefined()
    expect(NO_OPTION_NOTES).toEqual({ mine: {}, notes: null })
  })

  it('asks nothing when there is no poll', async () => {
    expect((await fetchPollOptionNotes([])).size).toBe(0)
    expect(rpc).not.toHaveBeenCalled()
  })

  it('saves the note trimmed, and nothing to clear it', async () => {
    rpc.mockResolvedValue({ data: null, error: null })
    await setPollOptionNote('o1', ' after 2pm ')
    expect(rpc).toHaveBeenLastCalledWith('poll_option_note_set', { p_option: 'o1', p_note: 'after 2pm' })
    await setPollOptionNote('o1', '  ')
    expect(rpc).toHaveBeenLastCalledWith('poll_option_note_set', { p_option: 'o1', p_note: '' })
  })

  it('holds a note and its prompt to the lengths the database does', () => {
    expect(POLL_NOTE_MAX).toBe(200)
    expect(POLL_NOTE_PROMPT_MAX).toBe(120)
    expect(notesMigration).toContain('char_length(note) between 1 and 200')
    expect(notesMigration).toContain('char_length(note_prompt) between 1 and 120')
    expect(noteProblem('a'.repeat(200))).toBeNull()
    expect(noteProblem('')).toBeNull()
    expect(noteProblem('a'.repeat(201))).toBe('Keep a note to 200 characters; this is 201.')
  })
})

describe('who is told reads an answer', () => {
  it('names the Owner, and whoever else Settings lets in, in the words under the box', () => {
    expect(whoReadsAnswers({ seenBy: 'asker', anonymous: true, also: alsoRead('owner', true) })).toBe(
      'Whoever asked reads the answers, without names. The Owner can read them too, and see whose they are.',
    )
    expect(whoReadsAnswers({ seenBy: 'everyone', anonymous: true, also: alsoRead('leads', true) })).toBe(
      'Everybody it is for reads the answers, without names. The Owner, the Admins and the team’s Heads can see whose they are.',
    )
    expect(whoReadsAnswers({ seenBy: 'asker', anonymous: false, also: alsoRead('leads', false) })).toBe(
      'Whoever asked reads the answers, with names. The Owner and the Admins can read them too.',
    )
  })
})
