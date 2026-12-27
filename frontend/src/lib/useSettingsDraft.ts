import { useCallback, useEffect, useRef, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useErrorText } from './useErrorText'
import { DEFAULT_SETTINGS, SETTINGS_KEY, fetchAppSettings, updateSettings, type AppSettings } from './appSettings'
import { sameValue } from './sameValue'

const isSet = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v)

/** What was changed since `was`, laid over what is stored `now`. A set of switches (Overwatch's pages) goes switch by switch. */
function laidOver<V>(mine: V, was: V, now: V): V {
  if (sameValue(mine, was)) return now
  if (!isSet(mine) || !isSet(was) || !isSet(now)) return mine
  const all = [...new Set([...Object.keys(now), ...Object.keys(mine)])].map((k) => [k, laidOver(mine[k], was[k], now[k])] as const)
  return Object.fromEntries(all.filter(([, v]) => v !== undefined)) as V
}

/**
 * A draft of some of the church's settings, and a Save that writes only
 * those.
 *
 * Every Settings room used to edit a copy of the whole row and save the
 * whole row, so a room had to remember which columns other rooms owned and
 * leave them out — or quietly undo a colour chosen in another tab since
 * this one loaded. Now a room names its keys, and those are all it can
 * send. Two Admins in two rooms cannot undo each other.
 */
export function useSettingsDraft<K extends keyof AppSettings>(keys: readonly K[]) {
  const errorText = useErrorText()
  const queryClient = useQueryClient()
  const query = useQuery({ queryKey: SETTINGS_KEY, queryFn: fetchAppSettings })
  const [draft, setDraft] = useState<Pick<AppSettings, K> | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [saved, setSaved] = useState(false)

  // A stable identity for the list, whatever array the caller wrote inline.
  const keyId = keys.join('|')
  const pick = useCallback(
    (from: AppSettings) =>
      Object.fromEntries(keyId.split('|').map((k) => [k, from[k as K]])) as Pick<AppSettings, K>,
    [keyId],
  )

  // What the draft started from: only what was changed since is kept when the settings are read again.
  const from = useRef<Pick<AppSettings, K> | null>(null)
  useEffect(() => {
    if (!query.data) return
    const next = pick(query.data)
    const was = from.current
    from.current = next
    setDraft((d) => {
      if (!d || !was) return next
      return Object.fromEntries(
        Object.entries(next).map(([k, v]) => [k, k in d && k in was ? laidOver(d[k as K], was[k as K], v) : v]),
      ) as Pick<AppSettings, K>
    })
  }, [query.data, pick])

  const current = query.data ? pick(query.data) : null
  const same = sameValue

  const mutation = useMutation({
    mutationFn: async ({ next, was }: { next: Pick<AppSettings, K>; was: Pick<AppSettings, K> }) => {
      // Only the columns that moved: a room that holds many (Page by Page
      // holds them all) must not restate the ones it left alone, which an
      // Admin in another room may have changed since this one loaded. Moved
      // from what was stored at the press: a save can wait, and more is read meanwhile.
      const now = queryClient.getQueryData<AppSettings>(SETTINGS_KEY) ?? was
      const patch = Object.fromEntries(
        Object.entries(next)
          .filter(([key, value]) => !same(value, was[key as K]))
          .map(([key, value]) => [key, laidOver(value, was[key as K], now[key as K])]),
      ) as Partial<Pick<AppSettings, K>>
      if (Object.keys(patch).length > 0) await updateSettings(patch as Partial<AppSettings>)
      return patch
    },
    onSuccess: (sent) => {
      setError(null)
      setSaved(true)
      // What was sent is stored now, so the next read is taken over it, as the database wrote it.
      if (from.current) from.current = { ...from.current, ...sent }
      // Every page reads these, and most of them are already on screen
      // behind this one, so the whole cache is the honest thing to drop.
      queryClient.invalidateQueries()
    },
    onError: (err: unknown) => setError(errorText(err, 'Could not save the settings.')),
  })

  return {
    query,
    draft,
    error,
    saved,
    saving: mutation.isPending,
    /** Something in the draft differs from what is stored. */
    changed: !!draft && !!current && !same(draft, current),
    /** This one key differs from what is stored. */
    differs: (key: K) => !!draft && !!current && !same(draft[key], current[key]),
    set: <T extends K>(key: T, value: AppSettings[T]) => {
      setSaved(false)
      setDraft((d) => (d ? { ...d, [key]: value } : d))
    },
    /** Back to what the app ships with — in the draft, until Save. */
    restoreDefaults: () => {
      setSaved(false)
      setDraft(pick(DEFAULT_SETTINGS))
    },
    save: () => draft && current && mutation.mutate({ next: draft, was: current }),
  }
}
