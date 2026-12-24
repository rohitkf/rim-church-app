import { afterEach, describe, expect, it, vi } from 'vitest'
import { act, fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Toaster } from './Toaster'
import { dismissToast, showToast } from '../lib/toast'

/*
 * Where toasts are drawn. One with something to press (0281) is a button
 * in the same pill: pressing it runs the action once and the toast goes.
 */

// How long a message stays is the church's (Settings › General, 0399).
const church = vi.hoisted(() => ({ seconds: 3 }))
vi.mock('../lib/appSettings', async (original) => ({
  ...(await original<typeof import('../lib/appSettings')>()),
  useAppSettings: () => ({ toast_seconds: church.seconds }),
}))

const up: number[] = []
const say = (...args: Parameters<typeof showToast>) => {
  let id = 0
  act(() => {
    id = showToast(...args)
  })
  up.push(id)
  return id
}

afterEach(() => {
  act(() => {
    for (const id of up.splice(0)) dismissToast(id)
  })
  church.seconds = 3
})

describe('the toaster', () => {
  it('says a plain toast politely, with nothing to press but the way out', () => {
    render(<Toaster />)
    say('Saved')
    const region = screen.getByRole('status')
    expect(region).toHaveAttribute('aria-live', 'polite')
    expect(within(region).getByText('Saved')).toBeInTheDocument()
    expect(within(region).getAllByRole('button').map((b) => b.getAttribute('aria-label'))).toEqual(['Dismiss: Saved'])
  })

  // The app's root is a layer of its own, and a sheet is drawn over all of it: a toast inside it
  // was behind every sheet, however high its z-index (24 December 2026).
  it('stands on the body, beside the sheets and not inside the app they cover', () => {
    const { container } = render(<Toaster />)
    say('Saved')
    expect(container).not.toContainElement(screen.getByRole('status'))
    expect(screen.getByRole('status').parentElement).toBe(document.body)
  })

  it('draws the action as a button, runs it once, and takes the toast down', async () => {
    const run = vi.fn()
    const user = userEvent.setup()
    render(<Toaster />)
    say('Marked as received', 'success', 10_000, { label: 'Undo', run })
    await user.click(screen.getByRole('button', { name: 'Undo' }))
    expect(run).toHaveBeenCalledTimes(1)
    expect(screen.queryByText('Marked as received')).toBeNull()
    expect(screen.queryByRole('button', { name: 'Undo' })).toBeNull()
  })

  it('keeps one button for each thing that can be taken back', async () => {
    const ama = vi.fn()
    const ben = vi.fn()
    const user = userEvent.setup()
    render(<Toaster />)
    say('Checked in Ama', 'success', 10_000, { label: 'Undo', run: ama })
    say('Checked in Ben', 'success', 10_000, { label: 'Undo', run: ben })
    expect(screen.getAllByRole('button', { name: 'Undo' })).toHaveLength(2)
    // The one beside Ama's line is Ama's.
    await user.click(within(screen.getByText('Checked in Ama').parentElement!).getByRole('button', { name: 'Undo' }))
    expect(ama).toHaveBeenCalledTimes(1)
    expect(ben).not.toHaveBeenCalled()
    expect(screen.getByText('Checked in Ben')).toBeInTheDocument()
  })

  it('shows an error in its own colours', () => {
    render(<Toaster />)
    say('Could not undo that.', 'error', 6000)
    expect(screen.getByText('Could not undo that.').parentElement).toHaveClass('bg-error')
  })
})

/*
 * The Owner, 12 December 2026: "show the countdown for that toaster as well so that i know how long
 * it'll take before it auto dissapears. Also ad ability to slide the toast to remove it".
 */
