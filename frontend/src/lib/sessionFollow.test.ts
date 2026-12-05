import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  describeFollow,
  followChoices,
  followColumns,
  followByName,
  followFromValue,
  followOf,
  followValue,
  fetchServiceTeams,
  followWords,
  ledOf,
  narrowedBy,
  nobodyYetWords,
  saveTemplateFollows,
  sessionKey,
  sessionsLedBy,
  teamOnRota,
  untilRotaWords,
  type RotaPerson,
  type TeamShape,
} from './sessionFollow'

/*
 * What a session follows, said in words, and the rest of the team read off
 * the rota (0376). The Owner: "would be great if the rest of the band or
 * people in worship team that supports the worship team is also shown in
 * that worship card in the service planner".
 */
const calls = vi.hoisted(() => ({ rpc: [] as [string, Record<string, unknown>][] }))
vi.mock('./supabaseClient', () => ({
  supabase: {
    rpc: (fn: string, args: Record<string, unknown>) => {
      calls.rpc.push([fn, args])
      if (fn === 'service_follow_teams')
        return Promise.resolve({ data: [{ id: 'ra1', department_id: 'w', person: 'ben', name: 'Ben Keys', role: 'Keys 1', role_id: 'r-keys' }], error: null })
      return Promise.resolve({ data: { linked: 2, unlinked: 1 }, error: null })
    },
  },
}))

const shape: TeamShape = {
  departments: [
    { id: 'w', name: 'Worship' },
    { id: 'm', name: 'Media' },
    { id: 'e', name: 'Empty' },
  ],
  groups: [
    { id: 'g-band', department_id: 'w', name: 'Band', sort_order: 2 },
    { id: 'g-lead', department_id: 'w', name: 'Worship Leaders', sort_order: 1 },
    { id: 'g-none', department_id: 'w', name: 'Nobody in it', sort_order: 3 },
  ],
  roles: [
    { id: 'r-keys', department_id: 'w', name: 'Keys 1', sort_order: 15, group_id: 'g-band' },
    { id: 'r-drums', department_id: 'w', name: 'Drums 1', sort_order: 12, group_id: 'g-band' },
    { id: 'r-wl2', department_id: 'w', name: 'Worship Leader 2', sort_order: 19, group_id: 'g-lead' },
    { id: 'r-wl1', department_id: 'w', name: 'Worship Leader 1', sort_order: 18, group_id: 'g-lead' },
    { id: 'r-support', department_id: 'w', name: 'Team Support', sort_order: 24, group_id: null },
    { id: 'r-coord', department_id: 'w', name: 'Team Coordinator', sort_order: 1, group_id: null },
    { id: 'r-cam', department_id: 'm', name: 'Camera 1', sort_order: 0, group_id: null },
  ],
}

const on = (id: string, person: string, first: string, role: string, roleId: string | null, more: Partial<RotaPerson> = {}): RotaPerson => ({
  id,
  department_id: 'w',
  person,
  name: `${first} Test`,
  role,
  role_id: roleId,
  shadow: false,
  ...more,
})

beforeEach(() => {
  calls.rpc = []
})

describe('what a session follows', () => {
  it('is a role, a group, or nothing', () => {
    expect(followOf({ follows_role_id: 'r-wl1', follows_group_id: null })).toEqual({ roleId: 'r-wl1', groupId: null })
    expect(followOf({ follows_role_id: null, follows_group_id: 'g-lead' })).toEqual({ roleId: null, groupId: 'g-lead' })
    expect(followOf({ follows_role_id: null, follows_group_id: null })).toBeNull()
    // A session read before the columns were there.
    expect(followOf({})).toBeNull()
    expect(followColumns(null)).toEqual({ follows_role_id: null, follows_group_id: null })
    expect(followColumns({ roleId: null, groupId: 'g-lead' })).toEqual({ follows_role_id: null, follows_group_id: 'g-lead' })
  })

  it('goes into one value for a list of choices, and comes back', () => {
    for (const f of [{ roleId: 'r-wl1', groupId: null }, { roleId: null, groupId: 'g-lead' }, null]) expect(followFromValue(followValue(f))).toEqual(f)
    expect(followValue(null)).toBe('')
  })

  it('is said by its team and its role, or by everybody in its group', () => {
    const one = describeFollow({ roleId: 'r-wl1', groupId: null }, shape)!
    expect(one).toMatchObject({ departmentId: 'w', team: 'Worship', what: 'Worship Leader 1', everybody: false, roleIds: ['r-wl1'] })
    expect(followWords(one)).toBe('Worship › Worship Leader 1')
    expect(nobodyYetWords(one)).toBe('Nobody is on the Worship rota as Worship Leader 1 yet')

    const all = describeFollow({ roleId: null, groupId: 'g-lead' }, shape)!
    expect(all).toMatchObject({ team: 'Worship', what: 'Worship Leaders', everybody: true })
    expect([...all.roleIds].sort()).toEqual(['r-wl1', 'r-wl2'])
    expect(followWords(all)).toBe('Worship › everybody in Worship Leaders')
    expect(nobodyYetWords(all)).toBe('Nobody is on the Worship rota in Worship Leaders yet')
  })

  it('is nothing in words for a session by hand, or a role that has gone', () => {
    expect(describeFollow(null, shape)).toBeNull()
    expect(describeFollow({ roleId: 'gone', groupId: null }, shape)).toBeNull()
    expect(describeFollow({ roleId: null, groupId: 'gone' }, shape)).toBeNull()
  })
})

