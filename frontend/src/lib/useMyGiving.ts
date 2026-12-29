import { useQuery } from '@tanstack/react-query'
import { useAuth } from '../auth/AuthContext'
import { GIVING_RECORDS_KEY, fetchMyGiving } from './givingRecords'

/** What the church keeps on you as a giver: read once, for the reference at the top of the page and the rest under it. */
export function useMyGiving() {
  const me = useAuth().session?.user.id ?? null
  return { me, mine: useQuery({ queryKey: [...GIVING_RECORDS_KEY, 'mine', me], queryFn: () => fetchMyGiving(me as string), enabled: !!me }) }
}
