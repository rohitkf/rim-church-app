import { useEffect, useMemo, useRef, useState, type ComponentType, type ReactNode } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { pageNeeds } from '../lib/pageNeeds'
import { ACCESS_LEVELS, PAGE_RULES, levelOf, type AccessLevel } from '../lib/pageAccess'
import { cellsForLevel, levelsFrom, pageCapability } from '../lib/pageCells'
import { SETTINGS_PAGES, capabilitiesFor, pageSlug, teamRows } from '../lib/pageSettings'
import { settingsForPage } from '../lib/settingsCatalog'
import { PERMISSIONS, ROLES, isLiveArea, withGrants, type Capability, type PermissionArea, type RoleKey } from '../lib/permissionMatrix'
import { REACH_LABEL, isFixed, reachOf, ruleFor, teamChoice, type CapabilityKey, type GridRole, type Reach } from '../lib/permissions'
import { usePermissionDraft, type PermissionDraft } from '../lib/usePermissionDraft'
import { useAppSettings } from '../lib/appSettings'
import { useNavNames } from '../lib/navNames'
import { fetchDepartments } from '../lib/queries'
import { capabilitiesIn } from '../lib/changePreview'
import { exceptionsOn } from '../lib/accessIndex'
import { HEAD_IN_BOX, ON_CARD } from '../lib/stickyHead'
import { ChangeEffects } from './ChangeEffects'
import { Chevron } from './Collapsible'
import { CopyTeamRules } from './CopyTeamRules'
import { PageTeamAccess } from './PageTeamAccess'
import { FixedCell, ReachPicker, roleLabel } from './PermissionsCard'
import { SaveBar } from './SettingRows'
import { Select } from './Select'
import { ToSave } from './ToSave'
import { Eyebrow, IconBadge, SegmentedControl, TableScroll, Tile } from './Surface'
import { PAGE_GROUP_TONES, opensSaying } from '../lib/pageGroups'

/**
 * Access & Privileges › By page: the one place a page's rules are changed
 * (the Owner, 12 December 2026: "standardize things ... so it's easier to
 * use, understand and update").
 *
 * Every page, in the same groups, order and icons as Page by Page, which
 * keeps each page's settings and links here for its rules. Open, a page
 * says the same three things in the same order: who can open it (a level,
 * where the page has one), what each role may do there (one table, the
 * roles named once across the top), and each team's own rules. The cells
 * are the ones By role edits (lib/usePermissionDraft): one draft, one Save.
 */

/** Everybody but the Owner, who always may. */
const SHOWN_ROLES = ROLES.filter((r) => r.key !== 'owner')

const short = (level: AccessLevel) => ACCESS_LEVELS.find((l) => l.value === level)?.short ?? level

/** A page's rows, once each, with whether the church may change the area they come from. */
function rowsOf(areas: PermissionArea[]): { c: Capability; live: boolean }[] {
  const seen = new Set<string>()
  const out: { c: Capability; live: boolean }[] = []
  for (const area of areas) {
    const live = isLiveArea(area)
    for (const c of area.capabilities) {
      const id = c.key ?? `${area.area}:${c.action}`
      if (seen.has(id)) continue
      seen.add(id)
      out.push({ c, live })
    }
  }
  return out
}

/** A page's own tile in the list, or nothing round it where the card it is in is already one. */
function Frame({ bare, children }: { bare: boolean; children: ReactNode }) {
  return bare ? <div>{children}</div> : <Tile padded={false} className="overflow-hidden">{children}</Tile>
}

/** What the answers in the table mean, and its marks. */
function Meanings() {
  return (
    <>
      <dl aria-label="What the answers mean" className="grid gap-x-4 gap-y-1.5 text-body-sm min-[360px]:grid-cols-2 lg:grid-cols-4">
        {(
          [
            ['All', 'Anywhere in the church'],
            ['Team', 'Only on teams they belong to'],
            ['Own', 'Only their own things'],
            ['No', 'Not at all'],
          ] as const
        ).map(([word, means]) => (
          <div key={word} className="flex gap-2">
            <dt className="w-11 shrink-0 font-mono text-label-md font-medium text-on-surface">{word}</dt>
            <dd className="text-on-surface-variant">{means}</dd>
          </div>
        ))}
      </dl>
      <p className="text-label-md text-on-surface-faint">
        A tick or a dash is set by the app. An orange dot marks a choice changed from the app’s own. The Owner may always do
        everything.
      </p>
    </>
  )
}

