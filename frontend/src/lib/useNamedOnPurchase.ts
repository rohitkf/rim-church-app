import { useQuery } from '@tanstack/react-query'
import { useAuth } from '../auth/AuthContext'
import { supabase } from './supabaseClient'

export const namedOnPurchaseKey = (id: string | undefined) => ['purchase-requests', 'named', id] as const

/** Whether this person asked for a purchase that has been sent, sent it, or is the one responsible for it (0417). */
export async function fetchNamedOnPurchase(id: string): Promise<boolean> {
  const { data, error } = await supabase
    .from('purchase_requests')
    .select('id')
    .not('step', 'is', null)
    .or(`responsible_id.eq.${id},requested_by.eq.${id},submitted_by.eq.${id}`)
    .limit(1)
  if (error) throw error
  return (data ?? []).length > 0
}

/**
 * The same of whoever is signed in: it opens Purchase Requests to somebody no right opens it to, who
 * may be asked a question about one. `ask` is false where the page is open to them anyway. Never under
 * View as: a preview is of a standing, and being named is one person's own.
 */
export function useNamedOnPurchase(ask: boolean): { named: boolean; settled: boolean } {
  const { session, viewAs } = useAuth()
  const myId = session?.user.id
  const enabled = ask && !!myId && !viewAs
  const query = useQuery({ queryKey: namedOnPurchaseKey(myId), queryFn: () => fetchNamedOnPurchase(myId!), enabled, staleTime: 5 * 60_000 })
  return { named: enabled && !!query.data, settled: !query.isLoading }
}
