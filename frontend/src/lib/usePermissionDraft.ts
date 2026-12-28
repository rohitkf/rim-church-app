import { useMemo, useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { supabase } from './supabaseClient'
import { useErrorText } from './useErrorText'
import { usePermissions } from './usePermissions'
import {
  changesBetween,
  defaultsOver,
  teamChangesBetween,
  mayGive,
  type CapabilityKey,
  type GrantRole,
  type GridRole,
  type Overrides,
  type PermissionChange,
  type Reach,
  type TeamOverrides,
} from './permissions'

/**
 * A draft of the church's permission grid — the church's cells and the
 * teams' own (0162) — and the one call that saves it.
 *
 * Every room that edits the grid holds the same two drafts and sends the
 * same `set_permissions()` call, so this is that, once. Each draft holds
 * only what was touched, laid over what is stored: a save from another
 * Admin then redraws the page rather than hiding under a stale copy.
 */
/** The team cells touched: a reach of the team's own, or null to follow the church again. */
type TeamDraft = Record<string, Partial<Record<CapabilityKey, Partial<Record<GrantRole, Reach | null>>>>>

/** What is stored, with the touched cells laid over it, one at a time. */
function withTeamCells(stored: TeamOverrides, draft: TeamDraft): TeamOverrides {
  const teams: TeamOverrides = { ...stored }
  for (const [dept, caps] of Object.entries(draft)) {
    const rules = { ...teams[dept] }
    for (const [cap, cells] of Object.entries(caps) as [CapabilityKey, Partial<Record<GrantRole, Reach | null>>][]) {
      const row = { ...rules[cap] }
      for (const [who, reach] of Object.entries(cells) as [GrantRole, Reach | null][]) {
        if (reach) row[who] = reach
        else delete row[who]
      }
      rules[cap] = row
    }
    teams[dept] = rules
  }
  return teams
}

/** Every cell this team has set, to follow the church again. */
const cleared = (rules: TeamOverrides[string] = {}): TeamDraft[string] =>
  Object.fromEntries(Object.entries(rules).map(([cap, cells]) => [cap, Object.fromEntries(Object.keys(cells ?? {}).map((who) => [who, null]))]))

export type PermissionDraft = ReturnType<typeof usePermissionDraft>
export function usePermissionDraft() {
  // A caller without the teams' rules (a test double, an older reader) reads as no team having any.
  const { can, overrides: stored, teams: storedTeams = {}, grants = [], holder } = usePermissions()
  const editable = can('app.permissions')
  const owner = !!holder?.owner
  const queryClient = useQueryClient()
  const errorText = useErrorText()

  const [draft, setDraft] = useState<Overrides | null>(null)
  const [teamDraft, setTeamDraft] = useState<TeamDraft | null>(null)
  const [error, setError] = useState<string | null>(null)
  const working = useMemo(
    () =>
      draft
        ? { ...stored, ...Object.fromEntries(Object.entries(draft).map(([cap, cells]) => [cap, { ...stored[cap as CapabilityKey], ...cells }])) }
        : stored,
    [draft, stored],
  )
  const workingTeams = useMemo(() => (teamDraft ? withTeamCells(storedTeams, teamDraft) : storedTeams), [teamDraft, storedTeams])
  const pending = useMemo(
    () => [...changesBetween(stored, working), ...teamChangesBetween(storedTeams, workingTeams)],
    [stored, working, storedTeams, workingTeams],
  )

  const save = useMutation({
    mutationFn: async (changes: PermissionChange[]) => {
      if (changes.length === 0) return
      const { error } = await supabase.rpc('set_permissions', { p_changes: changes })
      if (error) throw error
    },
    onSuccess: async () => {
      setError(null)
      await queryClient.invalidateQueries()
      setDraft(null)
      setTeamDraft(null)
    },
    onError: (err: unknown) => setError(errorText(err, 'Could not save the permissions.')),
  })

  const chooseChurch = (capability: CapabilityKey, who: GridRole, reach: Reach) =>
    setDraft((d) => ({ ...d, [capability]: { ...d?.[capability], [who]: reach } }))

  /** One team's cell: a reach of its own, or null to follow the church again. */
  const chooseTeam = (dept: string, capability: CapabilityKey, who: GrantRole, reach: Reach | null) =>
    setTeamDraft((d) => ({
      ...d,
      [dept]: { ...d?.[dept], [capability]: { ...d?.[dept]?.[capability], [who]: reach } },
    }))

  /** One team's own rules made another's, all of them, in the draft until saved. */
  const copyTeam = (from: string, to: string) =>
    setTeamDraft((d) => {
      const next: TeamDraft[string] = {}
      for (const rules of [cleared(storedTeams[to]), withTeamCells(storedTeams, d ?? {})[from] ?? {}])
        for (const [cap, cells] of Object.entries(rules) as [CapabilityKey, TeamDraft[string][CapabilityKey]][]) next[cap] = { ...next[cap], ...cells }
      return { ...d, [to]: next }
    })

  /** A preset (lib/presets) in the draft, until saved: only the cells it would move, or a cell it leaves alone would be held at what it is now. */
  const draftChurch = (next: Overrides) =>
    setDraft(
      Object.fromEntries(
        Object.entries(next).map(([cap, cells]) => [
          cap,
          Object.fromEntries(Object.entries(cells).filter(([who, reach]) => mayGive(cap as CapabilityKey, owner) && stored[cap as CapabilityKey]?.[who as GridRole] !== reach)),
        ]),
      ),
    )

  /** Every cell back to the app's default, every team back to the church's — in the draft, until saved. */
  const restoreDefaults = () => {
    setDraft(Object.fromEntries(Object.entries(defaultsOver(stored)).filter(([cap]) => mayGive(cap as CapabilityKey, owner))))
    setTeamDraft(Object.fromEntries(Object.entries(storedTeams).map(([id, rules]) => [id, cleared(rules)])))
  }

  return {
    editable,
    /** Whether this cell is theirs to set: the church card's are the Owner's alone (0447). */
    maySet: (cap: CapabilityKey) => editable && mayGive(cap, owner),
    stored,
    storedTeams,
    /** The church's grants (0208), as stored; a room edits its own through set_permission_grants(). */
    grants,
    working,
    workingTeams,
    pending,
    chooseChurch,
    chooseTeam,
    restoreDefaults,
    draftChurch,
    copyTeam,
    /** Sends what is pending. Resolves once the grid has been re-read. */
    commit: () => save.mutateAsync(pending),
    saving: save.isPending,
    error,
  }
}
