import { describe, expect, it } from 'vitest'
import { carriesPhase, countsTowardReadiness, readinessOf, serviceReadiness, countedWords, type CountedParts } from './readiness'

describe('readinessOf', () => {
  it('gives each stage a third of the item', () => {
    expect(readinessOf({ total: 3, memberComplete: 1, headVerified: 1, coordinatorVerified: 1 }).pct).toBe(67)
  })

  it('is 100 only when everything is signed off', () => {
    expect(readinessOf({ total: 2, memberComplete: 0, headVerified: 0, coordinatorVerified: 2 }).pct).toBe(100)
    expect(readinessOf({ total: 2, memberComplete: 2, headVerified: 0, coordinatorVerified: 0 }).pct).toBe(33)
  })

  it('reports nothing rather than zero when there is no work', () => {
    expect(readinessOf({ total: 0, memberComplete: 0, headVerified: 0, coordinatorVerified: 0 }).pct).toBeNull()
  })
})

describe('serviceReadiness', () => {
  const assignments = [
    { id: 'a1', service_id: 's1', department_id: 'media', role_id: 'camera' },
    { id: 'a2', service_id: 's1', department_id: 'audio', role_id: 'foh' },
  ]
  const roleItems = [
    { id: 'i1', role_id: 'camera' },
    { id: 'i2', role_id: 'camera' },
    { id: 'i3', role_id: 'foh' },
  ]

  it('counts an item with no progress row as pending', () => {
    const { overall, byDepartment } = serviceReadiness({ assignments, roleItems, progress: [] })
    expect(overall).toMatchObject({ total: 3, pct: 0 })
    expect(byDepartment.get('media')?.total).toBe(2)
    expect(byDepartment.get('audio')?.pct).toBe(0)
  })

  it('splits progress by team', () => {
    const { overall, byDepartment } = serviceReadiness({
      assignments,
      roleItems,
      progress: [
        { assignment_id: 'a1', item_id: 'i1', status: 'coordinator_verified' },
        { assignment_id: 'a1', item_id: 'i2', status: 'member_complete' },
        { assignment_id: 'a2', item_id: 'i3', status: 'head_verified' },
      ],
    })
    // media: (1 + 1/3) / 2 = 67%; audio: (2/3) / 1 = 67%; overall: 2/3
    expect(byDepartment.get('media')?.pct).toBe(67)
    expect(byDepartment.get('audio')?.pct).toBe(67)
    expect(overall.pct).toBe(67)
    expect(overall.coordinatorVerified).toBe(1)
  })

  it('ignores an assignment with no role, which owes no checklist', () => {
    const { overall } = serviceReadiness({
      assignments: [{ id: 'a3', service_id: 's1', department_id: 'media', role_id: null }],
      roleItems,
      progress: [],
    })
    expect(overall.total).toBe(0)
    expect(overall.pct).toBeNull()
  })

  it('does not credit one assignment with another\'s progress', () => {
    const twoPeople = [
      { id: 'a1', service_id: 's1', department_id: 'media', role_id: 'camera' },
      { id: 'a4', service_id: 's1', department_id: 'media', role_id: 'camera' },
    ]
    const { overall } = serviceReadiness({
      assignments: twoPeople,
      roleItems,
      progress: [
        { assignment_id: 'a1', item_id: 'i1', status: 'coordinator_verified' },
        { assignment_id: 'a1', item_id: 'i2', status: 'coordinator_verified' },
      ],
    })
    expect(overall.total).toBe(4)
    expect(overall.pct).toBe(50)
  })
})

/*
 * An assignment carries the halves of its checklist the rota gave it
 * (0112). Somebody down for setting up only does not hold the team's
 * readiness down with a packing-up list they were never asked for.
 */
describe('an assignment that carries only one half', () => {
  const items = [
    { id: 'setup', role_id: 'r', phase: 'pre' },
    { id: 'packup', role_id: 'r', phase: 'post' },
  ]
  const base = { id: 'a', service_id: 's', department_id: 'd', role_id: 'r' }

  it('counts both halves when nothing is said', () => {
    expect(serviceReadiness({ assignments: [base], roleItems: items, progress: [] }).overall.total).toBe(2)
  })

  it('counts only the half it carries', () => {
    const r = serviceReadiness({
      assignments: [{ ...base, include_pre: true, include_post: false }],
      roleItems: items,
      progress: [{ assignment_id: 'a', item_id: 'setup', status: 'coordinator_verified' }],
    })
    expect(r.overall.total).toBe(1)
    expect(r.overall.pct).toBe(100)
  })

  it('reads carriesPhase the same way', () => {
    expect(carriesPhase({ include_pre: false, include_post: true }, 'pre')).toBe(false)
    expect(carriesPhase({ include_pre: false, include_post: true }, 'post')).toBe(true)
    expect(carriesPhase({}, 'pre')).toBe(true)
  })
})

