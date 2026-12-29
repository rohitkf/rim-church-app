import { createContext, useContext, useEffect, useId, useSyncExternalStore } from 'react'

/**
 * What on this page is changed and not saved, said by whatever holds it.
 *
 * The router asks one question of one page before leaving it, and a
 * Settings room has its Save bar deep inside: so each bar says here
 * whether it has something, and the page around them all does the asking
 * (pages/SettingsPage).
 */
const holding = new Map<string, string>()
const listeners = new Set<() => void>()
const tell = () => listeners.forEach((listener) => listener())

/** One card's name for what is drawn inside it, so that it can ask about its own and not the whole page's. */
export const UnsavedGroup = createContext('')

/** Say that this holds changes nobody has saved, for as long as it does. */
export function useUnsaved(changed: boolean): void {
  const id = useId()
  const group = useContext(UnsavedGroup)
  useEffect(() => {
    if (!changed) return
    holding.set(id, group)
    tell()
    return () => {
      holding.delete(id)
      tell()
    }
  }, [changed, id, group])
}

/** Whether anything drawn now holds changes nobody has saved: on the whole page, or inside one group. */
export function useAnythingUnsaved(group?: string): boolean {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    () => (group === undefined ? holding.size > 0 : [...holding.values()].includes(group)),
  )
}
