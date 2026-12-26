import { describe, expect, it } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { AppearanceCard } from './AppearanceCard'

describe('Appearance', () => {
  it('chooses the theme from one segmented control, and it takes at once', async () => {
    const user = userEvent.setup()
    render(<AppearanceCard />)
    const theme = screen.getByRole('radiogroup', { name: 'Theme' })
    expect(within(theme).getAllByRole('radio').map((r) => r.textContent)).toEqual(['Light', 'Dark', 'Auto'])
    await user.click(within(theme).getByRole('radio', { name: 'Light' }))
    expect(within(theme).getByRole('radio', { name: 'Light' })).toHaveAttribute('aria-checked', 'true')
    expect(document.documentElement.dataset.theme).toBe('light')
    await user.click(within(theme).getByRole('radio', { name: 'Dark' }))
    expect(within(theme).getByRole('radio', { name: 'Light' })).toHaveAttribute('aria-checked', 'false')
  })

  it('switches how teams are drawn, with a row to judge it by', async () => {
    const user = userEvent.setup()
    render(<AppearanceCard />)
    const style = screen.getByRole('radiogroup', { name: 'How teams are drawn' })
    await user.click(within(style).getByRole('radio', { name: 'Dot' }))
    expect(within(style).getByRole('radio', { name: 'Dot' })).toHaveAttribute('aria-checked', 'true')
    await user.click(within(style).getByRole('radio', { name: 'Gradient' }))
    expect(within(style).getByRole('radio', { name: 'Gradient' })).toHaveAttribute('aria-checked', 'true')
  })

  it('has the same pinch-to-zoom switch as the account menu, off by default', async () => {
    const user = userEvent.setup()
    render(<AppearanceCard />)
    const zoom = screen.getByRole('switch', { name: 'Pinch to zoom' })
    expect(zoom).not.toBeChecked()
    await user.click(zoom)
    expect(zoom).toBeChecked()
    await user.click(zoom)
    expect(zoom).not.toBeChecked()
  })

  it('gives the app a colour, and takes it back to blue', async () => {
    const user = userEvent.setup()
    render(<AppearanceCard />)
    const colour = screen.getByRole('radiogroup', { name: 'Colour' })
    expect(within(colour).getAllByRole('radio').map((r) => r.textContent)).toEqual(['Season', 'Blue', 'Frost', 'Violet', 'Rose', 'Ocean', 'Bronze', 'Graphite'])
    await user.click(within(colour).getByRole('radio', { name: 'Rose' }))
    expect(within(colour).getByRole('radio', { name: 'Rose' })).toHaveAttribute('aria-checked', 'true')
    expect(document.documentElement.dataset.palette).toBe('rose')
    expect(localStorage.getItem('rim-palette')).toBe('rose')
    await user.click(within(colour).getByRole('radio', { name: 'Blue' }))
    expect(document.documentElement.dataset.palette).toBeUndefined()
  })

  it('puts a season behind the page, or none', async () => {
    const user = userEvent.setup()
    render(<AppearanceCard />)
    const season = screen.getByRole('radiogroup', { name: 'Season' })
    expect(within(season).getByRole('radio', { name: 'Auto' })).toHaveAttribute('aria-checked', 'true')
    await user.click(within(season).getByRole('radio', { name: 'Autumn' }))
    expect(document.documentElement.dataset.season).toBe('autumn')
    // The colours turn with it, once Colour is on Season.
    await user.click(within(screen.getByRole('radiogroup', { name: 'Colour' })).getByRole('radio', { name: 'Season' }))
    expect(document.documentElement.dataset.palette).toBe('bronze')
    await user.click(within(season).getByRole('radio', { name: 'Off' }))
    expect(document.documentElement.dataset.season).toBeUndefined()
    await user.click(within(season).getByRole('radio', { name: 'Auto' }))
  })

  it('leaves phone notifications to their own room', () => {
    render(<AppearanceCard />)
    expect(screen.queryByRole('heading', { name: 'Phone notifications' })).toBeNull()
  })
})
