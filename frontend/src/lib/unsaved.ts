import { useEffect, useId, useSyncExternalStore } from 'react'

/**
 * What on this page is changed and not saved, said by whatever holds it.
 *
 * The router asks one question of one page before leaving it, and a
 * Settings room has its Save bar deep inside: so each bar says here
 * whether it has something, and the page around them all does the asking
 * (pages/SettingsPage).
 */
const holding = new Set<string>()
const listeners = new Set<() => void>()
const tell = () => listeners.forEach((listener) => listener())

/** Say that this holds changes nobody has saved, for as long as it does. */
export function useUnsaved(changed: boolean): void {
  const id = useId()
  useEffect(() => {
    if (!changed) return
    holding.add(id)
    tell()
    return () => {
      holding.delete(id)
      tell()
    }
  }, [changed, id])
}

/** Whether anything drawn now holds changes nobody has saved. */
export function useAnythingUnsaved(): boolean {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    () => holding.size > 0,
  )
}
