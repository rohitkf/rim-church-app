import { useEffect, useState, type RefObject } from 'react'

/** The dialogs that are open, the newest last: the keyboard is the last one's. */
const open: { box: HTMLElement; back: HTMLElement[] }[] = []

const STOPS =
  'a[href], button, input, select, textarea, summary, audio[controls], video[controls], [contenteditable="true"], [tabindex]'

/** What Tab would stop at in the dialog, in order. */
function stopsIn(box: HTMLElement): HTMLElement[] {
  return [...box.querySelectorAll<HTMLElement>(STOPS)].filter(
    (el) =>
      el.tabIndex >= 0 &&
      !el.matches(':disabled') &&
      !(el instanceof HTMLInputElement && el.type === 'hidden') &&
      // Tab stops once at a set of radios: at the chosen one.
      !(el instanceof HTMLInputElement && el.type === 'radio' && !el.checked && el.name && box.querySelector(`input[name="${CSS.escape(el.name)}"]:checked`)) &&
      // Older Safari and jsdom cannot say what is hidden: count it as shown.
      (el.checkVisibility?.({ visibilityProperty: true }) ?? true),
  )
}

/** Where the keyboard goes back to: what opened the dialog, or if that has gone, what is under it. */
function whereFrom(): HTMLElement[] {
  const under = open[open.length - 1]
  const from = document.activeElement
  return [
    ...(from instanceof HTMLElement && from !== document.body ? [from] : []),
    ...(under ? [under.box, ...under.back.filter((el) => el.isConnected)] : []),
  ]
}

/**
 * The keyboard belongs to a dialog while it is open: it moves in, Tab goes
 * round inside, and it goes back to what opened it afterwards. The box
 * itself takes the focus (give it `tabIndex={-1}`), not its first field,
 * which on a phone would open the keys over the form. A field that already
 * has it (`autoFocus`) keeps it.
 */
export function useDialogFocus(ref: RefObject<HTMLElement | null>) {
  // Read as it first draws: by the time an effect runs, an `autoFocus` has moved it.
  const [back] = useState(whereFrom)

  useEffect(() => {
    const box = ref.current
    if (!box) return
    const me = { box, back }
    open.push(me)
    if (!box.contains(document.activeElement)) box.focus({ preventScroll: true })

    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Tab' || e.defaultPrevented || open[open.length - 1] !== me) return
      const stops = stopsIn(box)
      const at = document.activeElement
      const onward = e.shiftKey ? Node.DOCUMENT_POSITION_PRECEDING : Node.DOCUMENT_POSITION_FOLLOWING
      // Something still to stop at that way: the browser's own Tab is right.
      if (at && box.contains(at) && stops.some((el) => at.compareDocumentPosition(el) & onward)) return
      e.preventDefault()
      ;((e.shiftKey ? stops[stops.length - 1] : stops[0]) ?? box).focus()
    }
    document.addEventListener('keydown', onKey)

    return () => {
      document.removeEventListener('keydown', onKey)
      open.splice(open.indexOf(me), 1)
      // Somewhere already has it: the page put it there, or another dialog opened.
      if (document.activeElement && document.activeElement !== document.body) return
      for (const el of back) {
        el.focus({ preventScroll: true })
        if (document.activeElement === el) return
      }
    }
  }, [ref, back])
}
