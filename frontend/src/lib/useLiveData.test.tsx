import { beforeEach, describe, expect, it, vi } from 'vitest'
import { act, renderHook } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import type { ReactNode } from 'react'
import { IDLE_DISCONNECT_MS, useLiveData } from './useLiveData'
import { LIVE_TABLES, keysFor } from './liveTables'
import { useOnline } from './online'

/** The channels the hook opened, and what each listened for. */
const opened: { topic: string; config: unknown }[] = []
const bound: { type: string; event: string; fire: (message: { payload?: unknown }) => void }[] = []
const removeChannel = vi.fn()
const subscribe = vi.fn()
/** Who the pretend Realtime says is on the channel, and whether this app said it is. */
let present: Record<string, unknown[]> = {}
const track = vi.fn(() => Promise.resolve('ok'))

vi.mock('./supabaseClient', () => ({
  supabase: {
    channel: (topic: string, options?: { config?: unknown }) => {
      opened.push({ topic, config: options?.config })
      const channel = {
        on: (type: string, filter: { event: string }, handler: (message: { payload?: unknown }) => void) => {
          bound.push({ type, event: filter.event, fire: handler })
          return channel
        },
        presenceState: () => present,
        track,
        subscribe: (...args: unknown[]) => {
          subscribe(...args)
          return channel
        },
      }
      return channel
    },
    removeChannel: (...args: unknown[]) => removeChannel(...args),
  },
}))

function harness() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  const invalidate = vi.spyOn(client, 'invalidateQueries')
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  )
  const view = renderHook(() => (useLiveData('me'), useOnline().here), { wrapper })
  return { ...view, invalidate }
}

/** What the database's trigger sends when a statement changes `table` (0202). */
const fire = (table: string) => bound.at(-1)!.fire({ payload: { table } })

/** The first element of every key the client was asked to invalidate. */
const askedFor = (invalidate: { mock: { calls: unknown[][] } }): string[] =>
  invalidate.mock.calls.map((call) => ((call[0] as { queryKey: string[] }).queryKey ?? [])[0])

/** What the browser says about whether anybody is looking. */
function looking(visible: boolean) {
  Object.defineProperty(document, 'visibilityState', {
    configurable: true,
    get: () => (visible ? 'visible' : 'hidden'),
  })
  document.dispatchEvent(new Event('visibilitychange'))
}

beforeEach(() => {
  opened.length = 0
  bound.length = 0
  present = {}
  track.mockClear()
  removeChannel.mockReset()
  subscribe.mockReset()
  Object.defineProperty(document, 'visibilityState', {
    configurable: true,
    get: () => 'visible',
  })
  vi.useFakeTimers({ shouldAdvanceTime: true })
})

/** What Realtime answers when the app asks to join. */
const answer = (status: string) => act(() => (subscribe.mock.calls.at(-1)![0] as (status: string) => void)(status))
const sync = (ids: string[]) => {
  present = Object.fromEntries(ids.map((id) => [id, [{}]]))
  act(() => bound.at(-2)!.fire({}))
}

describe('who is using the app now', () => {
  it('says this app is here once it has joined, and hears who else is', () => {
    const { result } = harness()
    expect(track).not.toHaveBeenCalled()
    expect(result.current).toBeNull()

    answer('SUBSCRIBED')
    expect(track).toHaveBeenCalledTimes(1)
    sync(['grace'])
    expect([...result.current!].sort()).toEqual(['grace', 'me'])
    sync(['joel'])
    expect([...result.current!].sort()).toEqual(['joel', 'me'])
  })

  it('knows nothing, rather than calling everybody offline, while it is not connected', () => {
    const { result } = harness()
    answer('SUBSCRIBED')
    sync(['grace'])
    answer('CHANNEL_ERROR')
    expect(result.current).toBeNull()
  })

  it('knows nothing the moment the phone loses its signal, and again when it is back', () => {
    const { result } = harness()
    answer('SUBSCRIBED')
    sync(['grace'])
    const signal = vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false)
    act(() => void window.dispatchEvent(new Event('offline')))
    expect(result.current).toBeNull()
    signal.mockReturnValue(true)
    act(() => void window.dispatchEvent(new Event('online')))
    expect(result.current!.has('grace')).toBe(true)
    signal.mockRestore()
  })

  it('is no longer here once nobody has looked for a minute', async () => {
    const { result } = harness()
    answer('SUBSCRIBED')
    sync(['grace'])
    act(() => looking(false))
    await act(() => vi.advanceTimersByTimeAsync(IDLE_DISCONNECT_MS + 1000))
    expect(removeChannel).toHaveBeenCalledTimes(1)
    expect(result.current).toBeNull()
  })
})

