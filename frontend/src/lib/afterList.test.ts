import { describe, expect, it } from 'vitest'
import { afterListWaits } from './afterList'
import type { ChecklistItemStatus } from './types'

/* The same answers after_list_waits() gives in the database (0452). */
const cam = { role_id: 'cam' }
const line = (id: string, over: Record<string, unknown> = {}) => ({ id, role_id: 'cam', phase: 'post', created_at: '2026-12-01T09:00:00+00:00', ...over })
const ENDED = Date.parse('2026-12-27T13:00:00Z')
const at = (by: Record<string, ChecklistItemStatus>) => (id: string) => by[id] ?? 'pending'

describe('whether an after-service list waits for its final approval', () => {
  it('waits until every line has its third signature', () => {
    const items = [line('a'), line('b')]
    expect(afterListWaits(cam, items, at({}), ENDED)).toBe(true)
    expect(afterListWaits(cam, items, at({ a: 'coordinator_verified', b: 'head_verified' }), ENDED)).toBe(true)
    expect(afterListWaits(cam, items, at({ a: 'coordinator_verified', b: 'coordinator_verified' }), ENDED)).toBe(false)
  })

  it('counts an optional line once it is taken on, and no line added after the service', () => {
    const items = [line('a'), line('opt', { optional: true }), line('new', { created_at: '2026-12-28T09:00:00+00:00' })]
    expect(afterListWaits(cam, items, at({ a: 'coordinator_verified' }), ENDED)).toBe(false)
    expect(afterListWaits(cam, items, at({ a: 'coordinator_verified', opt: 'member_complete' }), ENDED)).toBe(true)
  })

  it('has nothing to wait for where nothing counts', () => {
    expect(afterListWaits(cam, [line('pre', { phase: 'pre' }), line('x', { role_id: 'desk' }), line('opt', { optional: true })], at({}), ENDED)).toBeNull()
    expect(afterListWaits({ ...cam, include_post: false }, [line('a')], at({}), ENDED)).toBeNull()
  })
})
