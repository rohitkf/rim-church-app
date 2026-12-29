/*
 * Expense claims and purchase requests, set out under headings (the Owner,
 * 29 December 2026: "group those items by the categories or teams etc
 * instead of clubbing it all together").
 */

export type GroupBy = 'team' | 'category' | 'none'

export const GROUP_BY: { value: GroupBy; label: string }[] = [
  { value: 'team', label: 'Team' },
  { value: 'category', label: 'Category' },
  { value: 'none', label: 'One list' },
]

/** What a claim of two sorts of thing goes under: once, and not in each of them, or the totals would count it twice. */
export const MIXED = 'More than one category'
const NOTHING: Record<Exclude<GroupBy, 'none'>, string> = { team: 'No team', category: 'No category' }

export interface RequestGroup<T> {
  name: string
  items: T[]
  /** In pounds, or pence: whatever `worth` answers in. */
  total: number
}

/**
 * One list as several, by name: what has no name to go under is last, after
 * whatever has more than one. The order inside a group is the list's own.
 */
export function groupRequests<T>(list: readonly T[], by: GroupBy, names: { team: (one: T) => string | null | undefined; category: (one: T) => string | null | undefined }, worth: (one: T) => number): RequestGroup<T>[] {
  if (by === 'none') return list.length === 0 ? [] : [{ name: '', items: [...list], total: list.reduce((sum, one) => sum + worth(one), 0) }]
  const groups = new Map<string, RequestGroup<T>>()
  for (const one of list) {
    const name = names[by](one)?.trim() || NOTHING[by]
    // A purchase request's category is typed: "food" and "Food" are one heading, as it was first written.
    const key = name.toLowerCase()
    const group = groups.get(key) ?? { name, items: [], total: 0 }
    group.items.push(one)
    group.total += worth(one)
    groups.set(key, group)
  }
  const rank = (name: string) => (name === NOTHING[by] ? 2 : name === MIXED ? 1 : 0)
  return [...groups.values()].sort((a, b) => rank(a.name) - rank(b.name) || a.name.localeCompare(b.name))
}

const KEY = 'rim.groupRequests.'

/** How this device last had that page set out. */
export function readGroupBy(page: 'claims' | 'purchases', otherwise: GroupBy): GroupBy {
  try {
    const kept = window.localStorage.getItem(KEY + page)
    return GROUP_BY.find((g) => g.value === kept)?.value ?? otherwise
  } catch {
    return otherwise
  }
}

export function writeGroupBy(page: 'claims' | 'purchases', by: GroupBy): void {
  try {
    window.localStorage.setItem(KEY + page, by)
  } catch {
    // It still holds for this visit.
  }
}
