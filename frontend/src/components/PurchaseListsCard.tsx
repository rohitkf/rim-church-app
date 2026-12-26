import { useQuery } from '@tanstack/react-query'
import { AudienceEditor } from './AudienceEditor'
import { GrantEffects } from './GrantEffects'
import { SaveBar } from './SettingRows'
import { SectionTile } from './Surface'
import { fetchDepartments } from '../lib/queries'
import { useGrantList } from '../lib/useGrantList'
import { usePermissions } from '../lib/usePermissions'

/**
 * Who a purchase request goes to after the team's Head (0417). Each list is a capability's grants, as every list is
 * (0210), so Access & Privileges shows the same people. With nobody named the database asks everybody who holds the
 * right, which is worth saying where the list is empty.
 */
export function PurchaseListsCard() {
  const { can } = usePermissions()
  const approvers = useGrantList('buy.approve')
  const buyers = useGrantList('buy.purchase')
  const office = useGrantList('buy.office')
  const teams = useQuery({ queryKey: ['departments'], queryFn: fetchDepartments })
  if (!can('app.permissions')) return null
  const allTeams = (teams.data ?? []).map((d) => ({ id: d.id, name: d.name }))
  const lists = [
    { list: approvers, label: 'Secondary Approvers', does: 'Once the Team Head has checked the price, one of them approves it.', warn: 'Nobody is named here. The Pastors are asked, or the Owner and the Admins if there are none.' },
    { list: buyers, label: 'Purchasing Team', does: 'They are emailed to buy it once it is approved.', warn: 'Nobody is named here. The Owner and every Admin are asked to buy it.' },
    { list: office, label: 'Church Office', does: 'They are emailed the receipt and the details once it is bought.', warn: null },
  ]
  const changed = lists.some(({ list }) => list.changed)

  return (
    <SectionTile title="Who requests go to" hint="Each team’s Head and Assisting Heads check its requests first." collapsible defaultOpen={false}>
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
