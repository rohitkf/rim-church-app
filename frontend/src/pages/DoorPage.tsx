import { type FormEvent, type ReactNode, useId, useMemo, useState } from 'react'
import { useRegistrationRights } from '../lib/registrationRights'
import { Link, useSearchParams } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ActionButton, Field, FieldGroup, PageHeader, Pill, SegmentedControl, Statistic, Tile, inputClasses } from '../components/Surface'
import { Select } from '../components/Select'
import { PhoneField } from '../components/PhoneField'
import { ScannerPanel } from '../components/TicketScanner'
import { QueryState } from '../components/QueryState'
import { notRead } from '../lib/notRead'
import { ReceptionLockCard, ReceptionLocked } from '../components/ReceptionLockCard'
import { useReceptionLock } from '../lib/receptionLock'
import { useErrorText } from '../lib/useErrorText'
import { usePageAccess } from '../lib/usePageAccess'
import { offerUndo, orderIdOfCode, runUndo, useRecentUndo } from '../lib/registrationUndo'
import { ActionMenu, type MenuAction } from '../components/ActionMenu'
import { useDoorTools } from '../lib/useDoorTools'
import { sayIfNotEmailed } from '../lib/orderActions'
import { parsePounds, pounds } from '../lib/money'
import { ticketUrl } from '../lib/registrationLinks'
import type { PhoneStatus } from '../lib/phone'
import {
  REGISTRATIONS_KEY,
  checkedInToday,
  checkedInWords,
  doorEvents,
  fetchRegistrationEvent,
  fetchRegistrationEvents,
  fetchRegistrationOrders,
  isPaid,
  markOrder,
  notifyPayment,
  payAndCheckIn,
  sendTicketEmail,
  todaysEvent,
  walkIn,
  whenWords,
  type EventDate,
  type OrderLine,
  type OrderRow,
  type TicketType,
} from '../lib/registrations'
import { orderSays, paymentWordsOf } from '../lib/orderFilters'
import { doorGroups } from '../lib/doorGroups'
import { Chevron } from '../components/Collapsible'
import { READER_LOCALE } from '../lib/readerLocale'

/**
 * Reception (0247): the door, on one page, for whoever works it — the
 * Owner, whoever runs registrations, and whoever the grid gives "Work the
 * door". Today's event comes up on its own (or pick one), and then three
 * things: Scan a ticket's QR code (a paid one is checked in on sight; one
 * that still owes is held up, and can be paid there and then), Find
 * anybody by name and check them in or take their payment, and Walk-in
 * for somebody who turns up having done nothing online: registered, paid
 * or not, checked in, and their ticket emailed if they give an address.
 *
 * The door can do only that: `registration_order_mark` lets `reg.door`
 * check in, undo a check-in and mark a payment received, and nothing
 * else; events and their tickets are read-only here.
 */
type Tab = 'scan' | 'find' | 'walk_in'

export function DoorPage() {
  const rights = useRegistrationRights()
  // Asked again every so often: a page left open at the door notices the key being turned (0288).
  const lock = useReceptionLock({ watch: true })
  const header = <PageHeader title="Reception" description="Scan tickets, check people in, take payments at the door, register a walk-in." />
  // Locked, and this person's way in is a door right: told why, and nothing is asked of the database.
  if (lock.locked && !rights.door) {
    return (
      <div>
        {header}
        <ReceptionLocked note={lock.note} />
      </div>
    )
  }
  // Not known yet: nothing is drawn or asked on a guess, so a locked door never flashes open.
  if (!lock.settled) {
    return (
      <div>
        {header}
        <QueryState isLoading error={null}>
          {null}
        </QueryState>
      </div>
    )
  }
  return (
    <div>
      {header}
      {/* The key, for whoever runs registrations; nothing at all for anybody else while it is open. */}
      <ReceptionLockCard className="mb-4" />
      <DoorEvents />
    </div>
  )
}

