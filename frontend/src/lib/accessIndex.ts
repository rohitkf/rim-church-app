import { NAV_ITEMS } from './navItems'
import { ROLES, type Capability, type PermissionArea, type RoleKey } from './permissionMatrix'
import { PAGE_CAPABILITIES } from './pageCells'
import { matchScore } from './searchMatch'
import type { CapabilityKey, PermissionGrant, TeamOverrides } from './permissions'

/**
 * Access & Privileges, page by page (December 2026).
 *
 * The Owner: "everything is mixed together here and there and it's hard to
 * find the proper permission for a page or role or something and change
 * and update it." Who opens a page was in Settings › Page by Page, what
 * each role may do on it in a grid of 164 rows, a team's own rules in two
 * places and a person's in a third. Nothing about where a rule is kept
 * changes; this gathers, for each page, everything that decides it, and
 * gives one box that finds any of it.
 */

export interface PageAccessEntry {
  path: string
  label: string
  /** The menu heading it sits under, or null for the top of the menu. */
  group: string | null
  /** The row that decides who opens it, when the church chooses that. */
  opener: Capability | null
  /** Everything else people may or may not do on it. */
  actions: Capability[]
}

const OPENING = 'Opening pages'

/** The pages a row is about: its own, else its area's. */
export function pagesOf(c: Capability, area: PermissionArea): string[] {
  return c.at ?? area.pages
}

/** Every page in the menu with the rows that decide it, in menu order. */
export function pageEntries(areas: readonly PermissionArea[], nav = NAV_ITEMS): PageAccessEntry[] {
  const opening = areas.find((a) => a.area === OPENING)
  return nav.map((item) => {
    const openerKey = PAGE_CAPABILITIES.find((p) => p.path === item.to)?.capability
    const opener = opening?.capabilities.find((c) => c.key === openerKey) ?? null
    const seen = new Set<string>()
    const actions: Capability[] = []
    for (const area of areas) {
      if (area.area === OPENING) continue
      for (const c of area.capabilities) {
        if (!pagesOf(c, area).includes(item.to)) continue
        const id = c.key ?? `${area.area}:${c.action}`
        if (seen.has(id)) continue
        seen.add(id)
        actions.push(c)
      }
    }
    return { path: item.to, label: item.label, group: (item as { group?: string }).group ?? null, opener, actions }
  })
}

/** Who opens a page, in words: the roles whose cell is yes. */
export function openedBy(entry: PageAccessEntry): RoleKey[] {
  if (!entry.opener) return []
  return ROLES.map((r) => r.key).filter((k) => k !== 'owner' && entry.opener!.can[k] !== 'no')
}

/** How many teams and people have rules of their own for anything on this page. */
export function exceptionsOn(entry: PageAccessEntry, teams: TeamOverrides, grants: readonly PermissionGrant[]): { teams: number; people: number } {
  const keys = new Set<CapabilityKey>(
    [entry.opener?.key, ...entry.actions.map((a) => a.key)].filter((k): k is CapabilityKey => !!k),
  )
  const teamIds = new Set<string>()
  for (const [team, cells] of Object.entries(teams)) {
    if (Object.keys(cells).some((k) => keys.has(k as CapabilityKey))) teamIds.add(team)
  }
  const people = new Set<string>()
  for (const g of grants) {
    if (!keys.has(g.capability as CapabilityKey)) continue
    if (g.userId) people.add(g.userId)
    else if (g.departmentId) teamIds.add(g.departmentId)
  }
  return { teams: teamIds.size, people: people.size }
}

// -- one box that finds it all -----------------------------------------------------------

export type AccessTarget =
  | { kind: 'page'; path: string }
  | { kind: 'action'; path: string; capability: string }
  | { kind: 'role'; role: RoleKey }
  | { kind: 'team'; id: string }
  | { kind: 'person'; id: string }

export interface AccessHit {
  target: AccessTarget
  label: string
  /** Where it is, or what it is, in a few words. */
  detail: string
  score: number
}

const KIND_ORDER: Record<AccessTarget['kind'], number> = { page: 0, action: 1, role: 2, team: 3, person: 4 }

/**
 * Pages, the things done on them, roles, teams and people that match what
 * was typed, best first. An action is found by its words or by the page
 * it is on, and opens on that page.
 */
export function accessSearch(
  query: string,
  sources: {
    entries: readonly PageAccessEntry[]
    teams?: readonly { id: string; name: string }[]
    people?: readonly { id: string; first_name: string; last_name: string }[]
  },
  limit = 12,
): AccessHit[] {
  if (!query.trim()) return []
  const hits: AccessHit[] = []
  const add = (target: AccessTarget, label: string, detail: string, fields: { text: string; weight?: number }[]) => {
    const score = matchScore(query, fields)
    if (score !== null) hits.push({ target, label, detail, score })
  }
  const actionsSeen = new Set<string>()
  for (const e of sources.entries) {
    add({ kind: 'page', path: e.path }, e.label, e.group ? `Page · ${e.group}` : 'Page', [
      { text: e.label, weight: 1 },
      { text: e.path, weight: 0.5 },
    ])
    for (const a of [e.opener, ...e.actions]) {
      if (!a) continue
      const id = `${a.key ?? a.action}`
      if (actionsSeen.has(id)) continue
      actionsSeen.add(id)
      add({ kind: 'action', path: e.path, capability: a.key ?? a.action }, a.action, `On ${e.label}`, [
        { text: a.action, weight: 0.9 },
        { text: a.short ?? '', weight: 0.6 },
        { text: e.label, weight: 0.5 },
      ])
    }
  }
  for (const r of ROLES) add({ kind: 'role', role: r.key }, r.label, 'Role', [{ text: r.label, weight: 1 }])
  for (const t of sources.teams ?? []) add({ kind: 'team', id: t.id }, t.name, 'Team', [{ text: t.name, weight: 1 }])
  for (const p of sources.people ?? []) {
    const name = `${p.first_name} ${p.last_name}`.trim()
    add({ kind: 'person', id: p.id }, name, 'Person', [{ text: name, weight: 1 }])
  }
  return hits
    .sort((a, b) => b.score - a.score || KIND_ORDER[a.target.kind] - KIND_ORDER[b.target.kind] || a.label.localeCompare(b.label))
    .slice(0, limit)
}
