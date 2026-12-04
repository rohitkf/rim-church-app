import { useAuth } from '../auth/AuthContext'
import { useEffect, useMemo, useState, type ComponentType, type ReactNode } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { useNavNames } from '../lib/navNames'
import { useQuery } from '@tanstack/react-query'
import { useAppSettings } from '../lib/appSettings'
import { ACCESS_LEVELS, PAGE_RULES, levelOf, type AccessLevel } from '../lib/pageAccess'
import { cellsForLevel, isPageCapability, levelsFrom, pageCapability } from '../lib/pageCells'
import { ROLES, isLiveArea, withGrants, withPageAccess, type Capability, type RoleKey } from '../lib/permissionMatrix'
import { capabilitiesIn } from '../lib/changePreview'
import { applyGrantChanges, touchedBy } from '../lib/grantPreview'
import { REACH_LABEL, isFixed, reachOf, ruleFor, teamChoice, type CapabilityKey, type GridRole } from '../lib/permissions'
import { PAGE_ROOMS, SETTINGS_PAGES, capabilitiesFor, pageForSlug, pageSlug, teamRows, type SettingsPage } from '../lib/pageSettings'
import { APP, SETTINGS_CATALOG, columnsOf, settingsForPage } from '../lib/settingsCatalog'
import { usePermissionDraft } from '../lib/usePermissionDraft'
import { useSettingsDraft } from '../lib/useSettingsDraft'
import { fetchDepartments } from '../lib/queries'
import type { AppSettings } from '../lib/appSettings'
import { controlGrantChanges, controlsFromGrants, type PlannerControls } from '../lib/plannerControls'
import { PERMISSIONS_KEY, usePermissions } from '../lib/usePermissions'
import { maySee, sectionFor } from '../lib/settingsSections'
import { useErrorText } from '../lib/useErrorText'
import { supabase } from '../lib/supabaseClient'
import { useQueryClient } from '@tanstack/react-query'
import { Chevron } from './Collapsible'
import { ChevronRightIcon } from './icons'
import { PageTeamAccess } from './PageTeamAccess'
import { PlannerControlsCard } from './PlannerControlsCard'
import { FixedCell, ReachPicker, roleLabel } from './PermissionsCard'
import { KeptOnPurpose } from './KeptOnPurpose'
import { ChangeEffects } from './ChangeEffects'
import { CopyTeamRules } from './CopyTeamRules'
import { QueryState } from './QueryState'
import { SaveBar, SettingList } from './SettingRows'
import { SettingEntries } from './SettingEntry'
import { Eyebrow, IconBadge, Pill, SegmentedControl, TableScroll, Tile, type BadgeTone } from './Surface'
import { HEAD_IN_BOX, ON_CARD } from '../lib/stickyHead'
import { sameValue } from '../lib/sameValue'

/**
 * Settings › Page by Page.
 *
 * One section per page of the app, in the menu's order, with everything
 * the church can set about it in one place: the settings that move it
 * (its clocks, its windows, what it keeps), who may open it, what each
 * team's profiles may do on it — a team at a time, then a profile — and
 * the church-wide rule every team follows unless it sets its own.
 *
 * The settings are the catalog's rows (lib/settingsCatalog), and this is
 * their one room: Timings, Dashboard & Lists and Data & Retention were
 * rooms drawing the same rows, a second way to each choice, and folded in
 * here. The rules are the grid's
 * (lib/permissionMatrix), read by the database on every request. One
 * draft, one Save: nothing changes for anybody until it is pressed.
 */

/**
 * Every column the catalog writes. Who may open each page is the grid's
 * since 0215 — two cells a page — and so are the planner's buttons (0211).
 */
const ALL_KEYS = [...columnsOf(SETTINGS_CATALOG)] as (keyof AppSettings)[]

const TONES: Record<string, BadgeTone> = {
  Home: 'blue',
  'Teams & Rota': 'blue',
  Services: 'blue',
  Communications: 'indigo',
  'Pastoral Care': 'green',
  'Giving & Finance': 'green',
  Attendance: 'neutral',
  'People & Guests': 'neutral',
  Everywhere: 'indigo',
}

const short = (level: AccessLevel) => ACCESS_LEVELS.find((l) => l.value === level)?.short ?? level
const same = sameValue

