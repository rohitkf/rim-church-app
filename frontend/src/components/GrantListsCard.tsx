import { useId } from 'react'
import { useQuery } from '@tanstack/react-query'
import { AudienceEditor } from './AudienceEditor'
import { Chevron, useExpanded } from './Collapsible'
import { GrantEffects } from './GrantEffects'
import { SaveBar } from './SettingRows'
import { SectionTile } from './Surface'
import { fetchDepartments } from '../lib/queries'
import type { useGrantList } from '../lib/useGrantList'

export interface GrantListRow {
  list: ReturnType<typeof useGrantList>
  label: string
  /** What being on it does, and what it lets them see. */
  does: string
  /** What happens with nobody on it, where that is worth saying. */
  warn: string | null
}

/** "2 teams, 1 person", or that nobody is on it: what a shut list says. */
function whoIsOn({ teams, people }: { teams: string[]; people: string[] }): string {
  const parts = [teams.length && `${teams.length} ${teams.length === 1 ? 'team' : 'teams'}`, people.length && `${people.length} ${people.length === 1 ? 'person' : 'people'}`]
  return parts.filter(Boolean).join(', ') || 'Nobody yet'
}

/**
 * Who something goes to, kept on the page it is about: Purchase Requests (0417) and Expense Claims (0420). Each list is
 * a capability's grants, as every list is (0210), so Access & Privileges shows the same people. For whoever may give
 * rights out; the card that uses it asks that.
 */
export function GrantListsCard({ title, hint, lists }: { title: string; hint: string; lists: GrantListRow[] }) {
  const teams = useQuery({ queryKey: ['departments'], queryFn: fetchDepartments })
  const allTeams = (teams.data ?? []).map((d) => ({ id: d.id, name: d.name }))
  const { isExpanded, toggle } = useExpanded()
  const id = useId()
  const changed = lists.some(({ list }) => list.changed)

  return (
    <SectionTile title={title} hint={hint} collapsible defaultOpen={false}>
      <div className="flex flex-col gap-3">
        {/* Each list is one line until it is pressed: all of them open at once ran on for screens of a phone. */}
        {lists.map(({ list, label, does, warn }, i) => {
          const open = isExpanded(label)
          return (
            <div key={label} className="flex flex-col gap-2 border-b border-outline-variant pb-3">
              <h3>
                <button
                  type="button"
                  aria-expanded={open}
                  aria-controls={open ? `${id}-${i}` : undefined}
                  onClick={() => toggle(label)}
                  className="tap flex w-full items-center justify-between gap-3 text-left"
                >
                  <span className="min-w-0">
                    <span className="block text-body-md font-semibold text-on-surface">{label}</span>{' '}
                    <span className="block text-body-sm text-on-surface-variant">
                      {whoIsOn(list.working)}
                      {list.changed && ', not saved yet'}
                    </span>
                  </span>
                  <Chevron open={open} />
                </button>
              </h3>
              {open && (
                <div id={`${id}-${i}`} className="flex flex-col gap-2">
                  <p className="text-body-sm text-on-surface-variant">{does}</p>
                  <AudienceEditor
                    label={label}
                    teams={list.working.teams}
                    people={list.working.people}
                    allTeams={allTeams}
                    withPeople
                    editable
                    empty="Nobody yet."
                    onChange={list.set}
                  />
                  {warn && list.working.teams.length + list.working.people.length === 0 && (
                    <p className="rounded-[var(--radius-chip)] bg-accent-orange/10 px-3 py-2 text-body-sm text-on-surface">{warn}</p>
                  )}
                </div>
              )}
            </div>
          )
        })}
        <GrantEffects changes={lists.flatMap(({ list }) => list.changes)} />
        <SaveBar
          changed={changed}
          saving={lists.some(({ list }) => list.saving)}
          saved={!changed && lists.some(({ list }) => list.saved)}
          error={lists.map(({ list }) => list.error).find((e) => !!e) ?? null}
          onSave={() => {
            void (async () => {
              for (const { list } of lists) if (list.changed) await list.save().catch(() => {})
            })()
          }}
          label="Save"
        />
      </div>
    </SectionTile>
  )
}
