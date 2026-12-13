import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { DashboardFold, FoldGrid } from './DashboardFold'
import { BellIcon } from './icons'

/*
 * The Dashboard's top cards, folded into small tiles (the Owner, 13 December
 * 2026): a line each, opened with a tap, folded again with Show less. One
 * that needs you now opens by itself; outside the Dashboard nothing folds.
 */

const card = (props: { attention?: boolean } = {}) => (
  <DashboardFold title="Waiting on you" summary="A poll for you and 1 more" icon={BellIcon} tour="reminders" {...props}>
    <section aria-label="Waiting on you">
      <p>The whole card</p>
    </section>
  </DashboardFold>
)

describe('a card folded on the Dashboard', () => {
  it('is a tile saying what it holds, and opens across the grid when tapped', async () => {
    const user = userEvent.setup()
    render(<FoldGrid>{card()}</FoldGrid>)
    const tile = screen.getByRole('button', { name: /Waiting on you\s*A poll for you and 1 more/ })
    expect(tile).toHaveAttribute('aria-expanded', 'false')
    expect(tile).toHaveAttribute('data-tour', 'reminders')
    expect(screen.queryByText('The whole card')).toBeNull()

    await user.click(tile)
    expect(screen.getByText('The whole card')).toBeInTheDocument()
    expect(screen.getByText('The whole card').closest('.col-span-full')).not.toBeNull()

    await user.click(screen.getByRole('button', { name: 'Show less of Waiting on you' }))
    expect(screen.queryByText('The whole card')).toBeNull()
    expect(screen.getByRole('button', { name: /Waiting on you/ })).toHaveAttribute('aria-expanded', 'false')
  })

  it('opens by itself when it needs you, and can still be folded', async () => {
    const user = userEvent.setup()
    render(<FoldGrid>{card({ attention: true })}</FoldGrid>)
    expect(screen.getByText('The whole card')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Show less of Waiting on you' }))
    expect(screen.queryByText('The whole card')).toBeNull()
  })

  it('folds nothing anywhere else', () => {
    render(card())
    expect(screen.getByText('The whole card')).toBeInTheDocument()
    expect(screen.queryByRole('button')).toBeNull()
  })
})

describe('where you are when a card opens and folds', () => {
  it('goes to the card opened, then back to its tile', async () => {
    const user = userEvent.setup()
    render(<FoldGrid>{card()}</FoldGrid>)
    await user.click(screen.getByRole('button', { name: /Waiting on you/ }))
    expect(screen.getByText('The whole card').closest('[tabindex="-1"]')).toHaveFocus()
    await user.click(screen.getByRole('button', { name: 'Show less of Waiting on you' }))
    expect(screen.getByRole('button', { name: /Waiting on you/ })).toHaveFocus()
  })
})
