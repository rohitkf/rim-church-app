import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import { isNetworkFailure } from './networkFailure'
import { signedInFetch } from './signedInFetch'

/*
 * The real sign-in library, on a server made of this function: what is
 * held is the library's own behaviour (it keeps a failure for a minute and
 * says there is no session), so an update that changes it fails here.
 */
const KEY = 'public-key'
const HOLDS = 'sb-example-auth-token'
const user = { id: 'u1', aud: 'authenticated', email: 'sarah@example.test', app_metadata: {}, user_metadata: {}, created_at: '' }
const token = (name: string) => `${btoa('{"alg":"none"}')}.${btoa(JSON.stringify({ sub: 'u1', name }))}.x`

/** Every request that reached the server, as who it was sent. */
let asked: { path: string; as: string }[]
let renewal: () => Promise<Response>
let client: SupabaseClient

const server: typeof fetch = async (input, init) => {
  const url = new URL(String(input))
  if (url.pathname === '/auth/v1/token') {
    asked.push({ path: 'renew', as: '' })
    return renewal()
  }
  asked.push({ path: url.pathname, as: (new Headers(init?.headers).get('Authorization') ?? '').replace('Bearer ', '') })
  return new Response('[]', { status: 200, headers: { 'Content-Type': 'application/json' } })
}
const renewed = () =>
  Promise.resolve(
    new Response(JSON.stringify({ access_token: token('new'), refresh_token: 'r2', token_type: 'bearer', expires_in: 3600, user }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    }),
  )
const noAnswer = () => Promise.reject(new TypeError('Failed to fetch'))
const refused = () =>
  Promise.resolve(new Response(JSON.stringify({ code: 'refresh_token_not_found', msg: 'Invalid Refresh Token' }), { status: 400, headers: { 'Content-Type': 'application/json' } }))

const make = (guarded = true) => {
  client = createClient('https://example.test', KEY, {
    auth: { autoRefreshToken: false },
    global: { fetch: guarded ? signedInFetch(server, KEY, () => client.auth) : server },
  })
}
const reads = () => asked.filter((a) => a.path !== 'renew')
/** A read, with the library's own half minute of retries run through. */
const read = async (table = 'people') => {
  const going = Promise.resolve(client.from(table).select('*').retry(false))
  await vi.advanceTimersByTimeAsync(31_000)
  return going
}

beforeEach(() => {
  vi.useFakeTimers({ now: new Date('2026-12-28T09:00:00Z') })
  asked = []
  renewal = renewed
  localStorage.setItem(
    HOLDS,
    JSON.stringify({ access_token: token('old'), refresh_token: 'r1', token_type: 'bearer', expires_in: 3600, expires_at: Date.now() / 1000 - 60, user }),
  )
})
afterEach(() => {
  vi.useRealTimers()
  localStorage.clear()
})

describe('a request while the sign-in cannot be renewed', () => {
  it('goes as a stranger without this: the fault, as the library has it', async () => {
    make(false)
    renewal = noAnswer
    await read()
    expect(reads()).toEqual([{ path: '/rest/v1/people', as: KEY }])
  })

  it('is never sent as a stranger, and fails as one that got no answer', async () => {
    make()
    renewal = noAnswer
    const { error } = await read()
    expect(reads()).toEqual([])
    expect(isNetworkFailure(error)).toBe(true)
    // Still signed in: nothing is thrown away for want of a signal.
    expect(localStorage.getItem(HOLDS)).not.toBeNull()
  })

  it('goes as the person as soon as a renewal works, well inside the minute the library would wait', async () => {
    make()
    renewal = noAnswer
    await read()
    renewal = renewed
    await vi.advanceTimersByTimeAsync(3_000)
    const { error } = await read()
    expect(error).toBeNull()
    expect(reads()).toEqual([{ path: '/rest/v1/people', as: token('new') }])
  })

  it('shares one renewal between a page of reads', async () => {
    make()
    renewal = noAnswer
    await read()
    renewal = renewed
    await vi.advanceTimersByTimeAsync(3_000)
    asked = []
    const all = Promise.all(Array.from({ length: 40 }, (_, i) => client.from(`t${i}`).select('*')))
    await vi.advanceTimersByTimeAsync(31_000)
    await all
    expect(asked.filter((a) => a.path === 'renew')).toHaveLength(1)
    expect(new Set(reads().map((r) => r.as))).toEqual(new Set([token('new')]))
  })

  it('does not hammer: a renewal that has just failed is not tried again at once', async () => {
    make()
    renewal = noAnswer
    let settled = false
    void Promise.resolve(client.from('people').select('*').retry(false)).then(() => (settled = true))
    while (!settled) await vi.advanceTimersByTimeAsync(500)
    const tried = asked.length
    const { error } = await client.from('people').select('*').retry(false)
    expect(isNetworkFailure(error)).toBe(true)
    expect(asked).toHaveLength(tried)
  })
})

describe('what passes straight through', () => {
  it('a device that holds no sign-in: the public pages', async () => {
    localStorage.clear()
    make()
    await read()
    expect(asked).toEqual([{ path: '/rest/v1/people', as: KEY }])
  })

  it('a sign-in the server has ended: a stranger now, and told so', async () => {
    make()
    renewal = refused
    await read()
    expect(localStorage.getItem(HOLDS)).toBeNull()
    expect(reads()).toEqual([{ path: '/rest/v1/people', as: KEY }])
  })

  it('a sign-in that is good', async () => {
    make()
    await read()
    asked = []
    await read()
    expect(asked).toEqual([{ path: '/rest/v1/people', as: token('new') }])
  })
})