// 0378. The Owner, asked what a session named Worship by hand should do: "I just want it to be dynamically work".
// 0379. And of the numbers: "Worship leader 3 doesn't mean link to worship 3 ... just head counts."
describe('what a session follows by its name alone', () => {
  it('is everybody in the leaders group for Worship, with a number after it or without', () => {
    const everybody = { roleId: null, groupId: 'g-lead' }
    for (const name of ['Worship', 'Worship 1', 'Worship 2', 'Worship 7']) expect(followByName(name, shape), name).toEqual(everybody)
  })

  it('reads the name as a person types it: any case, any spacing, a nought in front', () => {
    for (const name of ['  WORSHIP   1 ', 'worship1', 'Worship 01', ' worship ']) expect(followByName(name, shape), name).toEqual({ roleId: null, groupId: 'g-lead' })
  })

  it('is nothing for a name that only has the word in it', () => {
    for (const name of ['Praise and Worship', 'Worship team prayer', 'Worship 1234', 'Worship one', 'Message', '']) expect(followByName(name, shape), name).toBeNull()
  })

  it('goes by the team that keeps the set lists, whatever it is called, and its roles however they say leader', () => {
    const renamed: TeamShape = {
      departments: [
        { id: 'x', name: 'Worship' },
        { id: 'w', name: 'Music & Creative', is_worship: true },
      ],
      groups: [{ id: 'g', department_id: 'w', name: 'Leaders', sort_order: 0 }],
      roles: [{ id: 'r', department_id: 'w', name: 'Leader 4', sort_order: 0, group_id: 'g' }],
    }
    expect(followByName('Worship', renamed)).toEqual({ roleId: null, groupId: 'g' })
    expect(followByName('Worship 4', renamed)).toEqual({ roleId: null, groupId: 'g' })
  })

  it('is nothing where no team is the worship team, or it has no leaders group', () => {
    expect(followByName('Worship', { departments: [{ id: 'm', name: 'Media' }], groups: [], roles: [] })).toBeNull()
    expect(followByName('Worship', { ...shape, groups: shape.groups.filter((g) => g.id !== 'g-lead') })).toBeNull()
  })

  it('says of a name typed in while the rota is empty how long it stands', () => {
    expect(untilRotaWords(describeFollow({ roleId: 'r-wl1', groupId: null }, shape)!)).toBe('Until the Worship rota has a Worship Leader 1')
    expect(untilRotaWords(describeFollow({ roleId: null, groupId: 'g-lead' }, shape)!)).toBe('Until the Worship rota has somebody in Worship Leaders')
  })
})

describe('what a session can follow', () => {
  it('is offered a team at a time: its groups that hold roles, then its roles, in the team’s order, and never coordinating', () => {
    expect(followChoices(shape)).toEqual([
      { team: 'Media', choices: [{ value: 'role:r-cam', label: 'Camera 1' }] },
      {
        team: 'Worship',
        choices: [
          { value: 'group:g-lead', label: 'Everybody in Worship Leaders' },
          { value: 'group:g-band', label: 'Everybody in Band' },
          { value: 'role:r-drums', label: 'Drums 1' },
          { value: 'role:r-keys', label: 'Keys 1' },
          { value: 'role:r-wl1', label: 'Worship Leader 1' },
          { value: 'role:r-wl2', label: 'Worship Leader 2' },
          { value: 'role:r-support', label: 'Team Support' },
        ],
      },
    ])
  })
})

