import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { SwitchLine } from './SettingRows'

describe('a switch in a form', () => {
  it('shows its words, not only says them, and turns', async () => {
    const turned = vi.fn()
    render(<SwitchLine required checked={false} onChange={turned} label="Every gift was £30 or less" hint="Loose cash and contactless." />)
    expect(screen.getByText('Every gift was £30 or less')).toHaveClass('required-mark')
    expect(screen.getByText('Loose cash and contactless.')).toBeVisible()
    await userEvent.setup().click(screen.getByRole('switch', { name: 'Every gift was £30 or less' }))
    expect(turned).toHaveBeenCalledWith(true)
  })
})
