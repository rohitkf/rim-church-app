import type { KeyboardEvent } from 'react'

const STEP: Record<string, number> = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }

/** The arrow keys in a radiogroup drawn with buttons: on to the next answer and choose it, as a real set of radios does. */
export function radioKeys(e: KeyboardEvent<HTMLElement>) {
  const step = STEP[e.key]
  const radios = [...e.currentTarget.querySelectorAll<HTMLElement>('[role="radio"]')]
  const at = radios.indexOf(e.target as HTMLElement)
  if (!step || at < 0) return
  e.preventDefault()
  const next = radios[(at + step + radios.length) % radios.length]
  next.focus()
  next.click()
}
