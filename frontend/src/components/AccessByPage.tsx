import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { pageNeeds } from '../lib/pageNeeds'
import { PAGE_RULES } from '../lib/pageAccess'
import { pageSlug } from '../lib/pageSettings'
import { PERMISSIONS, ROLES, withGrants, type Capability, type PermissionArea, type RoleKey } from '../lib/permissionMatrix'
import { REACH_LABEL, isFixed, reachOf, ruleFor, type CapabilityKey, type GridRole, type Reach } from '../lib/permissions'
import { usePermissionDraft } from '../lib/usePermissionDraft'
import { capabilitiesIn } from '../lib/changePreview'
import { exceptionsOn, openedBy, pageEntries, type PageAccessEntry } from '../lib/accessIndex'
import { ChangeEffects } from './ChangeEffects'
import { Chevron } from './Collapsible'
import { FixedCell, ReachPicker, roleLabel } from './PermissionsCard'
import { SaveBar } from './SettingRows'
import { Select } from './Select'
import { Tile } from './Surface'

/**
 * Access & Privileges › By page (December 2026): everything that decides a
 * page, in one place. Who can open it, then each thing people may do on
 * it, with every role's answer beside it and a picker where the church
 * chooses. Teams and people with rules of their own for the page are
 * counted, with the way to them. The cells are the same ones By role
 * edits (lib/usePermissionDraft), so nothing about where a rule is kept
 * changes, only where it is found.
 */

/** Everybody but the Owner, who always may. */
const SHOWN_ROLES = ROLES.filter((r) => r.key !== 'owner')

