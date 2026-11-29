import { useEffect, useState } from 'react'
import { dismissToast, subscribeToasts, type Toast } from '../lib/toast'
import { CheckIcon, WarningIcon } from './icons'

/**
 * Where toasts appear: above the dock, centred, out of the way of the
 * thumb — and above a notice floating there (FloatingNotice), not on it. Polite, so a screen reader says "Saved" without interrupting.
 *
 * One with something to press — "Undo" — is a button in the same pill.
 * Pressing it runs the action and takes the toast down, so it cannot be
 * pressed twice.
 */
export function Toaster() {
  const [list, setList] = useState<Toast[]>([])
  useEffect(() => subscribeToasts(setList), [])
  return (
    <div
      role="status"
      aria-live="polite"
      className="pointer-events-none fixed inset-x-0 bottom-[calc(7rem+var(--notice-h,0px))] z-[60] flex flex-col items-center gap-2 px-4 sm:bottom-[calc(2rem+var(--notice-h,0px))]"
    >
      {list.map((t) => (
        <div
          key={t.id}
          className={`pointer-events-auto flex max-w-full items-center gap-2 rounded-full py-2.5 text-body-sm font-medium shadow-[var(--shadow-lifted)] ${
            t.action ? 'pl-4 pr-2' : 'px-4'
          } ${t.tone === 'error' ? 'bg-error text-on-error' : 'bg-on-surface text-background'}`}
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
        </div>
      ))}
    </div>
  )
}
