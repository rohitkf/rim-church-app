import type { DepartmentRole, DepartmentRoleGroup } from './types'
import type { RotaRow } from './guestRota'

/**
 * One service's rota, team by team, to read beside the running order
 * (13 December 2026). The Owner, once the rota stopped filling sessions in
 * (0401): "show me the rota of the worship team or ... of any team while
 * I'm in the service planner ... who all are leading and doing backing
 * vocals or doing any of the roles". It only reads: nothing here puts
 * anybody on a session.
 */
export interface ServiceRotaPerson {
  /** The role as the rota names it: "Worship Leader 1", "Keys 1". */
  role: string
  name: string
  guest: boolean
  /** The church's own words on the row: "Shadow", "First time". */
  tags: string[]
}

export interface ServiceRotaGroup {
  /** The role group on the Teams page ("Band", "Backing Vocals"), or null for roles in none. */
  name: string | null
  people: ServiceRotaPerson[]
}

export interface ServiceRotaTeam {
  id: string
  name: string
  color: string | null
  groups: ServiceRotaGroup[]
  count: number
}

const fullName = (r: RotaRow) => [r.profile?.first_name, r.profile?.last_name].filter(Boolean).join(' ').trim() || 'Somebody'

/**
 * The rows for one service, as teams: Worship first (it is the one asked
 * about), then by name. Within a team, the role groups in their own order,
 * roles in none first; within a group, the roles in the team's order, and
 * a role the team no longer has (kept on the row by its label) last.
 */
export function serviceRotaByTeam(
  rows: RotaRow[],
  roles: DepartmentRole[],
  groups: DepartmentRoleGroup[],
): ServiceRotaTeam[] {
  const roleById = new Map(roles.map((r) => [r.id, r]))
  const groupById = new Map(groups.map((g) => [g.id, g]))
  const teams = new Map<string, { team: ServiceRotaTeam; rows: RotaRow[] }>()
  for (const row of rows) {
    const id = row.department?.id ?? row.department_id
    if (!teams.has(id)) {
      teams.set(id, { team: { id, name: row.department?.name ?? 'A team', color: row.department?.color ?? null, groups: [], count: 0 }, rows: [] })
    }
    teams.get(id)!.rows.push(row)
  }

  const out: ServiceRotaTeam[] = []
  for (const { team, rows: theirs } of teams.values()) {
    const byGroup = new Map<string | null, { order: number; people: { order: number; person: ServiceRotaPerson }[] }>()
    for (const row of theirs) {
      const role = row.role_id ? roleById.get(row.role_id) : undefined
      const group = role?.group_id ? groupById.get(role.group_id) : undefined
      const key = group?.id ?? null
      if (!byGroup.has(key)) byGroup.set(key, { order: group ? group.sort_order : -1, people: [] })
      byGroup.get(key)!.people.push({
        order: role ? role.sort_order : Number.MAX_SAFE_INTEGER,
        person: { role: row.role_label, name: fullName(row), guest: !!row.guest, tags: row.tags.map((t) => t.name) },
      })
    }
    team.groups = [...byGroup.entries()]
      .sort((a, b) => a[1].order - b[1].order)
      .map(([key, g]) => ({
        name: key ? (groupById.get(key)?.name ?? null) : null,
        people: g.people
          .sort((a, b) => a.order - b.order || a.person.role.localeCompare(b.person.role, undefined, { numeric: true }) || a.person.name.localeCompare(b.person.name))
          .map((p) => p.person),
      }))
    team.count = theirs.length
    out.push(team)
  }
  const worship = (t: ServiceRotaTeam) => (/worship/i.test(t.name) ? 0 : 1)
  return out.sort((a, b) => worship(a) - worship(b) || a.name.localeCompare(b.name))
}