export function AccessByPage({ areas = PERMISSIONS }: { areas?: PermissionArea[] }) {
  const [params, setParams] = useSearchParams()
  const askedPage = params.get('page')
  const askedCap = params.get('cap')
  const perms = usePermissionDraft()
  const { editable, stored, working, pending } = perms
  const [saved, setSaved] = useState(false)
  const [only, setOnly] = useState<RoleKey | ''>('')
  const [open, setOpen] = useState<Set<string>>(() => new Set(askedPage ? [askedPage] : []))

  const shown = useMemo(() => withGrants(areas, working), [areas, working])
  const entries = useMemo(() => pageEntries(shown), [shown])
  const groups = useMemo(() => {
    const out: { group: string; entries: PageAccessEntry[] }[] = []
    for (const e of entries) {
      const name = e.group ?? 'Top of the menu'
      const last = out[out.length - 1]
      if (last && last.group === name) last.entries.push(e)
      else out.push({ group: name, entries: [e] })
    }
    return out
  }, [entries])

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

  const choose = (capability: CapabilityKey, who: GridRole, reach: Reach) => {
    setSaved(false)
    perms.chooseChurch(capability, who, reach)
  }

  const toggle = (path: string) =>
    setOpen((now) => {
      const next = new Set(now)
      if (next.has(path)) next.delete(path)
      else next.add(path)
      return next
    })

  /** One role's answer for one row: a picker where the church chooses, the answer where it doesn't. */
  const cell = (c: Capability, who: RoleKey) => {
    const key = c.key
    if (!key || !editable || isFixed(key, who as GridRole)) return <FixedCell value={c.can[who]} locked={!!key && isFixed(key, who as GridRole)} />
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

  const row = (c: Capability, path: string) => {
    const roles = only ? SHOWN_ROLES.filter((r) => r.key === only) : SHOWN_ROLES
    const here = askedPage === path && askedCap === (c.key ?? c.action)
    return (
      <li
        key={c.key ?? c.action}
        ref={here ? (el) => void (target.current = el) : undefined}
        className={`flex flex-col gap-2 py-3 ${here ? '-mx-2 rounded-[var(--radius-row)] bg-accent-blue/10 px-2' : ''}`}
      >
        <div className="min-w-0">
          <p className="text-body-sm font-medium text-on-surface">{c.action}</p>
          {c.note && <p className="mt-0.5 text-label-md text-on-surface-variant">{c.note}</p>}
          {!c.key && <p className="mt-0.5 text-label-md text-on-surface-faint">Set by the app, not a choice.</p>}
        </div>
        <ul aria-label={`${c.action}: by role`} className="flex flex-wrap gap-1.5">
          {roles.map((r) => (
            <li key={r.key} className="flex items-center gap-1.5 rounded-[var(--radius-chip)] bg-raised py-1 pl-2.5 pr-1.5 text-label-md text-on-surface-variant">
              <span>{r.label}</span>
              {cell(c, r.key)}
            </li>
          ))}
        </ul>
      </li>
    )
  }

  return (
    <div className="flex flex-col gap-4">
      <p className="px-1 text-body-sm text-on-surface-variant">
        The Owner can always do everything. A change here is the same change as in By role, and holds for everybody once saved.
      </p>
      <div className="flex flex-wrap items-center gap-2 px-1">
        <span className="text-body-sm text-on-surface">Show</span>
        <Select
          aria-label="Show which role"
          value={only}
          onChange={(v) => setOnly(v as RoleKey | '')}
          options={[{ value: '', label: 'Every role' }, ...SHOWN_ROLES.map((r) => ({ value: r.key, label: r.label }))]}
        />
      </div>

      {groups.map(({ group, entries: list }) => (
        <section key={group} aria-label={group} className="flex flex-col gap-2">
          <h2 className="px-1 text-label-md font-semibold uppercase tracking-wide text-on-surface-variant">{group}</h2>
          {list.map((e) => {
            const isOpen = open.has(e.path)
            const who = openedBy(e)
            const ex = exceptionsOn(e, perms.workingTeams, perms.grants)
            const count = e.actions.length + (e.opener ? 1 : 0)
            const rule = PAGE_RULES[e.path]
            return (
              <Tile key={e.path} padded={false} className="overflow-hidden">
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => toggle(e.path)}
                  ref={askedPage === e.path && !askedCap ? (el) => void (target.current = el) : undefined}
                  className="tap flex w-full items-start gap-3 px-4 py-3.5 text-left sm:px-5"
                >
                  <span className="min-w-0 flex-1">
                    <span className="block text-body-md font-medium text-on-surface">{e.label}</span>
                    <span className="mt-0.5 block text-body-sm text-on-surface-variant">
                      {e.opener
                        ? who.length === SHOWN_ROLES.length
                          ? 'Opens for everybody'
                          : who.length
                            ? `Opens for ${who.map(roleLabel).join(', ')}`
                            : 'Opens for nobody but the Owner'
                        : rule?.enforcement === 'fixed'
                          ? 'Always open'
                          : 'Opens by the rows below'}
                      {' · '}
                      {count === 1 ? 'one thing to set' : `${count} things to set`}
                      {ex.teams + ex.people > 0 &&
                        ` · ${[ex.teams && `${ex.teams} ${ex.teams === 1 ? 'team' : 'teams'}`, ex.people && `${ex.people} ${ex.people === 1 ? 'person' : 'people'}`]
                          .filter(Boolean)
                          .join(' and ')} with their own`}
                    </span>
                  </span>
                  <Chevron open={isOpen} />
                </button>
                {isOpen && (
                  <div className="border-t border-border-subtle px-4 pb-3 sm:px-5">
                    {e.opener && (
                      <>
                        <h3 className="pt-3 text-label-md font-semibold text-on-surface-variant">Who can open it</h3>
                        <ul>{row(e.opener, e.path)}</ul>
                      </>
                    )}
                    {!e.opener && rule?.note && <p className="pt-3 text-body-sm text-on-surface-variant">{rule.note}</p>}
                    {e.actions.length > 0 && (
                      <>
                        <h3 className="pt-3 text-label-md font-semibold text-on-surface-variant">What people can do here</h3>
                        <ul className="divide-y divide-border-subtle">{e.actions.map((c) => row(c, e.path))}</ul>
                      </>
                    )}
                    <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1 border-t border-border-subtle pt-3 text-body-sm">
                      <Link to={`/settings/pages#${pageSlug(e.path)}`} className="text-accent-blue-soft hover:underline">
                        Team by team rules for {e.label}
                      </Link>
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
                    </p>
                  </div>
                )}
              </Tile>
            )
          })}
        </section>
      ))}

      {editable && pending.length > 0 && (
        <Tile tone="warning" as="section">
          <h2 className="text-body-md font-medium text-on-surface">{pending.length === 1 ? 'One change' : `${pending.length} changes`} to save</h2>
          <ul aria-label="Changes to save" className="mt-2 flex flex-col gap-1">
            {pending.map((change) => (
              <li key={`${change.capability}:${change.role}`} className="text-body-sm text-on-surface-variant">
                <span className="font-medium text-on-surface">{roleLabel(change.role)}</span> · {actionOf(change.capability)}:{' '}
                {REACH_LABEL[reachOf(stored, change.capability, change.role)]} →{' '}
                <span className="font-medium text-on-surface">{change.reach ? REACH_LABEL[change.reach] : 'As the church'}</span>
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
        </Tile>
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
          onRestore={() => {
            setSaved(false)
            perms.restoreDefaults()
          }}
          label="Save permissions"
        />
      )}
    </div>
  )
}
