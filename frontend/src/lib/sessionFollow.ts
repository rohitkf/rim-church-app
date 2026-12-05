import { z } from 'zod'
import { supabase } from './supabaseClient'
import type { Department, DepartmentRole, DepartmentRoleGroup } from './types'

/*
 * A session that takes whoever leads it from a team's rota (0376).
 *
 * The Owner: "Wouldn't it be easier if the service planner auto populates
 * based on the workship leader they assign ? And would be great if the rest
 * of the band or people in worship team that supports the worship team is
 * also shown in that worship card".
 *
 * A session follows every role in one of a team's groups ("Worship 1" and
 * everybody in Worship Leaders), or one rota role, or nothing: then
 * whoever leads it is typed by hand, as every session was. The database
 * keeps a following session's leaders in step with the rota; this file
 * says what a session follows in words, and reads the rest of the team
 * off the rota for the card. Nothing of the team is kept twice.
 *
 * The number on a role is a head count, not a session (0379). The Owner:
 * "Worship leader 3 doesn't mean link to worship 3. That's now how it is.
 * Worship leader 1, 2 , 3 etc are just head counts. There could be one or
 * more worship leaders for a single worship." So where a service has two
 * worship sessions, every leader on the rota leads both until somebody
 * says one of them does not lead one (`not_sessions`, below).
 *
 * And whoever plans the service has a hand on it too (0380). The Owner: "I
 * should also have option to add from service planner the worship leaders
 * as well (in case there's like a change and the worship leaders are busy
 * to update the rota and al that)". A following session is led by whoever
 * the rota has for it and whoever a planner adds; a planner taking one of
 * the rota's leaders off it is kept on that leader's rota row, the same
 * fact Team Rota shows and changes.
 *
 * The team is asked of the database (service_follow_teams, 0377), not read
 * from the rota's tables: those are closed to a Church Member on no team,
 * and the Owner wanted the band on the card for everybody who reads the
 * running order ("Show the band to everyone").
 */

/** What a session, or a template's session, follows. One of the two, or neither. */
export interface Follow {
  roleId: string | null
  groupId: string | null
}

export const BY_HAND: Follow = { roleId: null, groupId: null }

export function followOf(session: { follows_role_id?: string | null; follows_group_id?: string | null }): Follow | null {
  const roleId = session.follows_role_id ?? null
  const groupId = session.follows_group_id ?? null
  return roleId || groupId ? { roleId, groupId } : null
}

/** The columns a choice is kept in. */
export const followColumns = (f: Follow | null) => ({ follows_role_id: f?.roleId ?? null, follows_group_id: f?.groupId ?? null })

/** "role:<id>" or "group:<id>": one value for a list of choices. "" is by hand. */
export const followValue = (f: Follow | null) => (f?.roleId ? `role:${f.roleId}` : f?.groupId ? `group:${f.groupId}` : '')
export function followFromValue(value: string): Follow | null {
  if (value.startsWith('role:')) return { roleId: value.slice(5), groupId: null }
  if (value.startsWith('group:')) return { roleId: null, groupId: value.slice(6) }
  return null
}

/** A session's follow, worked out against the teams there are. */
export interface FollowInfo {
  departmentId: string
  team: string
  /** "Worship Leader 1", or "Worship Leaders" for a group. */
  what: string
  /** Whether it is everybody in a group. */
  everybody: boolean
  /** The roles whose people lead it. */
  roleIds: string[]
}

export interface TeamShape {
  departments: (Pick<Department, 'id' | 'name'> & { is_worship?: boolean })[]
  roles: DepartmentRole[]
  groups: DepartmentRoleGroup[]
}

/** Null for by hand, and for a role or group that has since gone (the database unlinks those). */
export function describeFollow(follow: Follow | null, shape: TeamShape): FollowInfo | null {
  if (!follow) return null
  const teamOf = (departmentId: string) => shape.departments.find((d) => d.id === departmentId)?.name ?? 'the team'
  if (follow.roleId) {
    const role = shape.roles.find((r) => r.id === follow.roleId)
    return role ? { departmentId: role.department_id, team: teamOf(role.department_id), what: role.name, everybody: false, roleIds: [role.id] } : null
  }
  const group = shape.groups.find((g) => g.id === follow.groupId)
  if (!group) return null
  return {
    departmentId: group.department_id,
    team: teamOf(group.department_id),
    what: group.name,
    everybody: true,
    roleIds: shape.roles.filter((r) => r.group_id === group.id).map((r) => r.id),
  }
}

