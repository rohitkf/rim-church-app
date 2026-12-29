import { z } from 'zod'
import { supabase } from './supabaseClient'
import type { Department } from './types'

/*
 * Teams under a group (0456): "a group named MEDIA with Livestream team and
 * social media team under it" (the Owner, 29 December 2026). A group is a
 * name and nothing else. Who is on a team, who leads it and what it may do
 * stay each team's own.
 */

const teamGroupSchema = z.object({ id: z.string(), name: z.string() })
export type TeamGroup = z.infer<typeof teamGroupSchema>

export const TEAM_GROUPS_KEY = ['team-groups']
export const GROUP_NAME_MAX = 60

export async function fetchTeamGroups(): Promise<TeamGroup[]> {
  const { data, error } = await supabase.from('team_groups').select('id, name').order('name')
  if (error) throw error
  return z.array(teamGroupSchema).parse(data)
}

/** Makes a group (no id) or changes one: its name, and exactly the teams under it. */
export async function saveTeamGroup(id: string | null, name: string, teamIds: string[]): Promise<void> {
  const { error } = await supabase.rpc('team_group_save', { p_id: id, p_name: name, p_teams: teamIds })
  if (error) throw error
}

export async function deleteTeamGroup(id: string): Promise<void> {
  const { error } = await supabase.rpc('team_group_delete', { p_id: id })
  if (error) throw error
}

type Grouped = Pick<Department, 'group_id'>

/** The group a team is under, or none: a group just deleted, or not read yet, is none. */
export const groupOf = (team: Grouped, groups: TeamGroup[]): TeamGroup | null => groups.find((g) => g.id === team.group_id) ?? null

/**
 * Teams as the page sets them out: each group by name with its teams, then
 * the teams under none. A group none of these teams is under is left out,
 * and each part keeps the order it was given.
 */
export function teamsByGroup<T extends Grouped>(teams: T[], groups: TeamGroup[]): { group: TeamGroup | null; teams: T[] }[] {
  const parts: { group: TeamGroup | null; teams: T[] }[] = [...groups]
    .sort((a, b) => a.name.localeCompare(b.name))
    .map((group) => ({ group, teams: teams.filter((t) => t.group_id === group.id) }))
  parts.push({ group: null, teams: teams.filter((t) => !groupOf(t, groups)) })
  return parts.filter((p) => p.teams.length > 0)
}