function DoorEvents() {
  const [params, setParams] = useSearchParams()
  const queryClient = useQueryClient()
  const { canOpen } = usePageAccess()
  const events = useQuery({ queryKey: [...REGISTRATIONS_KEY, 'list'], queryFn: fetchRegistrationEvents })
  const open = useMemo(() => doorEvents(events.data ?? []), [events.data])
  const today = useMemo(() => todaysEvent(events.data ?? []), [events.data])
  // The event in the address wins (the event's page links here); else today's; else the next one.
  const asked = params.get('event')
  const eventId = (asked && open.some((e) => e.id === asked) ? asked : null) ?? today?.id ?? open[0]?.id ?? null
  const choose = (id: string) => setParams(id ? { event: id } : {}, { replace: true })

  const refresh = () => queryClient.invalidateQueries({ queryKey: REGISTRATIONS_KEY })

  return (
    <QueryState isLoading={events.isLoading} error={events.error} isEmpty={open.length === 0} emptyMessage="No event today, and none coming up. Events are made on the Registrations page.">
      {open.length > 1 && (
        <Field label="Event" className="mb-4 max-w-md">
          <Select
            value={eventId ?? ''}
            onChange={choose}
            aria-label="Event"
            options={open.map((e) => ({ value: e.id, label: `${e.title}${e.first_starts_at ? ` · ${whenWords(e.first_starts_at, null)}` : ''}` }))}
          />
        </Field>
      )}
      {eventId && <Door key={eventId} eventId={eventId} refresh={refresh} manager={canOpen('/registrations')} />}
    </QueryState>
  )
}

