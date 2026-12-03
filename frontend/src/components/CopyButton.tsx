import { useState } from 'react'

/** Copy one detail, so nobody has to retype a sort code from a screen. */
export function CopyButton({ value, what }: { value: string; what: string }) {
  const [copied, setCopied] = useState(false)
  return (
    <button
      type="button"
      aria-label={`Copy ${what}`}
      onClick={() => {
        void navigator.clipboard?.writeText(value.replace(/\s+/g, what === 'Account name' || what === 'Reference' ? ' ' : ''))
        setCopied(true)
        window.setTimeout(() => setCopied(false), 1500)
      }}
      className="tap shrink-0 rounded-full px-3 py-1.5 text-label-md text-accent-blue-soft hairline hover:bg-surface-low"
    >
      {copied ? 'Copied' : 'Copy'}
    </button>
  )
}
