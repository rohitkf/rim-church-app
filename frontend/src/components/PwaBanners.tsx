import { useMutationState } from '@tanstack/react-query'
import { usePwa } from '../lib/usePwa'

/**
 * What an installed app has to be able to say for itself when the
 * connection goes.
 *
 * It sits at the bottom on a phone, above the home bar, where a thumb can
 * reach it and where it doesn't cover the header.
 *
 * A new version is announced at the top of the screen instead, with its
 * Reload button — see UpdateNotice.
 */
export function PwaBanners() {
  const { offline } = usePwa()

  return offline ? <OfflineNotice /> : null
}

function OfflineNotice() {
  // Saves held until the signal is back (lib/heldSaves), counted for as long as any is.
  const waiting = useMutationState({ filters: { status: 'pending' }, select: (m) => m.state.isPaused }).filter(Boolean).length
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-40 flex flex-col items-center gap-2 px-4 pb-[calc(1rem+env(safe-area-inset-bottom))]">
      <div
        role="status"
        className="pointer-events-auto flex items-center gap-2.5 rounded-full bg-surface-container px-4 py-2.5 text-body-sm text-on-surface shadow-[var(--shadow-lifted)] ring-1 ring-black/8 dark:ring-white/12"
      >
        <span className="h-2 w-2 shrink-0 rounded-full bg-warning" aria-hidden="true" />
        {waiting === 0
          ? 'Offline. You can read what’s here; nothing saves until the signal is back.'
          : `Waiting for signal: ${waiting === 1 ? '1 change is' : `${waiting} changes are`} held until it is back. Keep the app open.`}
      </div>
    </div>
  )
}
