import { useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import { fetchDepartmentRoles, fetchDepartments, fetchRoleGroupsFor } from './queries'
import { guestKey } from './guestRota'
import { describeFollow, fetchServiceTeams, followOf, teamOnRota, type FollowInfo, type TeamLine, type TeamShape } from './sessionFollow'
import type { ServiceSessionRow, SessionAssignee } from './types'

const NO_TEAMS: TeamShape = { departments: [], roles: [], groups: [] }

/**
 * The teams, their roles and groups, and the people the rota has on the
 * teams this service's sessions follow: asked for only once a session
 * follows something, or somebody is choosing what one should follow.
 *
 * The people come from service_follow_teams() (0377) and not from the
 * rota's own tables, so they are there for everybody who may open the
 * Service Planner: the Owner, of the band on a worship session, "Show the
 * band to everyone". The database decides who that is; a preview of a
 * Church Member shows the band because a Church Member is shown it.
 *
 * Under the `rota` key, so a change to the rota brings them again.
 */
export function useSessionFollow(serviceId: string | undefined, sessions: ServiceSessionRow[], choosing: boolean) {
  const anyFollows = sessions.some((s) => followOf(s))
  const wanted = anyFollows || choosing
  const departments = useQuery({ queryKey: ['departments'], queryFn: fetchDepartments, enabled: wanted })
  const ids = useMemo(() => (departments.data ?? []).map((d) => d.id).sort(), [departments.data])
  const roles = useQuery({ queryKey: ['department-roles', ids], queryFn: () => fetchDepartmentRoles(ids), enabled: wanted && ids.length > 0 })
  const groups = useQuery({ queryKey: ['role-groups', 'for', ids], queryFn: () => fetchRoleGroupsFor(ids), enabled: wanted && ids.length > 0 })
  const people = useQuery({
    queryKey: ['rota', 'service-team', serviceId],
    queryFn: () => fetchServiceTeams(serviceId!),
    enabled: anyFollows && !!serviceId,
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
    teamFor: (info: FollowInfo, leads: SessionAssignee[]): TeamLine[] =>
      teamOnRota(info, people.data ?? [], shape, new Set(leads.map((a) => a.user_id ?? guestKey(a.guest_id ?? '')))),
  }
}
