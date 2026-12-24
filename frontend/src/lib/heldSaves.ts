import type { Mutation, MutationCache } from '@tanstack/react-query'
import { showToast } from './toast'

/**
 * What to say of a save made with no signal.
 *
 * It is held in the open app and tried when the signal is back: a tick on a
 * checklist in a hall with one bar of signal is worth keeping. But nothing
 * said so. The button read "Saving…" for as long as it took, beside a
 * notice that changes would not save (the Owner, 24 December 2026).
 *
 * Said here, once for every save in the app, because half the buttons that
 * read "Saving…" are only told they are busy, and a tick has no words at
 * all. As a toast, because that stands over a sheet, where the offline
 * notice is behind it. A save that would be wrong late, such as an alert
 * to everybody, sets `networkMode: 'always'` and is refused at once instead.
 */
export function watchHeldSaves(cache: MutationCache): () => void {
  const held = new Set<Mutation<unknown, Error, unknown>>()
  let failed = 0
  const settled = (m: Mutation<unknown, Error, unknown>) => {
    if (!held.delete(m) || held.size > 0) return
    if (failed > 0) showToast(failed === 1 ? 'The signal is back, but a change that was waiting did not save. Check it and try again.' : `The signal is back, but ${failed} changes that were waiting did not save. Check them and try again.`, 'error', 8000)
    else showToast('The signal is back, and what was waiting is saved.', 'success', 5000)
    failed = 0
  }
  return cache.subscribe((event) => {
    const m = event.mutation as Mutation<unknown, Error, unknown> | undefined
    if (!m) return
    if (event.type === 'removed') {
      held.delete(m)
      return
    }
    if (event.type !== 'updated') return
    if (m.state.status === 'pending') {
      if (!m.state.isPaused || held.has(m)) return
      held.add(m)
      showToast('No signal. This is waiting, and saves when the signal is back. Keep the app open.', 'error', 10_000)
    } else {
      if (m.state.status === 'error' && held.has(m)) failed += 1
      settled(m)
    }
  })
}
