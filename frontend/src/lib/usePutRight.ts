import { useId, useRef, useState } from 'react'

export interface Fault<S extends string = string> {
  spot: S
  text: string
}

/**
 * What a form says when its button is pressed too soon (AGENTS.md §5: the
 * button is never greyed out for something missing).
 *
 * `faults` is everything wrong now, in the order it stands on the page.
 * Nothing is said of any of it until `check()` has been called once: then
 * each box is told (`marked`), says why (`of`), and the page goes to the
 * first. `<PutRight>` draws the list by the button.
 */
export function usePutRight<S extends string>(faults: Fault<S>[]) {
  const ids = useId()
  const spots = useRef<Partial<Record<S, HTMLElement | null>>>({})
  const [tried, setTried] = useState(false)

  const of = (spot: S): string | null => (tried ? (faults.find((f) => f.spot === spot)?.text ?? null) : null)
  const reasonId = (spot: S) => `${ids}-${spot}-reason`

  const goTo = (spot: S) => {
    const at = spots.current[spot]
    // The box still to be filled, where there are several (a poll's options); or the first thing there is to press.
    const empty = [...(at?.querySelectorAll<HTMLInputElement>('input, textarea') ?? [])].find((i) => i.type !== 'checkbox' && !i.value.trim())
    const target = empty ?? at?.querySelector<HTMLElement>('input, textarea, button')
    target?.focus({ preventScroll: true })
    ;(target ?? at)?.scrollIntoView?.({ block: 'center', behavior: 'smooth' })
  }

  return {
    tried,
    /** What to list by the button: nothing before they have tried. */
    faults: tried ? faults : [],
    of,
    reasonId,
    /** For the box itself: marked wrong, and pointing at the words. */
    marked: (spot: S) => (of(spot) ? { 'aria-invalid': true as const, 'aria-describedby': reasonId(spot) } : {}),
    /** For whatever is round the box, so the page can go to it. */
    at: (spot: S) => (el: HTMLElement | null) => void (spots.current[spot] = el),
    goTo,
    /**
     * The button was pressed. True when there is nothing to put right, and
     * then it starts afresh: a form that empties itself once it is sent is
     * not at once told everything it is missing.
     */
    check: () => {
      setTried(faults.length > 0)
      if (faults.length > 0) goTo(faults[0].spot)
      return faults.length === 0
    },
    /** Closed without sending: the next time it opens, nothing has been tried. */
    clear: () => setTried(false),
  }
}
