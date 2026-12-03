import { describe, expect, it, vi } from 'vitest'
import { act, fireEvent, render, screen } from '@testing-library/react'
import { DiaryWeekGrid, type GridBlock } from './DiaryWeekGrid'
import { placeOnDay } from '../lib/diaryGrid'

/*
 * The diary's week as hours down and days across (0362): drag down a day
 * to choose a time, click for an hour, press and hold on a phone before
 * dragging (a finger that moves first is scrolling), and press a block to
 * open it. jsdom draws nothing, so every column starts at the top of the
 * page: a pointer at y is half hour y ÷ 24.
 */
// jsdom has no PointerEvent: without one the pointer's kind and id are lost, and a mouse looks like a finger.
class TestPointerEvent extends MouseEvent {
  pointerId: number
  pointerType: string
  constructor(type: string, init: PointerEventInit = {}) {
    super(type, init)
    this.pointerId = init.pointerId ?? 1
    this.pointerType = init.pointerType ?? 'mouse'
  }
}
if (!('PointerEvent' in window)) Object.assign(window, { PointerEvent: TestPointerEvent })

const monday = new Date(2026, 10, 30)
const days = Array.from({ length: 7 }, (_, i) => new Date(2026, 10, 30 + i))
const at = (d: number, h: number, m = 0) => new Date(2026, 10, 30 + d, h, m)
const y = (h: number, m = 0) => ((h * 60 + m) / 30) * 24 + 2

function show(blocks: GridBlock[] = [], onSelect = vi.fn()) {
  render(<DiaryWeekGrid days={days} blocks={blocks} now={at(1, 9)} label="Your week" onSelect={onSelect} />)
  return { onSelect, column: (i: number) => screen.getAllByRole('group')[i] }
}

describe('the week grid', () => {
  it('chooses the hours dragged down a day', () => {
    const { onSelect, column } = show()
    const tue = column(1)
    fireEvent.pointerDown(tue, { pointerId: 1, pointerType: 'mouse', button: 0, clientY: y(10) })
    fireEvent.pointerMove(tue, { pointerId: 1, pointerType: 'mouse', clientY: y(11, 30) })
    // Down to the half hour at 11:30, which is in it: 10:00 to 12:00.
    expect(screen.getByText(/10:00.*12:00/i)).toBeInTheDocument()
    fireEvent.pointerUp(tue, { pointerId: 1, pointerType: 'mouse', clientY: y(11, 30) })
    expect(onSelect).toHaveBeenCalledWith(at(1, 10), at(1, 12))
  })

  it('takes a click as an hour from there', () => {
    const { onSelect, column } = show()
    fireEvent.pointerDown(column(3), { pointerId: 1, pointerType: 'mouse', button: 0, clientY: y(14, 30) })
    fireEvent.pointerUp(column(3), { pointerId: 1, pointerType: 'mouse', clientY: y(14, 30) })
    expect(onSelect).toHaveBeenCalledWith(at(3, 14, 30), at(3, 15, 30))
  })

  it('on a phone, chooses only after a hold; a finger that moves first is scrolling', () => {
    vi.useFakeTimers()
    const { onSelect, column } = show()
    const wed = column(2)
    fireEvent.pointerDown(wed, { pointerId: 2, pointerType: 'touch', clientX: 50, clientY: y(9) })
    fireEvent.pointerMove(wed, { pointerId: 2, pointerType: 'touch', clientX: 50, clientY: y(9) + 40 })
    fireEvent.pointerUp(wed, { pointerId: 2, pointerType: 'touch', clientY: y(9) + 40 })
    expect(onSelect).not.toHaveBeenCalled()

    fireEvent.pointerDown(wed, { pointerId: 3, pointerType: 'touch', clientX: 50, clientY: y(9) })
    act(() => void vi.advanceTimersByTime(400))
    fireEvent.pointerMove(wed, { pointerId: 3, pointerType: 'touch', clientX: 50, clientY: y(10, 30) })
    fireEvent.pointerUp(wed, { pointerId: 3, pointerType: 'touch', clientY: y(10, 30) })
    expect(onSelect).toHaveBeenCalledWith(at(2, 9), at(2, 11))
    vi.useRealTimers()
  })

  it('opens a block pressed, rather than choosing a time under it', () => {
    const onOpen = vi.fn()
    const { onSelect } = show([{ key: 'a', start: at(0, 10), end: at(0, 11), tone: 'appointment', title: 'Hospital visit', onOpen }])
    const block = screen.getByRole('button', { name: /^Hospital visit, / })
    fireEvent.pointerDown(block, { pointerId: 1, pointerType: 'mouse', button: 0, clientY: y(10) })
    fireEvent.click(block)
    expect(onOpen).toHaveBeenCalled()
    expect(onSelect).not.toHaveBeenCalled()
  })

  it('draws blocks that overlap side by side, and one that does not at full width', () => {
    const b = (key: string, h1: number, h2: number): GridBlock => ({ key, start: at(0, h1), end: at(0, h2), tone: 'appointment', title: key })
    const placed = placeOnDay([b('a', 10, 12), b('b', 11, 13), b('c', 14, 15)], monday)
    expect(placed.map((p) => [p.block.key, p.lane, p.lanes])).toEqual([['a', 0, 2], ['b', 1, 2], ['c', 0, 1]])
  })
})