describe('how long a toast has, and sending it away', () => {
  const pill = (text: string) => screen.getByText(text).closest('[data-toast]') as HTMLElement
  const seconds = (text: string) => pill(text).querySelector('[data-toast-seconds]')!.textContent
  const ring = (text: string) => Number(pill(text).querySelector('[data-toast-ring]')!.getAttribute('stroke-dashoffset'))
  /** A finger down on the pill, dragged that far, and lifted. */
  const slide = (el: HTMLElement, by: number) => {
    fireEvent.pointerDown(el, { pointerId: 1, pointerType: 'touch', clientX: 200 })
    fireEvent.pointerMove(el, { pointerId: 1, pointerType: 'touch', clientX: 200 + by / 2 })
    fireEvent.pointerMove(el, { pointerId: 1, pointerType: 'touch', clientX: 200 + by })
    fireEvent.pointerUp(el, { pointerId: 1, pointerType: 'touch', clientX: 200 + by })
  }

  it('counts the seconds down on the toast, and empties its ring', () => {
    vi.useFakeTimers()
    try {
      render(<Toaster />)
      say('Marked as received', 'success', 10_000, { label: 'Undo', run: () => {} })
      expect(seconds('Marked as received')).toBe('10')
      const full = ring('Marked as received')
      act(() => void vi.advanceTimersByTime(3_050))
      expect(seconds('Marked as received')).toBe('7')
      expect(ring('Marked as received')).toBeGreaterThan(full)
      act(() => void vi.advanceTimersByTime(6_500))
      expect(seconds('Marked as received')).toBe('1')
      act(() => void vi.advanceTimersByTime(600))
      expect(screen.queryByText('Marked as received')).toBeNull()
    } finally {
      vi.useRealTimers()
    }
  })

  it('keeps the count out of what a screen reader is told, or it would be read out every second', () => {
    render(<Toaster />)
    say('Saved', 'success', 5_000)
    expect(pill('Saved').querySelector('[data-toast-seconds]')).toHaveAttribute('aria-hidden', 'true')
    expect(pill('Saved').querySelector('svg')).toHaveAttribute('aria-hidden', 'true')
  })

  it('goes when its ring is pressed', async () => {
    const user = userEvent.setup()
    render(<Toaster />)
    say('Saved', 'success', 10_000)
    await user.click(screen.getByRole('button', { name: 'Dismiss: Saved' }))
    expect(screen.queryByText('Saved')).toBeNull()
  })

  it.each([
    ['to the right', 120],
    ['to the left', -120],
  ])('goes when it is slid off %s', (_side, by) => {
    vi.useFakeTimers()
    try {
      render(<Toaster />)
      say('Saved', 'success', 10_000)
      slide(pill('Saved'), by)
      // On its way out, then gone.
      expect(pill('Saved').style.opacity).toBe('0')
      act(() => void vi.advanceTimersByTime(200))
      expect(screen.queryByText('Saved')).toBeNull()
    } finally {
      vi.useRealTimers()
    }
  })

  it('comes back when it is not slid far enough, and still goes in its own time', () => {
    vi.useFakeTimers()
    try {
      render(<Toaster />)
      say('Saved', 'success', 5_000)
      slide(pill('Saved'), 40)
      expect(pill('Saved').style.transform).toBe('')
      act(() => void vi.advanceTimersByTime(4_000))
      expect(screen.getByText('Saved')).toBeInTheDocument()
      act(() => void vi.advanceTimersByTime(1_100))
      expect(screen.queryByText('Saved')).toBeNull()
    } finally {
      vi.useRealTimers()
    }
  })

  it('stands still while a finger is on it', () => {
    vi.useFakeTimers()
    try {
      render(<Toaster />)
      say('Saved', 'success', 3_000)
      fireEvent.pointerDown(pill('Saved'), { pointerId: 1, pointerType: 'touch', clientX: 200 })
      act(() => void vi.advanceTimersByTime(20_000))
      expect(screen.getByText('Saved')).toBeInTheDocument()
      expect(seconds('Saved')).toBe('3')
      fireEvent.pointerUp(pill('Saved'), { pointerId: 1, pointerType: 'touch', clientX: 200 })
      act(() => void vi.advanceTimersByTime(3_100))
      expect(screen.queryByText('Saved')).toBeNull()
    } finally {
      vi.useRealTimers()
    }
  })

  it('does not press Undo at the end of a slide that began on it', () => {
    const run = vi.fn()
    render(<Toaster />)
    say('Checked in Ama', 'success', 10_000, { label: 'Undo', run })
    const undo = screen.getByRole('button', { name: 'Undo' })
    fireEvent.pointerDown(undo, { pointerId: 1, pointerType: 'touch', clientX: 200 })
    fireEvent.pointerMove(undo, { pointerId: 1, pointerType: 'touch', clientX: 230 })
    fireEvent.pointerUp(undo, { pointerId: 1, pointerType: 'touch', clientX: 230 })
    fireEvent.click(undo)
    expect(run).not.toHaveBeenCalled()
    expect(screen.getByText('Checked in Ama')).toBeInTheDocument()
  })
})

describe('how long the church has said a message stays', () => {
  it('is what the countdown starts from', () => {
    church.seconds = 9
    render(<Toaster />)
    say('Saved')
    const pill = screen.getByText('Saved').closest('[data-toast]') as HTMLElement
    expect(pill.querySelector('[data-toast-seconds]')!.textContent).toBe('9')
  })
})