function Door({ eventId, refresh, manager }: { eventId: string; refresh: () => Promise<void>; manager: boolean }) {
  // What this person may do at the door (0251); the database checks the same.
  const rights = useRegistrationRights()
  const errorText = useErrorText()
  // Somebody here to look only (0267, "See Reception"): the list, nothing to press.
  const readOnly = !rights.checkIn
  const [tab, setTab] = useState<Tab>(readOnly ? 'find' : 'scan')
  const [error, setError] = useState<string | null>(null)
  const full = useQuery({ queryKey: [...REGISTRATIONS_KEY, 'event', eventId], queryFn: () => fetchRegistrationEvent(eventId) })
  const orders = useQuery({ queryKey: [...REGISTRATIONS_KEY, 'orders', eventId], queryFn: () => fetchRegistrationOrders(eventId) })

  // Money taken at the door: marked received, and "your ticket is
  // confirmed" to whoever gave an address. The email waits for the offer
  // of an undo to pass (0281): a slip taken back never writes to them.
  const tookMoney = (order: OrderRow) => (order.email ? () => sayIfNotEmailed(order.name, notifyPayment('paid', order.code)) : undefined)
  // What was done, with Undo on it: a door is where a thumb lands on the wrong row.
  const done = (order: OrderRow, text: string, then?: () => void) =>
    void offerUndo({ text, orderId: order.id, then, refresh, words: errorText })
  // The toast is gone in seconds; the row keeps the offer for as long as the database will take it back.
  const lastDone = useRecentUndo()
  const takeBack = (order: OrderRow) => void runUndo({ orderId: order.id, refresh, words: errorText })
  const checkIn = useMutation({
    mutationFn: (order: OrderRow) => markOrder(order.id, 'check_in'),
    onSuccess: (_r, order) => {
      setError(null)
      done(order, `Checked in ${order.name}`)
      return refresh()
    },
    onError: (err: unknown) => setError(errorText(err, 'Could not check them in.')),
  })
  const undoCheckIn = useMutation({
    mutationFn: (order: OrderRow) => markOrder(order.id, 'undo_check_in'),
    onSuccess: (_r, order) => {
      setError(null)
      done(order, `Check-in undone for ${order.name}`)
      return refresh()
    },
    onError: (err: unknown) => setError(errorText(err, 'Could not undo that.')),
  })
  const paid = useMutation({
    // Both marks in one go when they are let in too, so it is one thing to undo.
    mutationFn: ({ order, andIn }: { order: OrderRow; andIn: boolean }) =>
      andIn ? payAndCheckIn(order.id) : markOrder(order.id, 'received'),
    onSuccess: (_r, { order, andIn }) => {
      setError(null)
      done(order, andIn ? `Marked as paid, and checked in ${order.name}` : `Marked as paid: ${order.name}`, tookMoney(order))
      return refresh()
    },
    onError: (err: unknown) => setError(errorText(err, 'Could not take that payment.')),
  })
  // The rest of what the door can do to a registration, behind its menu (0312).
  const tools = useDoorTools({
    slug: full.data?.event.slug ?? '',
    eventCancelled: !!full.data?.event.cancelled_at,
    ticketTypes: full.data?.ticketTypes ?? [],
    promoCodes: full.data?.promoCodes ?? [],
    rights,
    refresh,
    onError: setError,
  })
  const busy = checkIn.isPending || undoCheckIn.isPending || paid.isPending || tools.busy

  if (notRead(full)) return <QueryState isLoading error={null}>{null}</QueryState>
  if (full.error || !full.data) {
    return (
      <QueryState isLoading={false} error={full.error ?? new Error('No such event.')}>
        {null}
      </QueryState>
    )
  }
  // Before the registrations are here every ticket would read as "Not a ticket for this event", and every count as nought.
  if (!orders.data) {
    return (
      <QueryState isLoading={notRead(orders)} error={orders.error}>
        {null}
      </QueryState>
    )
  }
  const { event, dates, ticketTypes } = full.data
  const rows = orders.data
  const confirmed = rows.filter((o) => o.status === 'confirmed')
  const tickets = confirmed.reduce((n, o) => n + o.quantity, 0)
  // Today's door: a check-in from the first day of a two-day event is not here now.
  const here = confirmed.filter((o) => checkedInToday(o)).reduce((n, o) => n + o.quantity, 0)
  // In tickets, like the two beside it: "1 still to pay" for a family of three read as one person.
  const owing = confirmed.filter((o) => o.total_pence > 0 && !isPaid(o)).reduce((n, o) => n + o.quantity, 0)

  return (
    <div>
      <Tile className="mb-4">
        <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
          <div className="min-w-0">
            <h2 className="text-headline-md text-on-surface">{event.title}</h2>
            <p className="text-body-sm text-on-surface-variant">{dates.map((d) => whenWords(d.starts_at, d.ends_at)).join(' · ')}</p>
          </div>
          {manager && (
            <Link to={`/registrations/${event.id}`} className="tap text-label-md font-medium text-accent-blue-soft hover:underline">
              The event's page
            </Link>
          )}
        </div>
        {/* A third of a phone holds "0 here" on one line and not "0 still to
            pay", so there each word goes under its figure: three alike. */}
        <div className="mt-4 grid grid-cols-3 gap-3">
          <Statistic className="flex-col sm:flex-row" value={here} unit="here" />
          <Statistic className="flex-col sm:flex-row" value={tickets} unit="tickets" />
          <Statistic className="flex-col sm:flex-row" value={owing} unit="still to pay" />
        </div>
      </Tile>

      {error && (
        <p role="alert" className="mb-4 rounded-[var(--radius-chip)] bg-error-container px-3 py-2 text-body-sm text-on-error-container">
          {error}
        </p>
      )}

      {readOnly ? (
        <p className="mb-4 text-body-sm text-on-surface-variant">You are here to look: who has registered, who has paid and who is in. Checking people in and taking payments are for whoever works the door.</p>
      ) : (
        <SegmentedControl
          label="At the door"
          kind="tab"
          value={tab}
          onChange={setTab}
          options={[
            { value: 'scan', label: 'Scan' },
            { value: 'find', label: 'Find' },
            ...(rights.walkIn ? [{ value: 'walk_in' as const, label: 'Walk-in' }] : []),
          ]}
          className="mb-4"
        />
      )}

      {tab === 'scan' && !readOnly && (
        <section aria-label="Scan tickets">
          <p className="mb-3 text-body-sm text-on-surface-variant">Start scanning and point the camera at the QR code on a ticket, or type its code. A paid ticket is checked in as it is read; one that still owes is held up.</p>
          <ScannerPanel
            orders={rows}
            dates={dates}
            busy={busy}
            onCheckIn={(order) => checkIn.mutateAsync(order)}
            onPaidAndCheckIn={(order) => paid.mutateAsync({ order, andIn: true })}
            onUndoCheckIn={(order) => undoCheckIn.mutate(order)}
            canTakePayment={rights.takePayment}
            askFirst
          />
        </section>
      )}
      {tab === 'find' && (
        <Find
          orders={rows}
          dates={dates}
          busy={busy}
          onCheckIn={(order) => checkIn.mutate(order)}
          onUndo={(order) => undoCheckIn.mutate(order)}
          onPaid={(order, andIn) => paid.mutate({ order, andIn })}
          lastDone={lastDone}
          onTakeBack={takeBack}
          canTakePayment={rights.takePayment}
          canCheckIn={rights.checkIn}
          // Somebody here to look only has nothing to press, and so no menu either.
          actionsFor={readOnly && !rights.fix ? undefined : tools.actionsFor}
        />
      )}
      {tab === 'walk_in' && rights.walkIn && (
        <WalkIn
          eventId={event.id}
          dateMode={event.date_mode}
          dates={dates}
          ticketTypes={ticketTypes}
          orders={confirmed}
          refresh={refresh}
          canTakePayment={rights.takePayment}
        />
      )}
      {tools.dialogs}
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Find: anybody, by name, and what the door does for them              */
/* ------------------------------------------------------------------ */

const PAY_TONE: Record<OrderRow['payment_status'], 'neutral' | 'orange' | 'blue' | 'green'> = {
  not_needed: 'neutral',
  awaiting: 'orange',
  reported: 'blue',
  received: 'green',
  waived: 'green',
}

function Find({
  orders,
  dates,
  busy,
  onCheckIn,
  onUndo,
  onPaid,
  lastDone,
  onTakeBack,
  canTakePayment,
  canCheckIn,
  actionsFor,
}: {
  orders: OrderRow[]
  dates: EventDate[]
  busy: boolean
  onCheckIn: (order: OrderRow) => void
  onUndo: (order: OrderRow) => void
  onPaid: (order: OrderRow, andIn: boolean) => void
  /** What this browser did to a registration in the last ten minutes, if anything (0281). */
  lastDone: (orderId: string) => string | null
  /** Put it back exactly as it was before that. */
  onTakeBack: (order: OrderRow) => void
  canTakePayment: boolean
  /** False for somebody here to look only: no buttons at all. */
  canCheckIn: boolean
  /** The rest of what can be done to a registration, behind its menu (0312); absent for somebody here to look. */
  actionsFor?: (order: OrderRow) => MenuAction[]
}) {
  const [query, setQuery] = useState('')
  const searching = query.trim() !== ''
  // A search looks everywhere at once: somebody already inside is found as fast as somebody at the desk.
  const found = orders
    .filter((o) => orderSays(o, query))
    .sort((a, b) => (a.status === b.status ? a.name.localeCompare(b.name) : a.status === 'confirmed' ? -1 : 1))
  // Otherwise whoever is still to check in is the list, and the rest is kept under it, shut (lib/doorGroups).
  const groups = doorGroups(orders)

  const row = (o: OrderRow) => {
    const day = o.date_id ? dates.find((d) => d.id === o.date_id) : undefined
    const owes = o.status === 'confirmed' && o.total_pence > 0 && !isPaid(o)
    const inToday = checkedInToday(o)
    // Seen in the account by whoever can see it (0267), and not yet marked as paid: nothing to collect at the door.
    const verified = owes && !!o.payment_verified_at
    // A registration is checked in whole: say so where it is more than one person.
    const all = o.quantity > 1 ? ` all ${o.quantity}` : ''
    const last = lastDone(o.id)
    return (
      <li key={o.id} aria-label={o.name} className={`rounded-[var(--radius-row)] bg-surface-lowest p-3.5 hairline ${o.status === 'cancelled' ? 'opacity-60' : ''}`}>
        <div className="flex items-start justify-between gap-2">
          <p className="min-w-0 text-body-md font-medium text-on-surface [overflow-wrap:anywhere]">
            {o.name}
            <span className="text-on-surface-variant">
              {' '}
              · {o.quantity} {o.quantity === 1 ? 'ticket' : 'tickets'}
            </span>
          </p>
          {/* Whatever does not fit the buttons below: a wrong address, a note, a code, a waiver, a cancellation (0312). */}
          {actionsFor && <ActionMenu label={o.name} actions={actionsFor(o)} className="-mr-1.5 -mt-1.5 shrink-0" />}
        </div>
        {/* Where they stand, on its own line: a long pill beside the name squeezed it into a column on a phone. */}
        <div className="mt-1 flex flex-wrap items-center gap-2">
          {o.status === 'cancelled' ? (
            <Pill tone="red">Cancelled</Pill>
          ) : inToday ? (
            <Pill tone="blue">{checkedInWords(o.checked_in_at!)}</Pill>
          ) : o.checked_in_at ? (
            <Pill tone="neutral">Checked in {new Date(o.checked_in_at).toLocaleDateString(READER_LOCALE, { weekday: 'short' })} · not yet today</Pill>
          ) : null}
          {o.status === 'confirmed' && o.total_pence > 0 && <Pill tone={PAY_TONE[o.payment_status]}>{paymentWordsOf(o)}</Pill>}
          {o.status === 'confirmed' && o.total_pence > 0 && o.payment_verified_at && (
            <Pill tone="green" dot>
              Verified payment
            </Pill>
          )}
          {o.status === 'confirmed' && o.total_pence === 0 && o.promo_code && <Pill tone="neutral">Free with code {o.promo_code}</Pill>}
          {o.status === 'confirmed' && o.total_pence === 0 && !o.promo_code && o.invite_id && o.discount_pence > 0 && <Pill tone="neutral">Free by invitation</Pill>}
        </div>
        {o.tickets.some((t) => t.attendee_name) && (
          <p className="text-label-md text-on-surface-faint">For {o.tickets.map((t) => t.attendee_name).filter(Boolean).join(', ')}</p>
        )}
        {day && <p className="text-label-md text-on-surface-faint">{whenWords(day.starts_at, day.ends_at)}</p>}
        {owes && !verified && (
          <p className="mt-1 text-body-sm text-accent-orange-soft">
            {pounds(o.total_pence)} still to pay.
            {o.payment_status === 'reported' && ` They say they paid${o.proof_reference ? ` (ref ${o.proof_reference})` : ''}; the office has not checked it yet.`}
          </p>
        )}
        {/* "Still to pay" beside "Verified payment" asked the door to take the money twice. */}
        {verified && (
          <p className="mt-1 text-body-sm text-accent-green-soft">
            {pounds(o.total_pence)} has been seen in the account. Nothing more to collect: it only wants marking as paid.
          </p>
        )}
        {o.notes && <p className="mt-1 text-body-sm text-on-surface-variant">Note: {o.notes}</p>}
        <p className="mt-1 font-mono text-label-sm text-on-surface-faint">
          {o.code}
          {o.email && ` · ${o.email}`}
          {o.phone && ` · ${o.phone}`}
        </p>
        {o.status === 'confirmed' && canCheckIn && (
          <div className="mt-3 flex flex-wrap gap-2">
            {/* Not while it owes (0266): the money first, then the door. */}
            {/* Green lets them in; blue records their money. Two buttons where there are two things to do,
                so the money can be taken for somebody who is not at the door yet. */}
            {!inToday && !owes && (
              <ActionButton size="sm" tone="success" onClick={() => onCheckIn(o)} disabled={busy}>
                Check in{all}
              </ActionButton>
            )}
            {!inToday && owes && !canTakePayment && (
              <p className="text-body-sm font-medium text-on-surface">
                {verified
                  ? 'Cannot be checked in until it is marked as paid. Send them to whoever is taking payments.'
                  : 'Cannot be checked in until it is paid. Send them to whoever is taking payments.'}
              </p>
            )}
            {owes && canTakePayment && !inToday && (
              <ActionButton size="sm" tone="success" onClick={() => onPaid(o, true)} disabled={busy}>
                Paid &amp; check in{all}
              </ActionButton>
            )}
            {owes && canTakePayment && (
              <ActionButton size="sm" tone="accent-quiet" onClick={() => onPaid(o, false)} disabled={busy}>
                Mark as paid
              </ActionButton>
            )}
            {inToday && (
              <ActionButton size="sm" tone="ghost" onClick={() => onUndo(o)} disabled={busy}>
                Undo check-in
              </ActionButton>
            )}
          </div>
        )}
        {/* A slip is often noticed after the toast has gone: the row keeps the offer (0281). */}
        {last && (
          <p className="mt-2 flex flex-wrap items-center gap-x-2 border-t border-outline-variant/60 pt-1 text-body-sm text-on-surface-variant">
            <span className="min-w-0 [overflow-wrap:anywhere]">Just now: {last}.</span>
            <button
              type="button"
              onClick={() => onTakeBack(o)}
              disabled={busy}
              aria-label={`Undo: ${last}`}
              className="tap font-medium text-accent-blue-soft hover:underline disabled:opacity-50"
            >
              Undo
            </button>
          </p>
        )}
      </li>
    )
  }

  return (
    <section aria-label="Find a registration">
      <input
        type="search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        aria-label="Find a registration"
        placeholder="Name, email, phone or code"
        autoCapitalize="off"
        className={inputClasses}
      />
      {orders.length === 0 ? (
        <p className="mt-3 text-body-sm text-on-surface-variant">Nobody has registered yet.</p>
      ) : searching ? (
        found.length === 0 ? (
          <p className="mt-3 text-body-sm text-on-surface-variant">Nobody matches.</p>
        ) : (
          <ul aria-label="Registrations" className="mt-3 flex flex-col gap-2">
            {found.map(row)}
          </ul>
        )
      ) : (
        <>
          <h2 className="mt-4 flex items-center gap-2 text-body-md font-medium text-on-surface">
            Not checked in yet
            <span className="rounded-full bg-raised-strong px-2 py-0.5 font-mono text-label-sm tabular text-on-surface-variant">{groups.waiting.length}</span>
          </h2>
          {groups.waiting.length === 0 ? (
            <p className="mt-2 text-body-sm text-on-surface-variant">Everybody who registered is in.</p>
          ) : (
            <ul aria-label="Not checked in yet" className="mt-2 flex flex-col gap-2">
              {groups.waiting.map(row)}
            </ul>
          )}
          <DoorGroup label="Checked in" rows={groups.checkedIn} row={row} />
          <DoorGroup label="Cancelled" rows={groups.cancelled} row={row} />
        </>
      )}
    </section>
  )
}

/**
 * The registrations the door has finished with — checked in today, or
 * cancelled — under a heading that is shut until somebody wants one: to
 * undo a check-in, or to answer "did she come?". Nothing is drawn for a
 * group with nobody in it.
 */
function DoorGroup({ label, rows, row }: { label: string; rows: OrderRow[]; row: (order: OrderRow) => ReactNode }) {
  const [open, setOpen] = useState(false)
  const id = useId()
  if (rows.length === 0) return null
  return (
    <div className="mt-4 border-t border-border-subtle">
      <button type="button" onClick={() => setOpen((was) => !was)} aria-expanded={open} aria-controls={id} className="tap flex w-full items-center gap-2 py-3 text-left">
        <span className="min-w-0 flex-1 text-body-md font-medium text-on-surface">{label}</span>
        <span className="rounded-full bg-raised-strong px-2 py-0.5 font-mono text-label-sm tabular text-on-surface-variant">{rows.length}</span>
        <span className="text-body-lg">
          <Chevron open={open} />
        </span>
      </button>
      {open && (
        <ul id={id} aria-label={label} className="flex flex-col gap-2">
          {rows.map(row)}
        </ul>
      )}
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Walk-in: somebody who did nothing online                             */
/* ------------------------------------------------------------------ */

interface Wanted {
  quantity: number
  donation: string
}

function WalkIn({
  eventId,
  dateMode,
  dates,
  ticketTypes,
  orders,
  refresh,
  canTakePayment,
}: {
  eventId: string
  dateMode: 'all' | 'choose'
  dates: EventDate[]
  ticketTypes: TicketType[]
  orders: OrderRow[]
  refresh: () => Promise<void>
  canTakePayment: boolean
}) {
  const errorText = useErrorText()
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [phoneStatus, setPhoneStatus] = useState<PhoneStatus>('empty')
  const [email, setEmail] = useState('')
  const [dateId, setDateId] = useState<string | null>(() => todaysDate(dates))
  const [wanted, setWanted] = useState<Record<string, Wanted>>({})
  const [paidNow, setPaidNow] = useState(canTakePayment)
  const [here, setHere] = useState(true)
  const [submitted, setSubmitted] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [done, setDone] = useState<{ code: string; name: string; email: string | null; undo: () => void } | null>(null)
  // Counts the walk-ins taken: the phone field keeps its own text, so a new one is keyed afresh.
  const [round, setRound] = useState(0)

  const sold = (typeId: string) =>
    orders.filter((o) => dateMode !== 'choose' || o.date_id === dateId).reduce((n, o) => n + o.tickets.filter((t) => t.ticket_type_id === typeId).length, 0)
  const left = (t: TicketType) => (t.quantity === null ? null : Math.max(t.quantity - sold(t.id), 0))
  const setQuantity = (t: TicketType, quantity: number) =>
    setWanted((all) => ({ ...all, [t.id]: { ...(all[t.id] ?? { quantity: 0, donation: '' }), quantity: Math.max(0, quantity) } }))

  const lines: OrderLine[] = ticketTypes
    .filter((t) => (wanted[t.id]?.quantity ?? 0) > 0)
    .map((t) => ({
      ticket_type_id: t.id,
      quantity: wanted[t.id].quantity,
      attendee_names: [],
      ...(t.kind === 'donation' ? { donation_pence: parsePounds(wanted[t.id].donation) ?? 0 } : {}),
    }))
  const quantity = lines.reduce((n, l) => n + l.quantity, 0)
  const total = ticketTypes.reduce((n, t) => {
    const w = wanted[t.id]
    if (!w || w.quantity === 0) return n
    const unit = t.kind === 'free' ? 0 : t.kind === 'paid' ? t.price_pence : (parsePounds(w.donation) ?? 0)
    return n + unit * w.quantity
  }, 0)

  const problems: string[] = []
  if (!name.trim()) problems.push('Their name.')
  if (phoneStatus === 'invalid') problems.push('A phone number that looks right, or none.')
  if (email.trim() && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email.trim())) problems.push('An email address that looks right, or none.')
  if (dateMode === 'choose' && !dateId) problems.push('Which date they are here for.')
  if (quantity === 0) problems.push('At least one ticket.')
  for (const t of ticketTypes) {
    const w = wanted[t.id]
    if (!w || w.quantity === 0 || t.kind !== 'donation') continue
    const pence = parsePounds(w.donation)
    if (pence === null) problems.push(`How much for ${t.name}.`)
    else if (t.min_donation_pence && pence < t.min_donation_pence) problems.push(`At least ${pounds(t.min_donation_pence)} for ${t.name}.`)
  }

  /** Money on it and not taken now: registered, but not let in yet (0266). */
  const owing = total > 0 && !paidNow
  const register = useMutation({
    mutationFn: () =>
      walkIn(eventId, {
        name: name.trim(),
        email: email.trim(),
        phone,
        date_id: dateMode === 'choose' ? dateId : null,
        lines,
        paid: total > 0 && paidNow,
        // Nobody is checked in owing (0266): registered now, in once paid.
        checked_in: here && !owing,
      }),
    onSuccess: (code) => {
      const address = email.trim() || null
      const who = name.trim()
      setError(null)
      // Undone, the walk-in is gone (0281) — so their ticket is not emailed
      // until the offer has passed. The card below keeps the same Undo for
      // as long as it is up.
      const undo = offerUndo({
        text: here && !owing ? `Registered ${who}, and checked in` : owing ? `Registered ${who} — not checked in until it is paid` : `Registered ${who}`,
        orderId: () => orderIdOfCode(code),
        then: address ? () => sayIfNotEmailed(who, sendTicketEmail(code)) : undefined,
        refresh,
        // Gone: the card comes down and the form is there again, as it was typed, to put right.
        onUndone: () => setDone((current) => (current?.code === code ? null : current)),
        words: errorText,
      })
      setDone({ code, name: who, email: address, undo: () => void undo() })
      return refresh()
    },
    onError: (err: unknown) => setError(errorText(err, 'Could not register them.')),
  })

  const submit = (e: FormEvent) => {
    e.preventDefault()
    setSubmitted(true)
    if (problems.length > 0 || register.isPending) return
    register.mutate()
  }
  const another = () => {
    setDone(null)
    setName('')
    setEmail('')
    setPhone('')
    setWanted({})
    setPaidNow(canTakePayment)
    setHere(true)
    setSubmitted(false)
    setRound((n) => n + 1)
  }

  if (done) {
    return (
      <section aria-label="Registered" className="rounded-[var(--radius-card)] bg-surface-lowest p-5 hairline">
        <Pill tone="green">Registered</Pill>
        <h3 className="mt-2 text-headline-md text-on-surface">{done.name}</h3>
        <p className="mt-1 font-mono text-body-md tracking-[0.15em] text-on-surface">{done.code}</p>
        <p className="mt-1 text-body-sm text-on-surface-variant">
          {done.email ? `Their ticket is on its way to ${done.email}.` : 'No email address, so no ticket was sent; the code above is theirs.'}
        </p>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <ActionButton onClick={another}>Another walk-in</ActionButton>
          <a href={ticketUrl(done.code)} target="_blank" rel="noopener noreferrer" className="tap text-label-md font-medium text-accent-blue-soft hover:underline">
            Open their ticket
          </a>
        </div>
        {/* Registered by a slip, or twice: gone again, for as long as the database will take it back (0281). */}
        <p className="mt-3 flex flex-wrap items-center gap-x-2 border-t border-outline-variant/60 pt-1 text-body-sm text-on-surface-variant">
          <span className="min-w-0">Registered by mistake?</span>
          <button type="button" onClick={done.undo} className="tap font-medium text-accent-blue-soft hover:underline">
            Undo this walk-in
          </button>
        </p>
      </section>
    )
  }

  return (
    <form onSubmit={submit} noValidate aria-label="Walk-in" className="flex flex-col gap-4">
      <p className="text-body-sm text-on-surface-variant">Somebody at the door who did nothing online. An email address gets them their ticket; a phone number is for the church.</p>
      <Field required label="Name">
        <input value={name} onChange={(e) => setName(e.target.value)} autoComplete="off" maxLength={120} className={inputClasses} />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <PhoneField key={round} value={phone} onChange={setPhone} onStatus={setPhoneStatus} showError={submitted} label="Phone (optional)" eyebrow autoComplete="off" />
        <Field label="Email (optional)">
          <input value={email} onChange={(e) => setEmail(e.target.value)} type="email" inputMode="email" autoComplete="off" autoCapitalize="off" maxLength={254} className={inputClasses} />
        </Field>
      </div>

      {dateMode === 'choose' && (
        <FieldGroup required label="Which date">
          <div role="radiogroup" aria-label="Which date" className="flex flex-col gap-1.5">
            {dates.map((d) => (
              <label key={d.id} className="flex items-center gap-2 text-body-sm text-on-surface">
                <input type="radio" name="date" checked={dateId === d.id} onChange={() => setDateId(d.id)} className="accent-[var(--color-primary)]" />
                {whenWords(d.starts_at, d.ends_at)}
                {d.label && <span className="text-on-surface-variant">· {d.label}</span>}
              </label>
            ))}
          </div>
        </FieldGroup>
      )}

      <FieldGroup required label="Tickets">
        <ul className="flex flex-col gap-2">
          {ticketTypes.map((t) => {
            const w = wanted[t.id] ?? { quantity: 0, donation: '' }
            const remaining = left(t)
            const price = t.kind === 'free' ? 'Free' : t.kind === 'paid' ? pounds(t.price_pence) : `Donation${t.min_donation_pence ? ` · at least ${pounds(t.min_donation_pence)}` : ''}`
            return (
              <li key={t.id} aria-label={t.name} className="rounded-[var(--radius-row)] bg-surface-lowest p-3.5 hairline">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-body-md font-medium text-on-surface">{t.name}</p>
                    <p className="text-body-sm text-on-surface-variant">
                      {price}
                      {remaining !== null && (
                        <span className={remaining === 0 ? ' text-accent-red-soft' : ' text-on-surface-faint'}> · {remaining === 0 ? 'Sold out' : `${remaining} left`}</span>
                      )}
                    </p>
                  </div>
                  <div role="group" aria-label={`How many ${t.name}`} className="flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      aria-label={`One fewer ${t.name}`}
                      disabled={w.quantity === 0}
                      onClick={() => setQuantity(t, w.quantity - 1)}
                      className="tap-square rounded-full text-headline-sm text-on-surface hairline disabled:opacity-40"
                    >
                      −
                    </button>
                    <span className="w-8 text-center font-mono text-body-md tabular text-on-surface" aria-live="polite">
                      {w.quantity}
                    </span>
                    <button
                      type="button"
                      aria-label={`One more ${t.name}`}
                      disabled={remaining === 0 || (remaining !== null && w.quantity >= remaining) || w.quantity >= 100}
                      onClick={() => setQuantity(t, w.quantity + 1)}
                      className="tap-square rounded-full text-headline-sm text-on-surface hairline disabled:opacity-40"
                    >
                      +
                    </button>
                  </div>
                </div>
                {w.quantity > 0 && t.kind === 'donation' && (
                  <Field required label={`How much for ${t.name}, each`} className="mt-3">
                    <input
                      value={w.donation}
                      onChange={(e) => setWanted((all) => ({ ...all, [t.id]: { ...w, donation: e.target.value } }))}
                      inputMode="decimal"
                      placeholder={t.min_donation_pence ? (t.min_donation_pence / 100).toFixed(2) : '10.00'}
                      className={inputClasses}
                    />
                  </Field>
                )}
              </li>
            )
          })}
        </ul>
      </FieldGroup>

      <div className="flex flex-col gap-2">
        {total > 0 && canTakePayment && (
          <label className="flex items-center gap-2 text-body-md text-on-surface">
            <input type="checkbox" checked={paidNow} onChange={(e) => setPaidNow(e.target.checked)} className="accent-[var(--color-primary)]" />
            Paid now · {pounds(total)}
          </label>
        )}
        <label className={`flex items-center gap-2 text-body-md ${owing ? 'text-on-surface-faint' : 'text-on-surface'}`}>
          <input type="checkbox" checked={here && !owing} disabled={owing} onChange={(e) => setHere(e.target.checked)} className="accent-[var(--color-primary)]" />
          Here now — check them in
        </label>
        {owing && (
          <p className="text-body-sm text-on-surface-variant">
            They will owe {pounds(total)}, and cannot be checked in until it is paid. Their registration says so, and how to pay.
          </p>
        )}
      </div>

      {submitted && problems.length > 0 && (
        <div role="alert" className="rounded-[var(--radius-chip)] bg-error-container px-3 py-2 text-body-sm text-on-error-container">
          <p>Still needed:</p>
          <ul className="list-disc pl-5">
            {problems.map((p) => (
              <li key={p}>{p}</li>
            ))}
          </ul>
        </div>
      )}
      {error && (
        <p role="alert" className="rounded-[var(--radius-chip)] bg-error-container px-3 py-2 text-body-sm text-on-error-container">
          {error}
        </p>
      )}
      <div>
        <ActionButton type="submit" disabled={register.isPending}>
          {register.isPending ? 'Registering…' : 'Register'}
        </ActionButton>
      </div>
    </form>
  )
}

/** The date happening today, when people pick one; else the first still to come. */
function todaysDate(dates: EventDate[]): string | null {
  const today = new Date().toDateString()
  const now = Date.now()
  return (
    dates.find((d) => new Date(d.starts_at).toDateString() === today)?.id ??
    dates.find((d) => new Date(d.ends_at ?? d.starts_at).getTime() >= now)?.id ??
    dates[0]?.id ??
    null
  )
}
