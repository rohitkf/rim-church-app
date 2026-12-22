import { type FormEvent, useMemo, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { supabase } from '../lib/supabaseClient'
import { QueryState } from './QueryState'
import { fetchDepartmentRoles, fetchRoleChecklistItems, fetchRoleGroups } from '../lib/queries'
import { useErrorText } from '../lib/useErrorText'
import { isCoordinatorRole } from '../lib/useTeamCoordinator'
import { useDragReorder } from '../lib/useDragReorder'
import { PHASES, byPhase } from '../lib/checklistPhase'
import { suggestChecklistItems } from '../lib/checklistSuggestions'
import { itemsToCopy, rolesWithChecklists } from '../lib/copyChecklist'
import { arrangeRoles, reorderWithinGroup, UNGROUPED_LABEL, type RenderedGroup } from '../lib/roleGroups'
import type {
  ChecklistPhase,
  DepartmentRole,
  DepartmentRoleGroup,
  RoleChecklistItem,
} from '../lib/types'
import { DragHandle } from './DragHandle'
import { Chevron } from './Collapsible'
import { ActionButton, Field, Overlay, Pill, inputClasses } from './Surface'
import { Select } from './Select'
import { useConfirmAction } from './ConfirmAction'
import { RolePermanentsLine, RolePermanentsPanel } from './RolePermanents'
import { useRolePermanents } from '../lib/useRolePermanents'
import { ROLE_PERMANENTS_KEY, fetchTeamPeople, madeWords, setRolePermanent } from '../lib/rolePermanents'
import { showToast } from '../lib/toast'

/**
 * The roles this team fills at a service. These are the options the Team
 * Rota offers when assigning someone, so this list is the single place
 * they're defined.
 */
/** The standing checklist for one role: what the person holding it must
 * do at every service. Whoever holds the role in the Team Rota works this
 * list on the Checklists page. */
function RoleChecklistEditor({
  roleId,
  departmentId,
  canManage,
  phase,
  roleNames,
}: {
  roleId: string
  departmentId: string
  canManage: boolean
  phase: ChecklistPhase
  /** Role id → name, for saying which role a suggestion came from. */
  roleNames: Map<string, string>
}) {
  const errorText = useErrorText()
  const queryClient = useQueryClient()
  const [label, setLabel] = useState('')
  const [error, setError] = useState<string | null>(null)
  // The line being reworded, and what it is being reworded to.
  const [editingId, setEditingId] = useState<string | null>(null)
  const [draft, setDraft] = useState('')
  const { ask, dialog } = useConfirmAction()

  const itemsQuery = useQuery({
    queryKey: ['role-checklist-items', [departmentId]],
    queryFn: () => fetchRoleChecklistItems([departmentId]),
  })
  const items = byPhase(
    (itemsQuery.data ?? []).filter((i) => i.role_id === roleId),
    phase,
  )

  const invalidate = () => queryClient.invalidateQueries({ queryKey: ['role-checklist-items'] })

  // What the team's other roles already call this job. Camera Operator 1
  // and Camera Operator 2 check the same batteries; typing it out twice is
  // slower and ends in two nearly-identical lines that read as two jobs.
  const suggestions = useMemo(
    () =>
      suggestChecklistItems({
        items: itemsQuery.data ?? [],
        roleNames,
        roleId,
        phase,
        query: label,
      }),
    [itemsQuery.data, roleNames, roleId, phase, label],
  )

  const addItem = useMutation({
    mutationFn: async (text: string) => {
      const { error } = await supabase.from('department_role_checklist_items').insert({
        role_id: roleId,
        department_id: departmentId,
        label: text,
        phase,
        /*
         * After the last one, by the number it carries rather than by how
         * many there are.
         *
         * Those are the same only while a list is numbered from zero with
         * no gaps. A list numbered from one, or one with a gap left by a
         * deleted line, makes the count land on top of the last item — and
         * two rows holding the same number sort wherever the database
         * feels like putting them, which is how a new line ended up
         * second from bottom.
         */
        sort_order: items.reduce((highest, i) => Math.max(highest, i.sort_order), -1) + 1,
      })
      if (error) throw error
    },
    onSuccess: () => {
      setLabel('')
      setError(null)
      invalidate()
    },
    onError: (err: unknown) => setError(errorText(err, 'Could not add that item.')),
  })

  /*
   * Rewording a line that is already there.
   *
   * A checklist gets written once and then corrected for years — a step
   * turns out to mean something more specific, or the kit it names gets
   * replaced. Without this the only way to fix a word was to delete the
   * line and type it again, which loses the item's id and with it every
   * tick recorded against it on past services.
   */
  const renameItem = useMutation({
    mutationFn: async ({ id, text }: { id: string; text: string }) => {
      const { error } = await supabase
        .from('department_role_checklist_items')
        .update({ label: text })
        .eq('id', id)
      if (error) throw error
    },
    onSuccess: () => {
      setEditingId(null)
      setError(null)
      invalidate()
    },
    onError: (err: unknown) => setError(errorText(err, 'Could not change that item.')),
  })

  /*
   * Optional (0259): a line worth writing down that is not owed every
   * service. It stays out of the team's readiness until the person holding
   * the role ticks it, and counts like any other line from then on.
   */
  const setOptional = useMutation({
    mutationFn: async ({ id, optional }: { id: string; optional: boolean }) => {
      const { error } = await supabase
        .from('department_role_checklist_items')
        .update({ optional })
        .eq('id', id)
      if (error) throw error
    },
    onSuccess: () => {
      setError(null)
      invalidate()
    },
    onError: (err: unknown) => setError(errorText(err, 'Could not change that item.')),
  })

  const deleteItem = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('department_role_checklist_items').delete().eq('id', id)
      if (error) throw error
    },
    onSuccess: invalidate,
    onError: (err: unknown) => setError(errorText(err, 'Could not delete that item.')),
  })

  const reorder = useMutation({
    mutationFn: async (ids: string[]) => {
      const { error } = await supabase.rpc('reorder_role_checklist_items', { role: roleId, ids })
      if (error) throw error
    },
    onSuccess: () => {
      setError(null)
      invalidate()
    },
    onError: (err: unknown) => setError(errorText(err, 'Could not reorder the checklist.')),
  })

  const byId = new Map(items.map((i) => [i.id, i]))
  // The order the list is drawn in, which during a drag is ahead of what
  // the database has been told.
  const { ordered, handleProps, rowProps } = useDragReorder(
    items.map((i) => i.id),
    (ids) => reorder.mutate(ids),
    { enabled: canManage },
  )

  return (
    <div className="mt-2.5">
      {items.length === 0 ? (
        <p className="rounded-[var(--radius-chip)] px-2 py-1.5 text-label-sm text-on-surface-faint">
          Nothing here yet.
        </p>
      ) : (
        <ul className="flex flex-col gap-1">
          {ordered.map((id) => {
            const item = byId.get(id)
            if (!item) return null
            const editing = editingId === item.id
            const save = () => {
              const text = draft.trim()
              // Saving it unchanged, or emptied, is the same as not saving:
              // an empty checklist line is not a line.
              if (!text || text === item.label) return setEditingId(null)
              renameItem.mutate({ id: item.id, text })
            }

            if (editing) {
              return (
                <li
                  key={item.id}
                  className="rounded-[var(--radius-chip)] bg-surface-lowest px-2 py-1.5 hairline"
                >
                  <input
                    value={draft}
                    onChange={(e) => setDraft(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault()
                        save()
                      }
                      if (e.key === 'Escape') setEditingId(null)
                    }}
                    autoFocus
                    aria-label={`Reword: ${item.label}`}
                    className="w-full bg-transparent text-body-sm text-on-surface focus:outline-none"
                  />
                  <div className="mt-1.5 flex items-center gap-2">
                    <button
                      type="button"
                      disabled={renameItem.isPending || !draft.trim()}
                      onClick={save}
                      className="tap shrink-0 rounded-full bg-raised px-3 py-1 text-label-sm font-medium text-on-surface hairline transition-colors hover:bg-surface-container disabled:opacity-40"
                    >
                      Save
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingId(null)}
                      className="shrink-0 text-label-sm text-on-surface-faint hover:text-accent-blue-soft hover:underline"
                    >
                      Cancel
                    </button>
                  </div>
                </li>
              )
            }

            /*
             * The line gets the width; what can be done to it goes
             * underneath until there is room beside it.
             *
             * Sharing one row, a drag handle on the left and two actions
             * on the right left the sentence about half the column — so
             * "Adjust the confidence monitor brightness so it does not
             * show on the main TV" came out five words tall. Sixteen of
             * those is a wall. Stacked, most lines fit in one or two, and
             * the list is shorter overall despite the extra row.
             */
            return (
              <li
                key={item.id}
                {...rowProps(item.id)}
                /* A grid, so the second row starts exactly where the
                   sentence does without anybody having to guess the width
                   of a drag handle. Three columns throughout: on a phone
                   the third is empty and collapses, and the actions drop
                   to a row of their own under the words. */
                className="grid grid-cols-[auto_1fr_auto] items-start gap-x-1.5 gap-y-1 rounded-[var(--radius-chip)] bg-surface-lowest px-2.5 py-2 text-body-sm hairline sm:items-center sm:gap-x-3"
              >
                {canManage && <DragHandle label={item.label} {...handleProps(item.id)} />}
                <span className="min-w-0 text-on-surface [overflow-wrap:anywhere]">
                  {item.label}
                  {item.optional && (
                    <Pill tone="neutral" className="ml-2 align-middle">
                      Optional
                    </Pill>
                  )}
                </span>
                {canManage && (
                  <span className="col-start-2 flex shrink-0 items-center gap-3 sm:col-start-3 sm:row-start-1">
                    <button
                      type="button"
                      disabled={setOptional.isPending}
                      onClick={() => setOptional.mutate({ id: item.id, optional: !item.optional })}
                      aria-pressed={item.optional}
                      aria-label={`${item.optional ? 'Make required' : 'Make optional'}: ${item.label}`}
                      title={
                        item.optional
                          ? 'Counts towards readiness at every service'
                          : 'Only counts towards readiness once the person holding the role ticks it'
                      }
                      className="text-label-sm text-on-surface-faint hover:text-accent-blue-soft hover:underline disabled:opacity-40"
                    >
                      {item.optional ? 'Make required' : 'Make optional'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setDraft(item.label)
                        setEditingId(item.id)
                      }}
                      /* The role itself has an Edit button too. Naming the
                         line keeps the two apart for anybody who cannot
                         see which of them they are on. */
                      aria-label={`Edit: ${item.label}`}
                      className="text-label-sm text-on-surface-faint hover:text-accent-blue-soft hover:underline"
                    >
                      Edit
                    </button>
                    <button
                      aria-label={`Remove: ${item.label}`}
                      onClick={() =>
                        ask({
                          title: 'Remove this checklist line?',
                          body: (
                            <>
                              <strong>{item.label}</strong> comes off this role for every service.
                            </>
                          ),
                          confirmLabel: 'Remove',
                          onConfirm: () => deleteItem.mutate(item.id),
                        })
                      }
                      className="text-label-sm text-on-surface-faint hover:text-error hover:underline"
                    >
                      Remove
                    </button>
                  </span>
                )}
              </li>
            )
          })}
        </ul>
      )}

      {canManage && (
        <form
          onSubmit={(e) => {
            e.preventDefault()
            if (label.trim()) addItem.mutate(label.trim())
          }}
          className="mt-2.5 flex flex-col gap-2 sm:flex-row sm:items-center"
        >
          <input
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            placeholder={
              phase === 'pre'
                ? 'Check batteries, test focus…'
                : phase === 'during'
                  ? 'Start the recording, wide shot for the sermon…'
                  : 'Batteries on charge, cards filed…'
            }
            /* Its own line until there is room beside the button: sharing
               one left the placeholder cut off mid-word. */
            className="w-full min-w-0 rounded-full bg-surface-lowest px-3 py-1.5 text-body-sm text-on-surface hairline placeholder:text-on-surface-faint focus:outline-none focus-visible:shadow-[inset_0_0_0_2px_color-mix(in_oklab,var(--color-primary)_60%,transparent)] sm:flex-1"
          />
          <button
            type="submit"
            disabled={addItem.isPending || !label.trim()}
            className="tap shrink-0 self-start rounded-full bg-raised px-3 py-1.5 text-label-sm font-medium text-on-surface hairline transition-colors hover:bg-surface-container disabled:opacity-40 sm:self-auto"
          >
            Add
          </button>
        </form>
      )}

      {canManage && suggestions.length > 0 && (
        <div className="mt-3 border-t border-border-subtle pt-2.5">
          <div className="font-mono text-label-sm text-on-surface-faint">
            Already on another role
          </div>
          <ul className="mt-1 flex flex-col gap-1">
            {suggestions.map((s) => (
              <li key={s.label}>
                <button
                  type="button"
                  onClick={() => addItem.mutate(s.label)}
                  disabled={addItem.isPending}
                  className="tap flex w-full items-baseline gap-2 rounded-[var(--radius-chip)] bg-surface-lowest px-2 py-1 text-left text-body-sm text-on-surface hover:bg-raised disabled:opacity-50"
                >
                  <span className="min-w-0 break-words">{s.label}</span>
                  {s.usedBy.length > 0 && (
                    <span className="ml-auto shrink-0 text-label-sm text-on-surface-faint">
                      {s.usedBy.length > 2
                        ? `${s.usedBy.length} roles`
                        : s.usedBy.join(', ')}
                    </span>
                  )}
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
      {error && <p className="mt-1 text-label-sm text-error">{error}</p>}

      {dialog}
    </div>
  )
}

/**
 * "Same as Camera Operator 1" — the whole checklist in one go.
 *
 * The suggestions box under each input already saves the typing, but it
 * still asks for one interaction per line, and a role that does the same
 * job as another has one thing to say, not ten. This says it.
 *
 * It copies rather than links, deliberately — see lib/copyChecklist.ts.
 * The copied lines are ordinary items from the moment they land: reorder
 * them, reword them, delete the two that do not apply, add your own. The
 * role it came from neither knows nor cares.
 */
function CopyChecklistFrom({
  roleId,
  departmentId,
  roles,
}: {
  roleId: string
  departmentId: string
  roles: { id: string; name: string }[]
}) {
  const errorText = useErrorText()
  const queryClient = useQueryClient()
  const [error, setError] = useState<string | null>(null)
  const [copied, setCopied] = useState<string | null>(null)
  const [open, setOpen] = useState(false)
  /** The role being copied from, once one is chosen. */
  const [from, setFrom] = useState('')
  /** Which of its lines are coming across. Everything, until told otherwise. */
  const [picked, setPicked] = useState<ReadonlySet<string>>(new Set())

  const itemsQuery = useQuery({
    // Same key the per-phase editors use, so this reads the cache they
    // already filled rather than fetching the team's items a third time.
    queryKey: ['role-checklist-items', [departmentId]],
    queryFn: () => fetchRoleChecklistItems([departmentId]),
  })
  const items = useMemo(() => itemsQuery.data ?? [], [itemsQuery.data])

  const sources = useMemo(
    () => rolesWithChecklists({ items, roles, excludeRoleId: roleId }),
    [items, roles, roleId],
  )

  const copy = useMutation({
    mutationFn: async (fromRoleId: string) => {
      const rows = itemsToCopy({ items, fromRoleId, toRoleId: roleId, onlyItemIds: picked })
      const from = roles.find((r) => r.id === fromRoleId)?.name ?? 'that role'
      // Nothing new to take is a normal outcome, not a failure: it is what
      // copying the same role twice looks like, and saying so is kinder
      // than a silent no-op that reads as a broken button.
      if (rows.length === 0) return { added: 0, from }
      const { error: insertError } = await supabase
        .from('department_role_checklist_items')
        .insert(rows.map((r) => ({ ...r, role_id: roleId, department_id: departmentId })))
      if (insertError) throw insertError
      return { added: rows.length, from }
    },
    onSuccess: ({ added, from: fromRole }) => {
      setError(null)
      setOpen(false)
      setFrom('')
      setPicked(new Set())
      setCopied(
        added === 0
          ? `Nothing new to take from ${fromRole} — this role already has all of it.`
          : `Copied ${added} ${added === 1 ? 'item' : 'items'} from ${fromRole}.`,
      )
      queryClient.invalidateQueries({ queryKey: ['role-checklist-items'] })
    },
    onError: (err: unknown) => {
      setCopied(null)
      setError(errorText(err, 'Could not copy that checklist.'))
    },
  })

  // What the receiving role already has, matched on wording the way the
  // copy itself matches it. A line it already carries is shown in the
  // picker greyed and unticked rather than hidden: "why is that one not
  // coming across" is a fair question and this answers it in place.
  const alreadyHere = useMemo(() => {
    const has = new Set<string>()
    for (const i of items) {
      if (i.role_id === roleId) has.add(`${i.phase}:${i.label.trim().toLowerCase()}`)
    }
    return has
  }, [items, roleId])

  const sourceItems = useMemo(
    () => (from ? items.filter((i) => i.role_id === from) : []),
    [items, from],
  )
  const isDuplicate = (item: RoleChecklistItem) =>
    alreadyHere.has(`${item.phase}:${item.label.trim().toLowerCase()}`)

  function pickRole(nextFrom: string) {
    setFrom(nextFrom)
    setCopied(null)
    setError(null)
    // Select all is the default, because taking the whole list is what
    // somebody opening this came to do; the ticks are for the exception.
    const source = items.filter((i) => i.role_id === nextFrom)
    setPicked(
      new Set(
        source
          .filter((i) => !alreadyHere.has(`${i.phase}:${i.label.trim().toLowerCase()}`))
          .map((i) => i.id),
      ),
    )
  }

  function close() {
    setOpen(false)
    setFrom('')
    setPicked(new Set())
    setError(null)
  }

  const toggleItem = (id: string) =>
    setPicked((current) => {
      const next = new Set(current)
      if (!next.delete(id)) next.add(id)
      return next
    })

  const phaseItems = (phase: ChecklistPhase) => byPhase(sourceItems, phase)
  const allPickedIn = (phase: ChecklistPhase) => {
    const rows = phaseItems(phase).filter((i) => !isDuplicate(i))
    return rows.length > 0 && rows.every((i) => picked.has(i.id))
  }
  const togglePhase = (phase: ChecklistPhase) => {
    const rows = phaseItems(phase).filter((i) => !isDuplicate(i))
    const turnOff = allPickedIn(phase)
    setPicked((current) => {
      const next = new Set(current)
      for (const row of rows) {
        if (turnOff) next.delete(row.id)
        else next.add(row.id)
      }
      return next
    })
  }

  if (sources.length === 0) return null

  const fromName = sources.find((r) => r.id === from)?.name ?? ''

  return (
    /*
     * A button, not a field.
     *
     * It used to be a dropdown sitting open on the page, above the very
     * lists it fills in — the widest, brightest thing in the panel, for
     * something used once in a role's life. And choosing a name did the
     * copy there and then: the whole of another role's checklist landed
     * with no way to say "all of it except that one", which for two roles
     * that are nearly the same is the only interesting case.
     */
    <div className="border-t border-border-subtle pt-3">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
        <ActionButton size="sm" tone="quiet" onClick={() => setOpen(true)}>
          Copy from…
        </ActionButton>
        <span className="text-label-sm text-on-surface-faint">
          Take another role&rsquo;s checklist, all of it or the parts you pick.
        </span>
      </div>
      {copied && <p className="mt-1.5 text-label-sm text-on-surface-variant">{copied}</p>}
      {error && !open && <p className="mt-1.5 text-label-sm text-error">{error}</p>}

      {open && (
        <Overlay onDismiss={close} label="Copy a checklist from another role">
          <div className="w-full max-w-lg rounded-[var(--radius-card)] bg-surface-container p-5 shadow-[var(--shadow-lifted)] sm:p-6">
            <h3 className="text-headline-md">Copy a checklist</h3>
            <p className="mt-1 text-label-md text-on-surface-faint">
              It is a copy: once the lines are here they are this role&rsquo;s, and changing them
              changes nothing anywhere else.
            </p>

            <div className="mt-4">
              <Field required label="Role to copy from">
                <Select
                  value={from}
                  onChange={pickRole}
                  placeholder="Choose a role…"
                  aria-label="Role to copy the checklist from"
                  options={sources.map((r) => ({
                    value: r.id,
                    label: `${r.name} (${r.count})`,
                  }))}
                />
              </Field>
            </div>

            {/* Nothing to tick until there is something to tick: the two
                lists stay away entirely until a role is chosen, rather
                than sitting there greyed out as furniture. */}
            {from && (
              <div className="mt-4 flex flex-col gap-3">
                {PHASES.map((p) => {
                  const rows = phaseItems(p.value)
                  return (
                    <section
                      key={p.value}
                      className="rounded-[var(--radius-chip)] bg-surface-lowest p-3 hairline"
                    >
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-label-sm text-on-surface">
                          {p.label}
                        </span>
                        {rows.some((i) => !isDuplicate(i)) && (
                          <button
                            type="button"
                            onClick={() => togglePhase(p.value)}
                            className="tap ml-auto rounded-full px-2.5 py-1 text-label-sm text-on-surface-variant hairline hover:text-on-surface"
                          >
                            {allPickedIn(p.value) ? 'Select none' : 'Select all'}
                          </button>
                        )}
                      </div>

                      {rows.length === 0 ? (
                        <p className="mt-2 text-label-sm text-on-surface-faint">
                          {fromName} has nothing here.
                        </p>
                      ) : (
                        <ul className="mt-2 flex flex-col gap-1">
                          {rows.map((row) => {
                            const dup = isDuplicate(row)
                            return (
                              <li key={row.id}>
                                <label
                                  className={`flex items-center gap-2.5 rounded-[var(--radius-chip)] px-2 py-1.5 text-body-sm ${
                                    dup ? 'text-on-surface-faint' : 'text-on-surface'
                                  }`}
                                >
                                  <input
                                    type="checkbox"
                                    checked={picked.has(row.id)}
                                    disabled={dup}
                                    onChange={() => toggleItem(row.id)}
                                    className="size-4 shrink-0 accent-[var(--color-primary)]"
                                  />
                                  <span className="min-w-0 break-words">{row.label}</span>
                                  {dup && (
                                    <span className="ml-auto shrink-0 font-mono text-label-sm text-on-surface-faint">
                                      already here
                                    </span>
                                  )}
                                </label>
                              </li>
                            )
                          })}
                        </ul>
                      )}
                    </section>
                  )
                })}
              </div>
            )}

            {error && (
              <p className="mt-3 rounded-[var(--radius-chip)] bg-error-container px-3 py-2 text-body-sm text-on-error-container">
                {error}
              </p>
            )}

            <div className="mt-5 flex flex-wrap items-center justify-end gap-2">
              <button
                type="button"
                onClick={close}
                className="rounded-full px-3 py-1.5 text-label-md text-on-surface-variant hover:text-on-surface"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={!from || picked.size === 0 || copy.isPending}
                onClick={() => copy.mutate(from)}
                className="tap rounded-full bg-primary px-4 py-1.5 text-label-md font-semibold text-on-primary disabled:opacity-40"
              >
                {copy.isPending
                  ? 'Copying…'
                  : `Copy ${picked.size} ${picked.size === 1 ? 'item' : 'items'}`}
              </button>
            </div>
          </div>
        </Overlay>
      )}
    </div>
  )
}

/**
 * Permanent people on a role (0282): who may choose them. Left out, the
 * card neither shows nor fetches them.
 */
export interface RolePermanentsRights {
  /** Whoever arranges this team's rota (rota.assign). */
  canEdit: boolean
  /** The Team Coordinator's, which is a Head's to name: an Admin, the team's Head or Assisting Head. */
  canEditCoordinator: boolean
}

interface RoleRowProps {
  role: DepartmentRole
  departmentId: string
  permanents?: RolePermanentsRights
  /** Add, rename, delete and reorder roles (team.roles). */
  canManage: boolean
  /** Write a role's standing checklist (team.checklists). */
  canChecklists: boolean
  /** Make, rename and remove the groups roles are filed in (team.groups). */
  canGroups: boolean
  roles: DepartmentRole[]
  roleNames: Map<string, string>
  groups: DepartmentRoleGroup[]
  editingId: string | null
  editingName: string
  setEditingId: (id: string | null) => void
  setEditingName: (name: string) => void
  onRename: (id: string, name: string) => void
  onDelete: (id: string) => void
  onMoveToGroup: (id: string, groupId: string | null) => void
  renaming: boolean
  deleting: boolean
  dragHandle?: React.ReactNode
}

/**
 * Held back until the row is pointed at — but only where pointing is a
 * thing that happens.
 *
 * A width breakpoint would have been the easy version and the wrong one: a
 * tablet is wide and has no hover, so Edit and Delete would have been
 * unreachable on it. The query asks the device what it can do rather than
 * how big it is, and anything that cannot hover keeps every control in
 * plain sight. Keyboard focus brings them back either way.
 *
 * Written out in full, twice, rather than built from parts: Tailwind finds
 * classes by reading the source for them, and a name assembled at runtime
 * is a name it never sees — the styles would simply not exist. The
 * underscores are how a space is spelled inside an arbitrary variant;
 * without them the query is invalid CSS and generates nothing at all.
 */
const REVEAL_ON_POINT = {
  role: 'transition-opacity duration-200 ease-[var(--ease-glide)] [@media(hover:hover)_and_(pointer:fine)]:opacity-0 [@media(hover:hover)_and_(pointer:fine)]:group-hover/role:opacity-100 [@media(hover:hover)_and_(pointer:fine)]:group-focus-within/role:opacity-100',
  group:
    'transition-opacity duration-200 ease-[var(--ease-glide)] [@media(hover:hover)_and_(pointer:fine)]:opacity-0 [@media(hover:hover)_and_(pointer:fine)]:group-hover/group:opacity-100 [@media(hover:hover)_and_(pointer:fine)]:group-focus-within/group:opacity-100',
}

/** Something under a role that opens and shuts: words and a chevron, starting where the line does. */
const DISCLOSURE =
  'tap inline-flex items-center gap-1.5 text-label-md font-semibold text-on-surface-variant transition-colors duration-200 hover:text-on-surface'

/** One role: its name, what may be done to it, and its checklist. */
function RoleRow({
  role,
  departmentId,
  canManage,
  canChecklists,
  roles,
  roleNames,
  groups,
  editingId,
  editingName,
  setEditingId,
  setEditingName,
  onRename,
  onDelete,
  onMoveToGroup,
  renaming,
  deleting,
  dragHandle,
  permanents,
}: RoleRowProps) {
  const isCoordinator = isCoordinatorRole(role.name)
  const [showChecklist, setShowChecklist] = useState(false)

  // Who holds this role as a matter of course (0282): one read for the
  // team, shared by every row.
  const [showPermanents, setShowPermanents] = useState(false)
  const permanentsQuery = useRolePermanents(departmentId, !!permanents)
  const permanentPeople = useMemo(
    () => (permanentsQuery.data ?? []).filter((p) => p.role_id === role.id),
    [permanentsQuery.data, role.id],
  )
  const canPermanents = !!permanents && (isCoordinator ? permanents.canEditCoordinator : permanents.canEdit)

  // How long this role's checklist is, said on the toggle and again on
  // each phase. The same query key the editors use, so this is the cache
  // they already filled rather than a third trip for the same rows.
  const checklistQuery = useQuery({
    queryKey: ['role-checklist-items', [departmentId]],
    queryFn: () => fetchRoleChecklistItems([departmentId]),
  })
  const mine = useMemo(
    () => (checklistQuery.data ?? []).filter((i) => i.role_id === role.id),
    [checklistQuery.data, role.id],
  )
  const countFor = (phase: ChecklistPhase) => byPhase(mine, phase).length
  const { ask, dialog } = useConfirmAction()

  if (editingId === role.id) {
    return (
      <form
        onSubmit={(e) => {
          e.preventDefault()
          const name = editingName.trim()
          if (!name || name === role.name) return setEditingId(null)
          onRename(role.id, name)
        }}
        className="flex w-full flex-col gap-3"
      >
        <Field required label="Name">
          <input
            value={editingName}
            onChange={(e) => setEditingName(e.target.value)}
            autoFocus
            className={inputClasses}
          />
        </Field>
        {/* Which family it belongs to, asked here rather than in a
            dropdown on every resting row. A role already sits under its
            group's heading — repeating that heading in a picker beside
            each name said the same thing twice, and it was the widest
            thing in the row. Editing a role is where what it is and where
            it is filed both get decided. */}
        {groups.length > 0 && (
          <Field label="Group">
            <Select
              aria-label={`Group for ${role.name}`}
              value={role.group_id ?? ''}
              onChange={(groupId) => onMoveToGroup(role.id, groupId || null)}
              options={[
                { value: '', label: UNGROUPED_LABEL },
                ...groups.map((g) => ({ value: g.id, label: g.name })),
              ]}
            />
          </Field>
        )}
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton type="submit" size="sm" disabled={renaming}>
            Save
          </ActionButton>
          <ActionButton size="sm" tone="ghost" onClick={() => setEditingId(null)}>
            Cancel
          </ActionButton>
        </div>
      </form>
    )
  }

  return (
    <>
      {/* One line: what the role is called, and — held back until the row
          is pointed at, on a screen wide enough for pointing — what can be
          done to it. Five roles each showing a handle, a picker, two
          coloured links and a disclosure is thirty controls at rest, and
          the card stopped reading as a list of jobs. */}
      <div className="flex w-full flex-wrap items-center justify-between gap-x-2 gap-y-1">
        <span className="flex min-w-0 items-center gap-1.5">
          {dragHandle}
          <span className="min-w-0">
            <span className="block min-w-0 break-words text-body-sm font-medium text-on-surface">
              {role.name}
            </span>
            {permanents && <RolePermanentsLine people={permanentPeople} />}
          </span>
        </span>

        {/* Wraps: with Permanent beside Checklist, Edit and Delete, the four
            are wider than a phone, and a row that will not shrink pushed
            them out past the card's edge.

            On a phone they are always a line of their own, starting under
            the role's name: in by the grip's width and its gap (1.5rem +
            0.375rem). Permanent and Checklist open something under the row,
            so they are drawn as words with a chevron and no box: as
            unfilled buttons their words began a button's padding in, and
            Edit and Delete under them began at the box, so no two things on
            the line started together. Right-aligned, the line fell to a
            line of its own anyway and started under nothing. */}
        <span
          className={`flex min-w-0 max-w-full basis-full flex-wrap items-center gap-x-4 gap-y-2 sm:basis-auto sm:justify-end ${
            dragHandle ? 'pl-[1.875rem] sm:pl-0' : ''
          }`}
        >
          {/* Who is always on it. Offered to whoever may choose them, and
              to anybody once somebody is — to read, not to change. */}
          {permanents && (canPermanents || permanentPeople.length > 0) && (
            <button
              type="button"
              onClick={() => setShowPermanents((was) => !was)}
              aria-expanded={showPermanents}
              className={DISCLOSURE}
            >
              <Chevron open={showPermanents} />
              Permanent
              {permanentPeople.length > 0 && (
                <span className="font-mono text-label-sm text-on-surface-faint">{permanentPeople.length}</span>
              )}
            </button>
          )}
          <button
            type="button"
            onClick={() => setShowChecklist((was) => !was)}
            aria-expanded={showChecklist}
            className={DISCLOSURE}
          >
            <Chevron open={showChecklist} />
            Checklist
            {mine.length > 0 && <span className="font-mono text-label-sm text-on-surface-faint">{mine.length}</span>}
          </button>

          {/* The Team Coordinator is not an ordinary role: whoever the rota
              puts in it can verify this team's checklist, and every team is
              given one. Renaming or deleting it would take that away by
              accident, so it is shown as the fixture it is. */}
          {isCoordinator ? (
            <Pill tone="blue">Built in</Pill>
          ) : (
            canManage && (
              <span className={`flex items-center gap-1.5 ${REVEAL_ON_POINT.role}`}>
                <ActionButton
                  size="sm"
                  tone="quiet"
                  onClick={() => {
                    setEditingId(role.id)
                    setEditingName(role.name)
                  }}
                >
                  Edit
                </ActionButton>
                <ActionButton
                  size="sm"
                  tone="danger-quiet"
                  onClick={() =>
                    ask({
                      title: `Delete the role ${role.name}?`,
                      body: 'Its checklist goes with it, and anyone assigned to it on a future service loses that assignment.',
                      onConfirm: () => onDelete(role.id),
                    })
                  }
                  disabled={deleting}
                >
                  Delete
                </ActionButton>
              </span>
            )
          )}
        </span>
      </div>

      {showPermanents && permanents && (
        <RolePermanentsPanel
          roleId={role.id}
          roleName={role.name}
          departmentId={departmentId}
          people={permanentPeople}
          canEdit={canPermanents}
        />
      )}

      {showChecklist && (
        /*
         * Three lists, not one: the jobs before the doors open, while the
         * service runs, and once everyone has gone are done hours apart,
         * and reading them as a single column means scanning past most of
         * it each time (during the service is 0260).
         *
         * Side by side where there is room. Stacked, the panel was four
         * boxes of equal weight — a copy-from, two phases and a suggestion
         * list — and nothing in it said which was the checklist. The two
         * phases now sit level with each other as the pair they are, in
         * one panel that is plainly the role's, with the shortcut under
         * them rather than over.
         */
        <div className="mt-3 w-full rounded-[var(--radius-card)] bg-surface-lowest/70 p-3 hairline sm:p-4">
          <div className="grid grid-cols-1 gap-3 xl:grid-cols-3">
            {PHASES.map((p) => (
              <section
                key={p.value}
                className="flex flex-col rounded-[var(--radius-chip)] bg-raised/50 p-3"
              >
                <div className="flex items-baseline gap-2">
                  <h4 className="font-mono text-label-sm text-on-surface">
                    {p.label}
                  </h4>
                  <span className="ml-auto shrink-0 font-mono text-label-sm tabular-nums text-on-surface-faint">
                    {countFor(p.value)}
                  </span>
                </div>
                <p className="mt-1 text-label-sm text-on-surface-faint">{p.blurb}</p>
                <RoleChecklistEditor
                  roleId={role.id}
                  departmentId={departmentId}
                  canManage={canChecklists}
                  phase={p.value}
                  roleNames={roleNames}
                />
              </section>
            ))}
          </div>
          {canChecklists && (
            <div className="mt-3">
              <CopyChecklistFrom roleId={role.id} departmentId={departmentId} roles={roles} />
            </div>
          )}
        </div>
      )}

      {dialog}
    </>
  )
}

/**
 * One family of roles, under its heading.
 *
 * Dragging happens inside a section rather than across the whole card:
 * moving Keys 2 above Keys 1 is the ordinary wish, and moving it into
 * Backing Vocals is a change of group, which the dropdown says far more
 * plainly than a drop target ever would.
 */
function RoleGroupSection({
  section,
  onlySection,
  onReorder,
  onRenameGroup,
  onDeleteGroup,
  ...rowProps
}: {
  section: RenderedGroup<DepartmentRole>
  onlySection: boolean
  onReorder: (ids: string[]) => void
  onRenameGroup: (id: string, name: string) => void
  onDeleteGroup: (id: string) => void
} & Omit<RoleRowProps, 'role' | 'dragHandle'>) {
  const [renaming, setRenaming] = useState(false)
  const [draft, setDraft] = useState(section.group?.name ?? '')
  const { ask, dialog } = useConfirmAction()

  const roleById = new Map(section.roles.map((r) => [r.id, r]))
  const { ordered, handleProps, rowProps: dragRowProps } = useDragReorder(
    section.roles.map((r) => r.id),
    onReorder,
    { enabled: rowProps.canManage },
  )

  return (
    <div>
      {/* A team with no groups at all gets no heading: it has done nothing
          wrong, and "Everything else" over the only list on the page would
          be a label for a distinction that does not exist yet. */}
      {!onlySection && (
        <div className="group/group flex flex-wrap items-center justify-between gap-2 pb-1.5">
          {renaming && section.group ? (
            <form
              onSubmit={(e) => {
                e.preventDefault()
                const name = draft.trim()
                if (name && name !== section.group!.name) onRenameGroup(section.group!.id, name)
                setRenaming(false)
              }}
              className="flex flex-1 flex-wrap items-center gap-2"
            >
              <input
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                autoFocus
                aria-label="Group name"
                className={`min-w-0 flex-1 ${inputClasses}`}
              />
              <ActionButton type="submit" size="sm">
                Save
              </ActionButton>
              <ActionButton size="sm" tone="ghost" onClick={() => setRenaming(false)}>
                Cancel
              </ActionButton>
              {/* Getting rid of a family of roles is a decision about the
                  family, so it is asked where the family is being edited
                  — not as a red word standing next to every heading. */}
              <ActionButton
                size="sm"
                tone="danger-quiet"
                onClick={() =>
                  ask({
                    title: `Delete the group ${section.group!.name}?`,
                    body: `The ${section.roles.length} role${section.roles.length === 1 ? '' : 's'} in it are kept — they just stop being filed under this name.`,
                    confirmLabel: 'Delete group',
                    onConfirm: () => onDeleteGroup(section.group!.id),
                  })
                }
              >
                Delete group
              </ActionButton>
            </form>
          ) : (
            <>
              {/* A real heading, not a styled span: this is the structure
                  of the card, and a screen reader should be able to jump
                  between families the way an eye does. */}
              <h3 className="font-mono text-label-sm text-on-surface-variant">
                {section.group?.name ?? UNGROUPED_LABEL}
                <span className="ml-2 text-on-surface-faint">{section.roles.length}</span>
              </h3>
              {rowProps.canGroups && section.group && (
                <ActionButton
                  size="sm"
                  tone="ghost"
                  onClick={() => {
                    setDraft(section.group!.name)
                    setRenaming(true)
                  }}
                  className={REVEAL_ON_POINT.group}
                >
                  Rename
                </ActionButton>
              )}
            </>
          )}
        </div>
      )}

      {section.roles.length === 0 ? (
        <p className="mt-2 text-label-sm text-on-surface-faint">
          Nothing filed here yet — move a role in with its group dropdown.
        </p>
      ) : (
        <ul className="mt-2 flex flex-col gap-2">
          {ordered.map((id) => {
            const role = roleById.get(id)
            if (!role) return null
            return (
              <li
                key={role.id}
                {...dragRowProps(role.id)}
                /* Once this row grew a Checklist block underneath it, it
                   stopped being one line — and `rounded-full` on a tall box
                   draws an ellipse, not a pill. */
                /* Once this row grew a checklist underneath it, it stopped
                   being one line — and `rounded-full` on a tall box draws
                   an ellipse, not a pill. A surface step rather than a
                   hairline: five outlined boxes under a heading is five
                   more lines than the eye needs to see a list. */
                className="group/role flex flex-wrap items-center justify-between gap-x-2 gap-y-1 rounded-[var(--radius-row)] bg-raised px-4 py-2.5"
              >
                <RoleRow
                  {...rowProps}
                  role={role}
                  dragHandle={
                    rowProps.canManage ? (
                      <DragHandle label={role.name} {...handleProps(role.id)} />
                    ) : null
                  }
                />
              </li>
            )
          })}
        </ul>
      )}

      {dialog}
    </div>
  )
}

export function DepartmentRolesCard({
  departmentId,
  canManage,
  canGroups = canManage,
  canChecklists = canManage,
  permanents,
}: {
  departmentId: string
  /** Roles themselves (team.roles). */
  canManage: boolean
  /** Their groups (team.groups). */
  canGroups?: boolean
  /** Their standing checklists (team.checklists). */
  canChecklists?: boolean
  /** Permanent people on a role (0282): who may choose them. Left out, they are not shown. */
  permanents?: RolePermanentsRights
}) {
  const errorText = useErrorText()
  const queryClient = useQueryClient()
  const [newName, setNewName] = useState('')
  // Who the new role's permanent person is, if it is being given one as it is made (0282).
  const [newPermanent, setNewPermanent] = useState('')
  const teamQuery = useQuery({
    queryKey: ['team-people', departmentId],
    queryFn: () => fetchTeamPeople(departmentId),
    enabled: !!permanents?.canEdit && canManage,
  })
  const team = teamQuery.data ?? []
  // The group a new role is filed under; kept after Add, so several roles
  // for one group go in one after another.
  const [newGroupId, setNewGroupId] = useState('')
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editingName, setEditingName] = useState('')
  const [error, setError] = useState<string | null>(null)

  const rolesQuery = useQuery({
    queryKey: ['department-roles', [departmentId]],
    queryFn: () => fetchDepartmentRoles([departmentId]),
  })

  const [newGroup, setNewGroup] = useState('')
  const [addingGroup, setAddingGroup] = useState(false)

  const groupsQuery = useQuery({
    queryKey: ['role-groups', departmentId],
    queryFn: () => fetchRoleGroups(departmentId),
  })
  const groups = useMemo(() => groupsQuery.data ?? [], [groupsQuery.data])

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ['department-roles'] })
    queryClient.invalidateQueries({ queryKey: ['role-groups', departmentId] })
  }

  const addGroup = useMutation({
    mutationFn: async (name: string) => {
      const { error } = await supabase
        .from('department_role_groups')
        .insert({ department_id: departmentId, name })
      if (error) throw error
    },
    onSuccess: () => {
      setNewGroup('')
      setAddingGroup(false)
      setError(null)
      invalidate()
    },
    onError: (err: unknown) => setError(errorText(err, 'Could not add that group.')),
  })

  const renameGroup = useMutation({
    mutationFn: async ({ id, name }: { id: string; name: string }) => {
      const { error } = await supabase.from('department_role_groups').update({ name }).eq('id', id)
      if (error) throw error
    },
    onSuccess: () => {
      setError(null)
      invalidate()
    },
    onError: (err: unknown) => setError(errorText(err, 'Could not rename that group.')),
  })

  const deleteGroup = useMutation({
    // The roles survive: the column is `on delete set null`, so they fall
    // back to the ungrouped list rather than taking their checklists and
    // every rota assignment ever made against them down with the heading.
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('department_role_groups').delete().eq('id', id)
      if (error) throw error
    },
    onSuccess: () => {
      setError(null)
      invalidate()
    },
    onError: (err: unknown) => setError(errorText(err, 'Could not delete that group.')),
  })

  const setRoleGroup = useMutation({
    mutationFn: async ({ id, groupId }: { id: string; groupId: string | null }) => {
      const { error } = await supabase
        .from('department_roles')
        .update({ group_id: groupId })
        .eq('id', id)
      if (error) throw error
    },
    onSuccess: () => {
      setError(null)
      invalidate()
    },
    onError: (err: unknown) => setError(errorText(err, 'Could not move that role.')),
  })

  const addRole = useMutation({
    mutationFn: async ({ name, groupId, permanent }: { name: string; groupId: string | null; permanent: { id: string; name: string } | null }) => {
      const row = { department_id: departmentId, name, group_id: groupId }
      if (!permanent) {
        const { error } = await supabase.from('department_roles').insert(row)
        if (error) throw error
        return null
      }
      // The role and who is always on it, in one go (0282): the role first,
      // because the arrangement is about a role that exists.
      const { data, error } = await supabase.from('department_roles').insert(row).select('id').single()
      if (error) throw error
      try {
        const added = await setRolePermanent((data as { id: string }).id, permanent.id, null)
        return { added, failed: null as unknown }
      } catch (failed) {
        // The role is made; only the second half was refused. Say so, and leave the role.
        return { added: 0, failed }
      }
    },
    onSuccess: (made, { name, permanent }) => {
      setNewName('')
      setNewPermanent('')
      setError(null)
      if (made && permanent) {
        if (made.failed) setError(errorText(made.failed, `${name} was added, but ${permanent.name} could not be made permanent on it.`))
        else showToast(madeWords(permanent.name, name, made.added), 'success', 5000)
        queryClient.invalidateQueries({ queryKey: ROLE_PERMANENTS_KEY })
        queryClient.invalidateQueries({ queryKey: ['rota'] })
      }
      invalidate()
    },
    onError: (err: unknown) => setError(errorText(err, 'Could not add that role.')),
  })

  const renameRole = useMutation({
    mutationFn: async ({ id, name }: { id: string; name: string }) => {
      const { error } = await supabase.from('department_roles').update({ name }).eq('id', id)
      if (error) throw error
    },
    onSuccess: () => {
      setEditingId(null)
      setError(null)
      invalidate()
    },
    onError: (err: unknown) => setError(errorText(err, 'Could not rename that role.')),
  })

  const deleteRole = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('department_roles').delete().eq('id', id)
      if (error) throw error
    },
    onSuccess: () => {
      setError(null)
      invalidate()
    },
    onError: (err: unknown) => setError(errorText(err, 'Could not delete that role.')),
  })

  const reorderRoles = useMutation({
    mutationFn: async (ids: string[]) => {
      const { error } = await supabase.rpc('reorder_department_roles', {
        dept: departmentId,
        ids,
      })
      if (error) throw error
    },
    onSuccess: () => {
      setError(null)
      invalidate()
    },
    onError: (err: unknown) => setError(errorText(err, 'Could not reorder the roles.')),
  })

  const roles = rolesQuery.data ?? []
  // Stable across renders so the suggestion list isn't recomputed on every
  // keystroke's re-render of the card around it.
  const roleNames = useMemo(() => new Map(roles.map((r) => [r.id, r.name])), [roles])
  const arranged = useMemo(() => arrangeRoles({ roles, groups }), [roles, groups])
  // A group deleted since it was chosen falls back to none.
  const chosenGroup = groups.some((g) => g.id === newGroupId) ? newGroupId : ''

  function handleAdd(e: FormEvent) {
    e.preventDefault()
    if (!newName.trim()) return
    const permanent = team.find((m) => m.id === newPermanent) ?? null
    addRole.mutate({ name: newName.trim(), groupId: chosenGroup || null, permanent })
  }

  return (
    <section className="rounded-[var(--radius-card)] bg-surface-lowest hairline p-6">
      <h2 className="text-headline-md">Roles</h2>
      <p className="mt-1 text-body-sm text-on-surface-variant">
        The jobs this team fills at a service. These are the options offered when building the Team
        Rota.
        {permanents && ' A role can have permanent people, who are on the rota of every service without being chosen each time.'}
      </p>

      <QueryState
        isLoading={rolesQuery.isLoading}
        error={rolesQuery.error}
        isEmpty={roles.length === 0}
        emptyMessage={canManage ? 'No roles yet — add the first one below.' : 'No roles defined yet.'}
      >
        {/* The Team Coordinator, above everything and outside every group.
            Every team is given one, whoever the rota puts in it can verify
            that team's checklist, and on a team of twenty-four it would
            otherwise be the twelfth name down a list of guitars. */}
        {arranged.coordinator && (
          <div className="mt-4 rounded-[var(--radius-chip)] bg-secondary-container px-3 py-2 ring-1 ring-inset ring-secondary/30">
            <RoleRow
              role={arranged.coordinator}
              departmentId={departmentId}
              canManage={canManage}
              canChecklists={canChecklists}
              canGroups={canGroups}
              roles={roles}
              roleNames={roleNames}
              groups={groups}
              editingId={editingId}
              editingName={editingName}
              setEditingId={setEditingId}
              setEditingName={setEditingName}
              onRename={(id, name) => renameRole.mutate({ id, name })}
              onDelete={(id) => deleteRole.mutate(id)}
              onMoveToGroup={(id, groupId) => setRoleGroup.mutate({ id, groupId })}
              renaming={renameRole.isPending}
              deleting={deleteRole.isPending}
              permanents={permanents}
            />
          </div>
        )}

        <div className="mt-4 flex flex-col gap-5">
          {arranged.sections.map((section) => (
            <RoleGroupSection
              key={section.group?.id ?? 'ungrouped'}
              section={section}
              departmentId={departmentId}
              canManage={canManage}
              canChecklists={canChecklists}
              canGroups={canGroups}
              roles={roles}
              roleNames={roleNames}
              groups={groups}
              onlySection={arranged.sections.length === 1 && !section.group}
              editingId={editingId}
              editingName={editingName}
              setEditingId={setEditingId}
              setEditingName={setEditingName}
              onRename={(id, name) => renameRole.mutate({ id, name })}
              onDelete={(id) => deleteRole.mutate(id)}
              onMoveToGroup={(id, groupId) => setRoleGroup.mutate({ id, groupId })}
              onReorder={(ids) =>
                reorderRoles.mutate(
                  reorderWithinGroup({
                    ...arranged,
                    groupId: section.group?.id ?? null,
                    orderedIds: ids,
                  }),
                )
              }
              onRenameGroup={(id, name) => renameGroup.mutate({ id, name })}
              onDeleteGroup={(id) => deleteGroup.mutate(id)}
              renaming={renameRole.isPending}
              deleting={deleteRole.isPending}
              permanents={permanents}
            />
          ))}
        </div>
      </QueryState>

      {(canManage || canGroups) && (
        /* Adding a role is what this card is for, so its form is the one
           thing standing open at the foot of it. Adding a group is a rarer
           act — a team gets its families once and then lives with them —
           and it was sitting here as a second form of equal weight, under
           a second rule, making the bottom of the card look like a
           settings page. It is a button until it is wanted. */
        <div className="mt-5 flex flex-col gap-3 border-t border-border-subtle pt-5">
          {canManage && (
          <form onSubmit={handleAdd} className="flex flex-wrap items-end gap-2">
            <Field required label="New role" className="min-w-48 flex-1">
              <input
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="Cameraman, Sound Desk, Usher…"
                className={inputClasses}
              />
            </Field>
            {groups.length > 0 && (
              <Field label="Group" className="min-w-40">
                <Select
                  aria-label="Group for the new role"
                  value={chosenGroup}
                  onChange={setNewGroupId}
                  options={[
                    { value: '', label: UNGROUPED_LABEL },
                    ...groups.map((g) => ({ value: g.id, label: g.name })),
                  ]}
                />
              </Field>
            )}
            {/* Who is always on it, chosen as the role is made — the two
                things the Owner asked to be one (0282). Left empty, it is
                a role like any other; more people go on from its row. */}
            {permanents?.canEdit && team.length > 0 && (
              <Field label="Permanent person (optional)" className="min-w-48 flex-1 sm:flex-none sm:basis-64">
                <Select
                  aria-label="Permanent person for the new role"
                  value={newPermanent}
                  onChange={setNewPermanent}
                  options={[{ value: '', label: 'Nobody yet' }, ...team.map((m) => ({ value: m.id, label: m.name }))]}
                />
              </Field>
            )}
            <ActionButton type="submit" disabled={addRole.isPending}>
              {addRole.isPending ? 'Adding…' : 'Add'}
            </ActionButton>
          </form>
          )}

          {!canGroups ? null : addingGroup ? (
            <form
              onSubmit={(e) => {
                e.preventDefault()
                if (newGroup.trim()) addGroup.mutate(newGroup.trim())
              }}
              className="flex flex-wrap items-end gap-2"
            >
              <Field required label="New group" className="min-w-48 flex-1">
                <input
                  value={newGroup}
                  onChange={(e) => setNewGroup(e.target.value)}
                  autoFocus
                  placeholder="Worship Leaders, Backing Vocals, Band…"
                  className={inputClasses}
                />
              </Field>
              <ActionButton type="submit" tone="quiet" disabled={addGroup.isPending}>
                {addGroup.isPending ? 'Adding…' : 'Add group'}
              </ActionButton>
              <ActionButton
                tone="ghost"
                onClick={() => {
                  setNewGroup('')
                  setAddingGroup(false)
                }}
              >
                Cancel
              </ActionButton>
            </form>
          ) : (
            <div>
              <ActionButton
                size="sm"
                tone="ghost"
                onClick={() => setAddingGroup(true)}
                glyph={<span aria-hidden="true">+</span>}
              >
                Add a group
              </ActionButton>
            </div>
          )}
        </div>
      )}

      {error && (
        <p className="mt-2 rounded-[var(--radius-chip)] bg-error-container px-3 py-2 text-body-sm text-on-error-container">{error}</p>
      )}
    </section>
  )
}
