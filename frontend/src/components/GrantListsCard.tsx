import { useQuery } from '@tanstack/react-query'
import { AudienceEditor } from './AudienceEditor'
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

/**
 * Who something goes to, kept on the page it is about: Purchase Requests (0417) and Expense Claims (0420). Each list is
 * a capability's grants, as every list is (0210), so Access & Privileges shows the same people. For whoever may give
 * rights out; the card that uses it asks that.
 */
export function GrantListsCard({ title, hint, lists }: { title: string; hint: string; lists: GrantListRow[] }) {
  const teams = useQuery({ queryKey: ['departments'], queryFn: fetchDepartments })
  const allTeams = (teams.data ?? []).map((d) => ({ id: d.id, name: d.name }))
  const changed = lists.some(({ list }) => list.changed)

  return (
    <SectionTile title={title} hint={hint} collapsible defaultOpen={false}>
      <div className="flex flex-col gap-6">
        {lists.map(({ list, label, does, warn }) => (
          <div key={label} className="flex flex-col gap-2">
            <h3 className="text-body-md font-semibold text-on-surface">{label}</h3>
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
        ))}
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
