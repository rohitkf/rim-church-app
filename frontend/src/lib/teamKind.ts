import type { SelectItem } from '../components/Select'
import type { Department } from './types'

/**
 * The two kinds of team (0421). A service team is on the rota, is asked who
 * can serve and has a call time; a church team (the office, food, missions)
 * has members, Heads and rights of its own like any other, and none of those.
 */
export type TeamKind = 'service' | 'church'

export const TEAM_KINDS: { value: TeamKind; label: string; does: string }[] = [
  { value: 'service', label: 'Service teams', does: 'On the rota, asked who can serve, and called for a time.' },
  { value: 'church', label: 'Church teams', does: 'The rest of church life: the office, food, missions. Never on the rota or asked to serve.' },
]

/** A team read before 0421, or kept from then on this device, has no kind and serves. */
export const teamKind = (d: Pick<Department, 'kind'>): TeamKind => d.kind ?? 'service'

/** The teams that serve at services: what the rota, availability, call times and debriefs count. */
export const serviceTeams = (teams: Department[]): Department[] => teams.filter((d) => teamKind(d) === 'service')

/** Teams for a picker, under their two headings; one plain run while there is only one kind. */
export function teamOptions(teams: Department[]): SelectItem[] {
  const groups = TEAM_KINDS.map((k) => ({ label: k.label, options: teams.filter((d) => teamKind(d) === k.value).map((d) => ({ value: d.id, label: d.name })) })).filter((g) => g.options.length > 0)
  return groups.length > 1 ? groups : (groups[0]?.options ?? [])
}
