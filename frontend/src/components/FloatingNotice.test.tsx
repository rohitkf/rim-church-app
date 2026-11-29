import { describe, expect, it } from 'vitest'
import { render } from '@testing-library/react'
import { FloatingNotice } from './FloatingNotice'

const room = () => document.documentElement.style.getPropertyValue('--notice-h')

describe('a notice floating above the dock', () => {
  it('tells the page and the toasts how much room it takes while it is up, and gives it back when it goes', () => {
    expect(room()).toBe('')
    const { unmount } = render(
      <FloatingNotice label="The app was updated" text="The app was updated">
        <button type="button">Dismiss</button>
      </FloatingNotice>,
    )
    // Its height (nothing is laid out here, so 0) and the air above it: the page is never told nothing.
    expect(room()).toBe('12px')
    unmount()
    expect(room()).toBe('')
  })

  it('keeps the room while a second notice is still up', () => {
    const first = render(
      <FloatingNotice label="A new version is ready" text="New version ready">
        <button type="button">Later</button>
      </FloatingNotice>,
    )
    const second = render(
      <FloatingNotice label="The app was updated" text="The app was updated">
        <button type="button">Dismiss</button>
      </FloatingNotice>,
    )
    first.unmount()
    expect(room()).toBe('12px')
    second.unmount()
    expect(room()).toBe('')
  })
})
