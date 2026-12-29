import { describe, expect, it } from 'vitest'
import { checkAllReach, leftToCheck } from './checkAll'
import type { ChecklistItemStatus } from './types'

const items = [
  { id: 'a', phase: 'pre' as const },
  { id: 'b', phase: 'pre' as const },
  { id: 'c', phase: 'pre' as const },
  { id: 'opt', phase: 'pre' as const, optional: true },
  { id: 'd', phase: 'post' as const },
]
const at = (s: Record<string, ChecklistItemStatus>) => (id: string) => s[id] ?? 'pending'

describe('what Check all has left to tick', () => {
  it('goes as far as each person may sign', () => {
    expect(checkAllReach({ head: true, sign: true })).toBe(3)
    expect(checkAllReach({ head: false, sign: true })).toBe(3)
    expect(checkAllReach({ head: true, sign: false })).toBe(2)
    expect(checkAllReach({ head: false, sign: false })).toBe(1)
  })

  it('counts only the lines of that part not there yet', () => {
    const status = at({ a: 'member_complete', b: 'head_verified' })
    expect(leftToCheck(items, 'pre', status, 3)).toBe(3)
    expect(leftToCheck(items, 'pre', status, 2)).toBe(2)
    expect(leftToCheck(items, 'pre', status, 1)).toBe(1)
    expect(leftToCheck(items, 'post', status, 1)).toBe(1)
    expect(leftToCheck(items, 'during', status, 3)).toBe(0)
  })

  it('leaves an optional line alone until somebody has taken it on', () => {
    expect(leftToCheck(items, 'pre', at({ opt: 'member_complete' }), 3)).toBe(4)
  })
})
