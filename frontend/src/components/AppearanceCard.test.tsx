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

  it('wears a look of one’s own, in its own colour, until the church’s is taken back', async () => {
    const user = userEvent.setup()
    render(<AppearanceCard />)
    const { dataset } = document.documentElement
    const look = screen.getByRole('radiogroup', { name: 'Look' })
    const colour = screen.getByRole('radiogroup', { name: 'Colour' })
    expect(within(look).getAllByRole('radio').map((r) => r.getAttribute('aria-label'))).toEqual(['Church’s', 'Classic', 'Glass', 'Expressive', 'Crisp', 'Focus', 'Hearth', 'Aurora', 'Paper', 'Studio'])
    expect(within(look).getByRole('radio', { name: 'Church’s' })).toHaveAttribute('aria-checked', 'true')
    await user.click(within(look).getByRole('radio', { name: 'Hearth' }))
    expect([dataset.look, dataset.palette, localStorage.getItem('rim-own-look')]).toEqual(['hearth', 'hearth', 'hearth'])
    expect(within(colour).getByRole('radio', { name: 'Look' })).toHaveAttribute('aria-checked', 'true')
    // The colour is theirs to change straight after, and one of the first four looks leaves it be.
    await user.click(within(colour).getByRole('radio', { name: 'Ocean' }))
    await user.click(within(look).getByRole('radio', { name: 'Crisp' }))
    expect([dataset.look, dataset.palette]).toEqual(['crisp', 'ocean'])
    await user.click(within(look).getByRole('radio', { name: 'Church’s' }))
    expect([dataset.look, localStorage.getItem('rim-own-look'), localStorage.getItem('rim-look')]).toEqual([undefined, null, null])
  })

  it('gives back the colour from before when the church’s look is taken back', async () => {
    const user = userEvent.setup()
    render(<AppearanceCard />)
    const { dataset } = document.documentElement
    const look = screen.getByRole('radiogroup', { name: 'Look' })
    await user.click(within(screen.getByRole('radiogroup', { name: 'Colour' })).getByRole('radio', { name: 'Ocean' }))
    await user.click(within(look).getByRole('radio', { name: 'Hearth' }))
    await user.click(within(look).getByRole('radio', { name: 'Studio' }))
    expect(dataset.palette).toBe('studio')
    await user.click(within(look).getByRole('radio', { name: 'Church’s' }))
    expect([dataset.look, dataset.palette, localStorage.getItem('rim-palette-before')]).toEqual([undefined, 'ocean', null])
  })

  it('goes through the looks with the arrow keys', async () => {
    const user = userEvent.setup()
    render(<AppearanceCard />)
    const look = screen.getByRole('radiogroup', { name: 'Look' })
    within(look).getByRole('radio', { name: 'Church’s' }).focus()
    await user.keyboard('{ArrowRight}{ArrowDown}')
    expect(within(look).getByRole('radio', { name: 'Glass' })).toHaveFocus()
    expect(within(look).getByRole('radio', { name: 'Glass' })).toBeChecked()
    await user.keyboard('{ArrowLeft}{ArrowLeft}')
    expect(within(look).getByRole('radio', { name: 'Church’s' })).toBeChecked()
  })

  it('gives the app a colour, and takes it back to blue', async () => {
    const user = userEvent.setup()
    render(<AppearanceCard />)
    const colour = screen.getByRole('radiogroup', { name: 'Colour' })
    expect(within(colour).getAllByRole('radio').map((r) => r.textContent)).toEqual(['Season', 'Look', 'Blue', 'Frost', 'Violet', 'Rose', 'Ocean', 'Bronze', 'Graphite'])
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
