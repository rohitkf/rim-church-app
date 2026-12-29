import type { AvailabilitySummary } from '../lib/availabilitySummary'

/** Segmented availability bar: green available, amber tentative, red
 * unavailable, grey track for anyone yet to answer. The
 * Dashboard's, for the whole church at a glance; Availability has the one
 * below, with the counts in it. */
export function AvailabilityBar({ summary, label }: { summary: AvailabilitySummary; label: string }) {
  const width = (n: number) => `${summary.total > 0 ? (n / summary.total) * 100 : 0}%`

  return (
    <div
      className="flex h-2 w-full overflow-hidden rounded-full bg-surface-container"
      role="img"
      aria-label={`${label}: ${summary.pct}% available, ${summary.tentative} tentative, ${summary.noAnswer} yet to answer`}
    >
      <div className="bg-success" style={{ width: width(summary.available) }} />
      <div className="bg-warning" style={{ width: width(summary.tentative) }} />
      <div className="bg-error" style={{ width: width(summary.unavailable) }} />
    </div>
  )
}

/**
 * The same bar with the counts inside it, for a team on Availability.
 *
 * It replaced a thin bar with four boxes under it, one a number (the Owner,
 * 29 December 2026: "let's have those numbers and color codes in that
 * progress bar itself"). A part is as wide as its share of the team and
 * never too narrow for its number; its word is there where it fits, wrapped
 * out of sight where it does not, so colour is not the only thing that says
 * which is which. An answer nobody gave has no part.
 */
export function AnswerBar({ summary, label, className = '' }: { summary: AvailabilitySummary; label: string; className?: string }) {
  const parts = [
    { word: 'yes', count: summary.available, look: 'bg-success text-on-error' },
    { word: 'maybe', count: summary.tentative, look: 'bg-warning text-on-error' },
    { word: 'no', count: summary.unavailable, look: 'bg-error text-on-error' },
    { word: 'not answered', count: summary.noAnswer, look: 'text-on-surface-variant' },
  ]
  if (summary.total === 0) return null
  return (
    <div
      role="img"
      aria-label={`${label}: ${parts.map((p) => `${p.count} ${p.word}`).join(', ')}`}
      className={`flex h-6 w-full overflow-hidden rounded-full bg-raised-strong ${className}`}
    >
      {parts
        .filter((p) => p.count > 0)
        .map((p) => (
          <span
            key={p.word}
            title={`${p.count} ${p.word}`}
            style={{ flex: `${p.count} 1 0` }}
            className={`flex min-w-8 flex-wrap justify-center gap-x-1 overflow-hidden px-1.5 text-label-sm font-semibold leading-6 ${p.look}`}
          >
            <span className="font-mono tabular-nums">{p.count}</span>
            <span className="whitespace-nowrap font-medium">{p.word}</span>
          </span>
        ))}
    </div>
  )
}
