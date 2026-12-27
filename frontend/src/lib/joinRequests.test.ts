import { describe, expect, it } from 'vitest'
import { joinOptions, joinableTeams } from './joinRequests'
import { decide, type Holder } from './permissions'
import type { Department, JoinRequest } from './types'

function dept(id: string, name: string): Department {
  return {
    id,
    name,
    handbook_url: null,
    color: null,
    is_service_flow: false,
    is_worship: false,
    created_at: '2026-01-01T00:00:00Z',
    updated_at: '2026-01-01T00:00:00Z',
  }
}

function request(department_id: string, status: JoinRequest['status'], id = `r-${department_id}`): JoinRequest {
  return {
    id,
    user_id: 'me',
    department_id,
    status,
    note: null,
    created_at: '2026-01-01T00:00:00Z',
    responded_at: null,
    granted_type: null,
    requester: null,
    department: null,
  }
}

const media = dept('d1', 'Media')
const worship = dept('d2', 'Worship')
const ushers = dept('d3', 'Ushers')

describe('joinOptions', () => {
  it('calls a team you belong to a membership, not an opportunity', () => {
    const [option] = joinOptions([media], ['d1'], [])
    expect(option.state).toBe('member')
    expect(option.requestId).toBeNull()
  })

  it('surfaces an open ask so it can be withdrawn', () => {
    const [option] = joinOptions([media], [], [request('d1', 'pending', 'req-1')])
    expect(option.state).toBe('pending')
    expect(option.requestId).toBe('req-1')
  })

  it('lets someone ask again after withdrawing', () => {
    const [option] = joinOptions([media], [], [request('d1', 'withdrawn')])
    expect(option.state).toBe('open')
  })

  it('says when they may ask again, for the day the database refuses it', () => {
    const now = Date.parse('2026-03-02T12:00:00Z')
    const at = (status: JoinRequest['status'], responded_at: string | null) =>
      joinOptions([media], [], [{ ...request('d1', status), responded_at }], now)[0].askAgainAt
    expect(at('declined', '2026-03-02T10:00:00Z')).toBe('2026-03-03T10:00:00.000Z')
    expect(at('withdrawn', '2026-03-01T12:30:00Z')).toBe('2026-03-02T12:30:00.000Z')
    expect(at('declined', '2026-03-01T11:00:00Z')).toBeNull()
    expect(at('pending', null)).toBeNull()
  })

  it('remembers a refusal without closing the door', () => {
    const [option] = joinOptions([media], [], [request('d1', 'declined')])
    expect(option.state).toBe('declined')
    expect(option.requestId).toBeNull()
  })

  it('prefers the open ask when an older one was declined', () => {
    const [option] = joinOptions(
      [media],
      [],
      [request('d1', 'pending', 'new'), request('d1', 'declined', 'old')],
    )
    expect(option.state).toBe('pending')
    expect(option.requestId).toBe('new')
  })

  it('keeps membership ahead of a stale request row', () => {
    const [option] = joinOptions([media], ['d1'], [request('d1', 'pending')])
    expect(option.state).toBe('member')
  })
})

describe('joinableTeams', () => {
  it('leaves out the teams you are already on', () => {
    const options = joinOptions([media, worship, ushers], ['d2'], [request('d3', 'pending')])
    expect(joinableTeams(options).map((o) => o.department.name)).toEqual(['Media', 'Ushers'])
  })
})

// Who may post on the message board is the grid's now (msg.board_post);
// at its defaults it is the rule this page always had.
describe('posting on the message board, at the defaults', () => {
  const holder = (over: Partial<Holder>): Holder => ({ myId: 'me', owner: false, admin: false, ledTeams: [], memberTeams: [], ...over })

  it('turns a brand-new account away', () => {
    expect(decide({}, holder({}), 'msg.board_post', { departmentId: 'd1' })).toBe(false)
  })

  it('lets a volunteer on one team speak for it, and only it', () => {
    expect(decide({}, holder({ memberTeams: ['d1'] }), 'msg.board_post', { departmentId: 'd1' })).toBe(true)
    expect(decide({}, holder({ memberTeams: ['d1'] }), 'msg.board_post', { departmentId: 'd2' })).toBe(false)
  })

  it('lets an Admin speak for the church without belonging anywhere', () => {
    expect(decide({}, holder({ admin: true }), 'msg.board_post')).toBe(true)
  })

  it('lets a head speak for the team they lead', () => {
    expect(decide({}, holder({ ledTeams: ['d1'] }), 'msg.board_post', { departmentId: 'd1' })).toBe(true)
  })
})
