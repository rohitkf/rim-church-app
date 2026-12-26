import { useEffect, useSyncExternalStore } from 'react'
import { useQuery } from '@tanstack/react-query'
import { supabase } from './supabaseClient'
import { applyLooks, isLook, readLookChoices, withLook, writeLookChoice, type Look, type LookChoices } from './looks'

// One copy for every control that shows it, as the theme is (lib/useTheme).
let current: LookChoices = readLookChoices()
/** The look the Owner is trying on, on this screen only, before saving it. */
let trying: Look | null = null
const listeners = new Set<() => void>()

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

function refresh() {
  applyLooks({ ...current, own: trying ?? current.own })
  for (const listener of listeners) listener()
}

export function chooseLook<K extends keyof LookChoices>(key: K, value: LookChoices[K]) {
  if (current[key] !== value) writeLookChoice(key, value)
  current = { ...current, [key]: value }
  refresh()
}

/** A look for this person alone, or the church's again. */
export function wearLook(own: Look | null) {
  current = withLook(current, own)
  for (const key of ['own', 'palette', 'before'] as const) writeLookChoice(key, current[key])
  refresh()
}

/** The same choices on what may be another day: Auto's season is worked out again. */
export function lookAgain() {
  current = { ...current }
  refresh()
}

export function tryLook(look: Look | null) {
  trying = look
  refresh()
}

/** The colour, the season, the church's look and a person's own, as chosen. */
export function useLookChoices(): LookChoices {
  return useSyncExternalStore(subscribe, () => current)
}

export const CHURCH_LOOK_KEY = ['church-look']

/**
 * The look the Owner has set, for anybody, signed in or not. The last one
 * heard is kept in the browser, so the next open starts in it rather than
 * changing in front of somebody, and a phone with no signal keeps it.
 */
export function useChurchLook() {
  const { data } = useQuery({
    queryKey: CHURCH_LOOK_KEY,
    queryFn: async (): Promise<Look> => {
      const { data, error } = await supabase.rpc('church_look')
      if (error) throw error
      return isLook(data) ? data : 'classic'
    },
    staleTime: 10 * 60_000,
  })
  useEffect(() => {
    if (data) chooseLook('look', data)
  }, [data])
}

/**
 * Asks for the row back: an update the database's rules refuse changes
 * nothing and reports no error (as lib/navLayout has it).
 */
export async function saveChurchLook(look: Look): Promise<void> {
  const { data, error } = await supabase.from('app_settings').update({ ui_look: look }).eq('id', true).select('ui_look')
  if (error) throw error
  if (!data || data.length === 0) throw new Error('The look was not saved. Only the Owner can change it.')
}