describe('an optional line', () => {
  const assignments = [
    { id: 'a1', service_id: 's1', department_id: 'media', role_id: 'camera' },
    { id: 'a2', service_id: 's1', department_id: 'media', role_id: 'camera' },
  ]
  const roleItems = [
    { id: 'i1', role_id: 'camera' },
    { id: 'i2', role_id: 'camera', optional: true },
  ]

  it('does not hold a team below 100% while nobody has taken it on', () => {
    const { overall, byDepartment } = serviceReadiness({
      assignments: [assignments[0]],
      roleItems,
      progress: [{ assignment_id: 'a1', item_id: 'i1', status: 'coordinator_verified' }],
    })
    expect(byDepartment.get('media')).toMatchObject({ total: 1, pct: 100 })
    expect(overall.pct).toBe(100)
  })

  it('counts once the person holding the role ticks it, and needs signing off like the rest', () => {
    const { byDepartment } = serviceReadiness({
      assignments: [assignments[0]],
      roleItems,
      progress: [
        { assignment_id: 'a1', item_id: 'i1', status: 'coordinator_verified' },
        { assignment_id: 'a1', item_id: 'i2', status: 'member_complete' },
      ],
    })
    // (1 + 1/3) / 2 = 67%
    expect(byDepartment.get('media')).toMatchObject({ total: 2, memberComplete: 1, pct: 67 })
  })

  it('is taken on per person: one camera ticking it does not make it owed by the other', () => {
    const { byDepartment } = serviceReadiness({
      assignments,
      roleItems,
      progress: [
        { assignment_id: 'a1', item_id: 'i1', status: 'coordinator_verified' },
        { assignment_id: 'a1', item_id: 'i2', status: 'coordinator_verified' },
        { assignment_id: 'a2', item_id: 'i1', status: 'coordinator_verified' },
      ],
    })
    expect(byDepartment.get('media')).toMatchObject({ total: 3, pct: 100 })
  })

  it('drops out again when the tick is taken back', () => {
    expect(countsTowardReadiness({ optional: true }, 'pending')).toBe(false)
    expect(countsTowardReadiness({ optional: true }, 'member_complete')).toBe(true)
    expect(countsTowardReadiness({ optional: false }, 'pending')).toBe(true)
    expect(countsTowardReadiness({}, 'pending')).toBe(true)
  })
})

describe('the during-the-service part (0260)', () => {
  const items = [
    { id: 'setup', role_id: 'r', phase: 'pre' },
    { id: 'record', role_id: 'r', phase: 'during' },
    { id: 'packup', role_id: 'r', phase: 'post' },
  ]
  const base = { id: 'a', service_id: 's', department_id: 'd', role_id: 'r' }

  it('counts in readiness like the other two parts', () => {
    const r = serviceReadiness({
      assignments: [base],
      roleItems: items,
      progress: [{ assignment_id: 'a', item_id: 'record', status: 'coordinator_verified' }],
    })
    expect(r.overall).toMatchObject({ total: 3, pct: 33 })
  })

  it('is left out for somebody the rota has not given it to', () => {
    const r = serviceReadiness({
      assignments: [{ ...base, include_during: false }],
      roleItems: items,
      progress: [],
    })
    expect(r.overall.total).toBe(2)
    expect(carriesPhase({ include_during: false }, 'during')).toBe(false)
    expect(carriesPhase({}, 'during')).toBe(true)
  })
})

/* The Dashboard's percentages count what the church chose (the Owner, 29 December 2026). */
describe('which parts of the list count', () => {
  const items = [
    { id: 'pre', role_id: 'r', phase: 'pre' },
    { id: 'during', role_id: 'r', phase: 'during' },
    { id: 'post', role_id: 'r', phase: 'post' },
  ] as Parameters<typeof serviceReadiness>[0]['roleItems']
  const assignments = [{ id: 'a', service_id: 's', department_id: 'd', role_id: 'r' }]
  const progress = [{ assignment_id: 'a', item_id: 'pre', status: 'coordinator_verified' as const }]
  const pct = (counted?: CountedParts) => serviceReadiness({ assignments, roleItems: items, progress, counted }).overall

  it('is a hundred once before the service is signed off, whatever is left after it', () => {
    expect(pct({ during: false, after: false })).toMatchObject({ total: 1, pct: 100 })
    expect(pct({ during: true, after: false })).toMatchObject({ total: 2, pct: 50 })
    expect(pct({ during: false, after: true }).total).toBe(2)
    expect(pct({ during: true, after: true }).total).toBe(3)
    expect(pct().total).toBe(3)
  })

  it('says which it counts, and nothing when it is the whole list', () => {
    expect(countedWords({ during: false, after: false })).toBe('before the service')
    expect(countedWords({ during: true, after: false })).toBe('before and during the service')
    expect(countedWords({ during: false, after: true })).toBe('before and after the service')
    expect(countedWords({ during: true, after: true })).toBeNull()
  })
})
