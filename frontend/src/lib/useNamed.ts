import { useEffect } from 'react'
import { useLocation, useSearchParams } from 'react-router-dom'

/**
 * The one request or claim a link names (`?request=`, `?claim=`): from Share, a bell, an email or the Dashboard.
 *
 * `visit` is different each time such a link is followed, and null without one. The list goes by it: that one is opened
 * and gone to, and every other is shut (RequestTile), also for somebody who was on the page already.
 */
export function useNamed(param: string, isHere: (id: string) => boolean, elementId: (id: string) => string, read: { isSuccess: boolean; fetchStatus: string; isFetchedAfterMount: boolean }) {
  const [params] = useSearchParams()
  const { key } = useLocation()
  const id = params.get(param)
  const visit = id ? `${key} ${id}` : null
  const found = !!id && isHere(id)
  const target = found ? elementId(id) : null
  useEffect(() => {
    if (target) document.getElementById(target)?.scrollIntoView?.({ block: 'start' })
  }, [target, visit])
  return {
    id,
    visit,
    // What is kept from last time may be from before it was sent: not said to be missing until the list has been read.
    missing: !!id && !found && read.isSuccess && (read.fetchStatus === 'idle' || read.isFetchedAfterMount),
  }
}
