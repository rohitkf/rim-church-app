import { describe, expect, it } from 'vitest'
import migration from '../../../supabase/migrations/0459_church_feedback_with_a_name_or_without.sql?raw'
import { CHURCH_STATUSES, CHURCH_TOPICS, churchStatus, senderOf, topicLabel, type ChurchFeedback } from './churchFeedback'
import { MAX_BODY, MAX_REPLY } from './feedback'

const listed = (column: string) =>
  [...(migration.match(new RegExp(`check \\(${column} in \\(([^)]*)\\)\\)`))?.[1] ?? '').matchAll(/'([a-z_]+)'/g)].map((m) => m[1])

/*
 * The form offers these and the database checks them (0459). One the form
 * offers that the check refuses is a Send that fails for no reason the
 * person can see.
 */
describe('what the form offers', () => {
  it('is exactly the topics and statuses the database takes, in order', () => {
    expect(listed('topic')).toHaveLength(8)
    expect(CHURCH_TOPICS.map((t) => t.value)).toEqual(listed('topic'))
    expect(CHURCH_STATUSES.map((s) => s.value)).toEqual(listed('status'))
  })

  it('is no longer than the database takes', () => {
    expect(migration).toContain(`char_length(btrim(body)) between 1 and ${MAX_BODY}`)
    expect(migration).toContain(`char_length(reply) <= ${MAX_REPLY}`)
  })

  it('has words for a topic or a status it has not heard of, rather than none', () => {
    expect(topicLabel('worship')).toBe('Worship and music')
    expect(topicLabel('something_new')).toBe('Something else')
    expect(churchStatus('something_new').label).toBe('New')
  })
})

describe('whose it says it is', () => {
  const f = (over: Partial<ChurchFeedback>) =>
    ({ id: 'f', topic: 'other', body: 'x', anonymous: false, mine: false, sender: 'Grace Mensah', created_at: '', status: 'new', reply: null, replier: null, status_changed_at: null, ...over }) as ChurchFeedback

  it('names whoever put their name to it, to anybody who reads it', () => {
    expect(senderOf(f({}), false)).toBe('Grace Mensah')
    expect(senderOf(f({ sender: '' }), false)).toBe('Somebody')
  })

  it('names the sender of an anonymous one to the Owner alone, even where the name was sent', () => {
    expect(senderOf(f({ anonymous: true }), true)).toBe('Grace Mensah')
    expect(senderOf(f({ anonymous: true }), false)).toBe('Anonymous')
    expect(senderOf(f({ anonymous: true, sender: null }), false)).toBe('Anonymous')
    expect(senderOf(f({ anonymous: true, mine: true }), false)).toBe('You')
  })

  it('is decided by the database first: the list leaves the name out for everybody but the Owner and the sender', () => {
    expect(migration).toContain('case when not f.anonymous or v_owner or f.created_by = me then')
    expect(migration).toMatch(/create policy church_feedback_own[\s\S]*created_by = \(select auth\.uid\(\)\) or exists \(select 1 from public\.app_owner/)
  })
})
