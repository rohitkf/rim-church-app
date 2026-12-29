/**
 * A short row of counts, each in its own box: a label over a number.
 *
 * The Teams page counts who is on a team this way. Availability had it too,
 * until its counts went into its bar (AvailabilityBar's `AnswerBar`).
 */
export interface Count {
  label: string
  value: number
}

export function CountRow({ counts, label, className = 'mt-4' }: { counts: Count[]; label: string; className?: string }) {
  return (
    <dl className={`grid grid-cols-3 gap-2 ${className}`} aria-label={label}>
      {counts.map((c) => (
        <div key={c.label} className="min-w-0 rounded-[var(--radius-row)] bg-raised px-3 py-2 hairline">
          {/* The secondary ink, not the faint one: these boxes sit inside a
              washed team row, where faint came out at 4.3:1. */}
          <dt className="truncate font-mono text-label-sm text-on-surface-variant">
            {c.label}
          </dt>
          <dd className="text-body-lg font-medium tabular-nums text-on-surface">{c.value}</dd>
        </div>
      ))}
    </dl>
  )
}