describe('useLiveData', () => {
  it('listens for "this table changed" on the private live topic, and opens it', () => {
    harness()
    expect(opened).toEqual([{ topic: 'live', config: { private: true, presence: { key: 'me' } } }])
    expect(bound).toEqual([
      expect.objectContaining({ type: 'presence', event: 'sync' }),
      expect.objectContaining({ type: 'broadcast', event: 'changed' }),
    ])
    expect(subscribe).toHaveBeenCalledTimes(1)
  })

  it('ignores a message that does not name a table', async () => {
    const { invalidate } = harness()
    bound.at(-1)!.fire({ payload: {} })
    bound.at(-1)!.fire({})
    await vi.advanceTimersByTimeAsync(200)
    expect(invalidate).not.toHaveBeenCalled()
  })

  it('marks the queries that were reading a table as stale', async () => {
    const { invalidate } = harness()
    fire('rota_assignments')
    await vi.advanceTimersByTimeAsync(200)

    const asked = askedFor(invalidate)
    for (const key of keysFor('rota_assignments')) expect(asked).toContain(key)
  })

  it('leaves untouched tables alone', async () => {
    const { invalidate } = harness()
    fire('inventory_items')
    await vi.advanceTimersByTimeAsync(200)

    const asked = askedFor(invalidate)
    expect(asked).toContain('inventory-items')
    expect(asked).not.toContain('rota')
  })

  it('collects a burst into one round rather than one refetch per row', async () => {
    // Saving a plan writes a dozen sessions in one statement.
    const { invalidate } = harness()
    for (let i = 0; i < 12; i += 1) fire('service_sessions')
    await vi.advanceTimersByTimeAsync(200)

    const asked = askedFor(invalidate)
    expect(asked.length).toBe(keysFor('service_sessions').length)
    expect(new Set(asked).size).toBe(asked.length)
  })

  it('says nothing until the burst has settled', async () => {
    const { invalidate } = harness()
    fire('availability')
    await vi.advanceTimersByTimeAsync(50)
    expect(invalidate).not.toHaveBeenCalled()

    await vi.advanceTimersByTimeAsync(150)
    expect(invalidate).toHaveBeenCalled()
  })

  /*
   * Realtime is billed per message per listening client, and a phone in a
   * pocket with the app open is a listening client: it collects every
   * change the church makes and reads none of them.
   */
  describe('only while somebody is looking', () => {
    it('holds the socket open through a glance at something else', async () => {
      harness()
      expect(subscribe).toHaveBeenCalledTimes(1)

      looking(false)
      await vi.advanceTimersByTimeAsync(IDLE_DISCONNECT_MS - 1000)
      looking(true)
      await vi.advanceTimersByTimeAsync(5000)

      // Never closed, so never had to rejoin — channel joins are rate
      // limited as strictly as messages.
      expect(removeChannel).not.toHaveBeenCalled()
      expect(subscribe).toHaveBeenCalledTimes(1)
    })

    it('closes it once the app has been out of sight for a minute', async () => {
      harness()
      looking(false)
      await vi.advanceTimersByTimeAsync(IDLE_DISCONNECT_MS + 1000)

      expect(removeChannel).toHaveBeenCalledTimes(1)
    })

    it('opens it again, and catches up on what it missed', async () => {
      const { invalidate } = harness()
      looking(false)
      await vi.advanceTimersByTimeAsync(IDLE_DISCONNECT_MS + 1000)
      invalidate.mockClear()

      looking(true)
      expect(subscribe).toHaveBeenCalledTimes(2)
      // Everything, not one table: the page has been asleep and has no
      // idea what moved.
      expect(invalidate).toHaveBeenCalledWith()
    })

    it('does not open one at all for a tab that starts out of sight', () => {
      Object.defineProperty(document, 'visibilityState', {
        configurable: true,
        get: () => 'hidden',
      })
      harness()
      expect(subscribe).not.toHaveBeenCalled()
    })
  })

  it('closes the socket when the app shell goes', () => {
    const { unmount } = harness()
    unmount()
    expect(removeChannel).toHaveBeenCalledTimes(1)
  })

  it('drops a pending burst on the way out rather than firing into a dead client', async () => {
    const { invalidate, unmount } = harness()
    fire('services')
    unmount()
    await vi.advanceTimersByTimeAsync(500)
    expect(invalidate).not.toHaveBeenCalled()
  })
})

