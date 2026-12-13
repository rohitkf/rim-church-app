import { describe, expect, it } from 'vitest'
import { serviceRotaByTeam } from './serviceRota'
import type { RotaRow } from './guestRota'

const WORSHIP = { id: 'w', name: 'Worship', color: '#f00' }
const MEDIA = { id: 'm', name: 'Media', color: '#00f' }

const row = (id: string, dept: typeof WORSHIP, role_id: string | null, role_label: string, first: string, last = '', extra: Partial<RotaRow> = {}): RotaRow => ({
  id,
  service_id: 's1',
  department_id: dept.id,
  user_id: `u-${id}`,
  role_label,
  role_id,
  include_pre: true,
  include_during: true,
  include_post: true,
  not_sessions: null,
  tags: [],
  profile: { id: `u-${id}`, first_name: first, last_name: last },
  department: dept,
  ...extra,
})

const roles = [
  { id: 'wl1', department_id: 'w', name: 'Worship Leader 1', sort_order: 0, group_id: null },
  { id: 'wl2', department_id: 'w', name: 'Worship Leader 2', sort_order: 1, group_id: null },
  { id: 'bv1', department_id: 'w', name: 'Backing Vocal 1', sort_order: 2, group_id: 'g-bv' },
  { id: 'keys', department_id: 'w', name: 'Keys 1', sort_order: 3, group_id: 'g-band' },
  { id: 'cam', department_id: 'm', name: 'Camera 1', sort_order: 0, group_id: null },
]
const groups = [
  { id: 'g-band', department_id: 'w', name: 'Band', sort_order: 0 },
  { id: 'g-bv', department_id: 'w', name: 'Backing Vocals', sort_order: 1 },
]

describe('one service’s rota, team by team', () => {
  it('puts Worship first, then the teams by name', () => {
    const teams = serviceRotaByTeam(
      [row('1', MEDIA, 'cam', 'Camera 1', 'Ben', 'Thomas'), row('2', WORSHIP, 'wl1', 'Worship Leader 1', 'Joel', 'Mathew')],
      roles,
      groups,
    )
    expect(teams.map((t) => t.name)).toEqual(['Worship', 'Media'])
  })

  it('lists the leaders first, then each group in its own order, roles in the team’s order', () => {
    const [worship] = serviceRotaByTeam(
      [
        row('a', WORSHIP, 'bv1', 'Backing Vocal 1', 'Anu', 'George'),
        row('b', WORSHIP, 'keys', 'Keys 1', 'Sam', 'Varghese'),
        row('c', WORSHIP, 'wl2', 'Worship Leader 2', 'Rose', 'Kurian'),
        row('d', WORSHIP, 'wl1', 'Worship Leader 1', 'Joel', 'Mathew'),
      ],
      roles,
      groups,
    )
    expect(worship.groups.map((g) => g.name)).toEqual([null, 'Band', 'Backing Vocals'])
    expect(worship.groups[0].people.map((p) => `${p.role}: ${p.name}`)).toEqual(['Worship Leader 1: Joel Mathew', 'Worship Leader 2: Rose Kurian'])
    expect(worship.count).toBe(4)
  })

  it('names a guest and the row’s tags, and keeps a role the team no longer has by its label', () => {
    const [worship] = serviceRotaByTeam(
      [
        row('g', WORSHIP, null, 'Violin', 'Grace Mensah', '', { guest: true }),
        row('s', WORSHIP, 'wl1', 'Worship Leader 1', 'Nijimol', 'Varghese', { tags: [{ id: 't', name: 'Shadow', color: '#888', sort_order: 0, shown: true }] }),
      ],
      roles,
      groups,
    )
    const people = worship.groups.flatMap((g) => g.people)
    expect(people).toEqual([
      { role: 'Worship Leader 1', name: 'Nijimol Varghese', guest: false, tags: ['Shadow'] },
      { role: 'Violin', name: 'Grace Mensah', guest: true, tags: [] },
    ])
  })

  it('has nothing to say for a service nobody is on', () => {
    expect(serviceRotaByTeam([], roles, groups)).toEqual([])
  })
})
