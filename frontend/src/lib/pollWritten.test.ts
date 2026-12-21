import { beforeEach, describe, expect, it, vi } from 'vitest'

const { rpc } = vi.hoisted(() => ({ rpc: vi.fn() }))
vi.mock('./supabaseClient', () => ({ supabase: { rpc } }))

import { NO_WRITTEN, POLL_ANSWER_MAX, answerProblem, fetchPollWritten, setPollAnswer } from './pollWritten'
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
