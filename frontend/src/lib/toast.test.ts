import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { TOAST_SECONDS, dismissToast, holdToast, releaseToast, setToastSeconds, showToast, subscribeToasts, toastLeft, type Toast } from './toast'

/*
 * The toast store. A toast says what happened and goes; one with
 * something to press on it (0281, "Undo") is never folded into another,
 * because two people checked in are two things to take back.
 */

let seen: Toast[] = []
let stop = () => {}

beforeEach(() => {
  vi.useFakeTimers()
  stop = subscribeToasts((list) => {
    seen = list
  })
})

afterEach(() => {
  // Every toast runs out: nothing is left for the next test.
  vi.runAllTimers()
  stop()
  vi.useRealTimers()
})

const texts = () => seen.map((t) => t.text)

describe('a toast', () => {
  it('shows, and goes after its time', () => {
    showToast('Saved')
    expect(texts()).toEqual(['Saved'])
    expect(seen[0].tone).toBe('success')
    vi.advanceTimersByTime(TOAST_SECONDS * 1000 - 1)
    expect(texts()).toEqual(['Saved'])
    vi.advanceTimersByTime(1)
    expect(texts()).toEqual([])
  })

  it('replaces the same words said twice, and keeps different words side by side', () => {
    showToast('Saved')
    showToast('Saved')
    showToast('Could not save', 'error')
    expect(texts()).toEqual(['Saved', 'Could not save'])
    expect(seen[1].tone).toBe('error')
  })

  it('stays as long as it is asked to', () => {
    showToast('Checked in Ama', 'success', 10_000, { label: 'Undo', run: () => undefined })
    vi.advanceTimersByTime(9_999)
    expect(texts()).toEqual(['Checked in Ama'])
    vi.advanceTimersByTime(1)
    expect(texts()).toEqual([])
  })
})

describe('a toast with something to press', () => {
  const undo = () => ({ label: 'Undo', run: () => undefined })

  it('carries its button', () => {
    const run = vi.fn()
    showToast('Marked as received', 'success', 10_000, { label: 'Undo', run })
    expect(seen[0].action?.label).toBe('Undo')
    seen[0].action!.run()
    expect(run).toHaveBeenCalledTimes(1)
  })

  it('is never folded into another, even with the same words', () => {
    showToast('Checked in', 'success', 10_000, undo())
    showToast('Checked in', 'success', 10_000, undo())
    expect(texts()).toEqual(['Checked in', 'Checked in'])
    // And a plain one with those words does not take them down either.
    showToast('Checked in')
    expect(seen.filter((t) => t.action)).toHaveLength(2)
  })

  it('keeps the newest three: the oldest gives way', () => {
    for (const name of ['Ama', 'Ben', 'Dan', 'Grace']) showToast(`Checked in ${name}`, 'success', 10_000, undo())
    expect(texts()).toEqual(['Checked in Ben', 'Checked in Dan', 'Checked in Grace'])
  })

  it('comes down at once when dismissed, and its timer running out afterwards changes nothing', () => {
    const first = showToast('Checked in Ama', 'success', 10_000, undo())
    showToast('Checked in Ben', 'success', 10_000, undo())
    dismissToast(first)
    expect(texts()).toEqual(['Checked in Ben'])
    const heard = vi.fn()
    const off = subscribeToasts(heard)
    heard.mockClear()
    // Dismissing what is already gone tells nobody.
    dismissToast(first)
    expect(heard).not.toHaveBeenCalled()
    off()
  })
})

/*
 * A toast's clock (12 December 2026): what its countdown reads, and standing still while it is held.
 */
describe('a toast’s clock', () => {
  it('knows how long it has left', () => {
    showToast('Saved', 'success', 4000)
    expect(seen[0].ms).toBe(4000)
    expect(toastLeft(seen[0])).toBe(4000)
    vi.advanceTimersByTime(1500)
    expect(toastLeft(seen[0])).toBe(2500)
  })

  it('stops while it is held, and runs on from there once let go', () => {
    const id = showToast('Saved', 'success', 4000)
    vi.advanceTimersByTime(1000)
    holdToast(id)
    vi.advanceTimersByTime(60_000)
    expect(texts()).toEqual(['Saved'])
    expect(toastLeft(seen[0])).toBe(3000)
    releaseToast(id)
    vi.advanceTimersByTime(2999)
    expect(texts()).toEqual(['Saved'])
    vi.advanceTimersByTime(1)
    expect(texts()).toEqual([])
  })

  it('is given a moment once let go, however little it had left', () => {
    const id = showToast('Saved', 'success', 2000)
    vi.advanceTimersByTime(1900)
    holdToast(id)
    releaseToast(id)
    vi.advanceTimersByTime(1100)
    expect(texts()).toEqual(['Saved'])
    vi.advanceTimersByTime(100)
    expect(texts()).toEqual([])
  })

  it('held twice is held once, and let go of nothing is nothing', () => {
    const id = showToast('Saved', 'success', 4000)
    releaseToast(id)
    holdToast(id)
    vi.advanceTimersByTime(500)
    holdToast(id)
    expect(toastLeft(seen[0])).toBe(4000)
    dismissToast(id)
    releaseToast(id)
    holdToast(id)
    expect(texts()).toEqual([])
  })
})

/*
 * How long a message stays is the church's (0399). The Owner, 12 December 2026: "can we control how
 * long the toaster should be visible for ? If not add that in settings".
 */
describe('how long a message stays', () => {
  afterEach(() => setToastSeconds(TOAST_SECONDS))

  it('is the church’s own number of seconds', () => {
    setToastSeconds(8)
    showToast('Saved')
    expect(seen[0].ms).toBe(8000)
    vi.advanceTimersByTime(7999)
    expect(texts()).toEqual(['Saved'])
    vi.advanceTimersByTime(1)
    expect(texts()).toEqual([])
  })

  it('is the least a message stays: one that asked for longer keeps its own time', () => {
    setToastSeconds(4)
    showToast('Checked in Ama', 'success', 10_000, { label: 'Undo', run: () => {} })
    showToast('Could not undo that.', 'error', 6000)
    showToast('A quick one', 'success', 1000)
    expect(seen.map((t) => t.ms)).toEqual([10_000, 6000, 4000])
  })

  it('never puts Undo out of reach, however short the church’s number', () => {
    setToastSeconds(2)
    showToast('Checked in Ama', 'success', 10_000, { label: 'Undo', run: () => {} })
    vi.advanceTimersByTime(9999)
    expect(texts()).toEqual(['Checked in Ama'])
  })

  it('keeps to what can be chosen: two seconds to twenty', () => {
    setToastSeconds(0)
    showToast('One')
    setToastSeconds(500)
    showToast('Two')
    expect(seen.map((t) => t.ms)).toEqual([2000, 20_000])
  })
})
