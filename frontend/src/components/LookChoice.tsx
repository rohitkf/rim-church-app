import { LOOKS, looksOwnColour, paletteShown, withLook, type Look } from '../lib/looks'
import { radioKeys } from '../lib/radioKeys'
import { useLookChoices } from '../lib/useLooks'
import { CheckIcon } from './icons'

/**
 * The looks, each drawn in small: the one picker behind Settings ›
 * Appearance (a person's own) and Settings › App Look (the church's). A
 * look with a colour of its own is shown in it.
 */
export function LookChoice<T extends string>({
  label,
  value,
  onChange,
  first,
  inUse,
}: {
  label: string
  value: T | Look
  onChange: (next: T | Look) => void
  /** An answer before the looks, and the look its sample is drawn in. */
  first?: { value: T; label: string; blurb: string; sample: Look }
  inUse?: Look
}) {
  const choices = useLookChoices()
  const options: { value: T | Look; label: string; blurb: string; sample: Look }[] = [...(first ? [first] : []), ...LOOKS.map((l) => ({ ...l, sample: l.value }))]
  return (
    <div role="radiogroup" aria-label={label} onKeyDown={radioKeys} className="grid grid-cols-2 gap-2 sm:gap-3 md:grid-cols-3">
      {options.map((l) => {
        const on = l.value === value
        // A look with a colour of its own is drawn in it, and the rest in the colour they would come in.
        const own = looksOwnColour(l.sample)
        const colour = own === 'blue' ? paletteShown(withLook(choices, l.sample)) : own
        return (
          <button
            key={l.value}
            type="button"
            role="radio"
            aria-checked={on}
            tabIndex={on ? 0 : -1}
            aria-label={l.label}
            aria-describedby={`look-${l.value}`}
            onClick={() => onChange(l.value)}
            className={`flex min-w-0 flex-col gap-2.5 rounded-[var(--radius-panel)] p-2 text-left transition-shadow duration-200 sm:p-3 ${
              on ? 'shadow-[inset_0_0_0_2px_var(--color-primary)]' : 'hairline'
            }`}
          >
            <span className={`look-sample w-full palette-${colour}`} data-sample={l.sample} aria-hidden="true">
              <span>
                <i className="w-2/5" />
                <i className="w-4/5" />
                <i className="w-3/5" />
                <span>
                  <b />
                  <b />
                </span>
              </span>
            </span>
            <span className="flex w-full items-start gap-2 px-1 pb-1">
              <span className="min-w-0 flex-1">
                <span className="block text-body-md font-medium text-on-surface">
                  {l.label}
                </span>
                <span id={`look-${l.value}`} className="mt-0.5 block text-label-md font-normal text-on-surface-variant">
                  {l.value === inUse && <span className="font-medium text-on-surface">In use. </span>}
                  {l.blurb}
                </span>
              </span>
              {on && <CheckIcon width={18} height={18} aria-hidden="true" className="mt-0.5 shrink-0 text-accent-blue-soft" />}
            </span>
          </button>
        )
      })}
    </div>
  )
}
