import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { releasePushDevice, resumePushDevice } from './pushDevice'
import { rememberPushOff } from './push'

const calls = vi.hoisted(() => [] as string[])
const push = vi.hoisted(() => ({ unsubscribe: (() => null) as unknown as () => Promise<string | null> }))
vi.mock('./push', async (importOriginal) => ({
  ...(await importOriginal<typeof import('./push')>()),
  unsubscribeFromPush: () => push.unsubscribe(),
  subscribeToPush: () => Promise.resolve({ endpoint: 'https://push/1', keys: { p256dh: 'p', auth: 'a' } }),
}))
vi.mock('./supabaseClient', () => ({
  supabase: {
    from: (table: string) => ({ delete: () => ({ eq: (_c: string, v: string) => Promise.resolve(void calls.push(`${table} ${v} gone`)) }) }),
    rpc: (fn: string) => Promise.resolve({ error: void calls.push(fn) }),
  },
}))

beforeEach(() => {
  calls.length = 0
  localStorage.clear()
  push.unsubscribe = () => Promise.resolve('https://push/1')
})
afterEach(() => vi.useRealTimers())

describe('a device somebody signs out of', () => {
  it('is no longer theirs, and is theirs again when they sign back in', async () => {
    await releasePushDevice('u1')
    expect(calls).toEqual(['push_subscriptions https://push/1 gone'])
    await resumePushDevice('somebody-else')
    expect(calls).toHaveLength(1)
    await resumePushDevice('u1')
    expect(calls[1]).toBe('register_push_device')
    await resumePushDevice('u1')
    expect(calls).toHaveLength(2)
  })

  it('stays off if it was turned off here', async () => {
    await releasePushDevice('u1')
    rememberPushOff(true)
    await resumePushDevice('u1')
    expect(calls).toHaveLength(1)
  })

  it('never holds the sign-out up or stops it', async () => {
    push.unsubscribe = () => Promise.reject(new Error('no'))
    await expect(releasePushDevice('u1')).resolves.toBeUndefined()
    vi.useFakeTimers()
    push.unsubscribe = () => new Promise(() => {})
    const left = releasePushDevice('u1')
    await vi.advanceTimersByTimeAsync(3_000)
    await expect(left).resolves.toBeUndefined()
  })
})
