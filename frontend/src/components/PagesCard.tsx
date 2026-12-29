import { useAuth } from '../auth/AuthContext'
import { useEffect, useMemo, useState, type ComponentType, type ReactNode } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { useNavNames } from '../lib/navNames'
import { useQuery } from '@tanstack/react-query'
import { useAppSettings } from '../lib/appSettings'
import { PAGE_RULES, levelOf, type AccessLevel } from '../lib/pageAccess'
import { isPageCapability, levelsFrom } from '../lib/pageCells'
import { withGrants, withPageAccess } from '../lib/permissionMatrix'
import { capabilitiesIn } from '../lib/changePreview'
import { applyGrantChanges, touchedBy } from '../lib/grantPreview'
import { SETTINGS_PAGES, capabilitiesFor, pageForSlug, pageSlug, roomsFor, type SettingsPage } from '../lib/pageSettings'
import { APP, SETTINGS_CATALOG, columnsOf, settingsForPage } from '../lib/settingsCatalog'
import { usePermissionDraft } from '../lib/usePermissionDraft'
import { useSettingsDraft } from '../lib/useSettingsDraft'
import { fetchDepartments } from '../lib/queries'
import type { AppSettings } from '../lib/appSettings'
import { controlGrantChanges, controlsFromGrants, type PlannerControls } from '../lib/plannerControls'
import { PERMISSIONS_KEY, usePermissions } from '../lib/usePermissions'
import { useErrorText } from '../lib/useErrorText'
import { supabase } from '../lib/supabaseClient'
import { useQueryClient } from '@tanstack/react-query'
import { Chevron } from './Collapsible'
import { ChevronRightIcon } from './icons'
import { PlannerControlsCard } from './PlannerControlsCard'
import { KeptOnPurpose } from './KeptOnPurpose'
import { ChangeEffects } from './ChangeEffects'
import { QueryState } from './QueryState'
import { notRead } from '../lib/notRead'
import { SaveBar, SettingList } from './SettingRows'
import { SettingEntries } from './SettingEntry'
import { ToSave } from './ToSave'
import { Eyebrow, IconBadge, Tile } from './Surface'
import { PAGE_GROUP_TONES, opensSaying } from '../lib/pageGroups'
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


const same = sameValue

