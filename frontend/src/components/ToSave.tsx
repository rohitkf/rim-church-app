import type { ReactNode } from 'react'
import { Tile } from './Surface'

/**
 * What a draft of rules or settings would change, listed above its Save bar.
 * `nested`: on a card that is already one (components/PageControls), where a
 * second tile and a heading as big as the card's own would read as another card.
 */
export function ToSave({ count, nested = false, children }: { count: number; nested?: boolean; children: ReactNode }) {
  const words = `${count === 1 ? 'One change' : `${count} changes`} to save`
  if (nested) {
    return (
      <section className="rounded-[var(--radius-row)] bg-raised px-4 py-3.5">
        <h3 className="text-body-sm font-semibold text-on-surface">{words}</h3>
        {children}
      </section>
    )
  }
  return (
    <Tile tone="warning" as="section">
      <h2 className="text-body-md font-medium text-on-surface">{words}</h2>
      {children}
    </Tile>
  )
}
