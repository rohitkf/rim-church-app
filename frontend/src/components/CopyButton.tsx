import { useCopied } from '../lib/useCopied'

/** Copy one detail, so nobody has to retype a sort code from a screen. */
export function CopyButton({ value, what }: { value: string; what: string }) {
  const [copied, copy] = useCopied()
  return (
    <button
      type="button"
      aria-label={`Copy ${what}`}
      onClick={() => copy(value.replace(/\s+/g, what === 'Account name' || what === 'Reference' ? ' ' : ''))}
      className="tap shrink-0 rounded-full px-3 py-1.5 text-label-md text-accent-blue-soft hairline hover:bg-surface-low"
    >
      {copied ?? 'Copy'}
    </button>
  )
}