export function PagesCard() {
  const settings = useAppSettings()
  const room = useSettingsDraft(ALL_KEYS)
  const perms = usePermissionDraft()
  const { editable, working, stored, storedTeams, pending } = perms
  /*
   * Two rights meet in this room (0277). The rules — who opens a page, who
   * may do what on it, team by team — are the grid's (`editable`). Each
   * page's own settings are the room's own row, which also gives out the
   * planner's buttons. Somebody with one and not the other is shown, and
   * may save, their half.
   */
  const maySettings = usePermissions().can('settings.pages')
  const departments = useQuery({ queryKey: ['departments'], queryFn: fetchDepartments })
  const { hash } = useLocation()

  const [open, setOpen] = useState<Set<string>>(() => new Set())
  const [openRow, setOpenRow] = useState<string | null>(null)
  const [openTeams, setOpenTeams] = useState<Set<string>>(() => new Set())
  const [saved, setSaved] = useState(false)

  // `#rota` opens the Team Rota section and scrolls to it, so a page can
  // be linked to rather than described.
  useEffect(() => {
    const page = pageForSlug(hash.replace(/^#/, ''))
    if (!page) return
    setOpen((s) => new Set(s).add(page.to))
    window.requestAnimationFrame(() => document.getElementById(`page-${pageSlug(page.to)}`)?.scrollIntoView?.({ block: 'start' }))
  }, [hash])

  const draft = room.draft
  const storedRow = room.query.data ?? {}
  // Each page's level, as the draft of the grid has it (0215).
  const access = useMemo(() => levelsFrom(working), [working])
  // Issues opens to whoever may raise one, so a change to that here
  // relights its row before it is saved, like any other choice.
  const scope = draft?.issues_raise_scope ?? settings.issues_raise_scope
  const overwatchPages = settings.overwatch_pages
  const areas = useMemo(
    () => withGrants(withPageAccess(access, scope, overwatchPages), working),
    [access, scope, overwatchPages, working],
  )
  // A page's own row is its level, chosen above its rules, so it is not drawn again among them.
  const rulesHere = useMemo(
    () => areas.map((a) => ({ ...a, capabilities: a.capabilities.filter((c) => !c.key || !isPageCapability(c.key)) })),
    [areas],
  )

  const toggleIn = (set: (f: (s: Set<string>) => Set<string>) => void, id: string) =>
    set((current) => {
      const next = new Set(current)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  const allOpen = open.size === SETTINGS_PAGES.length

  const changedSettings = useMemo(
    () => (draft ? SETTINGS_CATALOG.filter((e) => !same(e.get(draft), e.get(storedRow))) : []),
    [draft, storedRow],
  )
  const accessChanged = pending.some((c) => isPageCapability(c.capability))
  // The planner's buttons are the grid's since 0211: each a capability,
  // its holders grants. Edited here as holders and ticks, saved as grants.
  const storedControls = useMemo(() => controlsFromGrants(perms.grants), [perms.grants])
  const [controlsDraft, setControlsDraft] = useState<PlannerControls | null>(null)
  const controls = controlsDraft ?? storedControls
  const controlChanges = useMemo(() => controlGrantChanges(storedControls, controls), [storedControls, controls])
  const controlsChanged = controlChanges.length > 0
  // The grid as saved and as drafted — the planner's buttons, saved as
  // grants, among them — for what saving would do to whom.
  const before = useMemo(() => ({ church: stored, teams: storedTeams, grants: perms.grants }), [stored, storedTeams, perms.grants])
  const after = useMemo(
    () => ({ church: working, teams: perms.workingTeams, grants: applyGrantChanges(perms.grants, controlChanges) }),
    [working, perms.workingTeams, perms.grants, controlChanges],
  )
  const touched = useMemo(() => [...capabilitiesIn(pending), ...touchedBy(controlChanges)], [pending, controlChanges])
  const [controlsError, setControlsError] = useState<string | null>(null)
  const queryClient = useQueryClient()
  const errorText = useErrorText()
  const changed = pending.length > 0 || room.changed || controlsChanged
  // A page's level is cells in the grid (0215), said once as "who can open which pages".
  const changeCount =
    pending.filter((c) => !isPageCapability(c.capability)).length +
    changedSettings.length +
    (accessChanged ? 1 : 0) +
    (controlsChanged ? 1 : 0)
  const teamName = (id: string) => departments.data?.find((d) => d.id === id)?.name ?? 'that team'
  const actionOf = (key: CapabilityKey) => areas.flatMap((a) => a.capabilities).find((c) => c.key === key)?.action ?? key

  const saveAll = async () => {
    setSaved(false)
    if (controlsChanged) {
      const { error } = await supabase.rpc('set_permission_grants', { p_changes: controlChanges })
      if (error) {
        setControlsError(errorText(error, 'Could not save who has the planner’s buttons.'))
        return
      }
      setControlsError(null)
      await queryClient.invalidateQueries({ queryKey: PERMISSIONS_KEY })
      setControlsDraft(null)
    }
    try {
      await perms.commit()
    } catch {
      return
    }
    if (room.changed) room.save()
    setSaved(true)
  }

  /** The church's cell for one row and one profile. */
  const cellFor = (c: Capability, who: RoleKey, live: boolean) => {
    const value = c.can[who]
    const key = c.key
    if (!key || who === 'owner' || !live) return <FixedCell value={value} locked={live && !!key} />
    const role = who as GridRole
    if (!editable || isFixed(key, role)) return <FixedCell value={value} locked={isFixed(key, role)} />
    const reach = reachOf(working, key, role)
    return (
      <ReachPicker
        capability={key}
        role={role}
        value={reach}
        unsaved={reach !== reachOf(stored, key, role)}
        moved={reach !== ruleFor(key, role).byDefault}
        label={`${c.action} — ${roleLabel(who)}`}
        onChange={(next) => {
          setSaved(false)
          perms.chooseChurch(key, role, next)
        }}
      />
    )
  }

  const groups = [...new Set(SETTINGS_PAGES.map((p) => p.group))]

  return (
    <QueryState isLoading={room.query.isLoading} error={room.query.error}>
      {draft && (
        <div className="flex flex-col gap-4">
          <div className="flex items-start justify-between gap-3 px-1">
            <p className="text-body-sm text-on-surface-variant">
              Every page, with everything the church can set about it: its clocks and windows, what it keeps,
              what it shows, who can open it, and what each team’s Heads and members may do on it. A clock that
              keeps things deletes them when it runs out — it does not hide them; anything “For ever” is never
              cleared. What a page shows changes only what is drawn, never who may see it. Nothing changes for
              anybody until Save.
            </p>
            <button
              type="button"
              onClick={() => setOpen(allOpen ? new Set() : new Set(SETTINGS_PAGES.map((p) => p.to)))}
              className="tap shrink-0 rounded-full px-2 py-1 text-label-md text-accent-blue-soft hover:text-on-surface"
            >
              {allOpen ? 'Fold all' : 'Open all'}
            </button>
          </div>

          {groups.map((group) => (
            <section key={group} aria-label={group}>
              <h2 className="px-2">
                <Eyebrow>{group}</Eyebrow>
              </h2>
              <ul className="mt-2 flex flex-col gap-2">
                {SETTINGS_PAGES.filter((p) => p.group === group).map((page) => (
                  <PageSection
                    key={page.to}
                    page={page}
                    open={open.has(page.to)}
                    onToggle={() => toggleIn(setOpen, page.to)}
                    entries={settingsForPage(page.to)}
                    areas={capabilitiesFor(rulesHere, page.to)}
                    draft={draft}
                    stored={storedRow}
                    set={(patch) => {
                      setSaved(false)
                      for (const [key, value] of Object.entries(patch)) room.set(key as keyof AppSettings, value as never)
                    }}
                    openRow={openRow}
                    onToggleRow={(id) => setOpenRow((cur) => (cur === id ? null : id))}
                    level={levelOf(page.to, access, scope)}
                    chooseOpen={(key, level) => {
                      setSaved(false)
                      // A level is the page's two cells in the grid (0215).
                      const cap = pageCapability(key)
                      if (!cap) return
                      for (const { role, reach } of cellsForLevel(cap, level)) perms.chooseChurch(cap, role, reach)
                    }}
                    editable={editable}
                    maySettings={maySettings}
                    teams={departments.data ?? []}
                    openTeams={openTeams}
                    onToggleTeam={(dept) => toggleIn(setOpenTeams, `${page.to}:${dept}`)}
                    perms={perms}
                    cellFor={cellFor}
                    onSaved={() => setSaved(false)}
                    extra={
                      page.to === '/service-planner' ? (
                        <PlannerControlsCard
                          value={controls}
                          onChange={(next) => {
                            setSaved(false)
                            setControlsDraft(next)
                          }}
                          editable={editable || maySettings}
                          teams={departments.data ?? []}
                        />
                      ) : page.to === APP ? (
                        <KeptOnPurpose />
                      ) : null
                    }
                  />
                ))}
              </ul>
            </section>
          ))}

          {editable && (
            <CopyTeamRules
              teams={departments.data ?? []}
              rules={perms.workingTeams}
              onCopy={(from, to) => {
                setSaved(false)
                perms.copyTeam(from, to)
              }}
            />
          )}

          {(editable || maySettings) && changed && (
            <Tile tone="warning" as="section">
              <h2 className="text-body-md font-medium text-on-surface">
                {changeCount === 1 ? 'One change' : `${changeCount} changes`} to save
              </h2>
              <ul aria-label="Changes to save" className="mt-2 flex flex-col gap-1">
                {changedSettings.map((e) => (
                  <li key={e.id} className="text-body-sm text-on-surface-variant">
                    <span className="font-medium text-on-surface">{e.label}</span>
                  </li>
                ))}
                {accessChanged && <li className="text-body-sm text-on-surface-variant">Who can open which pages</li>}
                {controlsChanged && (
                  <li className="text-body-sm text-on-surface-variant">Who has the Service Planner’s buttons</li>
                )}
                {pending.filter((change) => !isPageCapability(change.capability)).map((change) => (
                  <li key={`${change.department ?? 'church'}:${change.capability}:${change.role}`} className="text-body-sm text-on-surface-variant">
                    {change.department && <span className="font-medium text-on-surface">{teamName(change.department)} · </span>}
                    <span className="font-medium text-on-surface">{roleLabel(change.role)}</span> · {actionOf(change.capability)}:{' '}
                    {change.department
                      ? `${teamChoice(storedTeams, change.department, change.capability, change.role) ? REACH_LABEL[teamChoice(storedTeams, change.department, change.capability, change.role)!] : 'As the church'} → `
                      : `${REACH_LABEL[reachOf(stored, change.capability, change.role)]} → `}
                    <span className="font-medium text-on-surface">{change.reach ? REACH_LABEL[change.reach] : 'As the church'}</span>
                  </li>
                ))}
              </ul>
              <ChangeEffects touched={touched} before={before} after={after} />
            </Tile>
          )}

          {(editable || maySettings) && (
            <SaveBar
              changed={changed}
              saving={perms.saving || room.saving}
              saved={(saved || room.saved) && !changed}
              error={controlsError ?? perms.error ?? room.error}
              onSave={saveAll}
              label="Save"
            />
          )}

          <p className="px-1 text-label-sm text-on-surface-faint">
            The Owner always holds every permission — that is how a wrong setting gets put right — and
            Admins change these unless Access &amp; Privileges says otherwise. A team’s own rule reaches no wider than the team; “Everywhere” stays the
            church’s to give. For one person only, whatever their role:{' '}
            <Link to="/settings/access?tab=person" className="text-accent-blue-soft hover:underline">
              Access &amp; Privileges › By person
            </Link>
            .
          </p>
        </div>
      )}
    </QueryState>
  )
}

function PageSection({
  page,
  open,
  onToggle,
  entries,
  areas,
  draft,
  stored,
  set,
  openRow,
  onToggleRow,
  level,
  chooseOpen,
  editable,
  maySettings,
  teams,
  openTeams,
  onToggleTeam,
  perms,
  cellFor,
  onSaved,
  extra,
}: {
  page: SettingsPage
  open: boolean
  onToggle: () => void
  entries: ReturnType<typeof settingsForPage>
  areas: ReturnType<typeof capabilitiesFor>
  draft: Partial<AppSettings>
  stored: Partial<AppSettings>
  set: (patch: Partial<AppSettings>) => void
  openRow: string | null
  onToggleRow: (id: string) => void
  level: AccessLevel
  chooseOpen: (key: string, level: AccessLevel) => void
  editable: boolean
  /** Whether this person may change the page's own settings (settings.pages, 0277). */
  maySettings: boolean
  teams: { id: string; name: string; color: string | null }[]
  openTeams: Set<string>
  onToggleTeam: (dept: string) => void
  perms: ReturnType<typeof usePermissionDraft>
  cellFor: (c: Capability, who: RoleKey, live: boolean) => ReactNode
  onSaved: () => void
  /** Controls of the page's own, drawn after who can open it (the planner's buttons). */
  extra?: ReactNode
}) {
  // The name the church gave the page in Settings › Menu, with the app's
  // own under it so the page can still be told apart.
  const renamed = useNavNames()[page.to]
  const label = renamed ?? page.label
  const rule = PAGE_RULES[page.to]
  // A pointer to a room is drawn only for somebody who could follow it.
  const { isAdmin, isSuperAdmin } = useAuth()
  const { can } = usePermissions()
  const rooms = (PAGE_ROOMS[page.to] ?? []).filter((r) => {
    const room = sectionFor(r.to.split('#')[0])
    return !room || maySee(room, { isAdmin, isSuperAdmin, can })
  })
  const rows = teamRows(areas)
  const rules = areas.flatMap((a) => a.capabilities).filter((c) => c.key).length
  const panel = `page-${pageSlug(page.to)}`
  const openHere = new Set([...openTeams].filter((k) => k.startsWith(`${page.to}:`)).map((k) => k.slice(page.to.length + 1)))

  const meta = [
    entries.length > 0 ? `${entries.length} ${entries.length === 1 ? 'setting' : 'settings'}` : null,
    rules > 0 ? `${rules} ${rules === 1 ? 'rule' : 'rules'}` : null,
    rule ? `opens to ${short(level)}` : null,
  ]
    .filter(Boolean)
    .join(' · ') ||
    // Nothing of its own left here: its settings have a room, and it says which.
    (rooms.length > 0 ? `in ${rooms[0].label.includes('›') ? rooms[0].label : `Settings › ${rooms[0].label}`}` : '')

  return (
    <li id={panel}>
      <Tile padded={false} className="scroll-mt-24 overflow-hidden">
        <button
          type="button"
          onClick={onToggle}
          aria-expanded={open}
          aria-controls={`${panel}-body`}
          className="tap flex w-full items-center gap-3 px-5 py-4 text-left transition-colors duration-200 hover:bg-raised"
        >
          <IconBadge icon={page.icon as ComponentType<{ className?: string; width?: number; height?: number }>} tone={TONES[page.group] ?? 'blue'} size="sm" />
          <span className="min-w-0 flex-1">
            <span className="block text-body-md font-medium text-on-surface">{label}</span>
            {renamed && renamed !== page.label && (
              <span className="block text-label-sm text-on-surface-faint">was {page.label}</span>
            )}
            <span className="mt-0.5 block text-label-md text-on-surface-faint">{meta || 'Nothing to set'}</span>
          </span>
          <Chevron open={open} />
        </button>

        {open && (
          <div id={`${panel}-body`} className="flex flex-col gap-5 px-5 pb-5">
            {/* The same order on every page (the Settings redesign): who can open
                it, who can do what on it — the church's rule, then each team's
                own — and then the page's settings and its own rooms. */}
            {rule && (
              <section>
                <h3 className="font-mono text-label-sm text-on-surface-variant">Who can open it</h3>
                <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-2">
                  {editable && rule.choices.length > 1 && rule.key ? (
                    <SegmentedControl
                      label={`Who can open ${label}`}
                      value={level}
                      onChange={(choice) => chooseOpen(rule.key!, choice)}
                      options={rule.choices.map((choice) => ({ value: choice, label: short(choice) }))}
                      className="w-fit"
                    />
                  ) : rule.enforcement === 'permission' ? (
                    // No level: the page opens by a row of its own, drawn with its rules below.
                    <span className="rounded-full bg-raised px-3 py-1.5 font-mono text-label-md text-on-surface-variant">By permission</span>
                  ) : (
                    <span className="rounded-full bg-raised px-3 py-1.5 font-mono text-label-md text-on-surface-variant">{short(level)}</span>
                  )}
                  <p className="min-w-0 flex-1 basis-56 text-label-md text-on-surface-faint">{rule.note}</p>
                </div>
                {/* Kept from the Heads, or from the Admins too (0274): said in
                    plain words, because the database follows it as well. */}
                {(level === 'admins' || level === 'owner') && rule.choices.length > 1 && (
                  <p role="note" className="mt-2 rounded-[var(--radius-chip)] bg-raised px-3 py-2 text-label-md text-on-surface-variant">
                    {level === 'owner'
                      ? `Only the Owner opens ${label}. Admins lose the page and what it shows, as Heads and their teams do, until it is opened again here.`
                      : `Only Admins and the Owner open ${label}. Team Heads and their teams lose the page and what it shows until it is opened again here.`}{' '}
                    Somebody can still be given the page by name in Access &amp; Privileges › By person.
                  </p>
                )}
              </section>
            )}

            {areas.length > 0 && (
              <section>
                <h3 className="font-mono text-label-sm text-on-surface-variant">
                  {rows.length > 0 ? 'For every team — the church’s rule' : 'Who may do what'}
                </h3>
                <p className="mt-1 text-label-md text-on-surface-faint">
                  {rows.length > 0
                    ? 'What a team follows unless it sets its own above, and what a new team starts with. Admins and Church Members are only here.'
                    : 'Set once for the whole church.'}
                </p>
                {areas.map((area) => {
                  const live = isLiveArea(area)
                  return (
                    <div key={area.area} className="mt-3">
                      {areas.length > 1 && (
                        <h4 className="flex flex-wrap items-center gap-2 text-body-sm font-medium text-on-surface">
                          {area.area}
                          {!live && <Pill tone="neutral">Follows the page</Pill>}
                        </h4>
                      )}
                      {area.fixed && <p className="mt-1 text-label-sm text-on-surface-faint">{area.fixed}</p>}
                      {/* Nine columns will not fit a phone; it scrolls inside
                          itself, both ways, and the roles stay above the
                          rules as it does (lib/stickyHead.ts). */}
                      <TableScroll label="Who may do what on this page" className="mt-2 -mx-2 px-2">
                        <table className="w-full min-w-[54rem] border-collapse text-body-sm">
                          <thead>
                            <tr>
                              <th className={`w-[34%] min-w-48 px-2 pb-2 pt-1 text-left font-normal text-on-surface-faint ${HEAD_IN_BOX} ${ON_CARD}`}>
                                <span className="sr-only">Action</span>
                              </th>
                              {ROLES.map((r) => (
                                <th
                                  key={r.key}
                                  scope="col"
                                  className={`px-2 pb-2 pt-1 text-center font-mono text-label-sm font-normal text-on-surface-variant ${HEAD_IN_BOX} ${ON_CARD}`}
                                >
                                  {r.label}
                                </th>
                              ))}
                            </tr>
                          </thead>
                          <tbody>
                            {area.capabilities.map((capability) => (
                              <tr key={capability.action} className="border-t border-border-subtle align-top">
                                <th scope="row" className="px-2 py-2 text-left font-normal text-on-surface">
                                  {capability.action}
                                  {capability.note && <span className="mt-0.5 block text-label-sm text-on-surface-faint">{capability.note}</span>}
                                </th>
                                {ROLES.map((r) => (
                                  <td key={r.key} className="px-2 py-2 text-center">
                                    {cellFor(capability, r.key, live)}
                                  </td>
                                ))}
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </TableScroll>
                    </div>
                  )
                })}
              </section>
            )}

            {rows.length > 0 && teams.length > 0 && (
              <PageTeamAccess
                rows={rows}
                teams={teams}
                editable={editable}
                working={perms.working}
                workingTeams={perms.workingTeams}
                storedTeams={perms.storedTeams}
                onChoose={(dept, cap, role, reach) => {
                  onSaved()
                  perms.chooseTeam(dept, cap, role, reach)
                }}
                open={openHere}
                onToggle={onToggleTeam}
              />
            )}

            {extra}

            {/* The page's own settings: for whoever holds the room's row. Somebody
                who may only set the rules is shown the rules. */}
            {maySettings && (entries.length > 0 || rooms.length > 0) && (
              <section>
                <h3 className="font-mono text-label-sm text-on-surface-variant">Settings</h3>
                {entries.length > 0 && (
                  <div className="mt-1">
                    <SettingList>
                      <SettingEntries entries={entries} draft={draft} stored={stored} set={set} open={openRow} onToggle={onToggleRow} />
                    </SettingList>
                  </div>
                )}
                {rooms.length > 0 && (
                  <ul className="mt-2 flex flex-col gap-1.5" aria-label="Also in Settings">
                    {rooms.map((r) => (
                      <li key={r.to}>
                        <Link
                          to={r.to}
                          className="group/room flex items-center gap-3 rounded-[var(--radius-row)] bg-raised px-3.5 py-2.5 transition-colors duration-200 hover:bg-raised-strong"
                        >
                          <span className="min-w-0 flex-1">
                            <span className="block text-body-sm font-medium text-on-surface">{r.label.includes("›") ? r.label : `Settings › ${r.label}`}</span>
                            <span className="block text-label-md text-on-surface-variant">{r.blurb}</span>
                          </span>
                          <ChevronRightIcon
                            width={16}
                            height={16}
                            aria-hidden="true"
                            className="shrink-0 text-on-surface-faint transition-transform duration-300 group-hover/room:translate-x-0.5"
                          />
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            )}

          </div>
        )}
      </Tile>
    </li>
  )
}