/** "Worship › Worship Leader 1", "Worship › everybody in Worship Leaders": a choice, and what a template row says. */
export const followWords = (info: FollowInfo) => `${info.team} › ${info.everybody ? `everybody in ${info.what}` : info.what}`

/** Under a following session with nobody on it yet. */
export const nobodyYetWords = (info: FollowInfo) =>
  info.everybody ? `Nobody is on the ${info.team} rota in ${info.what} yet` : `Nobody is on the ${info.team} rota as ${info.what} yet`

/**
 * Whose word a following session's leaders are, for the chip beside them
 * (0380): the rota's, a planner's who added them in the running order, or
 * some of each. With nobody of the rota's on it, it only follows.
 */
export function followChip(team: string | undefined, fromRota: number, addedHere: number): string {
  const rota = team ? `the ${team} rota` : 'the rota'
  if (fromRota === 0) return `Follows ${rota}`
  return addedHere > 0 ? `From ${rota}, and added here` : `From ${rota}`
}

/**
 * What a session follows by its name alone (0378, 0379): "Worship", and
 * "Worship" with any number after it, follow everybody in the worship
 * team's leaders group. The number in a session's name is which worship
 * of the service it is; it has nothing to do with the number on a role.
 * The Owner, asked how a session named by hand should link: "I just want
 * it to be dynamically work".
 *
 * The database decides (session_follow_by_name) and does it as the name is
 * saved; this is the same rule for the words the page shows before
 * anything is saved, in the template editor and in the sheet that chooses
 * a rota. Change both or neither.
 */
export function followByName(name: string, shape: TeamShape): Follow | null {
  const key = name.trim().replace(/\s+/g, ' ').toLowerCase()
  if (!/^worship( ?[0-9]{1,3})?$/.test(key)) return null
  const worship = shape.departments.find((d) => d.is_worship) ?? shape.departments.find((d) => d.name.trim().toLowerCase() === 'worship')
  if (!worship) return null
  const group = shape.groups
    .filter((g) => g.department_id === worship.id)
    .sort((a, b) => a.sort_order - b.sort_order || a.name.localeCompare(b.name))
    .find((g) => /^(worship )?lead(er)?s?$/.test(g.name.trim().toLowerCase()))
  return group ? { roleId: null, groupId: group.id } : null
}

// -- one leader, some of the sessions (0379) --------------------------------------------

/** As much of a session as says what it follows and where it comes in its service. */
export interface FollowingSession {
  id: string
  service_id: string
  session_name: string
  order_index: number
  follows_role_id?: string | null
  follows_group_id?: string | null
}

/**
 * The sessions of one service that take their leaders from this role: the
 * ones that follow it, or follow the group it is in. In running order.
 */
export function sessionsLedBy<S extends FollowingSession>(sessions: S[], serviceId: string, role: { id: string; group_id?: string | null } | undefined): S[] {
  if (!role) return []
  return sessions
    .filter((s) => s.service_id === serviceId && (s.follows_role_id === role.id || (!!role.group_id && s.follows_group_id === role.group_id)))
    .sort((a, b) => a.order_index - b.order_index)
}

/**
 * Which of those one person leads: every one, less the sessions their
 * rota row says they do not (`not_sessions`). An id of a session that has
 * gone, or no longer follows the role, is not among them and counts for
 * nothing. The database reads it the same way (session_follow_leads).
 */
export function ledOf<S extends { id: string }>(not: string[] | null | undefined, following: S[]): S[] {
  if (!not || not.length === 0) return following
  return following.filter((s) => !not.includes(s.id))
}

/**
 * What to keep when a person is switched on or off one session: the
 * sessions they do not lead after it, or null when they lead every one.
 * Ids of sessions that are no longer among those the role leads are
 * dropped as it is written.
 */
