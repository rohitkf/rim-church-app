import { useState } from 'react'

/** Put words on the clipboard. False when the browser would not: no clipboard here, or it was refused. */
export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    return false
  }
}

/**
 * A copy button's own words: "Copied" once it was, "Not copied" when the browser refused.
 *
 * Nine buttons said "Copied" as they were pressed, whatever the browser answered, so
 * somebody pasted what was there before: another sort code, another person's link.
 */
export function useCopied(): [said: 'Copied' | 'Not copied' | null, copy: (text: string) => void] {
  const [said, setSaid] = useState<'Copied' | 'Not copied' | null>(null)
  const copy = (text: string) =>
    void copyText(text).then((ok) => {
      setSaid(ok ? 'Copied' : 'Not copied')
      window.setTimeout(() => setSaid(null), ok ? 1500 : 4000)
    })
  return [said, copy]
}
