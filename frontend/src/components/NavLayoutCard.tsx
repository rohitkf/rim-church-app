import { useMemo, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { usePermissions } from '../lib/usePermissions'
import { NAV_ITEMS, entryNameKey } from '../lib/navItems'
import {
  NAV_LAYOUT_KEY,
  applyNavLayout,
  NAV_LABEL_MAX,
  defaultNavLayout,
  fetchNavLayout,
  navLabels,
  saveNavLayout,
  type NavLayout,
} from '../lib/navLayout'
import { useDragReorder } from '../lib/useDragReorder'
import { useErrorText } from '../lib/useErrorText'
import { useAppSettings } from '../lib/appSettings'
import { usePageLevels } from '../lib/usePageLevels'
import { ACCESS_LEVELS, levelOf, type AccessLevel } from '../lib/pageAccess'
import { ActionButton, inputClasses } from './Surface'
import { DragHandle } from './DragHandle'
import { QueryState } from './QueryState'
import { notRead } from '../lib/notRead'
import { CloseIcon, UndoIcon } from './icons'

/**
 * The menu, as the church wants it.
 *
 * One list, with the group headings standing in it like dividers: a page
 * dragged past a heading is under that heading, and anything above the
 * first heading sits at the top with no heading at all, the way Dashboard
 * does. One list rather than a box per group because a drag between boxes
 * is a drag nobody can do one-handed on a phone; past a divider is the
 * same drag as any other.
 *
 * A heading moves as a block — it takes its pages with it — by its own
 * up and down, so moving a group never quietly re-files the pages around
 * it. It can be renamed in place, and removed once nothing is under it.
 *
 * A page can be renamed too: the menu, the dock, the search box and the
 * page's own heading all say the new name, and the reset puts the app's
 * name back.
 *
 * A page that holds others as tabs (Volunteers, with Families and DBS
 * Checks) has a second name: what the menu calls the entry for all of
 * them, "People". That can be renamed too, on the same row, and is kept
 * apart from the page's name, which is what its tab and heading say.
 *
 * Nothing is written until Save. Who may open each page is unchanged: this
 * only says where a page sits, and what it is called, for somebody who can
 * already open it.
 */

// An item's `label` is the church's own name for it; blank is the app's.
// `entry` is its name for the menu entry, on a page that holds tabs.
type Row = { kind: 'item'; id: string; to: string; label: string; entry: string } | { kind: 'group'; id: string; name: string }

/** The pages that hold others as tabs: the ones whose menu entry has a name of its own. */
const HOSTS = new Set([...NAV_ITEMS.flatMap((i) => (i.tab && i.within ? [i.within] : [])), ...NAV_ITEMS.flatMap((i) => (i.family ? [i.to] : []))])
/** What the app calls a host's entry, where it calls it anything but the page's own name. */
const familyName = (to: string) => NAV_ITEMS.find((i) => i.to === to)?.family

// A heading's id is its place in the saved layout, so re-reading the same
// layout gives the same ids and nothing being typed in is swapped out from
// under the cursor. A group added here gets an id of its own.
let added = 0
const groupRow = (name: string, id = `group:new-${added++}`): Row => ({ kind: 'group', id, name })

function rowsFrom(layout: NavLayout): Row[] {
  // Every page the app has, placed as the layout says — so a page added
  // since the layout was saved shows up in the editor where the menu has
  // put it, not missing.
  const placed = applyNavLayout(NAV_ITEMS, layout)
  const labels = navLabels(layout)
  const item = (to: string): Row => ({ kind: 'item', id: `item:${to}`, to, label: labels[to] ?? '', entry: labels[entryNameKey(to)] ?? '' })
  const rows: Row[] = placed.filter((i) => !i.group).map((i) => item(i.to))
  for (const [n, g] of layout.groups.entries()) {
    rows.push(groupRow(g.name, `group:${n}`))
    for (const i of placed.filter((p) => p.group === g.name)) rows.push(item(i.to))
  }
  return rows
}

function layoutFrom(rows: Row[]): NavLayout {
  const layout: NavLayout = { top: [], groups: [] }
  const labels: Record<string, string> = {}
  for (const row of rows) {
    if (row.kind === 'group') {
      layout.groups.push({ name: row.name.trim() || 'Untitled', items: [] })
      continue
    }
    // Only a name that differs from the app's is kept: retyping the
    // original is the same as resetting it.
    const name = row.label.trim()
    if (name && name !== defaultLabel(row.to)) labels[row.to] = name
    // The entry's name the same way: kept only where it differs from what
    // the menu would have said anyway.
    const entry = row.entry.trim()
    if (HOSTS.has(row.to) && entry && entry !== (familyName(row.to) ?? (name || defaultLabel(row.to)))) labels[entryNameKey(row.to)] = entry
    if (layout.groups.length === 0) layout.top.push(row.to)
    else layout.groups[layout.groups.length - 1].items.push(row.to)
  }
  if (Object.keys(labels).length > 0) layout.labels = labels
  return layout
}

/** The rows of one group: its heading and the pages up to the next heading. */
function blockOf(rows: Row[], index: number): [number, number] {
  let end = index + 1
  while (end < rows.length && rows[end].kind === 'item') end++
  return [index, end]
}

const defaultLabel = (to: string) => NAV_ITEMS.find((i) => i.to === to)?.label ?? to

const levelShort = (level: AccessLevel) => ACCESS_LEVELS.find((l) => l.value === level)?.short ?? level

export function NavLayoutCard() {
  // The room's own row (0277): Admins out of the box.
  const isAdmin = usePermissions().can('settings.menu')
  // Who each page is open to, beside its name: the church's own choice,
  // as the grid holds it (0215).
  const settings = useAppSettings()
  const access = usePageLevels()
  const queryClient = useQueryClient()
  const errorText = useErrorText()
  const query = useQuery({ queryKey: NAV_LAYOUT_KEY, queryFn: fetchNavLayout, enabled: isAdmin })
  const saved = useMemo(() => query.data ?? defaultNavLayout(NAV_ITEMS), [query.data])

  // The saved arrangement until somebody starts changing it; their draft
  // after. A fresh copy from the server shows through only while there is
  // no draft, so nothing being edited is swapped out from under them.
  const savedRows = useMemo(() => rowsFrom(saved), [saved])
  const [draft, setDraft] = useState<Row[] | null>(null)
  const rows = draft ?? savedRows
  const dirty = draft !== null
  const [error, setError] = useState<string | null>(null)
  const [note, setNote] = useState<string | null>(null)
  // The page whose name is being typed, if any, and what is in the box:
  // its own copy, so clearing the box leaves it clear rather than putting
  // the old name straight back.
  const [naming, setNaming] = useState<string | null>(null)
  const [typed, setTyped] = useState('')

  const change = (next: Row[]) => {
    setDraft(next)
    setNote(null)
  }

  const byId = new Map(rows.map((r) => [r.id, r]))
  const { ordered, handleProps, rowProps } = useDragReorder(
    rows.map((r) => r.id),
    (ids) => change(ids.map((id) => byId.get(id)!)),
  )

  const save = useMutation({
    mutationFn: (layout: NavLayout | null) => saveNavLayout(layout),
    onSuccess: (_d, layout) => {
      setError(null)
      setDraft(null)
      setNote(layout ? 'Saved — everybody’s menu now looks like this.' : 'Back to the app’s own menu.')
      return queryClient.invalidateQueries({ queryKey: NAV_LAYOUT_KEY })
    },
    onError: (err: unknown) => setError(errorText(err, 'Could not save the menu.')),
  })

  if (!isAdmin) return null

  const nameOf = (row: Row) => (row.kind === 'item' && row.label.trim()) || (row.kind === 'item' ? defaultLabel(row.to) : '')
  const iconOf = (to: string) => NAV_ITEMS.find((i) => i.to === to)?.icon
  const names = rows.filter((r) => r.kind === 'group').map((r) => (r as { name: string }).name.trim().toLowerCase())
  const duplicate = names.some((n, i) => names.indexOf(n) !== i)
  // Two pages called the same thing could not be told apart in the dock.
  const pageNames = rows.filter((r) => r.kind === 'item').map((r) => nameOf(r).trim().toLowerCase())
  const samePageName = pageNames.some((n, i) => pageNames.indexOf(n) !== i)
  // What the menu calls an entry that holds tabs: the church's name for
  // it, or the app's, or failing both the page's own.
  const entryDefault = (row: Row) => (row.kind === 'item' ? (familyName(row.to) ?? nameOf(row) ?? '') : '')
  const entryOf = (row: Row) => (row.kind === 'item' && row.entry.trim()) || entryDefault(row)
  // And two entries called the same thing could not be told apart either:
  // the menu as somebody who may open everything sees it, a tab not being
  // an entry and a page with tabs going by its entry's name.
  const entryNames = rows
    .filter((r) => r.kind === 'item' && !NAV_ITEMS.find((i) => i.to === r.to)?.tab)
    .map((r) => (r.kind === 'item' && HOSTS.has(r.to) ? entryOf(r) : nameOf(r)).trim().toLowerCase())
  const sameEntryName = !samePageName && entryNames.some((n, i) => entryNames.indexOf(n) !== i)

  const moveGroup = (index: number, direction: -1 | 1) => {
    const [start, end] = blockOf(ordered.map((id) => byId.get(id)!), index)
    const list = ordered.map((id) => byId.get(id)!)
    const block = list.slice(start, end)
    const rest = [...list.slice(0, start), ...list.slice(end)]
    // Find the neighbouring group's heading in what is left.
    const headings = rest.map((r, i) => (r.kind === 'group' ? i : -1)).filter((i) => i >= 0)
    const before = headings.filter((i) => i < start)
    let at: number
    if (direction === -1) {
      if (before.length === 0) return
      at = before[before.length - 1]
    } else {
      const after = headings.filter((i) => i >= start)
      if (after.length === 0) return
      at = blockOf(rest, after[0])[1]
    }
    change([...rest.slice(0, at), ...block, ...rest.slice(at)])
  }

  const rename = (id: string, name: string) =>
    change(rows.map((r) => (r.id === id && r.kind === 'group' ? { ...r, name } : r)))

  const remove = (id: string) => change(rows.filter((r) => r.id !== id))

  const renamePage = (id: string, label: string) =>
    change(rows.map((r) => (r.id === id && r.kind === 'item' ? { ...r, label } : r)))

  const renameEntry = (id: string, entry: string) =>
    change(rows.map((r) => (r.id === id && r.kind === 'item' ? { ...r, entry } : r)))

  return (
    <section id="menu" className="w-full scroll-mt-24 rounded-[var(--radius-card)] bg-surface-lowest p-6 hairline">
      {/* Past a heading puts a page in that group; above the first
          heading puts it at the top with no heading, like Dashboard. A
          group moves with its arrows, taking its pages along. */}
      <p className="text-body-sm text-on-surface-variant">
        Drag a page by its grip to move it, or rename it — the new name shows in the menu, the search box and
        on the page itself. A page that holds others as tabs has a second name, for its entry in the menu. Who can
        open each page does not change.
      </p>

      <QueryState isLoading={notRead(query)} error={query.error}>
        <ul className="mt-4 flex flex-col gap-1" aria-label="Menu arrangement">
          {ordered.map((id, index) => {
            const row = byId.get(id)
            if (!row) return null
            if (row.kind === 'group') {
              const [, end] = blockOf(ordered.map((x) => byId.get(x)!), index)
              const empty = end === index + 1
              const isFirst = !ordered.slice(0, index).some((x) => byId.get(x)?.kind === 'group')
              const isLast = !ordered.slice(index + 1).some((x) => byId.get(x)?.kind === 'group')
              return (
                <li
                  key={row.id}
                  {...rowProps(row.id)}
                  // The arrows and the cross go under the name before it is squeezed to "Servin" on a small phone.
                  className="mt-3 flex flex-wrap items-center justify-end gap-1 rounded-[var(--radius-chip)] bg-surface-muted px-1.5 py-1.5 hairline"
                >
                  <input
                    value={row.name}
                    onChange={(e) => rename(row.id, e.target.value.slice(0, 40))}
                    aria-label="Group name"
                    className={`${inputClasses} min-w-[10rem] flex-1 px-3 py-2 text-body-md font-medium`}
                  />
                  {/* Together, so they move under the name as one. */}
                  <span className="flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      disabled={isFirst}
                      onClick={() => moveGroup(index, -1)}
                      aria-label={`Move ${row.name} up`}
                      className="tap-square shrink-0 rounded-full px-1.5 text-on-surface-variant hover:text-on-surface disabled:opacity-30"
                    >
                      ↑
                    </button>
                    <button
                      type="button"
                      disabled={isLast}
                      onClick={() => moveGroup(index, 1)}
                      aria-label={`Move ${row.name} down`}
                      className="tap-square shrink-0 rounded-full px-1.5 text-on-surface-variant hover:text-on-surface disabled:opacity-30"
                    >
                      ↓
                    </button>
                    <button
                      type="button"
                      disabled={!empty}
                      title={empty ? undefined : 'Move its pages out first'}
                      onClick={() => remove(row.id)}
                      aria-label={`Remove group ${row.name}`}
                      className="tap-square inline-flex shrink-0 items-center justify-center rounded-full px-2 text-on-surface-faint hover:text-error disabled:opacity-30"
                    >
                      <CloseIcon aria-hidden="true" width={16} height={16} />
                    </button>
                  </span>
                </li>
              )
            }
            const Icon = iconOf(row.to)
            const item = NAV_ITEMS.find((i) => i.to === row.to)
            const original = defaultLabel(row.to)
            const host = item?.within ? rows.find((r) => r.kind === 'item' && r.to === item.within) : undefined
            const renamed = !!row.label.trim() && row.label.trim() !== original
            const entryRenamed = HOSTS.has(row.to) && !!row.entry.trim() && row.entry.trim() !== entryDefault(row)
            const level = item ? levelOf(item.to, access, settings.issues_raise_scope) : 'everyone'
            return (
              <li
                key={row.id}
                {...rowProps(row.id)}
                className="flex min-h-11 items-center gap-3 rounded-[var(--radius-chip)] px-2 text-body-md text-on-surface"
              >
                <DragHandle label={nameOf(row)} {...handleProps(row.id)} />
                {Icon && <Icon className="shrink-0" width={18} height={18} />}
                {naming === row.id ? (
                  <input
                    autoFocus
                    value={typed}
                    placeholder={original}
                    onChange={(e) => {
                      const next = e.target.value.slice(0, NAV_LABEL_MAX)
                      setTyped(next)
                      renamePage(row.id, next)
                    }}
                    onBlur={() => setNaming(null)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === 'Escape') setNaming(null)
                    }}
                    aria-label={`Name for ${original}`}
                    className={`${inputClasses} min-w-0 flex-1 px-3 py-1.5`}
                  />
                ) : (
                  <span className="flex min-w-0 flex-1 flex-col py-1">
                    {/* A page's name is what this card is for: it wraps, it is never cut. */}
                    <span className="break-words">{nameOf(row)}</span>
                    {renamed && <span className="break-words text-label-sm text-on-surface-faint">was {original}</span>}
                    {/* A page reached from inside another is not a second entry beside it (lib/navItems). */}
                    {host && (
                      <span className="break-words text-label-sm text-on-surface-faint">
                        {item?.tab
                          ? `A tab of ${nameOf(host)}. In the menu on its own only for somebody ${nameOf(host)} is closed to.`
                          : `Opens from ${nameOf(host)}. In the menu only for somebody ${nameOf(host)} is closed to.`}
                      </span>
                    )}
                    {/* And the page that holds tabs says what the menu calls
                        them together, which is a name of its own to change. */}
                    {HOSTS.has(row.to) &&
                      (naming === `${row.id}#entry` ? (
                        <input
                          autoFocus
                          value={typed}
                          placeholder={entryDefault(row)}
                          onChange={(e) => {
                            const next = e.target.value.slice(0, NAV_LABEL_MAX)
                            setTyped(next)
                            renameEntry(row.id, next)
                          }}
                          onBlur={() => setNaming(null)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === 'Escape') setNaming(null)
                          }}
                          aria-label={`Menu name for ${nameOf(row)} and its tabs`}
                          className={`${inputClasses} mt-1 min-w-0 px-3 py-1.5`}
                        />
                      ) : (
                        <span className="flex flex-wrap items-center gap-x-2 text-label-sm text-on-surface-faint">
                          <span className="break-words">
                            In the menu as {entryOf(row)}, with its tabs.
                            {entryRenamed && ` Was ${entryDefault(row)}.`}
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              setTyped(entryOf(row))
                              setNaming(`${row.id}#entry`)
                            }}
                            aria-label={`Rename the menu entry ${entryOf(row)}`}
                            className="tap rounded-full text-label-sm text-accent-blue-soft hover:text-on-surface"
                          >
                            Rename entry
                          </button>
                          {entryRenamed && (
                            <button
                              type="button"
                              onClick={() => renameEntry(row.id, '')}
                              aria-label={`Call the entry ${entryDefault(row)} again`}
                              title={`Call the entry ${entryDefault(row)} again`}
                              className="tap-square inline-flex items-center justify-center rounded-full px-1.5 text-on-surface-faint hover:text-on-surface"
                            >
                              <UndoIcon aria-hidden="true" width={16} height={16} />
                            </button>
                          )}
                        </span>
                      ))}
                    {/* On a phone the row has no room for the name and who-may-open side by side. */}
                    {level !== 'everyone' && (
                      <span className="font-mono text-label-sm text-on-surface-faint sm:hidden">{levelShort(level)}</span>
                    )}
                  </span>
                )}
                {level !== 'everyone' && (
                  <span className={`shrink-0 font-mono text-label-sm text-on-surface-faint ${naming === row.id ? '' : 'max-sm:hidden'}`}>
                    {levelShort(level)}
                  </span>
                )}
                {naming !== row.id && (
                  <button
                    type="button"
                    onClick={() => {
                      setTyped(row.label || original)
                      setNaming(row.id)
                    }}
                    aria-label={`Rename ${nameOf(row)}`}
                    className="tap shrink-0 rounded-full px-2 text-label-sm text-accent-blue-soft hover:text-on-surface"
                  >
                    Rename
                  </button>
                )}
                {renamed && naming !== row.id && (
                  <button
                    type="button"
                    onClick={() => renamePage(row.id, '')}
                    aria-label={`Call it ${original} again`}
                    title={`Call it ${original} again`}
                    className="tap-square inline-flex shrink-0 items-center justify-center rounded-full px-1.5 text-on-surface-faint hover:text-on-surface"
                  >
                    <UndoIcon aria-hidden="true" width={16} height={16} />
                  </button>
                )}
              </li>
            )
          })}
        </ul>

        <div className="mt-4">
          <ActionButton size="sm" tone="ghost" glyph="+" onClick={() => change([...rows, groupRow('New group')])}>
            Add group
          </ActionButton>
        </div>

        {duplicate && (
          <p className="mt-3 text-body-sm text-error">Two groups have the same name — give each its own.</p>
        )}
        {samePageName && (
          <p className="mt-3 text-body-sm text-error">Two pages have the same name — give each its own.</p>
        )}
        {sameEntryName && (
          <p className="mt-3 text-body-sm text-error">Two entries in the menu have the same name — give each its own.</p>
        )}
        {error && (
          <p className="mt-3 rounded-[var(--radius-chip)] bg-error-container px-3 py-2 text-body-sm text-on-error-container">
            {error}
          </p>
        )}

        <div className="mt-5 flex flex-wrap items-center gap-3">
          <ActionButton disabled={!dirty || duplicate || samePageName || sameEntryName || save.isPending} onClick={() => save.mutate(layoutFrom(rows))}>
            {save.isPending ? 'Saving…' : 'Save menu'}
          </ActionButton>
          {dirty && (
            <ActionButton tone="ghost" onClick={() => setDraft(null)}>
              Undo changes
            </ActionButton>
          )}
          {query.data && !dirty && (
            <ActionButton tone="ghost" disabled={save.isPending} onClick={() => save.mutate(null)}>
              Use the app’s own menu
            </ActionButton>
          )}
          {note && <p className="text-body-sm text-accent-green-soft">{note}</p>}
        </div>
      </QueryState>
    </section>
  )
}
