import type { ReactNode } from 'react'
import { SegmentedControl } from './Surface'
import { GROUP_BY, type GroupBy, type RequestGroup } from '../lib/requestGroups'

/** How a page of claims or requests is set out: by team, by category, or as one list. */
export function GroupByControl({ value, onChange }: { value: GroupBy; onChange: (by: GroupBy) => void }) {
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
      <span aria-hidden="true" className="text-label-md text-on-surface-variant">
        Group by
      </span>
      <SegmentedControl label="Group by" value={value} onChange={onChange} options={GROUP_BY} />
    </div>
  )
}

/**
 * A list under its headings. One group has none: there is nothing to keep
 * it apart from, and each tile names its own team.
 */
export function RequestGroups<T>({ groups, money, card }: { groups: RequestGroup<T>[]; money: (total: number) => string; card: (one: T) => ReactNode }) {
  if (groups.length < 2) return <ul className="flex flex-col gap-3">{groups[0]?.items.map(card)}</ul>
  return (
    <div className="flex flex-col gap-6">
      {groups.map((g) => (
        <section key={g.name} aria-label={g.name} className="flex flex-col gap-3">
          <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
            <h3 className="min-w-0 text-body-lg font-semibold text-on-surface [overflow-wrap:anywhere]">{g.name}</h3>
            <span className="font-mono text-label-md tabular text-on-surface-variant">
              {g.items.length} · {money(g.total)}
            </span>
          </div>
          <ul className="flex flex-col gap-3">{g.items.map(card)}</ul>
        </section>
      ))}
    </div>
  )
}
