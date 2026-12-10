import { useEffect, useState } from 'react'
import { forgetPress, pressToAskAbout, rememberPress, type Pressed } from './giftReports'

/**
 * Remembers that a giving link was pressed, and says when its presser is
 * back and to be asked about it: when the page is looked at again after
 * long enough to have paid, or opened again within the hour (a phone may
 * throw the page away while PayPal is in front). One question a press:
 * answered either way, it is forgotten.
 */
export function useGaveThroughLink(): { asking: Pressed | null; press: (label: string) => void; done: () => void } {
  const [asking, setAsking] = useState<Pressed | null>(null)
  useEffect(() => {
    const look = () => {
      if (document.visibilityState === 'visible') setAsking((now) => now ?? pressToAskAbout(Date.now()))
    }
    look()
    document.addEventListener('visibilitychange', look)
    window.addEventListener('focus', look)
    window.addEventListener('pageshow', look)
    return () => {
      document.removeEventListener('visibilitychange', look)
      window.removeEventListener('focus', look)
      window.removeEventListener('pageshow', look)
    }
  }, [])
  return {
    asking,
    press: (label) => rememberPress(label, Date.now()),
    done: () => {
      forgetPress()
      setAsking(null)
    },
  }
}