/** `only`: one page's settings alone, open, for the card at that page's foot (components/PageControls). */
export function PagesCard({ only }: { only?: string } = {}) {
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
  const [saved, setSaved] = useState(false)

  // `#rota` opens the Team Rota section and scrolls to it, so a page can
  // be linked to rather than described.
  useEffect(() => {
    const page = only ? undefined : pageForSlug(hash.replace(/^#/, ''))
    if (!page) return
    setOpen((s) => new Set(s).add(page.to))
    window.requestAnimationFrame(() => document.getElementById(`page-${pageSlug(page.to)}`)?.scrollIntoView?.({ block: 'start' }))
  }, [hash, only])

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

  const pages = only ? SETTINGS_PAGES.filter((p) => p.to === only) : SETTINGS_PAGES
  const groups = [...new Set(pages.map((p) => p.group))]

  return (
    <QueryState isLoading={notRead(room.query)} error={room.query.error}>
      {draft && (
        <div className="flex flex-col gap-4">
          {/* On a phone the words take the width and Open all sits under them, not beside in a squeezed column. */}
          {!only && (
            <div className="flex flex-col items-start gap-2 px-1 sm:flex-row sm:justify-between sm:gap-3">
              <p className="text-body-sm text-on-surface-variant">
                Each page’s own settings: its clocks and windows, what it keeps and what it shows. A clock that keeps
                things deletes them when it runs out — it does not hide them; “For ever” is never cleared. What a page
                shows changes only what is drawn, never who may see it: that is Access &amp; Privileges › By page.
                Nothing changes for anybody until Save.
              </p>
              <button
                type="button"
                onClick={() => setOpen(allOpen ? new Set() : new Set(SETTINGS_PAGES.map((p) => p.to)))}
                className="tap -ml-2 shrink-0 rounded-full px-2 py-1 text-label-md text-accent-blue-soft hover:text-on-surface sm:ml-0"
              >
                {allOpen ? 'Fold all' : 'Open all'}
              </button>
            </div>
          )}

          {groups.map((group) => (
            <section key={group} aria-label={only ? undefined : group}>
              {!only && (
                <h2 className="px-2">
                  <Eyebrow>{group}</Eyebrow>
                </h2>
              )}
              <ul className={`flex flex-col gap-2 ${only ? '' : 'mt-2'}`}>
                {pages.filter((p) => p.group === group).map((page) => (
                  <PageSection
                    key={page.to}
                    page={page}
                    bare={!!only}
                    open={!!only || open.has(page.to)}
                    onToggle={() => toggleIn(setOpen, page.to)}
                    entries={settingsForPage(page.to)}
                    areas={capabilitiesFor(areas, page.to)}
                    draft={draft}
                    stored={storedRow}
                    set={(patch) => {
                      setSaved(false)
                      for (const [key, value] of Object.entries(patch)) room.set(key as keyof AppSettings, value as never)
                    }}
                    openRow={openRow}
                    onToggleRow={(id) => setOpenRow((cur) => (cur === id ? null : id))}
                    level={levelOf(page.to, access, scope)}
                    editable={editable}
                    maySettings={maySettings}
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

          {(editable || maySettings) && changed && (
            <ToSave count={changeCount} nested={!!only}>
              <ul aria-label="Changes to save" className="mt-2 flex flex-col gap-1">
                {changedSettings.map((e) => (
                  <li key={e.id} className="text-body-sm text-on-surface-variant">
                    <span className="font-medium text-on-surface">{e.label}</span>
                  </li>
                ))}
                {controlsChanged && (
                  <li className="text-body-sm text-on-surface-variant">Who has the Service Planner’s buttons</li>
                )}
              </ul>
              <ChangeEffects touched={touched} before={before} after={after} />
            </ToSave>
          )}

          {/* Nothing to save where a page's settings are all in a room of their own. */}
          {(editable || maySettings) && (!only || settingsForPage(only).length > 0) && (
            <SaveBar
              changed={changed}
              saving={perms.saving || room.saving}
              saved={(saved || room.saved) && !changed}
              error={controlsError ?? perms.error ?? room.error}
              onSave={saveAll}
              // Beside the rules' own Save, on the page's foot.
              label={only ? 'Save settings' : 'Save'}
            />
          )}


        </div>
      )}
    </QueryState>
  )
}

function PageSection({
  page,
  bare,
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
  editable,
  maySettings,
  extra,
}: {
  page: SettingsPage
  /** Drawn with nothing round it, and without who may open it: the card it is in says both. */
  bare: boolean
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
  editable: boolean
  /** Whether this person may change the page's own settings (settings.pages, 0277). */
  maySettings: boolean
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
  const rooms = roomsFor(page.to, { isAdmin, isSuperAdmin, can })
  const rules = areas.flatMap((a) => a.capabilities).filter((c) => c.key).length
  const panel = `page-${pageSlug(page.to)}`

  const meta = [
    entries.length > 0 ? `${entries.length} ${entries.length === 1 ? 'setting' : 'settings'}` : null,
    // The same words as Access & Privileges, in the middle of a line.
    opensSaying(rule, level)?.replace(/^./, (c) => c.toLowerCase()) ?? null,
  ]
    .filter(Boolean)
    .join(' · ') ||
    // Nothing of its own left here: its settings have a room, and it says which.
    (rooms.length > 0 ? `in ${rooms[0].label.includes('›') ? rooms[0].label : `Settings › ${rooms[0].label}`}` : '')

  const Frame = bare ? 'div' : Tile
  return (
    <li id={bare ? undefined : panel}>
      <Frame {...(bare ? {} : { padded: false, className: 'scroll-mt-24 overflow-hidden' })}>
        {!bare && (
          <button
            type="button"
            onClick={onToggle}
            aria-expanded={open}
            aria-controls={`${panel}-body`}
            className="tap flex w-full items-center gap-3 px-5 py-4 text-left transition-colors duration-200 hover:bg-raised"
          >
            <IconBadge icon={page.icon as ComponentType<{ className?: string; width?: number; height?: number }>} tone={PAGE_GROUP_TONES[page.group] ?? 'blue'} size="sm" />
            <span className="min-w-0 flex-1">
              <span className="block text-body-md font-medium text-on-surface">{label}</span>
              {renamed && renamed !== page.label && (
                <span className="block text-label-sm text-on-surface-faint">was {page.label}</span>
              )}
              <span className="mt-0.5 block text-label-md text-on-surface-faint">{meta || (rules > 0 ? 'no settings of its own' : 'Nothing to set')}</span>
            </span>
            <Chevron open={open} />
          </button>
        )}

        {open && (
          <div id={`${panel}-body`} className={`flex flex-col gap-5 ${bare ? '' : 'px-5 pb-5'}`}>
            {/* Who may open the page and do what on it is Access & Privileges' to change
                (12 December 2026): one place for every rule. Here, a line that says it. */}
            {!bare && (rule || rules > 0) && (
              <section aria-label="Who can open it">
                <h3 className="text-body-sm font-semibold text-on-surface">Who can open it, and who may do what</h3>
                <div className="mt-2 flex flex-col items-start gap-x-3 gap-y-1.5 rounded-[var(--radius-row)] bg-raised px-3.5 py-3 sm:flex-row sm:items-center">
                  <span className="min-w-0 flex-1 text-body-sm text-on-surface-variant">
                    {[
                      opensSaying(rule, level),
                      rules > 0 ? (rules === 1 ? '1 rule' : `${rules} rules`) : null,
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                  </span>
                  <Link
                    to={`/settings/access?tab=page&page=${encodeURIComponent(page.to)}`}
                    className="text-body-sm font-medium text-accent-blue-soft hover:underline"
                  >
                    {editable ? 'Change in Access & Privileges' : 'See in Access & Privileges'}
                  </Link>
                </div>
              </section>
            )}

            {extra}

            {/* The page's own settings: for whoever holds the room's row. Somebody
                who may only set the rules is shown the rules. */}
            {maySettings && (entries.length > 0 || rooms.length > 0) && (
              <section>
                <h3 className="text-body-sm font-semibold text-on-surface">Settings</h3>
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
      </Frame>
    </li>
  )
}
