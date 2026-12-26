import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { ActionButton, ActionLink, Overlay, Pill, SegmentedControl } from './Surface'
import { QueryState } from './QueryState'
import { fetchDepartmentRoles, fetchRoleGroupsFor, fetchRotaAssignments } from '../lib/queries'
import { fetchGuestRota } from '../lib/guestRota'
import { serviceRotaByTeam } from '../lib/serviceRota'
import { Named } from './Named'

/**
 * Who the rota has on this service, one team at a time, to read beside
 * the running order (the Owner, 13 December 2026). Only reads: putting
 * somebody on a session is still done by hand in the planner, as 0401
 * left it.
 */
export function ServiceRotaSheet({ serviceId, serviceName, onClose }: { serviceId: string; serviceName: string; onClose: () => void }) {
  const rota = useQuery({
    queryKey: ['service-rota', serviceId],
    queryFn: async () => {
      const rows = [...(await fetchRotaAssignments([serviceId])), ...(await fetchGuestRota([serviceId]))]
      const teamIds = [...new Set(rows.map((r) => r.department_id))]
      const [roles, groups] = await Promise.all([fetchDepartmentRoles(teamIds), fetchRoleGroupsFor(teamIds)])
      return serviceRotaByTeam(rows, roles, groups)
    },
  })
  const teams = useMemo(() => rota.data ?? [], [rota.data])
  const [chosen, setChosen] = useState<string | null>(null)
  const team = teams.find((t) => t.id === chosen) ?? teams[0]

  return (
    <Overlay label={`The rota for ${serviceName}`} align="sheet" onDismiss={onClose}>
      <div className="flex max-h-[85dvh] w-full flex-col rounded-t-[var(--radius-card)] bg-surface-lowest p-6 shadow-[inset_0_0_0_1px_var(--color-outline-variant),var(--shadow-lifted)] sm:max-w-lg sm:rounded-[var(--radius-card)]">
        <h2 className="text-headline-md">Who is on the rota</h2>
        <p className="mt-1 text-body-sm text-on-surface-variant">For {serviceName}. Only for reading: sessions are still filled in here by hand.</p>

        <div className="mt-4 min-h-0 flex-1 overflow-y-auto">
          <QueryState
            isLoading={rota.isLoading}
            error={rota.error}
            isEmpty={teams.length === 0}
            emptyMessage="Nobody is on the rota for this service yet."
          >
            {team && (
              <>
                {teams.length > 1 && (
                  <SegmentedControl
                    label="Team"
                    value={team.id}
                    onChange={setChosen}
                    wraps
                    options={teams.map((t) => ({ value: t.id, label: `${t.name} ${t.count}` }))}
                  />
                )}
                <div className="mt-4 space-y-5">
                  {team.groups.map((g) => (
                    <section key={g.name ?? '-'} aria-label={g.name ?? team.name}>
                      {g.name && <h3 className="mb-1.5 text-label-md font-semibold text-on-surface-variant">{g.name}</h3>}
                      <ul className="divide-y divide-outline-variant">
                        {g.people.map((p, i) => (
                          <li key={`${p.role}-${p.name}-${i}`} className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 py-2">
                            <span className="text-body-sm text-on-surface-variant">{p.role}</span>
                            <span className="flex flex-wrap items-center gap-1.5 text-body-md font-medium text-on-surface">
                              <Named text={p.name} />
                              {p.guest && <Pill>Guest</Pill>}
                              {p.tags.map((t) => (
                                <Pill key={t}>{t}</Pill>
                              ))}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </section>
                  ))}
                </div>
              </>
            )}
          </QueryState>
        </div>

        <div className="mt-5 flex flex-wrap gap-2 max-sm:[&>*]:grow">
          <ActionLink as={Link} to="/rota">
            Open the rota
          </ActionLink>
          <ActionButton tone="primary" onClick={onClose}>
            Done
          </ActionButton>
        </div>
      </div>
    </Overlay>
  )
}
