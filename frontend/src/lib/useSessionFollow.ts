import { useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import { fetchDepartmentRoles, fetchDepartments, fetchRoleGroupsFor, fetchRotaAssignments } from './queries'
import { fetchGuestRota, guestKey } from './guestRota'
import { describeFollow, followOf, teamOnRota, type FollowInfo, type TeamLine, type TeamShape } from './sessionFollow'
import type { ServiceSessionRow, SessionAssignee } from './types'

const NO_TEAMS: TeamShape = { departments: [], roles: [], groups: [] }

/**
 * The teams, their roles and groups, and this service's rota: asked for
 * only once a session follows something, or somebody is choosing what one
 * should follow.
 *
 * `readsRota` is the rota's own rule, said by the page: anybody on a team,
 * or who may open Team Rota. The database holds it too, so somebody outside
 * it is given no rows; asking here as well is what makes a View-as preview
 * of a Church Member show what a Church Member sees, since a preview reads
 * as the person previewing.
 */
export function useSessionFollow(serviceId: string | undefined, sessions: ServiceSessionRow[], choosing: boolean, readsRota: boolean) {
  const anyFollows = sessions.some((s) => followOf(s))
  const wanted = anyFollows || choosing
  const departments = useQuery({ queryKey: ['departments'], queryFn: fetchDepartments, enabled: wanted })
  const ids = useMemo(() => (departments.data ?? []).map((d) => d.id).sort(), [departments.data])
  const roles = useQuery({ queryKey: ['department-roles', ids], queryFn: () => fetchDepartmentRoles(ids), enabled: wanted && ids.length > 0 })
  const groups = useQuery({ queryKey: ['role-groups', 'for', ids], queryFn: () => fetchRoleGroupsFor(ids), enabled: wanted && ids.length > 0 })
  const rota = useQuery({
    queryKey: ['rota', 'service-team', serviceId],
    queryFn: async () => [...(await fetchRotaAssignments([serviceId!])), ...(await fetchGuestRota([serviceId!]))],
    enabled: anyFollows && readsRota && !!serviceId,
  })
  const shape = useMemo<TeamShape>(
    () => (departments.data && roles.data && groups.data ? { departments: departments.data, roles: roles.data, groups: groups.data } : NO_TEAMS),
    [departments.data, roles.data, groups.data],
  )
  return {
    shape,
    /** What a session follows, in words; null while by hand, or until the teams have loaded. */
    describe: (session: ServiceSessionRow): FollowInfo | null => describeFollow(followOf(session), shape),
    /** The rest of the team the rota has on, for a session that follows. */
    teamFor: (session: ServiceSessionRow, info: FollowInfo, leads: SessionAssignee[]): TeamLine[] =>
      readsRota ? teamOnRota(info, session.service_id, rota.data ?? [], shape, new Set(leads.map((a) => a.user_id ?? guestKey(a.guest_id ?? '')))) : [],
  }
}
