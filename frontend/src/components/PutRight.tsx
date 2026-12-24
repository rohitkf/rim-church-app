import type { Fault } from '../lib/usePutRight'

/** Every problem by name in a red box by the button, each line the way to its box (lib/usePutRight). */
export function PutRight<S extends string>({ title, faults, onGo, className = '' }: { title: string; faults: Fault<S>[]; onGo: (spot: S) => void; className?: string }) {
  if (faults.length === 0) return null
  return (
    <div role="alert" aria-label="What to put right" className={`rounded-[var(--radius-chip)] bg-error-container px-3.5 py-3 text-body-sm text-on-error-container ${className}`}>
      <p className="font-semibold">{title}</p>
      <ul className="mt-1 list-disc space-y-0.5 pl-5">
        {faults.map((f) => (
          <li key={f.spot}>
            {/* A block, so a reason that runs to two lines keeps its bullet on the first. */}
            <button type="button" onClick={() => onGo(f.spot)} className="block text-left font-medium underline underline-offset-2">
              {f.text}
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}

/** The reason under a box. Outside its label: inside, it would become part of the box's name. */
export function Reason({ id, text, className = '' }: { id: string; text: string | null; className?: string }) {
  return text ? (
    <p id={id} className={`text-label-md font-medium text-accent-red-soft ${className}`}>
      {text}
    </p>
  ) : null
}

/** Why it was not saved, by the button that was pressed: at the top of the page it was out of sight. */
export function Refused({ text, className = '' }: { text: string | null; className?: string }) {
  return text ? (
    <p role="alert" className={`rounded-[var(--radius-chip)] bg-error-container px-3.5 py-3 text-body-sm text-on-error-container ${className}`}>
      {text}
    </p>
  ) : null
}
