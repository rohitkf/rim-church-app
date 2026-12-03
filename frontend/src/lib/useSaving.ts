import { useState } from 'react'
import { useErrorText } from './useErrorText'

/** Run a save: busy while it goes, the error said in the sheet if it fails. */
export function useSaving(fallback: string) {
  const errorText = useErrorText()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const run = async (work: () => Promise<unknown>, then: () => void) => {
    setBusy(true)
    setError(null)
    try {
      await work()
      // Free again before what follows: a sheet that stays open after a save (a question to answer) must not sit with its buttons dead.
      setBusy(false)
      then()
    } catch (err) {
      setError(errorText(err, fallback))
      setBusy(false)
    }
  }
  return { busy, error, setError, run }
}
