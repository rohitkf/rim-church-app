import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'

/*
 * Sending an invitation again (supabase/functions/invite). The first one
 * makes the account and its profile, so "an address we know" was every
 * unanswered invitation there is, and none could be sent again.
 */

const world = vi.hoisted(() => ({
  profile: null as { id: string } | null,
  invitation: null as { id: string; department_id: string | null; member_type: string; accepted_at?: string } | null,
  signedIn: null as string | null,
  /** When an invitation made the account; null for one that signed itself up. */
  invitedAt: null as string | null,
  accountEmail: 'new@x.test',
  /** The teams the caller may invite to. */
  mayInvite: ['worship'] as (string | null)[],
  sent: [] as string[],
  wrote: [] as { op: string; row: Record<string, unknown>; where: unknown[] }[],
}))

vi.mock('@supabase/supabase-js', () => ({
  createClient: () => ({
    auth: {
      getUser: () => Promise.resolve({ data: { user: { id: 'head' } }, error: null }),
      admin: {
        getUserById: (id: string) => Promise.resolve({ data: { user: { id, email: world.accountEmail, last_sign_in_at: world.signedIn, invited_at: world.invitedAt } }, error: null }),
        inviteUserByEmail: (email: string) => {
          world.sent.push(email)
          return Promise.resolve({ error: null })
        },
      },
    },
    rpc: (_fn: string, args: { dept: string | null }) => Promise.resolve({ data: world.mayInvite.includes(args.dept), error: null }),
    from: (table: string) => {
      const write = (op: string, row: Record<string, unknown>) => {
        const entry = { op, row, where: [] as unknown[] }
        world.wrote.push(entry)
        const chain = Object.assign(Promise.resolve({ error: null }), {
          eq: (...w: unknown[]) => (entry.where.push(w), chain),
          is: (...w: unknown[]) => (entry.where.push(w), chain),
        })
        return chain
      }
      const read: Record<string, unknown> = {}
      for (const step of ['select', 'ilike', 'eq', 'is']) read[step] = () => read
      read.maybeSingle = () => Promise.resolve({ data: table === 'profiles' ? world.profile : world.invitation, error: null })
      return { ...read, update: (row: Record<string, unknown>) => write('update', row), upsert: (row: Record<string, unknown>) => write('upsert', row) }
    },
  }),
}))

let handle: (req: Request) => Promise<Response>
beforeAll(async () => {
  vi.stubGlobal('Deno', { env: { get: () => 'https://church.test' }, serve: (h: typeof handle) => { handle = h } })
  const [load] = Object.values(import.meta.glob('../../../supabase/functions/invite/index.ts'))
  await load()
})

const invite = async (body: Record<string, unknown>) => {
  const res = await handle(new Request('https://x.test', { method: 'POST', headers: { Authorization: 'Bearer t' }, body: JSON.stringify({ email: 'New@x.test', department_id: 'worship', ...body }) }))
  return { status: res.status, ...((await res.json()) as { error?: string; ok?: boolean }) }
}

beforeEach(() => {
  Object.assign(world, { profile: { id: 'p1' }, invitation: { id: 'i1', department_id: 'worship', member_type: 'guest' }, signedIn: null, invitedAt: '2026-12-01T09:00:00Z', accountEmail: 'new@x.test', mayInvite: ['worship'], sent: [], wrote: [] })
})

describe('an address already asked', () => {
  it('goes again while it is unanswered, and stays the guest it was', async () => {
    expect(await invite({})).toMatchObject({ status: 200, ok: true })
    expect(world.sent).toEqual(['new@x.test'])
    expect(world.wrote).toEqual([{ op: 'update', row: expect.objectContaining({ member_type: 'guest', department_id: 'worship' }), where: [['id', 'i1'], ['accepted_at', null]] }])
  })

  it('takes a new kind of member when one is given', async () => {
    await invite({ member_type: 'core' })
    expect(world.wrote[0].row).toMatchObject({ member_type: 'core' })
  })

  it('stays with its team when none is named this time', async () => {
    world.mayInvite = ['worship', null]
    expect(await invite({ department_id: null })).toMatchObject({ status: 200 })
    expect(world.wrote[0].row).toMatchObject({ department_id: 'worship' })
  })

  const refused = async (body: Record<string, unknown> = {}) => {
    expect(await invite(body)).toEqual({ status: 409, error: 'That address already has an account.' })
    expect(world.sent).toEqual([])
    expect(world.wrote).toEqual([])
  }

  it('is refused for somebody who has signed in, whatever the invitation says', async () => {
    world.signedIn = '2026-12-01T10:00:00Z'
    await refused()
  })

  it('is refused when the account signs in with another address', async () => {
    world.accountEmail = 'other@x.test'
    await refused()
  })

  it('is refused once the invitation has been answered', async () => {
    world.invitation = { id: 'i1', department_id: 'worship', member_type: 'core', accepted_at: '2026-12-02T09:00:00Z' }
    await refused()
  })

  it('is refused for an account nobody invited: it signed itself up', async () => {
    world.invitation = null
    world.invitedAt = null
    await refused()
  })

  it('can be asked again after its invitation was removed, as a new one', async () => {
    world.invitation = null
    expect(await invite({})).toMatchObject({ status: 200, ok: true })
    expect(world.sent).toEqual(['new@x.test'])
    expect(world.wrote).toEqual([{ op: 'upsert', row: expect.objectContaining({ email: 'new@x.test', department_id: 'worship', accepted_at: null }), where: [] }])
  })

  it('is refused after its invitation was removed, once somebody has signed in with it', async () => {
    world.invitation = null
    world.signedIn = '2026-12-03T10:00:00Z'
    await refused()
  })

  it('is refused when it was for a team the caller may not invite to: theirs cannot take it over', async () => {
    world.invitation = { id: 'i1', department_id: 'media', member_type: 'core' }
    await refused()
  })
})

it('asks a new address, and writes it down', async () => {
  world.profile = null
  world.invitation = null
  expect(await invite({ member_type: 'guest' })).toMatchObject({ status: 200 })
  expect(world.wrote).toEqual([{ op: 'upsert', row: expect.objectContaining({ email: 'new@x.test', member_type: 'guest', accepted_at: null }), where: [] }])
})

it('asks nobody for a team the caller may not invite to', async () => {
  world.mayInvite = ['media']
  expect((await invite({})).status).toBe(403)
  expect(world.sent).toEqual([])
})
