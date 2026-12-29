import { describe, expect, it } from 'vitest'
import { groupOf, teamsByGroup } from './teamGroups'

const groups = [
  { id: 'w', name: 'Worship arts' },
  { id: 'm', name: 'Media' },
  { id: 'e', name: 'Empty' },
]
const team = (name: string, group_id?: string | null) => ({ name, group_id })
const shape = (teams: ReturnType<typeof team>[]) => teamsByGroup(teams, groups).map((p) => [p.group?.name ?? null, p.teams.map((t) => t.name)])

describe('teams under their groups', () => {
  it('sets each group out by name, then the teams under none', () => {
    expect(shape([team('Audio'), team('Livestream', 'm'), team('Singers', 'w'), team('Social Media', 'm'), team('Office', null)])).toEqual([
      ['Media', ['Livestream', 'Social Media']],
      ['Worship arts', ['Singers']],
      [null, ['Audio', 'Office']],
    ])
  })

  it('keeps a team in sight when its group is gone or not read yet', () => {
    expect(shape([team('Livestream', 'deleted')])).toEqual([[null, ['Livestream']]])
    expect(groupOf(team('Livestream', 'm'), [])).toBeNull()
  })
})
