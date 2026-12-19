import { z } from 'zod'
import { supabase } from './supabaseClient'
import type { SheetTeam } from './serviceSheet'

/*
 * The rotas a service shows under its running order (0406).
 *
 * The Owner, 19 December 2026: "choose which team's rota to also appear at
 * the very bottom of the service planner for that service ... if i choose
 * worship team and media team, i can see entire rota (even in preview and
 * export ...)". Whoever plans the service chooses the teams; whoever may
 * open the Service Planner reads them, as the band was read (0377). The
 * export asks whether to put them on the sheet.
 */

/** Under its own key, so choosing teams, or a change on the rota, reads it again. */
export const SERVICE_ROTAS_KEY = ['service-rotas'] as const

const personSchema = z.object({ name: z.string(), role: z.string().catch(''), shadow: z.boolean().catch(false) })
export type RotaPerson = z.infer<typeof personSchema>

const teamSchema = z.object({
  id: z.string(),
  name: z.string(),
  color: z.string().nullable().catch(null),
  /** As the team groups its roles, in its own order; `group` is null for roles in none, which come last. */
  lines: z.array(z.object({ group: z.string().nullable(), people: z.array(personSchema) })).catch([]),
})
export type ServiceRotaTeam = z.infer<typeof teamSchema>

const answerSchema = z.object({ chosen: z.array(z.string()).catch([]), teams: z.array(teamSchema).catch([]) })
export type ServiceRotas = z.infer<typeof answerSchema>

const NONE: ServiceRotas = { chosen: [], teams: [] }

/** For one service: which teams it shows, in order, and each one's rota for it. */
export async function fetchServiceRotas(serviceId: string): Promise<ServiceRotas> {
  const { data, error } = await supabase.rpc('service_rotas', { p_service: serviceId })
  if (error) throw error
  return data ? answerSchema.parse(data) : NONE
}

/** Which teams a service shows, in order; `later` gives the rest of its repeat the same. Answers how many services it changed. */
export async function setServiceRotaTeams(serviceId: string, teamIds: string[], later: boolean): Promise<number> {
  const { data, error } = await supabase.rpc('set_service_rota_teams', { p_service: serviceId, p_teams: teamIds, p_later: later })
  if (error) throw error
  return z.object({ services: z.number() }).catch({ services: 1 }).parse(data).services
}

/** A role as it is said beside a name: "Keys", "Keys, shadowing". */
export function roleWords(person: RotaPerson): string {
  const role = person.role.trim()
  if (!person.shadow) return role
  return role ? `${role}, shadowing` : 'Shadowing'
}

/** The rotas as the exported sheet draws a team: a team with nobody on keeps no lines. */
export function sheetRotas(teams: readonly ServiceRotaTeam[]): SheetTeam[] {
  return teams.map((team) => ({
    team: team.name,
    lines: team.lines.map((line) => ({ group: line.group, people: line.people.map((p) => ({ name: p.name, role: roleWords(p) })) })),
  }))
}