export function switchedFor<S extends { id: string }>(not: string[] | null | undefined, following: S[], sessionId: string): string[] | null {
  const off = new Set(following.filter((s) => not?.includes(s.id)).map((s) => s.id))
  if (off.has(sessionId)) off.delete(sessionId)
  else off.add(sessionId)
  const kept = following.filter((s) => off.has(s.id)).map((s) => s.id)
  return kept.length > 0 ? kept : null
}

export interface FollowChoice {
  value: string
  label: string
}

/**
 * What a session can follow, a team at a time: each group that has roles
 * ("everybody in Worship Leaders") and then each role, in the team's own
 * order. A role called Coordinator is the team's running of itself, not a
 * part in the service, so it is not offered.
 */
export function followChoices(shape: TeamShape): { team: string; choices: FollowChoice[] }[] {
  const isCoordinator = (name: string) => ['coordinator', 'team coordinator'].includes(name.trim().toLowerCase())
  return [...shape.departments]
    .sort((a, b) => a.name.localeCompare(b.name))
    .map((d) => {
      const roles = shape.roles.filter((r) => r.department_id === d.id && !isCoordinator(r.name)).sort((a, b) => a.sort_order - b.sort_order || a.name.localeCompare(b.name))
      const groups = shape.groups
        .filter((g) => g.department_id === d.id && roles.some((r) => r.group_id === g.id))
        .sort((a, b) => a.sort_order - b.sort_order || a.name.localeCompare(b.name))
      return {
        team: d.name,
        choices: [
          ...groups.map((g) => ({ value: `group:${g.id}`, label: `Everybody in ${g.name}` })),
          ...roles.map((r) => ({ value: `role:${r.id}`, label: r.name })),
        ],
      }
    })
    .filter((t) => t.choices.length > 0)
}

// -- the rest of the team, off the rota ------------------------------------------------

export interface TeamPerson {
  key: string
  name: string
  role: string
}
export interface TeamLine {
  /** The team's own group name, or null for roles in no group. */
  group: string | null
  people: TeamPerson[]
}

/** Somebody the rota has on a team a session of the service follows (0377): their name and their role, and no more. */
export const rotaPersonSchema = z.object({
  id: z.string(),
  department_id: z.string(),
  /** As the rota keys a person: an account's id, or `guest:<id>` (lib/guestRota). */
  person: z.string(),
  name: z.string(),
  role: z.string(),
  role_id: z.string().nullable(),
  /** Learning the role beside whoever has it: never one of a session's leaders (0379). */
  shadow: z.boolean().default(false),
})
export type RotaPerson = z.infer<typeof rotaPersonSchema>

/**
 * The people on the teams a service's sessions follow, for anybody who may
 * open the Service Planner. Nothing for a service whose sessions follow
 * nothing, and nobody of a team no session follows.
 */
export async function fetchServiceTeams(serviceId: string): Promise<RotaPerson[]> {
  const { data, error } = await supabase.rpc('service_follow_teams', { p_service: serviceId })
  if (error) throw error
  return z.array(rotaPersonSchema).parse(data ?? [])
}

/**
 * Everybody else the rota has on the team for this service, grouped as the
 * team groups its roles and in its order. Whoever leads the session is
 * left out: they are already on the card, above. So is a leader who is
 * not leading this one, because the rota or a planner says so (0379,
 * 0380): Worship 2's leader is no part of Worship 1. A shadow in a
 * leading role stays, as one of the team.
 *
 * `leading` holds the keys of the session's leaders as the rota keys
 * people: an account's id, or `guest:<id>` (lib/guestRota).
 */
