import { useContext, useSyncExternalStore } from 'react'
import { QueryClientContext, type UseQueryResult } from '@tanstack/react-query'

/**
 * Not read yet: on its way, or waiting for signal. TanStack's own
 * `isLoading` is false for a read that waits, so a page asking only that
 * says there is nothing when it has not looked.
 */
export function notRead(...queries: Pick<UseQueryResult, 'isLoading' | 'isPending' | 'isPaused'>[]) {
  return queries.some((q) => q.isLoading || (q.isPending && q.isPaused))
}

const nothing = () => () => {}

/** Is something this page asked for, and has never had, waiting for signal? */
export function useWaitingForSignal(): boolean {
  const cache = useContext(QueryClientContext)?.getQueryCache()
  return useSyncExternalStore(
    cache?.subscribe ?? nothing,
    () => !!cache?.find({ queryKey: [], exact: false, type: 'active', fetchStatus: 'paused', predicate: (q) => q.state.status === 'pending' }),
  )
}
