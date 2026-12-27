import { useCopied } from '../lib/useCopied'

/**
 * Copy one detail, so nobody has to retype a sort code from a screen. `unspaced` is for a number shown in groups,
 * which goes into a bank's box without its spaces; anything else is copied as it is written.
 */
export function CopyButton({ value, what, unspaced = false }: { value: string; what: string; unspaced?: boolean }) {
  const [copied, copy] = useCopied()
  return (
    <button
      type="button"
      aria-label={`Copy ${what}`}
      onClick={() => copy(unspaced ? value.replace(/\s+/g, '') : value)}
      className="tap shrink-0 rounded-full px-3 py-1.5 text-label-md text-accent-blue-soft hairline hover:bg-surface-low"
    >
      {copied ?? 'Copy'}
    </button>
  )
}