/** `draft`: the room's own, when By page and By role share one, so a change outlives a switch of tab. */
export function AccessByPage({
  areas = PERMISSIONS,
  draft,
  only: solo,
}: {
  areas?: PermissionArea[]
  draft?: PermissionDraft
  /** One page's rules alone, open, for the card at that page's foot (components/PageControls). */
  only?: string
}) {
  const [params, setParams] = useSearchParams()
  const askedPage = solo ? null : params.get('page')
  const askedCap = solo ? null : params.get('cap')
  const own = usePermissionDraft()
  const perms = draft ?? own
  const { editable, maySet, stored, working, pending } = perms
  const settings = useAppSettings()
  const names = useNavNames()
  const departments = useQuery({ queryKey: ['departments'], queryFn: fetchDepartments })
  const teams = departments.data ?? []
  const [saved, setSaved] = useState(false)
  const [onlyRole, setOnlyRole] = useState<RoleKey | ''>('')
  const [open, setOpen] = useState<Set<string>>(() => new Set(askedPage ? [askedPage] : []))
  const [openTeams, setOpenTeams] = useState<Set<string>>(() => new Set())

  const shown = useMemo(() => withGrants(areas, working), [areas, working])
  const levels = useMemo(() => levelsFrom(working), [working])
  const pages = useMemo(() => (solo ? SETTINGS_PAGES.filter((p) => p.to === solo) : SETTINGS_PAGES), [solo])
  const groups = useMemo(() => [...new Set(pages.map((p) => p.group))], [pages])

  // Opened from the search box or a link: unfold that page (while rendering, as React
  // advises for state that follows a prop) and bring it, or its row, into view.
  const [unfoldedFor, setUnfoldedFor] = useState(askedPage)
  if (askedPage !== unfoldedFor) {
    setUnfoldedFor(askedPage)
    if (askedPage && !open.has(askedPage)) setOpen(new Set([...open, askedPage]))
  }
  const target = useRef<HTMLElement | null>(null)
  useEffect(() => {
    if (!askedPage) return
    const id = requestAnimationFrame(() => target.current?.scrollIntoView?.({ block: 'center' }))
    return () => cancelAnimationFrame(id)
  }, [askedPage, askedCap])

  const before = useMemo(() => ({ church: stored, teams: perms.storedTeams, grants: perms.grants }), [stored, perms.storedTeams, perms.grants])
  const after = useMemo(() => ({ church: working, teams: perms.workingTeams, grants: perms.grants }), [working, perms.workingTeams, perms.grants])
  const touched = useMemo(() => capabilitiesIn(pending), [pending])
  const needs = useMemo(() => pageNeeds(pending, working), [pending, working])
  const actionOf = (key: CapabilityKey) => PERMISSIONS.flatMap((a) => a.capabilities).find((c) => c.key === key)?.action ?? key
  const teamName = (id: string) => teams.find((t) => t.id === id)?.name ?? 'that team'

  const choose = (capability: CapabilityKey, who: GridRole, reach: Reach) => {
    setSaved(false)
    perms.chooseChurch(capability, who, reach)
  }

  const toggleIn = (set: (f: (s: Set<string>) => Set<string>) => void, id: string) =>
    set((now) => {
      const next = new Set(now)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })

  /** One role's answer for one row: a picker where the church chooses, the answer where it doesn't. */
  const cell = (c: Capability, who: RoleKey, live: boolean) => {
    const key = c.key
    if (!key || !live || !maySet(key) || isFixed(key, who as GridRole)) {
      return <FixedCell value={c.can[who]} locked={live && !!key && isFixed(key, who as GridRole)} />
    }
    const role = who as GridRole
    const reach = reachOf(working, key, role)
    return (
      <ReachPicker
        capability={key}
        role={role}
        value={reach}
        unsaved={reach !== reachOf(stored, key, role)}
        moved={reach !== ruleFor(key, role).byDefault}
        label={`${c.action} — ${roleLabel(who)}`}
        onChange={(next) => choose(key, role, next)}
      />
    )
  }

  const roles = onlyRole ? SHOWN_ROLES.filter((r) => r.key === onlyRole) : SHOWN_ROLES

  return (
    <div className="flex flex-col gap-4">
      {!solo && (
        <Tile as="section" aria-label="How to read it" className="flex flex-col gap-3">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
            <span className="text-body-sm font-medium text-on-surface">Show</span>
            <Select
              aria-label="Show which role"
              value={onlyRole}
              onChange={(v) => setOnlyRole(v as RoleKey | '')}
              options={[{ value: '', label: 'Every role' }, ...SHOWN_ROLES.map((r) => ({ value: r.key, label: r.label }))]}
            />
          </div>
          <Meanings />
        </Tile>
      )}

      {groups.map((group) => (
        <section key={group} aria-label={solo ? undefined : group} className="flex flex-col gap-2">
          {!solo && (
            <h2 className="px-2">
              <Eyebrow>{group}</Eyebrow>
            </h2>
          )}
          {pages.filter((p) => p.group === group).map((page) => {
            const here = capabilitiesFor(shown, page.to)
            const rows = rowsOf(here)
            const rule = PAGE_RULES[page.to]
            const opener = pageCapability(page.to)
            const level = levelOf(page.to, levels, settings.issues_raise_scope)
            const settable = rows.filter((r) => r.c.key).length
            const ex = exceptionsOn(
              { path: page.to, label: page.label, group, opener: null, actions: rows.map((r) => r.c) },
              perms.workingTeams,
              perms.grants,
            )
            const isOpen = !!solo || open.has(page.to)
            const label = names[page.to] ?? page.label
            const opens = opensSaying(rule, level)
            const meta = [
              opens,
              settable === 0 ? null : settable === 1 ? '1 rule' : `${settable} rules`,
              ex.teams + ex.people > 0
                ? [ex.teams && `${ex.teams} ${ex.teams === 1 ? 'team' : 'teams'}`, ex.people && `${ex.people} ${ex.people === 1 ? 'person' : 'people'}`]
                    .filter(Boolean)
                    .join(' and ') + ' with their own'
                : null,
            ]
              .filter(Boolean)
              .join(' · ')
            const teamable = teamRows(here)
            const hasSettings = settingsForPage(page.to).length > 0
            if (rows.length === 0 && !rule) return null
            return (
              <Frame key={page.to} bare={!!solo}>
                {!solo && (
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => toggleIn(setOpen, page.to)}
                    ref={askedPage === page.to && !askedCap ? (el) => void (target.current = el) : undefined}
                    className="tap flex w-full items-center gap-3 px-4 py-3.5 text-left transition-colors duration-200 hover:bg-raised sm:px-5"
                  >
                    <IconBadge
                      icon={page.icon as ComponentType<{ className?: string; width?: number; height?: number }>}
                      tone={PAGE_GROUP_TONES[group] ?? 'blue'}
                      size="sm"
                    />
                    <span className="min-w-0 flex-1">
                      <span className="block text-body-md font-medium text-on-surface">{label}</span>
                      {meta && <span className="mt-0.5 block text-label-md text-on-surface-variant">{meta}</span>}
                    </span>
                    <Chevron open={isOpen} />
                  </button>
                )}
                {isOpen && (
                  <div className={`flex flex-col gap-5 ${solo ? '' : 'border-t border-border-subtle px-4 pb-5 pt-4 sm:px-5'}`}>
                    {rule && (
                      <section aria-label="Who can open it">
                        <h3 className="text-body-sm font-semibold text-on-surface">Who can open it</h3>
                        <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-2">
                          {editable && rule.key && opener && rule.choices.length > 1 ? (
                            <SegmentedControl
                              label={`Who can open ${label}`}
                              value={level}
                              onChange={(choice) => {
                                setSaved(false)
                                for (const { role, reach } of cellsForLevel(opener, choice)) perms.chooseChurch(opener, role, reach)
                              }}
                              options={rule.choices.map((choice) => ({ value: choice, label: short(choice) }))}
                              // All five do not fit a line of a 320px phone.
                              threeAcross={rule.choices.length > 4}
                              className="w-fit"
                            />
                          ) : (
                            <span className="rounded-full bg-raised px-3 py-1.5 text-label-md font-medium text-on-surface-variant">
                              {opensSaying(rule, level)}
                            </span>
                          )}
                        </div>
                        {rule.note && <p className="mt-2 text-label-md text-on-surface-variant">{rule.note}</p>}
                        {(level === 'admins' || level === 'owner') && rule.key && opener && rule.choices.length > 1 && (
                          <p role="note" className="mt-2 rounded-[var(--radius-chip)] bg-raised px-3 py-2 text-label-md text-on-surface-variant">
                            {level === 'owner'
                              ? `Only the Owner opens ${label}. Admins lose the page, as Heads and their teams do, until it is opened again here.`
                              : `Only Admins and the Owner open ${label}. Team Heads and their teams lose the page until it is opened again here.`}{' '}
                            {solo ? 'One person can still be given it, from the link below.' : 'One person can still be given it under By person.'}
                          </p>
                        )}
                      </section>
                    )}

                    {rows.length > 0 && (
                      <section aria-label="What each role may do">
                        <h3 className="text-body-sm font-semibold text-on-surface">What each role may do</h3>
                        <p className="mt-1 text-label-md text-on-surface-variant">
                          {teamable.length > 0 ? 'The church’s rule. Every team follows it unless it sets its own below.' : 'One rule for the whole church.'}
                        </p>
                        {solo && (
                          <div className="mt-3 flex flex-col gap-3">
                            <Meanings />
                          </div>
                        )}
                        {/* Eight roles will not fit a phone: the table scrolls inside itself, the roles
                            stay above the rows and each row's name stays at the left (lib/stickyHead.ts). */}
                        <TableScroll label={`What each role may do on ${label}`} className="mt-3 -mx-2 px-2">
                          <table className={`w-full border-collapse text-body-sm ${roles.length > 2 ? 'min-w-[52rem]' : ''}`}>
                            <thead>
                              <tr>
                                <th className={`left-0 z-30 w-[32%] min-w-52 px-2 pb-2 pt-1 text-left font-normal ${HEAD_IN_BOX} ${ON_CARD}`}>
                                  <span className="sr-only">Action</span>
                                </th>
                                {roles.map((r) => (
                                  <th
                                    key={r.key}
                                    scope="col"
                                    className={`px-1.5 pb-2 pt-1 text-center text-label-md font-medium text-on-surface-variant ${HEAD_IN_BOX} ${ON_CARD}`}
                                  >
                                    {r.label}
                                  </th>
                                ))}
                              </tr>
                            </thead>
                            <tbody>
                              {rows.map(({ c, live }) => {
                                const mark = askedPage === page.to && askedCap === (c.key ?? c.action)
                                return (
                                  <tr
                                    key={c.key ?? c.action}
                                    ref={mark ? (el) => void (target.current = el) : undefined}
                                    className={`border-t border-border-subtle align-top ${mark ? 'bg-accent-blue/10' : ''}`}
                                  >
                                    <th scope="row" className={`sticky left-0 z-10 px-2 py-2.5 text-left font-normal ${mark ? '' : ON_CARD}`}>
                                      <span className="block font-medium text-on-surface">
                                        {c.key === opener && opener ? 'Open the page' : c.action}
                                      </span>
                                      {c.note && !(opener && c.key === opener) && (
                                        <span className="mt-0.5 block text-label-md text-on-surface-variant">{c.note}</span>
                                      )}
                                      {!c.key && <span className="mt-0.5 block text-label-md text-on-surface-faint">Set by the app.</span>}
                                    </th>
                                    {roles.map((r) => (
                                      <td key={r.key} className="px-1.5 py-2.5 text-center">
                                        {cell(c, r.key, live)}
                                      </td>
                                    ))}
                                  </tr>
                                )
                              })}
                            </tbody>
                          </table>
                        </TableScroll>
                      </section>
                    )}

                    {teamable.length > 0 && teams.length > 0 && (
                      <PageTeamAccess
                        rows={teamable}
                        teams={teams}
                        editable={editable}
                        working={working}
                        workingTeams={perms.workingTeams}
                        storedTeams={perms.storedTeams}
                        onChoose={(dept, cap, role, reach) => {
                          setSaved(false)
                          perms.chooseTeam(dept, cap, role, reach)
                        }}
                        open={new Set([...openTeams].filter((k) => k.startsWith(`${page.to}:`)).map((k) => k.slice(page.to.length + 1)))}
                        onToggle={(dept) => toggleIn(setOpenTeams, `${page.to}:${dept}`)}
                      />
                    )}

                    <div className="flex flex-wrap gap-x-5 gap-y-2 border-t border-border-subtle pt-3 text-body-sm">
                      {solo ? (
                        <Link to="/settings/access?tab=person" className="text-accent-blue-soft hover:underline">
                          Give one person more
                        </Link>
                      ) : (
                        <button
                          type="button"
                          className="text-accent-blue-soft hover:underline"
                          onClick={() =>
                            setParams((p) => {
                              const n = new URLSearchParams(p)
                              n.set('tab', 'person')
                              n.delete('page')
                              n.delete('cap')
                              return n
                            })
                          }
                        >
                          Give one person more
                        </button>
                      )}
                      {hasSettings && !solo && (
                        <Link to={`/settings/pages#${pageSlug(page.to)}`} className="text-accent-blue-soft hover:underline">
                          {label}’s settings
                        </Link>
                      )}
                    </div>
                  </div>
                )}
              </Frame>
            )
          })}
        </section>
      ))}

      {editable && !solo && (
        <CopyTeamRules
          teams={teams}
          rules={perms.workingTeams}
          onCopy={(from, to) => {
            setSaved(false)
            perms.copyTeam(from, to)
          }}
        />
      )}

      {editable && pending.length > 0 && (
        <ToSave count={pending.length} nested={!!solo}>
          <ul aria-label="Changes to save" className="mt-2 flex flex-col gap-1">
            {pending.map((change) => (
              <li key={`${change.department ?? 'church'}:${change.capability}:${change.role}`} className="text-body-sm text-on-surface-variant">
                {change.department && <span className="font-medium text-on-surface">{teamName(change.department)} · </span>}
                <span className="font-medium text-on-surface">{roleLabel(change.role)}</span> · {actionOf(change.capability)}:{' '}
                {change.department
                  ? (() => {
                      const was = teamChoice(perms.storedTeams, change.department, change.capability, change.role)
                      return was ? REACH_LABEL[was] : 'As the church'
                    })()
                  : REACH_LABEL[reachOf(stored, change.capability, change.role)]}{' '}
                → <span className="font-medium text-on-surface">{change.reach ? REACH_LABEL[change.reach] : 'As the church'}</span>
              </li>
            ))}
          </ul>
          <ChangeEffects touched={touched} before={before} after={after} actionOf={actionOf} />
          {needs.length > 0 && (
            <ul aria-label="Pages still closed" className="mt-3 flex flex-col gap-1">
              {needs.map((need) => (
                <li key={`${need.role}:${need.page}`} className="text-body-sm text-on-surface">
                  The {need.pageName} page is closed to {roleLabel(need.role)}, so they could not reach “{actionOf(need.capability)}”.
                  {need.opener && (
                    <button type="button" className="ml-1 text-accent-blue-soft hover:underline" onClick={() => choose(need.opener!, need.role, 'all')}>
                      Open the page for them too
                    </button>
                  )}
                </li>
              ))}
            </ul>
          )}
        </ToSave>
      )}

      {editable && (
        <SaveBar
          changed={pending.length > 0}
          saving={perms.saving}
          saved={saved}
          error={perms.error}
          onSave={() =>
            perms
              .commit()
              .then(() => setSaved(true))
              .catch(() => {})
          }
          // Every page's rules at once, so only where every page is in sight.
          onRestore={
            solo
              ? undefined
              : () => {
                  setSaved(false)
                  perms.restoreDefaults()
                }
          }
          label="Save permissions"
        />
      )}
    </div>
  )
}
