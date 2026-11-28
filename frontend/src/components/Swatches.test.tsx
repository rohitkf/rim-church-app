import { describe, expect, it, vi } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Swatches } from './SettingEntry'
import { SESSIONS_COLOURS } from '../lib/display'

const options = SESSIONS_COLOURS.map((c) => ({ value: c.value, label: c.label }))

describe('a choice of colour in Settings', () => {
  it('offers each colour by name, with the chosen one marked and said in words', () => {
    render(<Swatches label="Colour of the Your sessions card" value="teal" options={options} onChange={() => {}} />)
    const group = screen.getByRole('radiogroup', { name: 'Colour of the Your sessions card' })
    expect(within(group).getAllByRole('radio').map((r) => r.getAttribute('aria-label'))).toEqual(['Blue', 'Indigo', 'Teal', 'Green', 'Orange', 'Plain'])
    expect(within(group).getByRole('radio', { name: 'Teal' })).toHaveAttribute('aria-checked', 'true')
    expect(within(group).getByRole('radio', { name: 'Blue' })).toHaveAttribute('aria-checked', 'false')
    // Not by colour alone: the name of the one chosen stands beside the row.
    expect(screen.getByText('Teal')).toBeInTheDocument()
  })

  it('draws each as its own colour, and Plain as none', () => {
    render(<Swatches label="Colour" value="blue" options={options} onChange={() => {}} />)
    const fill = (name: string) => screen.getByRole('radio', { name }).firstElementChild!.className
    for (const c of ['blue', 'indigo', 'teal', 'green', 'orange']) expect(fill(c[0].toUpperCase() + c.slice(1))).toContain(`bg-accent-${c}`)
    expect(fill('Plain')).toContain('bg-surface-container')
    expect(fill('Plain')).not.toContain('bg-accent-')
  })

  it('hands back the colour that was pressed', async () => {
    const onChange = vi.fn()
    render(<Swatches label="Colour" value="blue" options={options} onChange={onChange} />)
    await userEvent.setup().click(screen.getByRole('radio', { name: 'Orange' }))
    expect(onChange).toHaveBeenCalledWith('orange')
  })
})
