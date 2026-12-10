import { oneDay, planParts, type GuestPlan, type GuestTalkView } from '../lib/guestPastors'

/**
 * A guest pastor's visit as the church has arranged it (0384): when they
 * speak, where they stay, who to call, travel, meals, anything else, and
 * the church's own note. Only the parts that have something in them, and
 * nothing at all while the church has set none.
 *
 * Drawn the same in two places, so whoever keeps the directory sees what
 * the pastor sees: on the pastor's own link, and on the visit's card.
 */
export function GuestVisitDetails({ plan, talks, title = 'Your visit' }: { plan: GuestPlan | null | undefined; talks: GuestTalkView[]; title?: string }) {
  const parts = planParts(plan, talks, oneDay)
  if (parts.length === 0) return null
  return (
    <section aria-label={title} className="flex flex-col gap-4 rounded-[var(--radius-card)] bg-surface-lowest p-5 hairline">
      <h2 className="text-headline-sm text-on-surface">{title}</h2>
      <dl className="flex flex-col gap-3">
        {parts.map((p) => (
          <div key={p.heading}>
            <dt className="text-label-md font-semibold text-on-surface">{p.heading}</dt>
            {p.lines.map((line) => (
              <dd key={line} className="m-0 break-words text-body-md text-on-surface-variant">
                {line}
              </dd>
            ))}
          </div>
        ))}
      </dl>
    </section>
  )
}
