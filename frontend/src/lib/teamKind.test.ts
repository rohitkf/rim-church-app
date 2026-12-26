import { describe, expect, it } from 'vitest'
import { serviceTeams, teamOptions } from './teamKind'
import type { Department } from './types'

const team = (id: string, kind?: 'service' | 'church') => ({ id, name: id, kind }) as Department

describe('the two kinds of team', () => {
  it('leaves church teams out of what counts for a service, and keeps a team with no kind', () => {
    expect(serviceTeams([team('Worship', 'service'), team('Food', 'church'), team('Old')]).map((d) => d.id)).toEqual(['Worship', 'Old'])
  })
  it('puts a picker under two headings only when there are two kinds', () => {
    expect(teamOptions([team('Food', 'church'), team('Worship', 'service')])).toEqual([
      { label: 'Service teams', options: [{ value: 'Worship', label: 'Worship' }] },
      { label: 'Church teams', options: [{ value: 'Food', label: 'Food' }] },
    ])
    expect(teamOptions([team('Worship')])).toEqual([{ value: 'Worship', label: 'Worship' }])
    expect(teamOptions([])).toEqual([])
  })
})
