import { useEffect, useSyncExternalStore } from 'react'
import { useQuery } from '@tanstack/react-query'
import { PEOPLE_NAMES_KEY, fetchPeopleNames, nameOf, type PersonName } from './families'

/**
 * Who is using the app now (0435).
 *
 * `useLiveData` says who is on the live channel, which every open app joins
 * and leaves a minute after it is out of sight. Nothing is stored anywhere:
 * close the app and there is no record it was open.
 *
 * shortcut: each app names itself, so somebody with developer tools could show
 * a colleague as online. Have the database say it if anything ever rests on this.
 */
export interface Online {
  /** Null while this phone cannot know: no signal, or not connected yet. Never "everybody is offline". */
  here: ReadonlySet<string> | null
  /** An account's id by its full name; null for a name two people share. */
  people: ReadonlyMap<string, string | null>
  /** Finds those names in a sentence. */
  finder: RegExp | null
}

let online: Online = { here: null, people: new Map(), finder: null }
const listeners = new Set<() => void>()

function change(next: Partial<Online>) {
  online = { ...online, ...next }
  for (const listener of listeners) listener()
}

export function reportOnline(ids: readonly string[] | null) {
  if (ids === null && online.here === null) return
  change({ here: ids && new Set(ids) })
}

export function reportPeople(everybody: readonly PersonName[]) {
  const people = new Map<string, string | null>()
  for (const p of everybody) {
    const name = nameOf(p)
    if (name) people.set(name, people.has(name) ? null : p.id)
  }
  // Longest first, so "Mary Ann Thomas" is not read as somebody shorter. A name of one word is only ever the whole text:
  // inside a sentence it is as likely somebody else's first name.
  const names = [...people.keys()]
    .filter((name) => name.includes(' '))
    .sort((a, b) => b.length - a.length)
    .map((name) => name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
  // Not part of a longer name, and not "Grace Mathew’s family", where a sign would split the word.
  change({ people, finder: names.length ? new RegExp(`(?<![\\p{L}\\p{M}\\p{N}-])(${names.join('|')})(?![\\p{L}\\p{M}\\p{N}’'-])`, 'u') : null })
}

const subscribe = (listener: () => void) => {
  listeners.add(listener)
  return () => void listeners.delete(listener)
}

export const useOnline = (): Online => useSyncExternalStore(subscribe, () => online)

/** Keeps the names that are looked for; once, in the shell. */
export function useOnlinePeople() {
  const { data } = useQuery({ queryKey: PEOPLE_NAMES_KEY, queryFn: fetchPeopleNames, staleTime: 5 * 60_000 })
  useEffect(() => {
    if (data) reportPeople(data)
  }, [data])
}

export type NamePart = { text: string; id: string | null }

/** The words, cut after each person who has an account. `id` is said for a text that is one person's name. */
export function namesIn(text: string, { people, finder }: Pick<Online, 'people' | 'finder'>): NamePart[] {
  const whole = people.get(text.trim())
  if (whole !== undefined) return [{ text, id: whole }]
  if (!finder) return [{ text, id: null }]
  // Split by a pattern with one group: words, a name, words, a name, words.
  const pieces = text.split(finder)
  const parts: NamePart[] = []
  for (let i = 0; i < pieces.length; i += 2) {
    const name = pieces[i + 1]
    parts.push(name === undefined ? { text: pieces[i], id: null } : { text: pieces[i] + name, id: people.get(name) ?? null })
  }
  return parts.filter((p) => p.text !== '')
}