export function teamOnRota(info: FollowInfo, people: RotaPerson[], shape: TeamShape, leading: Set<string>): TeamLine[] {
  const roleOf = new Map(shape.roles.map((r) => [r.id, r]))
  const rows = people
    .filter((a) => a.department_id === info.departmentId && !leading.has(a.person))
    .filter((a) => a.shadow || !a.role_id || !info.roleIds.includes(a.role_id))
    .map((a) => {
      const role = a.role_id ? roleOf.get(a.role_id) : undefined
      return {
        key: a.id,
        name: a.name.trim() || 'Somebody',
        role: a.role,
        groupId: role?.group_id ?? null,
        order: role?.sort_order ?? Number.MAX_SAFE_INTEGER,
      }
    })
    .sort((a, b) => a.order - b.order || a.role.localeCompare(b.role, undefined, { numeric: true }) || a.name.localeCompare(b.name))
  const lines: TeamLine[] = shape.groups
    .filter((g) => g.department_id === info.departmentId)
    .sort((a, b) => a.sort_order - b.sort_order || a.name.localeCompare(b.name))
    .map((g) => ({ group: g.name, people: rows.filter((r) => r.groupId === g.id) }))
  const known = new Set(shape.groups.map((g) => g.id))
  lines.push({ group: null, people: rows.filter((r) => !r.groupId || !known.has(r.groupId)) })
  return lines.filter((l) => l.people.length > 0).map((l) => ({ group: l.group, people: l.people.map(({ key, name, role }) => ({ key, name, role })) }))
}

// -- what a template says --------------------------------------------------------------

export const TEMPLATE_FOLLOWS_KEY = ['service-templates', 'follows'] as const

const templateFollowSchema = z.object({ template_id: z.string(), session_key: z.string(), role_id: z.string().nullable(), group_id: z.string().nullable() })

/** A session's name as a template keys it: lower case, trimmed. */
export const sessionKey = (name: string) => name.trim().toLowerCase()

/** What each of a template's sessions follows, by the session's name as keyed. */
export async function fetchTemplateFollows(templateId: string): Promise<Map<string, Follow>> {
  const { data, error } = await supabase.from('service_template_follows').select('template_id, session_key, role_id, group_id').eq('template_id', templateId)
  if (error) throw error
  return new Map(z.array(templateFollowSchema).parse(data ?? []).map((f) => [f.session_key, { roleId: f.role_id, groupId: f.group_id }]))
}

/**
 * Say what a template's sessions follow. The database replaces what it
 * said, and, unless `upcoming` is false, brings into line the services to
 * come that were made from it and have not begun: `linked` and `unlinked`
 * are how many sessions that changed.
 */
export async function saveTemplateFollows(
  templateId: string,
  sessions: { session_name: string; follow: Follow | null }[],
  upcoming = true,
): Promise<{ linked: number; unlinked: number }> {
  const follows = sessions
    .filter((s) => s.session_name.trim() && s.follow && (s.follow.roleId || s.follow.groupId))
    .map((s) => ({ session_name: s.session_name.trim(), ...(s.follow!.roleId ? { role_id: s.follow!.roleId } : { group_id: s.follow!.groupId }) }))
  const { data, error } = await supabase.rpc('set_service_template_follows', { p_template: templateId, p_follows: follows, p_upcoming: upcoming })
  if (error) throw error
  return z.object({ linked: z.number().default(0), unlinked: z.number().default(0) }).parse(data ?? {})
}

// -- the sessions my team is in --------------------------------------------------------

export const teamSessionSchema = z.object({
  rota_id: z.string(),
  role: z.string(),
  team: z.string(),
  session_id: z.string(),
  session_name: z.string(),
  starts_at: z.string(),
  minutes: z.number().default(0),
  note: z.string().nullable().default(null),
  service: z.object({ id: z.string(), date: z.string(), service_type: z.string() }),
  leaders: z.array(z.string()).default([]),
})
export type TeamSession = z.infer<typeof teamSessionSchema>

/** Under the `my-sessions` prefix, so whatever refreshes Your sessions refreshes these. */
export const MY_TEAM_SESSIONS_KEY = ['my-sessions', 'team'] as const

/**
 * The sessions, in services to come, that follow the rota of a team the
 * asker is on the rota of, and which they are not leading themselves: a
 * drummer's "Worship 1, 10:15". The database answers for whoever asks.
 */
export async function fetchMyTeamSessions(): Promise<TeamSession[]> {
  const { data, error } = await supabase.rpc('my_team_sessions')
  if (error) throw error
  return z.array(teamSessionSchema).parse(data ?? [])
}
