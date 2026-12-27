import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { CopyButton } from '../components/CopyButton'

describe('a copy button', () => {
  afterEach(() => vi.restoreAllMocks())

  it('says Copied once it is on the clipboard', async () => {
    const user = userEvent.setup()
    render(<CopyButton value="20-00 00" what="Sort code" unspaced />)
    await user.click(screen.getByRole('button', { name: 'Copy Sort code' }))
    expect(await screen.findByText('Copied')).toBeInTheDocument()
    expect(await navigator.clipboard.readText()).toBe('20-0000')
  })

  it('copies anything else as it is written, line by line', async () => {
    const user = userEvent.setup()
    const letter = 'Dear Mrs Grace Oyelaran,\n\nOn 1 December 2026 you told us'
    render(<CopyButton value={letter} what="The written record" />)
    await user.click(screen.getByRole('button', { name: 'Copy The written record' }))
    expect(await navigator.clipboard.readText()).toBe(letter)
  })

  it('does not say Copied when the browser refuses', async () => {
    const user = userEvent.setup()
    vi.spyOn(navigator.clipboard, 'writeText').mockRejectedValue(new Error('Write permission denied.'))
    render(<CopyButton value="20-00-00" what="Sort code" />)
    await user.click(screen.getByRole('button', { name: 'Copy Sort code' }))
    expect(await screen.findByText('Not copied')).toBeInTheDocument()
  })
})