describe('the table map', () => {
  it('names every table once', () => {
    const names = LIVE_TABLES.map((t) => t.table)
    expect(new Set(names).size).toBe(names.length)
  })

  it('gives every table at least one query to invalidate', () => {
    for (const { table, keys } of LIVE_TABLES) {
      expect(keys.length, table).toBeGreaterThan(0)
      expect(new Set(keys).size, table).toBe(keys.length)
    }
  })

  it('keeps the Dashboard reminders and anniversaries live', () => {
    // Every table my_open_requests (0183) reads.
    for (const table of [
      'notifications', 'services', 'availability', 'department_members',
      'departments', 'app_settings', 'team_polls', 'team_poll_votes',
    ]) {
      expect(keysFor(table), table).toContain('my-requests')
    }
    expect(keysFor('household_members')).toContain('married-couples')
  })

  it('says nothing for a table nobody is watching', () => {
    expect(keysFor('push_subscriptions')).toEqual([])
    expect(keysFor('profile_sensitive')).toEqual([])
  })

  /*
   * The failure this file exists to catch.
   *
   * A key here is a string, matched against a string somewhere else. Rename
   * a query — 'rota-progress' to 'checklist-progress', say — and nothing
   * breaks, nothing fails to compile, and the page it belongs to quietly
   * stops updating itself. Nobody would find that for months, and when
   * they did they would report it as "it sometimes doesn't refresh".
   *
   * So the map is checked against the queries that actually exist, by
   * reading them out of the source.
   */
  it('names only query keys the app actually uses', () => {
    // Vite reads the sources for us, so this needs no filesystem and no
    // node types — and it sees exactly the files that get bundled.
    const sources = import.meta.glob('../**/*.{ts,tsx}', {
      query: '?raw',
      import: 'default',
      eager: true,
    }) as Record<string, string>

    const used = new Set<string>()
    for (const [path, source] of Object.entries(sources)) {
      if (/\.test\./.test(path)) continue
      // `queryKey: ['rota', id]` and `const SETTINGS_KEY = ['app-settings']`.
      for (const [, key] of source.matchAll(/queryKey:\s*\[\s*'([^']+)'/g)) used.add(key)
      for (const [, key] of source.matchAll(/_KEY\s*=\s*\[\s*'([^']+)'/g)) used.add(key)
    }
    // The scan has to have found something, or this test passes by finding
    // nothing and comparing nothing.
    expect(used.size).toBeGreaterThan(40)

    const unknown = LIVE_TABLES.flatMap(({ table, keys }) =>
      keys.filter((key) => !used.has(key)).map((key) => `${table} → ${key}`),
    )
    expect(unknown).toEqual([])
  })
})
