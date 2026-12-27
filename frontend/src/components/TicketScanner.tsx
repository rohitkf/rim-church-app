import { type FormEvent, useCallback, useRef, useState } from 'react'
import { ActionButton, Overlay, Pill, inputClasses } from './Surface'
import { useQrCamera } from '../lib/qrCamera'
import { codeFromScan } from '../lib/registrationLinks'
import { pounds } from '../lib/money'
import { checkedInToday, checkedInWords, isPaid, whenWords, type EventDate, type OrderRow } from '../lib/registrations'
import { paymentWordsOf } from '../lib/orderFilters'
import { READER_LOCALE } from '../lib/readerLocale'

/**
 * The door (0246, 0247): the camera reads the QR code on each ticket —
 * which says its /ticket/<code> link — and the order comes up: who, how
 * many, whether it is paid, whether they are here already. A paid ticket
 * is checked in the moment it is read, no tap; one that still owes is
 * held up with Check in and Paid now, check in, for whoever pays at
 * reception. The camera keeps running; the next ticket in view replaces
 * the last. A code can also be typed, for a phone whose camera will not
 * read. A check-in is a day's: on the second day of a two-day event the
 * same ticket is checked in again.
 *
 * ScannerPanel is the working part, which Reception (/door) lays into its
 * own page; TicketScanner is the same in a sheet, for the event's page.
 * On Reception the camera waits for a tap (`askFirst`): a page opened to
 * look somebody up should not start the camera. The sheet opens from its
 * own Scan tickets button, so it starts at once.
 */
export interface ScannerProps {
  orders: OrderRow[]
  dates: EventDate[]
  busy: boolean
  /** Settles when it is saved and the list read again; refused, the card says so. */
  onCheckIn: (order: OrderRow) => Promise<unknown>
  onPaidAndCheckIn: (order: OrderRow) => Promise<unknown>
  /** Takes a check-in back from the card it was made on: a scan lets somebody in without a tap, so the way out is here too. */
  onUndoCheckIn?: (order: OrderRow) => void
  /** May take the money there and then (0251); off, an owing ticket is only held up. */
  canTakePayment?: boolean
  /** The camera runs only while this is on (a hidden tab keeps its hands off it). */
  active?: boolean
  /** Wait for a tap before starting the camera, and offer a way to stop it. */
  askFirst?: boolean
}

