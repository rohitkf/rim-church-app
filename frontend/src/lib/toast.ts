/*
 * A short line that says something happened — "Saved" — and goes away.
 *
 * A store rather than a context, so anything can say it (a mutation's
 * onSuccess, a plain function) without being inside a provider. The one
 * <Toaster /> in the shell draws whatever is here.
 *
 * A toast can carry one thing to press — "Undo" — for as long as it is
 * showing (0281). That is the only action it takes: a toast is gone in
 * seconds, so anything that must be reachable later belongs on the page.
 */

export type ToastTone = 'success' | 'error'

export interface ToastAction {
  /** The verb on the button: "Undo". */
  label: string
  /** Run once; the toast goes as it is pressed. */
  run: () => void
}

export interface Toast {
  id: number
  text: string
  tone: ToastTone
  action?: ToastAction
  /** How long it stays, from when it was shown. */
  ms: number
  /** When it goes, by the clock: what the countdown on it reads. */
  endsAt: number
  /** While somebody is holding it or has the mouse on it: how much of its time was left. The clock is stopped. */
  heldLeft?: number
}

/** What a toast has left once it is let go: never so little that it vanishes from under the finger. */
const LEAST_AFTER_HOLD = 1200

/** How long a message stays where the church has not said: three seconds. */
export const TOAST_SECONDS = 3
/**
 * How long a message stays at the least, as the church has set it
 * (`app_settings.toast_seconds`, 0399; the Owner, 12 December 2026: "can we
 * control how long the toaster should be visible for"). The Toaster tells
 * the store when the settings arrive; a store has no hook to read them with.
 */
let leastMs = TOAST_SECONDS * 1000
export function setToastSeconds(seconds: number): void {
  leastMs = Math.min(20, Math.max(2, seconds)) * 1000
}

/** How many toasts with something to press are kept at once: the newest. */
const ACTIONS_KEPT = 3

let toasts: Toast[] = []
let nextId = 1
/** Each toast's own timer, so one can be stopped while it is held and started again. */
const timers = new Map<number, ReturnType<typeof setTimeout>>()
const stopTimer = (id: number) => {
  clearTimeout(timers.get(id))
  timers.delete(id)
}
const startTimer = (id: number, ms: number) => {
  stopTimer(id)
  timers.set(id, setTimeout(() => dismissToast(id), ms))
}
const listeners = new Set<(list: Toast[]) => void>()

const emit = () => {
  for (const listener of listeners) listener(toasts)
}

/**
 * Show a toast for a few seconds (the church's own number, or longer if asked). The same words twice replace each
 * other — unless there is something to press on them: two people checked
 * in one after the other are two things to undo, so both stay.
 */
export function showToast(text: string, tone: ToastTone = 'success', asked?: number, action?: ToastAction): number {
  // The church's number is the least any message stays. One that asked for longer (Undo, an error)
  // keeps its own time, so a short setting never puts Undo out of reach.
  const ms = Math.max(asked ?? 0, leastMs)
  const toast: Toast = { id: nextId++, text, tone, ms, endsAt: Date.now() + ms, ...(action ? { action } : {}) }
  const kept = toasts.filter((t) => t.action || t.text !== text)
  const withActions = kept.filter((t) => t.action)
  const overflow = action ? withActions.slice(0, Math.max(0, withActions.length - (ACTIONS_KEPT - 1))) : []
  const next = [...kept.filter((t) => !overflow.includes(t)), toast]
  for (const gone of toasts) if (!next.includes(gone)) stopTimer(gone.id)
  toasts = next
  emit()
  startTimer(toast.id, ms)
  return toast.id
}

/** Take a toast down now: its button was pressed, or it was swiped away. */
export function dismissToast(id: number): void {
  stopTimer(id)
  if (!toasts.some((t) => t.id === id)) return
  toasts = toasts.filter((t) => t.id !== id)
  emit()
}

/**
 * Stop a toast's clock while somebody has a finger on it, or the mouse over
 * it (12 December 2026): the countdown on it stands still, and it does not
 * go while it is being read or dragged.
 */
export function holdToast(id: number): void {
  const toast = toasts.find((t) => t.id === id)
  if (!toast || toast.heldLeft !== undefined) return
  stopTimer(id)
  const heldLeft = Math.max(0, toast.endsAt - Date.now())
  toasts = toasts.map((t) => (t.id === id ? { ...t, heldLeft } : t))
  emit()
}

/** Let it go: its clock runs again from where it stopped. */
export function releaseToast(id: number): void {
  const toast = toasts.find((t) => t.id === id)
  if (!toast || toast.heldLeft === undefined) return
  const left = Math.max(LEAST_AFTER_HOLD, toast.heldLeft)
  toasts = toasts.map((t) => {
    if (t.id !== id) return t
    const running: Toast = { ...t, endsAt: Date.now() + left }
    delete running.heldLeft
    return running
  })
  emit()
  startTimer(id, left)
}

/** How long a toast has left, in milliseconds, now. */
export function toastLeft(toast: Toast, now = Date.now()): number {
  return Math.max(0, toast.heldLeft ?? toast.endsAt - now)
}

export function subscribeToasts(listener: (list: Toast[]) => void): () => void {
  listeners.add(listener)
  listener(toasts)
  return () => {
    listeners.delete(listener)
  }
}
