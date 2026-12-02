import { useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { accessSearch, pageEntries, type AccessHit, type AccessTarget } from '../lib/accessIndex'
import { PERMISSIONS, type PermissionArea } from '../lib/permissionMatrix'
import { fetchPeopleOptions } from '../lib/plannerControls'
import { fetchDepartments } from '../lib/queries'
import { markedPieces } from '../lib/searchMatch'
import { SearchField } from './SearchField'

/**
 * One box above every tab of Access & Privileges (December 2026): type a
 * page, a thing people do, a role, a team or a person, and go straight to
 * where it is set. The Owner found the right permission hard to find.
 */
export function AccessSearch({ areas = PERMISSIONS, onGo }: { areas?: PermissionArea[]; onGo: (target: AccessTarget) => void }) {
  const [typed, setTyped] = useState('')
  const people = useQuery({ queryKey: ['people-options'], queryFn: fetchPeopleOptions })
  const teams = useQuery({ queryKey: ['departments'], queryFn: fetchDepartments })
  const entries = useMemo(() => pageEntries(areas), [areas])
  const hits = useMemo(
    () => accessSearch(typed, { entries, teams: teams.data ?? [], people: people.data ?? [] }),
    [typed, entries, teams.data, people.data],
  )

  const go = (hit: AccessHit) => {
    setTyped('')
    onGo(hit.target)
  }

  return (
    <div className="relative" data-tour="access-search">
      <SearchField
        value={typed}
        onChange={setTyped}
        label="Find a page, an action, a role, a team or a person"
        placeholder="Find a page, an action, a role, a team or a person"
      />
      {typed.trim() && (
        <ul
          aria-label="Found"
          className="mt-2 flex flex-col overflow-hidden rounded-[var(--radius-row)] bg-surface-lowest hairline"
        >
          {hits.length === 0 && <li className="px-4 py-3 text-body-sm text-on-surface-variant">Nothing matches “{typed.trim()}”.</li>}
          {hits.map((hit) => (
            <li key={`${hit.target.kind}:${JSON.stringify(hit.target)}`} className="border-b border-border-subtle last:border-b-0">
              <button type="button" onClick={() => go(hit)} className="tap flex w-full items-baseline gap-3 px-4 py-2.5 text-left hover:bg-raised">
                <span className="min-w-0 flex-1 text-body-sm text-on-surface">
                  {markedPieces(typed, hit.label).map((p, i) =>
                    p.found ? (
                      <mark key={i} className="rounded-sm bg-accent-blue/20 text-inherit">
                        {p.text}
                      </mark>
                    ) : (
                      <span key={i}>{p.text}</span>
                    ),
                  )}
                </span>
                <span className="shrink-0 text-label-md text-on-surface-faint">{hit.detail}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
