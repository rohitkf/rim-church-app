import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { MutationObserver, QueryClient, onlineManager } from '@tanstack/react-query'
import { watchHeldSaves } from './heldSaves'

const said = vi.hoisted(() => [] as string[])
vi.mock('./toast', () => ({ showToast: (text: string) => void said.push(text) }))

const HELD = 'No signal. This is waiting, and saves when the signal is back. Keep the app open.'
let client: QueryClient
let stop = () => {}
let sent: string[] = []

/** A save as a page makes one. */
const save = (name: string, options: { refuse?: boolean; networkMode?: 'always' } = {}) =>
  void new MutationObserver(client, {
    networkMode: options.networkMode,
    mutationFn: async () => {
      if (options.refuse) throw new Error('no')
      sent.push(name)
    },
  }).mutate().catch(() => {})

beforeEach(() => {
  said.length = 0
  sent = []
  client = new QueryClient()
  client.mount()
  stop = watchHeldSaves(client.getMutationCache())
})

afterEach(() => {
  stop()
  client.unmount()
  onlineManager.setOnline(true)
})

describe('watchHeldSaves', () => {
  it('says nothing of a save made with signal, or of one that fails with it', async () => {
    save('a')
    save('b', { refuse: true })
    await vi.waitFor(() => expect(client.isMutating()).toBe(0))
    expect(said).toEqual([])
  })

  it('says a save is waiting, then that it is saved, and it goes once', async () => {
    onlineManager.setOnline(false)
    save('a')
    await vi.waitFor(() => expect(said).toEqual([HELD]))
    expect(sent).toEqual([])
    onlineManager.setOnline(true)
    await vi.waitFor(() => expect(said).toEqual([HELD, 'The signal is back, and what was waiting is saved.']))
    expect(sent).toEqual(['a'])
  })

  it('says it is back once for several, not once each', async () => {
    onlineManager.setOnline(false)
    save('a')
    save('b')
    save('c')
    await vi.waitFor(() => expect(said).toEqual([HELD, HELD, HELD]))
    onlineManager.setOnline(true)
    await vi.waitFor(() => expect(sent).toEqual(['a', 'b', 'c']))
    await vi.waitFor(() => expect(said.slice(3)).toEqual(['The signal is back, and what was waiting is saved.']))
  })

  it('never says saved when one of them was refused', async () => {
    onlineManager.setOnline(false)
    save('a')
    save('b', { refuse: true })
    onlineManager.setOnline(true)
    await vi.waitFor(() => expect(said.slice(2)).toEqual(['The signal is back, but a change that was waiting did not save. Check it and try again.']))
    // And the next time starts afresh.
    onlineManager.setOnline(false)
    save('c')
    onlineManager.setOnline(true)
    await vi.waitFor(() => expect(said.at(-1)).toBe('The signal is back, and what was waiting is saved.'))
  })

  it('leaves alone what must go now or not at all', async () => {
    onlineManager.setOnline(false)
    save('alert', { networkMode: 'always', refuse: true })
    await vi.waitFor(() => expect(client.isMutating()).toBe(0))
    onlineManager.setOnline(true)
    expect(said).toEqual([])
    expect(sent).toEqual([])
  })
})