describe('the rest of the team, off the rota', () => {
  const info = describeFollow({ roleId: 'r-wl1', groupId: null }, shape)!
  const rota = [
    on('1', 'joel', 'Joel', 'Worship Leader 1', 'r-wl1'),
    on('2', 'rose', 'Rose', 'Worship Leader 2', 'r-wl2'),
    on('3', 'ben', 'Ben', 'Keys 1', 'r-keys'),
    on('4', 'sam', 'Sam', 'Drums 1', 'r-drums'),
    on('5', 'tim', 'Tim', 'Team Support', 'r-support'),
    on('6', 'old', 'Old', 'A role since deleted', null),
    on('7', 'cam', 'Cam', 'Camera 1', 'r-cam', { department_id: 'm' }),
    // A guest on the rota is keyed as a guest (lib/guestRota).
    on('9', 'guest:g1', 'Pastor Giftson', 'Keys 1', 'r-keys'),
  ]

  it('is grouped as the team groups it, in the team’s order, without whoever leads the session', () => {
    expect(teamOnRota(info, rota, shape, new Set(['joel']))).toEqual([
      { group: 'Worship Leaders', people: [{ key: '2', name: 'Rose Test', role: 'Worship Leader 2' }] },
      {
        group: 'Band',
        people: [
          { key: '4', name: 'Sam Test', role: 'Drums 1' },
          { key: '3', name: 'Ben Test', role: 'Keys 1' },
          { key: '9', name: 'Pastor Giftson Test', role: 'Keys 1' },
        ],
      },
      // In no group, and a role the team no longer has: still on the rota, so still on the card.
      {
        group: null,
        people: [
          { key: '5', name: 'Tim Test', role: 'Team Support' },
          { key: '6', name: 'Old Test', role: 'A role since deleted' },
        ],
      },
    ])
  })

  it('leaves out a guest who leads it, by the rota’s own key for a guest', () => {
    const lines = teamOnRota(info, rota, shape, new Set(['joel', 'guest:g1']))
    expect(lines.find((l) => l.group === 'Band')?.people.map((p) => p.name)).toEqual(['Sam Test', 'Ben Test'])
  })

  // 0379: a leader narrowed to another of the service's sessions is no part of this one.
  it('leaves out a leader who is not leading this session, and keeps a shadow in a leading role', () => {
    const everybody = describeFollow({ roleId: null, groupId: 'g-lead' }, shape)!
    const withShadow = [...rota, on('10', 'mia', 'Mia', 'Worship Leader 1', 'r-wl1', { shadow: true })]
    const lines = teamOnRota(everybody, withShadow, shape, new Set(['joel']))
    // Rose is Worship Leader 2 and is not leading it: she leads the other worship.
    expect(lines.find((l) => l.group === 'Worship Leaders')?.people).toEqual([{ key: '10', name: 'Mia Test', role: 'Worship Leader 1' }])
    expect(lines.find((l) => l.group === 'Band')?.people.map((p) => p.name)).toEqual(['Sam Test', 'Ben Test', 'Pastor Giftson Test'])
  })

  it('is nothing when the rota is empty, or is another team’s', () => {
    expect(teamOnRota(info, [], shape, new Set())).toEqual([])
    expect(teamOnRota(info, [rota[6]], shape, new Set())).toEqual([])
  })
})

describe('the people on a service’s teams, for everybody who reads the running order (0377)', () => {
  it('asks the database for the one service, and takes names and roles as given', async () => {
    const before = calls.rpc.length
    const people = await fetchServiceTeams('svc')
    expect(calls.rpc[before]).toEqual(['service_follow_teams', { p_service: 'svc' }])
    // An answer from before 0379 says nothing of shadows: nobody is one.
    expect(people).toEqual([{ id: 'ra1', department_id: 'w', person: 'ben', name: 'Ben Keys', role: 'Keys 1', role_id: 'r-keys', shadow: false }])
  })
})