export function ScannerPanel({ orders, dates, busy, onCheckIn, onPaidAndCheckIn, onUndoCheckIn, canTakePayment = true, active = true, askFirst = false }: ScannerProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null)
  const [cameraOn, setCameraOn] = useState(!askFirst)
  const [found, setFound] = useState<{ code: string; saving: 'going' | 'done' | 'refused' | null } | null>(null)
  const [typed, setTyped] = useState('')
  const lastRef = useRef<string | null>(null)

  const letIn = useCallback((order: OrderRow, press: (order: OrderRow) => Promise<unknown>) => {
    // The camera may be on the next ticket by the time this one is answered.
    const now = (saving: 'going' | 'done' | 'refused') => setFound((was) => (was?.code === order.code ? { ...was, saving } : was))
    now('going')
    press(order).then(
      () => now('done'),
      () => now('refused'),
    )
  }, [])

  const take = useCallback(
    (code: string) => {
      if (lastRef.current === code) return
      lastRef.current = code
      const order = orders.find((o) => o.code === code) ?? null
      // Paid (or nothing to pay), live, not yet here, and for today — or
      // for every date: in they go, no tap. Anything else is held up.
      const day = order?.date_id ? dates.find((d) => d.id === order.date_id) : undefined
      const forAnotherDay = !!day && new Date(day.starts_at).toDateString() !== new Date().toDateString()
      const walkIn = !!order && order.status === 'confirmed' && !checkedInToday(order) && isPaid(order) && !forAnotherDay
      setFound({ code, saving: null })
      if (walkIn) letIn(order, onCheckIn)
      try {
        navigator.vibrate?.(order ? 40 : [30, 40, 30])
      } catch {
        // No haptics here; the card is enough.
      }
    },
    [orders, dates, onCheckIn, letIn],
  )
  const onText = useCallback(
    (text: string) => {
      const code = codeFromScan(text)
      if (code) take(code)
    },
    [take],
  )
  const phase = useQrCamera(videoRef, onText, active && cameraOn)

  const submitTyped = (e: FormEvent) => {
    e.preventDefault()
    const code = codeFromScan(typed)
    if (!code) return
    lastRef.current = null
    take(code)
    setTyped('')
  }
  const next = () => {
    lastRef.current = null
    setFound(null)
  }

  // Always the order as it now stands: a check-in refreshes the list, and a list that arrives late corrects the card.
  const order = found ? (orders.find((o) => o.code === found.code) ?? null) : null
  const today = new Date().toDateString()
  const orderDate = order?.date_id ? dates.find((d) => d.id === order.date_id) : undefined
  const otherDay = !!orderDate && new Date(orderDate.starts_at).toDateString() !== today
  const owes = !!order && order.status === 'confirmed' && order.total_pence > 0 && !isPaid(order)
  const inToday = !!order && checkedInToday(order)
  const going = found?.saving === 'going' && !inToday
  const refused = found?.saving === 'refused' && !inToday
  const letInNow = inToday && (found?.saving === 'going' || found?.saving === 'done')
  // Seen in the account (0267) and not yet marked as paid: nothing to collect.
  const verified = owes && !!order?.payment_verified_at

  return (
    <div>
      {!cameraOn ? (
        <button
          type="button"
          onClick={() => setCameraOn(true)}
          className="tap flex aspect-[4/3] w-full flex-col items-center justify-center gap-3 rounded-[var(--radius-chip)] bg-surface-container text-on-surface hairline hover:bg-raised"
        >
          <svg aria-hidden="true" viewBox="0 0 24 24" className="h-10 w-10 text-accent-blue-soft" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M4 8V6a2 2 0 0 1 2-2h2M16 4h2a2 2 0 0 1 2 2v2M20 16v2a2 2 0 0 1-2 2h-2M8 20H6a2 2 0 0 1-2-2v-2M7 12h10" />
          </svg>
          <span className="text-headline-sm">Start scanning</span>
          <span className="text-body-sm text-on-surface-variant">Opens the camera to read tickets</span>
        </button>
      ) : (
      <div className="relative aspect-[4/3] w-full overflow-hidden rounded-[var(--radius-chip)] bg-black">
        <video ref={videoRef} playsInline muted className="h-full w-full object-cover" />
        <div aria-hidden="true" className="pointer-events-none absolute inset-8 rounded-[var(--radius-chip)] shadow-[0_0_0_2px_rgba(255,255,255,0.65)]" />
        {askFirst && (
          <button
            type="button"
            onClick={() => setCameraOn(false)}
            className="tap absolute right-3 top-3 rounded-full bg-black/60 px-4 text-label-md font-medium text-white backdrop-blur hover:bg-black/75"
          >
            Stop camera
          </button>
        )}
        {phase !== 'scanning' && (
          <p className="absolute inset-0 flex items-center justify-center px-6 text-center text-body-sm text-white/80">
            {phase === 'starting' && 'Starting the camera…'}
            {phase === 'denied' && 'The camera was refused. Allow camera access for this site, or type the code below.'}
            {phase === 'unavailable' && 'This browser will not give the page a camera. Type the code below.'}
          </p>
        )}
      </div>
      )}

      {found && (
        <section aria-label="Ticket found" className="mt-4 rounded-[var(--radius-chip)] bg-surface-container p-4">
          {!order ? (
            <>
              <Pill tone="red">Not a ticket for this event</Pill>
              <p className="mt-2 font-mono text-body-sm text-on-surface-variant">{found.code}</p>
            </>
          ) : (
            <>
              <div className="flex flex-wrap items-center gap-2">
                {order.status === 'cancelled' ? (
                  <Pill tone="red">Cancelled — not valid</Pill>
                ) : refused ? (
                  <Pill tone="red">Not checked in</Pill>
                ) : going ? (
                  <Pill tone="neutral">Checking in…</Pill>
                ) : letInNow ? (
                  <Pill tone="green">Checked in</Pill>
                ) : inToday ? (
                  <Pill tone="blue">Already {checkedInWords(order.checked_in_at!).replace(/^C/, 'c')}</Pill>
                ) : order.checked_in_at ? (
                  <Pill tone="neutral">Checked in {new Date(order.checked_in_at).toLocaleDateString(READER_LOCALE, { weekday: 'short' })} · not yet today</Pill>
                ) : owes ? (
                  // Never "Valid" beside "Not a ticket yet": one card, one verdict.
                  <Pill tone="orange">{verified ? 'To mark as paid' : 'Payment needed'}</Pill>
                ) : (
                  <Pill tone="green">Valid</Pill>
                )}
                {order.status === 'confirmed' && order.total_pence > 0 && order.payment_verified_at && (
                  <Pill tone="green" dot>
                    Verified payment
                  </Pill>
                )}
                {order.status === 'confirmed' && order.total_pence === 0 && order.promo_code && <Pill tone="neutral">Free with code {order.promo_code}</Pill>}
                {order.status === 'confirmed' && order.total_pence > 0 && (
                  <Pill tone={order.payment_status === 'received' || order.payment_status === 'waived' ? 'green' : 'orange'}>{paymentWordsOf(order)}</Pill>
                )}
              </div>
              {refused && (
                <p role="alert" className="mt-2 text-body-sm text-error">
                  That was not saved, so they are not checked in yet. Try again.
                </p>
              )}
              <h3 className="mt-2 text-headline-sm text-on-surface">
                {order.name}
                <span className="text-on-surface-variant">
                  {' '}
                  · {order.quantity} {order.quantity === 1 ? 'ticket' : 'tickets'}
                </span>
              </h3>
              {order.tickets.some((t) => t.attendee_name) && (
                <p className="text-body-sm text-on-surface-variant">For {order.tickets.map((t) => t.attendee_name).filter(Boolean).join(', ')}</p>
              )}
              {orderDate && (
                <p className={`text-body-sm ${otherDay ? 'text-accent-orange-soft' : 'text-on-surface-variant'}`}>
                  {otherDay ? 'For another day: ' : ''}
                  {whenWords(orderDate.starts_at, orderDate.ends_at)}
                </p>
              )}
              {owes && !verified && (
                <p className="mt-1 text-body-sm text-accent-orange-soft">
                  {pounds(order.total_pence)} still to pay.
                  {order.payment_status === 'reported' && ` They say they paid${order.proof_reference ? ` (ref ${order.proof_reference})` : ''}; the office has not checked it yet.`}
                </p>
              )}
              {verified && (
                <p className="mt-1 text-body-sm text-accent-green-soft">{pounds(order.total_pence)} has been seen in the account. Nothing more to collect: it only wants marking as paid.</p>
              )}
              {owes && !inToday && (
                <p className="mt-1 text-body-sm font-medium text-on-surface">
                  {verified
                    ? canTakePayment
                      ? 'Not a ticket yet: mark it as paid to check them in.'
                      : 'Not a ticket yet: they cannot be checked in until it is marked as paid. Send them to whoever is taking payments.'
                    : canTakePayment
                      ? 'Not a ticket yet: take the payment to check them in.'
                      : 'Not a ticket yet: they cannot be checked in until it is paid. Send them to whoever is taking payments.'}
                </p>
              )}
              {order.notes && <p className="mt-1 text-body-sm text-on-surface-variant">Note: {order.notes}</p>}
              <p className="mt-1 font-mono text-label-sm text-on-surface-faint">{order.code}</p>
            </>
          )}
          <div className="mt-4 flex flex-wrap gap-2">
            {/* Not while it owes (0266): the money first, then the door. */}
            {order && order.status === 'confirmed' && !inToday && !going && !owes && (
              <ActionButton tone="success" onClick={() => letIn(order, onCheckIn)} disabled={busy}>
                Check in{order.quantity > 1 ? ` all ${order.quantity}` : ''}
              </ActionButton>
            )}
            {order && order.status === 'confirmed' && !inToday && !going && owes && canTakePayment && (
              <ActionButton tone="success" onClick={() => letIn(order, onPaidAndCheckIn)} disabled={busy}>
                Paid &amp; check in{order.quantity > 1 ? ` all ${order.quantity}` : ''}
              </ActionButton>
            )}
            {order && order.status === 'confirmed' && inToday && onUndoCheckIn && (
              <ActionButton
                tone="quiet"
                onClick={() => {
                  // No longer "checked in": the card goes back to offering it.
                  setFound((was) => (was ? { ...was, saving: null } : was))
                  onUndoCheckIn(order)
                }}
                disabled={busy}
              >
                Undo check-in
              </ActionButton>
            )}
            <ActionButton tone="ghost" onClick={next}>
              Next
            </ActionButton>
          </div>
        </section>
      )}

      <form onSubmit={submitTyped} className="mt-4 flex items-center gap-2">
        <input
          value={typed}
          onChange={(e) => setTyped(e.target.value.toUpperCase())}
          aria-label="Ticket code"
          placeholder="Or type the code"
          autoCapitalize="characters"
          autoCorrect="off"
          maxLength={80}
          className={`${inputClasses} flex-1`}
        />
        {/* Not "Find": a paid ticket's code checks them in, as its QR code would. */}
        <ActionButton type="submit" tone="quiet" disabled={!codeFromScan(typed)}>
          Enter code
        </ActionButton>
      </form>
    </div>
  )
}

/** The scanner in a sheet over the event's page. */
export function TicketScanner({ onClose, ...panel }: ScannerProps & { onClose: () => void }) {
  return (
    <Overlay label="Scan tickets" align="sheet" onDismiss={onClose}>
      <div className="w-full rounded-t-[var(--radius-card)] bg-surface-lowest p-5 shadow-[inset_0_0_0_1px_var(--color-outline-variant),var(--shadow-lifted)] sm:max-w-md sm:rounded-[var(--radius-card)]">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-headline-md">Scan tickets</h2>
            <p className="mt-1 text-body-sm text-on-surface-variant">Point the camera at the QR code on a ticket.</p>
          </div>
          <button type="button" onClick={onClose} className="tap rounded-full hairline px-4 py-2 text-body-sm font-medium text-on-surface">
            Done
          </button>
        </div>
        <div className="mt-4">
          <ScannerPanel {...panel} />
        </div>
      </div>
    </Overlay>
  )
}
