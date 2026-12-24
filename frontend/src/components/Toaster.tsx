import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react'
import { createPortal } from 'react-dom'
import { dismissToast, holdToast, releaseToast, setToastSeconds, subscribeToasts, toastLeft, type Toast } from '../lib/toast'
import { useAppSettings } from '../lib/appSettings'
import { CheckIcon, WarningIcon } from './icons'

/**
 * Where toasts appear: above the dock, centred, out of the way of the
 * thumb — and above a notice floating there (FloatingNotice), not on it. Polite, so a screen reader says "Saved" without interrupting.
 *
 * One with something to press — "Undo" — is a button in the same pill.
 * Pressing it runs the action and takes the toast down, so it cannot be
 * pressed twice.
 *
 * Each says how long it has (the Owner, 12 December 2026: "show the
 * countdown for that toaster as well so that i know how long it'll take
 * before it auto dissapears"): a ring at its end that empties, with the
 * seconds left inside it. And each can be slid off to either side ("ad
 * ability to slide the toast to remove it"). The ring is a button too,
 * so a keyboard and a mouse have the same way out as a thumb. While a
 * finger is on one, or the mouse over it, its clock stands still.
 */
export function Toaster() {
  const [list, setList] = useState<Toast[]>([])
  useEffect(() => subscribeToasts(setList), [])
  // How long a message stays is the church's (Settings › General, 0399).
  const { toast_seconds: seconds } = useAppSettings()
  useEffect(() => setToastSeconds(seconds), [seconds])
  // On the body, as a sheet is: inside the shell it was drawn under every sheet, whatever its z-index said,
  // so "No signal" and "Saved" were behind the form they were about.
  return createPortal(
    <div
      role="status"
      aria-live="polite"
      className="pointer-events-none fixed inset-x-0 bottom-[calc(7rem+var(--notice-h,0px))] z-[60] flex flex-col items-center gap-2 overflow-x-clip px-4 sm:bottom-[calc(2rem+var(--notice-h,0px))]"
    >
      {list.map((t) => (
        <ToastPill key={t.id} toast={t} />
      ))}
    </div>,
    document.body,
  )
}

/** How far a toast has to be slid before letting go takes it down. */
const SWIPE_AWAY = 72
/** How far a finger may wander and still be a press, not a slide. */
const SWIPE_STARTS = 8
/** How long it takes to leave once let go past the line. */
const LEAVE_MS = 160