describe('what a template says its sessions follow', () => {
  it('keys a session by its name, lower case and trimmed, as its descriptions are', () => {
    expect(sessionKey('  Worship 1 ')).toBe('worship 1')
  })

  it('sends only the sessions that follow something, each with its one role or group', async () => {
    const answer = await saveTemplateFollows('t1', [
      { session_name: ' Worship 1 ', follow: { roleId: 'r-wl1', groupId: null } },
      { session_name: 'Worship', follow: { roleId: null, groupId: 'g-lead' } },
      { session_name: 'Message', follow: null },
      { session_name: '   ', follow: { roleId: 'r-wl1', groupId: null } },
    ])
    expect(answer).toEqual({ linked: 2, unlinked: 1 })
    expect(calls.rpc).toEqual([
      [
        'set_service_template_follows',
        {
          p_template: 't1',
          p_follows: [
            { session_name: 'Worship 1', role_id: 'r-wl1' },
            { session_name: 'Worship', group_id: 'g-lead' },
          ],
          p_upcoming: true,
        },
      ],
    ])
  })

  it('can leave the services to come as they are', async () => {
    await saveTemplateFollows('t1', [], false)
    expect(calls.rpc[0][1]).toEqual({ p_template: 't1', p_follows: [], p_upcoming: false })
  })
})

// 0379. Asked how two worship sessions in one service should each know its leaders, the Owner chose: the worship head says, on the rota.
describe('which of a service’s sessions one leader leads', () => {
  const wl1 = shape.roles.find((r) => r.id === 'r-wl1')
  const sessions = [
    { id: 's2', service_id: 'svc', session_name: 'Worship 2', order_index: 4, follows_role_id: null, follows_group_id: 'g-lead' },
    { id: 's1', service_id: 'svc', session_name: 'Worship 1', order_index: 1, follows_role_id: null, follows_group_id: 'g-lead' },
    { id: 'msg', service_id: 'svc', session_name: 'Message', order_index: 3, follows_role_id: null, follows_group_id: null },
    { id: 'solo', service_id: 'svc', session_name: 'Special song', order_index: 5, follows_role_id: 'r-wl1', follows_group_id: null },
    { id: 'else', service_id: 'other', session_name: 'Worship 1', order_index: 1, follows_role_id: null, follows_group_id: 'g-lead' },
  ]
  const following = sessionsLedBy(sessions, 'svc', wl1)

  it('is out of the sessions of that service that follow their role or its group, in running order', () => {
    expect(following.map((s) => s.id)).toEqual(['s1', 's2', 'solo'])
    expect(sessionsLedBy(sessions, 'svc', shape.roles.find((r) => r.id === 'r-wl2')).map((s) => s.id)).toEqual(['s1', 's2'])
    expect(sessionsLedBy(sessions, 'svc', shape.roles.find((r) => r.id === 'r-keys'))).toEqual([])
    // A rota row whose role has gone.
    expect(sessionsLedBy(sessions, 'svc', undefined)).toEqual([])
  })

  it('is every one until somebody narrows them', () => {
    expect(ledOf(null, following).map((s) => s.id)).toEqual(['s1', 's2', 'solo'])
    expect(ledOf(['s2'], following).map((s) => s.id)).toEqual(['s2'])
  })

  it('is every one again when none of the sessions they were narrowed to still follows', () => {
    expect(ledOf(['gone', 'msg'], following).map((s) => s.id)).toEqual(['s1', 's2', 'solo'])
    // One that still does counts; the rest of what it names is ignored.
    expect(ledOf(['gone', 's1'], following).map((s) => s.id)).toEqual(['s1'])
  })

  it('switches one session off and on, and says null when it is all of them again', () => {
    expect(narrowedBy(null, following, 's1')).toEqual(['s2', 'solo'])
    expect(narrowedBy(['s2', 'solo'], following, 'solo')).toEqual(['s2'])
    expect(narrowedBy(['s2'], following, 's1')).toEqual(['s1', 's2'])
    expect(narrowedBy(['s1', 's2'], following, 'solo')).toBeNull()
  })

  it('never leaves a leader leading nothing', () => {
    expect(narrowedBy(['s2'], following, 's2')).toEqual(['s2'])
    // And a narrowing that has stopped counting is replaced by what is said now, not added to.
    expect(narrowedBy(['gone'], following, 's1')).toEqual(['s2', 'solo'])
  })
})
