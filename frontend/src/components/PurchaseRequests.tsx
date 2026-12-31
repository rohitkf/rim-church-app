import { type FormEvent, type ReactNode, useMemo, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { z } from 'zod'
import { supabase } from '../lib/supabaseClient'
import { useAuth } from '../auth/AuthContext'
import { usePermissions } from '../lib/usePermissions'
import { useErrorText } from '../lib/useErrorText'
import { ActionButton, ActionLink, Field, Overlay, SegmentedControl, inputClasses } from './Surface'
import { Select } from './Select'
import { NumberDial } from './NumberDial'
import { QueryState } from './QueryState'
import { notRead } from '../lib/notRead'
import { TeamMark } from './TeamMark'
import { teamWash } from '../lib/teamGradient'
import { useTeamStyle } from '../lib/useTeamStyle'
import { inventoryCategorySchema, type InventoryCategory } from '../lib/types'
import { useConfirmAction } from './ConfirmAction'
import { PurchaseRequestForm } from './PurchaseRequestForm'
import { deletePurchase } from '../lib/purchases'
import { PlainRefusal } from '../lib/humanError'
import { showToast } from '../lib/toast'
import { categoryOptions } from '../lib/inventoryCategories'
import { valueHint } from '../lib/inventory'
import {
  type RequestDraft,
  type TeamGroup,
  STEP_LABEL,
  draftFrom,
  groupByTeam,
  draftToRow,
  emptyDraft,
  fetchRequests,
  type PurchaseRequest,
} from '../lib/purchaseRequest'
import { Named } from './Named'
import { DeclineWithReason } from './DeclineWithReason'


const money = (value: number | string | null | undefined) =>
  value == null || value === '' ? null : `£${Number(value).toFixed(2)}`

const STATUS_TONE: Record<PurchaseRequest['status'], string> = {
  requested: 'bg-accent-orange/15 text-accent-orange-soft',
  approved: 'bg-secondary/15 text-accent-blue-soft',
  declined: 'bg-error-container text-on-error-container',
  purchased: 'bg-accent-green/15 text-accent-green-soft',
}

/** Sent to be bought and not there yet, or agreed before a purchase went in steps (0417). */
const onItsWay = (r: PurchaseRequest) => (r.step ? r.step !== 'bought' && r.step !== 'declined' : r.status === 'approved')


/**
 * The shelves the team has, so a request can say which one it is for.
 *
 * The same query the inventory page runs, under the same key, so opening
 * one after the other costs nothing.
 */
function useCategories(departmentId: string | null) {
  const query = useQuery({
    queryKey: ['inventory-categories', departmentId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('inventory_categories')
        .select('id, department_id, name, sort_order')
        .eq('department_id', departmentId!)
      if (error) throw error
      return z.array(inventoryCategorySchema).parse(data)
    },
    enabled: !!departmentId,
  })
  return query.data ?? []
}

/**
 * The things not bought yet.
 *
 * "We need another radio mic" is said in a corridor and remembered by whoever
 * heard it. Here it is written down, it goes to the person who can say yes,
 * and once it has actually been bought it becomes an inventory item — so the
 * wishlist and the shelf are the same list at two points in time, and the
 * money already spent and the money still asked for can be read together.
 *
 * Buying it is a purchase request's (0417): a wish is turned into one here,
 * and from then on it is on the Purchase Requests page, where its price is
 * checked and it is approved and bought. Here it only says how far it is.
 *
 * On a team's page it is that team's list. On the inventory index an Admin
 * sees every team's, because "what is everyone asking for" is an Admin's
 * question and nobody else's.
 */
export function PurchaseRequests({
  departmentId,
  departmentName,
}: {
  /** A team's own list, or null for every team's. */
  departmentId: string | null
  departmentName?: string
}) {
  const { session } = useAuth()
  // Asking and answering are the church's to grant (Settings › Access & Privileges).
  const { can } = usePermissions()
  const errorText = useErrorText()
  const queryClient = useQueryClient()
  const [error, setError] = useState<string | null>(null)
  const [asking, setAsking] = useState(false)
  const [editing, setEditing] = useState<PurchaseRequest | null>(null)
  const [sending, setSending] = useState<PurchaseRequest | null>(null)
  const [showDecided, setShowDecided] = useState(false)

  const requestsQuery = useQuery({
    queryKey: ['purchase-requests', departmentId],
    queryFn: () => fetchRequests(departmentId),
  })

  const refresh = () => queryClient.invalidateQueries({ queryKey: ['purchase-requests'] })
  const mayDecide = (row: PurchaseRequest) => can('inv.purchase_decide', { departmentId: row.department_id })
  const mayAsk = !!departmentId && can('inv.purchase_ask', { departmentId })

  const ask = useMutation({
    mutationFn: async (draft: RequestDraft) => {
      if (!departmentId) throw new PlainRefusal('Pick a team to ask on behalf of.')
      const { error: insertError } = await supabase.from('purchase_requests').insert({
        department_id: departmentId,
        requested_by: session!.user.id,
        ...draftToRow(draft),
      })
      if (insertError) throw insertError
    },
    onSuccess: () => {
      setAsking(false)
      setError(null)
      refresh()
    },
    onError: (err: unknown) => setError(errorText(err, 'Could not send that request.')),
  })

  /**
   * Correcting a request.
   *
   * Somebody types the wrong model number, or the price they guessed at
   * turns out to be double. Without this the only way to fix it was to
   * delete the request and write it again, which lost who asked and when.
   * Who may is the database's answer, not this form's: whoever asked while
   * nobody has answered yet, and a Head or an Admin at any point.
   */
  const edit = useMutation({
    mutationFn: async ({ id, draft }: { id: string; draft: RequestDraft }) => {
      const { error: updateError } = await supabase
        .from('purchase_requests')
        .update(draftToRow(draft))
        .eq('id', id)
      if (updateError) throw updateError
    },
    onSuccess: () => {
      setEditing(null)
      setError(null)
      refresh()
    },
    onError: (err: unknown) => setError(errorText(err, 'Could not save those changes.')),
  })

  const decline = useMutation({
    mutationFn: async ({ id, reason }: { id: string; reason: string }) => {
      // The reason is whoever declines's to give (0465): it is kept on the wish, where whoever asked reads it.
      const { error: updateError } = await supabase
        .from('purchase_requests')
        .update({ status: 'declined', ...(reason ? { decision_note: reason } : {}) })
        .eq('id', id)
      if (updateError) throw updateError
    },
    onSuccess: () => { setError(null); refresh() },
    onError: (err: unknown) => setError(errorText(err, 'Could not save that decision.')),
  })

  /**
   * Taking it back off the list. A request is a sentence somebody wrote, and
   * changing your mind about needing something is not an event worth keeping
   * a record of — so this really deletes rather than marking it withdrawn.
   * The database decides who may: whoever asked, while nobody has answered
   * yet, and a Head or an Admin at any point.
   */
  const remove = useMutation({
    mutationFn: deletePurchase,
    onSuccess: () => { setError(null); refresh() },
    onError: (err: unknown) => setError(errorText(err, 'Could not remove that request.')),
  })

  const rows = requestsQuery.data ?? []
  // Three lists, not one: what is still being asked for, what has been sent
  // to be bought, and what is settled either way.
  const wanted = useMemo(() => rows.filter((r) => !r.step && r.status === 'requested'), [rows])
  const waiting = useMemo(() => rows.filter(onItsWay), [rows])
  const decided = useMemo(() => rows.filter((r) => !onItsWay(r) && (!!r.step || r.status !== 'requested')), [rows])

  // Whoever wrote it may take it back while it is still a question; a Head
  // or an Admin may clear anything off either list. One that has been sent
  // is changed and removed on its own page.
  const mayRemove = (row: PurchaseRequest) =>
    !row.step && (mayDecide(row) || (row.requested_by === session?.user.id && row.status === 'requested'))
  // The same people may correct it — except once it has been bought, when
  // the item on the shelf is the record and this is only its history.
  const mayEdit = (row: PurchaseRequest) => row.status !== 'purchased' && mayRemove(row)

  // Anybody who may ask for the team. One agreed before there were steps is
  // a wish again first, which is its Head's to say.
  const maySend = (row: PurchaseRequest) =>
    !row.step && row.status !== 'purchased' && can('inv.purchase_ask', { departmentId: row.department_id }) && (row.status !== 'approved' || mayDecide(row))

  const lineTotal = (r: PurchaseRequest) =>
    r.estimated_cost == null ? 0 : Number(r.estimated_cost) * r.quantity
  // What is still being asked for, and what has been agreed but not yet
  // bought. The inventory's own total is what has been spent; these are the
  // other halves of the same question.
  const outstanding = wanted.reduce((sum, r) => sum + lineTotal(r), 0)
  const committed = waiting.reduce((sum, r) => sum + lineTotal(r), 0)

  /*
   * One team's rows, or every team's under its own heading.
   *
   * The heading is the team's, in the team's colour, the way the rota and
   * the availability tracker say whose section you are in — and closed to
   * start with, because eight teams' asks opened at once is the wall of
   * text this is meant to replace. Closed it still answers the question
   * the Admin came with: how many, and how much.
   */
  const renderList = (list: PurchaseRequest[]) =>
    departmentId ? (
      <ul className="mt-2 flex flex-col gap-2.5">
        {list.map((row) => (
          <RequestRow key={row.id} {...rowProps(row)} />
        ))}
      </ul>
    ) : (
      <TeamSections
        groups={groupByTeam(list)}
        renderRow={(row) => <RequestRow key={row.id} {...rowProps(row)} />}
      />
    )

  const rowProps = (row: PurchaseRequest) => ({
    row,
    // The team's heading above the row says whose it is, so the row does
    // not repeat it.
    showTeam: false,
    onSend: maySend(row) ? () => setSending(row) : undefined,
    onDecline: !row.step && row.status === 'requested' && mayDecide(row) ? (reason: string) => decline.mutate({ id: row.id, reason }) : undefined,
    onEdit: mayEdit(row) ? () => setEditing(row) : undefined,
    onRemove: mayRemove(row) ? () => remove.mutate(row.id) : undefined,
    busy: decline.isPending || remove.isPending,
  })

  return (
    <div className="flex flex-col gap-5">
      {/* Sent to be bought, above the asking: it is no longer a wish, and
          leaving it among the questions is how a purchase sits for a month
          unbought. */}
      {waiting.length > 0 && (
        <section className="rounded-[var(--radius-card)] bg-surface-lowest p-5 hairline sm:p-6">
          <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-2">
            <div>
              <h2 className="text-headline-md">Purchase requests</h2>
              <p className="mt-1 text-label-md text-on-surface-faint">
                Sent to be bought. Each says how far it has got.
              </p>
            </div>
            <span className="font-mono text-label-sm text-on-surface-variant">
              {waiting.length} on the way{committed > 0 ? ` · ${money(committed)}` : ''}
            </span>
          </div>
          {renderList(waiting)}
        </section>
      )}

    <section className="rounded-[var(--radius-card)] bg-surface-lowest p-5 hairline sm:p-6">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-2">
        <div>
          <h2 className="text-headline-md">Purchase wishlist</h2>
          <p className="mt-1 text-label-md text-on-surface-faint">
            {departmentName
              ? `What ${departmentName} would like. Turn a wish into a purchase request to have it bought.`
              : 'What every team would like.'}
          </p>
        </div>
        {mayAsk && !asking && (
          <button
            type="button"
            onClick={() => setAsking(true)}
            className="tap rounded-full bg-primary px-4 py-2 text-body-sm font-semibold text-on-primary hover:opacity-90"
          >
            Add a wish
          </button>
        )}
      </div>

      {error && (
        <p className="mt-3 rounded-[var(--radius-chip)] bg-error-container px-3 py-2 text-body-sm text-on-error-container">
          {error}
        </p>
      )}

      {asking && departmentId && (
        <div className="mt-4 border-t border-border-subtle pt-4">
          <RequestFields
            departmentId={departmentId}
            initial={emptyDraft()}
            submitLabel="Add to the wishlist"
            pendingLabel="Adding…"
            pending={ask.isPending}
            onSubmit={(draft) => ask.mutate(draft)}
            onCancel={() => setAsking(false)}
          />
        </div>
      )}

      <QueryState isLoading={notRead(requestsQuery)} error={requestsQuery.error}>
        {wanted.length === 0 ? (
          <p className="mt-4 text-body-sm text-on-surface-variant">Nothing on the wishlist.</p>
        ) : (
          <>
            <div className="mt-4 flex flex-wrap items-baseline gap-x-2 font-mono text-label-sm text-on-surface-variant">
              <span>{wanted.length} open</span>
              {outstanding > 0 && (
                <>
                  <span aria-hidden="true" className="text-on-surface-faint">·</span>
                  <span>{money(outstanding)} asked for</span>
                </>
              )}
            </div>
            {renderList(wanted)}
          </>
        )}

        {decided.length > 0 && (
          <div className="mt-5">
            <button
              type="button"
              onClick={() => setShowDecided((v) => !v)}
              aria-expanded={showDecided}
              className="font-mono text-label-sm text-on-surface-faint hover:text-on-surface"
            >
              {showDecided ? 'Hide' : 'Show'} what has been decided ({decided.length})
            </button>
            {showDecided && (
              <ul className="mt-2 flex flex-col gap-2.5">
                {decided.map((row) => (
                  <RequestRow
                    key={row.id}
                    row={row}
                    showTeam={!departmentId}
                    onSend={maySend(row) ? () => setSending(row) : undefined}
                    onEdit={mayEdit(row) ? () => setEditing(row) : undefined}
                    onRemove={mayRemove(row) ? () => remove.mutate(row.id) : undefined}
                    busy={remove.isPending}
                  />
                ))}
              </ul>
            )}
          </div>
        )}
      </QueryState>
    </section>

      {sending && session && (
        <Overlay onDismiss={() => setSending(null)} label={`Turn ${sending.item_name} into a purchase request`}>
          <div className="w-full max-w-2xl rounded-[var(--radius-card)] bg-surface-container p-5 shadow-[var(--shadow-lifted)] sm:p-6">
            <h3 className="mb-4 text-headline-md">Turn into a purchase request</h3>
            <PurchaseRequestForm
              myId={session.user.id}
              teams={[{ id: sending.department_id, name: sending.department?.name ?? departmentName ?? 'The team' }]}
              request={sending}
              onCancel={() => {
                setSending(null)
                refresh()
              }}
              onDone={() => {
                setSending(null)
                refresh()
                showToast('Request sent. It says who it goes to next.')
              }}
            />
          </div>
        </Overlay>
      )}

      {editing && (
        <Overlay onDismiss={() => setEditing(null)} label={`Edit the request for ${editing.item_name}`}>
          <div className="w-full max-w-2xl rounded-[var(--radius-card)] bg-surface-container p-5 shadow-[var(--shadow-lifted)] sm:p-6">
            <h3 className="text-headline-md">Edit wish</h3>
            <p className="mt-1 text-label-md text-on-surface-faint">
              What is filled in here is what the register gets when it is bought.
            </p>
            {error && (
              <p className="mt-3 rounded-[var(--radius-chip)] bg-error-container px-3 py-2 text-body-sm text-on-error-container">
                {error}
              </p>
            )}
            <div className="mt-4">
              <RequestFields
                departmentId={editing.department_id}
                initial={draftFrom(editing)}
                submitLabel="Save changes"
                pendingLabel="Saving…"
                pending={edit.isPending}
                onSubmit={(draft) => edit.mutate({ id: editing.id, draft })}
                onCancel={() => setEditing(null)}
              />
            </div>
          </div>
        </Overlay>
      )}
    </div>
  )
}

/** Every team's asks, each team behind its own heading. */
function TeamSections({
  groups,
  renderRow,
}: {
  groups: TeamGroup<PurchaseRequest>[]
  renderRow: (row: PurchaseRequest) => ReactNode
}) {
  const { teamStyle } = useTeamStyle()
  // Closed to start with. Opening one is a decision to read that team.
  const [open, setOpen] = useState<ReadonlySet<string>>(new Set())
  const toggle = (id: string) =>
    setOpen((current) => {
      const next = new Set(current)
      if (!next.delete(id)) next.add(id)
      return next
    })

  return (
    <ul className="mt-2 flex flex-col gap-2.5">
      {groups.map((group) => {
        const isOpen = open.has(group.id)
        return (
          <li
            key={group.id}
            className="overflow-hidden rounded-[var(--radius-row)] bg-raised hairline"
          >
            <button
              type="button"
              onClick={() => toggle(group.id)}
              aria-expanded={isOpen}
              className="tap flex w-full flex-wrap items-center gap-x-3 gap-y-1 px-3.5 py-3 text-left"
              style={teamWash(group.color, teamStyle)}
            >
              <TeamMark color={group.color} />
              <span className="min-w-0 flex-1 break-words text-body-md font-medium text-on-surface">
                {group.name}
              </span>
              <span className="shrink-0 font-mono text-label-sm text-on-surface-variant">
                {group.rows.length} {group.rows.length === 1 ? 'request' : 'requests'}
                {group.total > 0 ? ` · ${money(group.total)}` : ''}
              </span>
              <svg
                aria-hidden="true"
                viewBox="0 0 16 16"
                width={14}
                height={14}
                className={`shrink-0 text-on-surface-faint transition-transform duration-300 ease-[var(--ease-glide)] ${
                  isOpen ? 'rotate-180' : ''
                }`}
              >
                <path
                  d="M4 6.5 8 10.5 12 6.5"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </button>
            {isOpen && (
              <ul className="flex flex-col gap-2.5 border-t border-border-subtle p-2.5">
                {group.rows.map(renderRow)}
              </ul>
            )}
          </li>
        )
      })}
    </ul>
  )
}

/**
 * What a request asks for — the same questions the add-item form asks.
 *
 * They match on purpose. Every field left out here was a field somebody
 * had to fill in a second time when the thing arrived, from facts they
 * were not in the room for, so the register ended up with blanks in it.
 * One form, used both for asking and for correcting.
 */
function RequestFields({
  departmentId,
  initial,
  submitLabel,
  pendingLabel,
  pending,
  onSubmit,
  onCancel,
}: {
  departmentId: string
  initial: RequestDraft
  submitLabel: string
  pendingLabel: string
  pending: boolean
  onSubmit: (draft: RequestDraft) => void
  onCancel: () => void
}) {
  const categories: InventoryCategory[] = useCategories(departmentId)
  const [draft, setDraft] = useState<RequestDraft>(initial)
  const set = <K extends keyof RequestDraft>(key: K, value: RequestDraft[K]) =>
    setDraft((current) => ({ ...current, [key]: value }))

  return (
    <form
      onSubmit={(e: FormEvent) => {
        e.preventDefault()
        if (draft.itemName.trim()) onSubmit(draft)
      }}
      className="grid grid-cols-1 gap-4 sm:grid-cols-2"
    >
      <Field label="Kind" hint="An asset keeps its own tag; a consumable is counted and reordered.">
        <SegmentedControl
          label="Kind"
          kind="pressed"
          value={draft.kind}
          onChange={(k) => set('kind', k)}
          options={[
            { value: 'asset', label: 'Asset' },
            { value: 'consumable', label: 'Consumable' },
          ]}
        />
      </Field>

      <Field required label="What is needed">
        <input
          value={draft.itemName}
          onChange={(e) => set('itemName', e.target.value)}
          placeholder="Radio mic, spare XLR cables…"
          className={inputClasses}
        />
      </Field>

      {/* Only when the team has shelves to file onto. A picker whose one
          option is "Uncategorised" is a question with a single answer. */}
      {categories.length > 0 && (
        <Field label="Category" hint="Which shelf it will be filed on.">
          <Select
            value={draft.categoryId}
            onChange={(value) => set('categoryId', value)}
            options={categoryOptions(categories)}
            aria-label="Category for the requested item"
          />
        </Field>
      )}

      {/* Not the shelf — that is the picker above. This is the word the
          asset tag is minted from when it is bought. */}
      <Field label="Tag word" hint="Three letters of this become the middle of the tag — MEM in MED-MEM-0001.">
        <input
          value={draft.category}
          onChange={(e) => set('category', e.target.value)}
          placeholder="Microphone"
          className={inputClasses}
        />
      </Field>

      <Field label="Brand" hint="Who makes it.">
        <input
          value={draft.brand}
          onChange={(e) => set('brand', e.target.value)}
          placeholder="Sennheiser"
          className={inputClasses}
        />
      </Field>

      {draft.kind === 'asset' ? (
        <>
          <Field label="Product / model" hint="The manufacturer's name for it.">
            <input
              value={draft.model}
              onChange={(e) => set('model', e.target.value)}
              placeholder="EW 100 G4"
              className={inputClasses}
            />
          </Field>
          <Field label="Serial number" hint="If it is already known — otherwise fill it in when it arrives.">
            <input
              value={draft.serial}
              onChange={(e) => set('serial', e.target.value)}
              className={inputClasses}
            />
          </Field>
        </>
      ) : (
        <Field label="Reorder at" hint="Flagged as low stock at or below this.">
          <NumberDial
            value={Number(draft.reorder) || 0}
            onChange={(next) => set('reorder', String(next))}
            min={0}
            max={50}
            majorEvery={5}
            label="Reorder at"
          />
        </Field>
      )}

      <Field label="How many">
        <NumberDial
          value={Number(draft.quantity) || 1}
          onChange={(next) => set('quantity', String(next))}
          min={1}
          max={draft.kind === 'consumable' ? 500 : 100}
          majorEvery={5}
          label="How many"
        />
      </Field>

      <Field label="Where it will live" hint="Optional — the cupboard or rack it belongs in.">
        <input
          value={draft.location}
          onChange={(e) => set('location', e.target.value)}
          placeholder="Storage cupboard A"
          className={inputClasses}
        />
      </Field>

      <Field label="Roughly what one costs (optional)" hint={valueHint(draft.quantity, draft.cost)}>
        <input
          type="number"
          min="0"
          step="0.01"
          value={draft.cost}
          onChange={(e) => set('cost', e.target.value)}
          className={inputClasses}
        />
      </Field>

      <Field label="Product page (optional)" className="sm:col-span-2">
        <input
          type="url"
          value={draft.url}
          onChange={(e) => set('url', e.target.value)}
          placeholder="https://…"
          className={inputClasses}
        />
      </Field>

      <Field label="Why (optional)" className="sm:col-span-2">
        <textarea
          value={draft.reason}
          onChange={(e) => set('reason', e.target.value)}
          rows={2}
          className={`${inputClasses} resize-y`}
        />
      </Field>

      <div className="flex flex-wrap justify-end gap-2 sm:col-span-2">
        <button
          type="button"
          onClick={onCancel}
          className="rounded-full px-3 py-1.5 text-label-md text-on-surface-variant hover:text-on-surface"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={pending || !draft.itemName.trim()}
          className="tap rounded-full bg-primary px-4 py-1.5 text-label-md font-semibold text-on-primary disabled:opacity-40"
        >
          {pending ? pendingLabel : submitLabel}
        </button>
      </div>
    </form>
  )
}

function RequestRow({
  row,
  showTeam,
  onSend,
  onDecline,
  onEdit,
  onRemove,
  busy,
}: {
  row: PurchaseRequest
  showTeam: boolean
  /** Given only to somebody who may turn this one into a purchase request. */
  onSend?: () => void
  /** Given only to somebody who may say no to it. */
  onDecline?: (reason: string) => void
  /** Given only to somebody allowed to correct this one. */
  onEdit?: () => void
  /** Given only to somebody allowed to take this off the list. */
  onRemove?: () => void
  busy: boolean
}) {
  const { ask, dialog } = useConfirmAction()
  const each = money(row.estimated_cost)
  // Ten screws at a pound each is ten pounds. Both numbers are shown,
  // because the one that gets typed in wrong is whichever is not.
  const total = row.estimated_cost == null ? null : money(Number(row.estimated_cost) * row.quantity)
  // What the register will get. Shown so the person approving can see it
  // is filled in — a blank here is a blank on the shelf later.
  const specifics = [
    row.brand,
    row.model,
    row.serial_number && `SN ${row.serial_number}`,
    row.location,
    row.kind === 'consumable' && row.reorder_level != null && `reorder at ${row.reorder_level}`,
  ].filter(Boolean) as string[]

  return (
    <li className="rounded-[var(--radius-row)] bg-raised p-3.5 hairline">
      <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
        <span className="min-w-0 break-words text-body-md font-medium text-on-surface">
          {row.item_name}
        </span>
        {row.quantity > 1 && (
          <span className="shrink-0 font-mono text-label-sm text-on-surface-variant">
            ×{row.quantity}
          </span>
        )}
        <span className={`shrink-0 rounded-full px-2 py-0.5 font-mono text-label-sm ${STATUS_TONE[row.step === 'buying' ? 'approved' : row.status]}`}>
          {row.step ? STEP_LABEL[row.step] : row.status}
        </span>
        {showTeam && row.department && (
          <span className="shrink-0 font-mono text-label-sm text-on-surface-faint">{row.department.name}</span>
        )}
      </div>

      <div className="mt-1 flex flex-wrap items-baseline gap-x-2 gap-y-1 font-mono text-label-sm text-on-surface-faint">
        {row.requester && <span>Asked by <Named text={`${row.requester.first_name} ${row.requester.last_name}`} /></span>}
        {each && (
          <>
            <span aria-hidden="true">·</span>
            <span>
              {each} each
              {row.quantity > 1 && total ? ` · ${total} in all` : ''}
            </span>
          </>
        )}
        {row.decider && (
          <>
            <span aria-hidden="true">·</span>
            <span>{row.step === 'declined' ? 'Sent back' : row.status === 'declined' ? 'Declined' : row.step === 'buying' || row.step === 'bought' ? 'Approved' : 'Decided'} by <Named text={`${row.decider.first_name} ${row.decider.last_name}`} />
              {/* A wish turned down with a reason says it here (0465); a request sent back has its note in its own steps. */}
              {!row.step && row.status === 'declined' && row.decision_note?.trim() ? `: “${row.decision_note.trim()}”` : ''}
            </span>
          </>
        )}
      </div>

      {specifics.length > 0 && (
        <p className="mt-1 break-words font-mono text-label-sm text-on-surface-faint">
          {specifics.join(' · ')}
        </p>
      )}

      {row.reason && <p className="mt-1.5 text-body-sm text-on-surface-variant">{row.reason}</p>}
      {row.product_url && (
        <a
          href={row.product_url}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-1.5 inline-block break-all text-body-sm text-accent-blue-soft hover:underline"
        >
          Product page ↗
        </a>
      )}

      {(row.step || onSend || onDecline) && (
        <div className="mt-3 flex flex-wrap gap-2">
          {row.step && (
            <ActionLink as={Link} to={`/purchases?request=${row.id}`} size="sm" aria-label={`See the request for ${row.item_name}`}>
              See the request
            </ActionLink>
          )}
          {onSend && (
            <ActionButton size="sm" disabled={busy} onClick={onSend} aria-label={`Turn into a purchase request: ${row.item_name}`}>
              Turn into a purchase request
            </ActionButton>
          )}
          {onDecline && (
            <DeclineWithReason tone="danger-quiet" who="Whoever asked" busy={busy} onDecline={onDecline} aria-label={`Decline ${row.item_name}`} />
          )}
        </div>
      )}

      {(onEdit || onRemove) && (
        <div className="mt-2 flex flex-wrap gap-3">
          {onEdit && (
            <button
              type="button"
              disabled={busy}
              onClick={onEdit}
              aria-label={`Edit the request for ${row.item_name}`}
              className="text-label-md text-on-surface-faint hover:text-on-surface disabled:opacity-40"
            >
              Edit
            </button>
          )}
          {onRemove && (
            <button
              type="button"
              disabled={busy}
              onClick={() =>
                ask({
                  title: `Remove ${row.item_name} from the list?`,
                  body: 'The wish goes for good. Asking again means filling the form in again.',
                  confirmLabel: 'Remove',
                  onConfirm: () => onRemove(),
                })
              }
              aria-label={`Remove ${row.item_name} from the list`}
              className="text-label-md text-on-surface-faint hover:text-error disabled:opacity-40"
            >
              Remove
            </button>
          )}
        </div>
      )}

      {dialog}
    </li>
  )
}