function ToastPill({ toast: t }: { toast: Toast }) {
  const left = useLeft(t)
  // Where the finger went down, and how far it has gone since.
  const from = useRef<{ x: number; pointer: number } | null>(null)
  const [dx, setDx] = useState(0)
  const [sliding, setSliding] = useState(false)
  const [leaving, setLeaving] = useState<-1 | 1 | null>(null)
  // A slide ends in a click on whatever was under the finger; that click is not a press.
  const slid = useRef(false)

  const down = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (leaving) return
    from.current = { x: e.clientX, pointer: e.pointerId }
    slid.current = false
    holdToast(t.id)
  }
  const move = (e: ReactPointerEvent<HTMLDivElement>) => {
    const start = from.current
    if (!start || start.pointer !== e.pointerId) return
    const by = e.clientX - start.x
    if (!sliding && Math.abs(by) < SWIPE_STARTS) return
    if (!sliding) {
      setSliding(true)
      slid.current = true
      // So the slide carries on when the finger leaves the pill. jsdom has no pointer capture.
      e.currentTarget.setPointerCapture?.(e.pointerId)
    }
    setDx(by)
  }
  const up = (e: ReactPointerEvent<HTMLDivElement>) => {
    const start = from.current
    if (!start || start.pointer !== e.pointerId) return
    from.current = null
    const by = sliding ? e.clientX - start.x : 0
    setSliding(false)
    if (Math.abs(by) >= SWIPE_AWAY) {
      setLeaving(by < 0 ? -1 : 1)
      window.setTimeout(() => dismissToast(t.id), LEAVE_MS)
      return
    }
    setDx(0)
    // A mouse still over it keeps it; a finger lifted lets it run.
    if (e.pointerType !== 'mouse') releaseToast(t.id)
  }

  const seconds = Math.max(1, Math.ceil(left / 1000))
  const share = t.ms > 0 ? Math.min(1, left / t.ms) : 0
  const shift = leaving ? leaving * 480 : dx

  return (
    <div
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={up}
      onPointerCancel={up}
      onPointerEnter={(e) => e.pointerType === 'mouse' && holdToast(t.id)}
      onPointerLeave={(e) => e.pointerType === 'mouse' && !from.current && releaseToast(t.id)}
      onClickCapture={(e) => {
        if (!slid.current) return
        slid.current = false
        e.preventDefault()
        e.stopPropagation()
      }}
      data-toast="true"
      style={{
        transform: shift ? `translateX(${shift}px)` : undefined,
        opacity: leaving ? 0 : Math.max(0.35, 1 - Math.abs(dx) / 220),
        transition: sliding ? 'none' : `transform ${LEAVE_MS}ms var(--ease-glide), opacity ${LEAVE_MS}ms var(--ease-glide)`,
      }}
      // Sideways is the toast's; up and down stay the page's to scroll.
      className={`pointer-events-auto flex max-w-full touch-pan-y select-none items-center gap-2 rounded-full py-2 pl-4 pr-2 text-body-sm font-medium shadow-[var(--shadow-lifted)] ${
        t.tone === 'error' ? 'bg-error text-on-error' : 'bg-on-surface text-background'
      }`}
    >
      {t.tone === 'error' ? (
        <WarningIcon aria-hidden="true" width={16} height={16} className="shrink-0" />
      ) : (
        <CheckIcon aria-hidden="true" width={16} height={16} className="shrink-0" />
      )}
      <span className="min-w-0 [overflow-wrap:anywhere]">{t.text}</span>
      {t.action && (
        <button
          type="button"
          onClick={() => {
            const { run } = t.action!
            dismissToast(t.id)
            run()
          }}
          className="tap ml-1 shrink-0 rounded-full bg-background/15 px-3 py-1 text-body-sm font-semibold underline decoration-current/50 underline-offset-2 hover:bg-background/25"
        >
          {t.action.label}
        </button>
      )}
      <button
        type="button"
        onClick={() => dismissToast(t.id)}
        // Said once, not once a second: the number is for the eye.
        aria-label={`Dismiss: ${t.text}`}
        title="Dismiss"
        // No `tap-square`: at a fixed 28px the floor would stretch the ring into an oval (index.css, touch targets).
        className="relative ml-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full hover:bg-background/15"
      >
        <svg aria-hidden="true" viewBox="0 0 28 28" className="absolute inset-0 h-full w-full -rotate-90">
          <circle cx="14" cy="14" r={RING_R} fill="none" stroke="currentColor" strokeOpacity="0.25" strokeWidth="2.5" />
          <circle
            cx="14"
            cy="14"
            r={RING_R}
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeDasharray={RING_LENGTH}
            strokeDashoffset={RING_LENGTH * (1 - share)}
            data-toast-ring="true"
          />
        </svg>
        <span aria-hidden="true" data-toast-seconds="true" className="tabular relative font-mono text-[11px] font-semibold leading-none">
          {seconds}
        </span>
      </button>
    </div>
  )
}

const RING_R = 11
const RING_LENGTH = 2 * Math.PI * RING_R

/** What a toast has left, read again ten times a second while it is up; standing still while it is held. */
function useLeft(t: Toast): number {
  const [left, setLeft] = useState(() => toastLeft(t))
  useEffect(() => {
    const read = () => setLeft(toastLeft(t))
    read()
    if (t.heldLeft !== undefined) return
    const id = window.setInterval(read, 100)
    return () => window.clearInterval(id)
  }, [t])
  return left
}
