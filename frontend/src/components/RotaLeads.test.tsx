import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { RotaLeads } from './RotaLeads'

/*
 * Which worship a leader leads, said on the rota (0379). The Owner:
 * "Worship leader 1, 2 , 3 etc are just head counts. There could be one or
 * more worship leaders for a single worship." And, asked who says which
 * leader takes which worship where there are two: the worship head.
 */
const two = [
  { id: 's1', session_name: 'Worship 1' },
  { id: 's2', session_name: 'Worship 2' },
]

function draw(props: Partial<Parameters<typeof RotaLeads>[0]> = {}) {
  const onChange = vi.fn()
  const view = render(<RotaLeads role="Worship Leader 2" following={two} only={null} manage busy={false} onChange={onChange} {...props} />)
  return { onChange, ...view }
}

describe('the sessions a leader on the rota leads', () => {
  it('says nothing where the service has only one session for them to lead', () => {
    const { container } = draw({ following: [two[0]] })
    expect(container).toBeEmptyDOMElement()
  })

  it('shows whoever assigns the rota every session, all on to begin with', () => {
    draw()
    expect(screen.getByRole('group', { name: 'The sessions Worship Leader 2 leads' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Worship Leader 2 leads Worship 1' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('button', { name: 'Worship Leader 2 leads Worship 2' })).toHaveAttribute('aria-pressed', 'true')
  })

  it('takes a leader off one session, keeping the other', async () => {
    const { onChange } = draw()
    await userEvent.click(screen.getByRole('button', { name: 'Worship Leader 2 leads Worship 1' }))
    expect(onChange).toHaveBeenCalledWith(['s2'])
  })

  it('puts them back on, which is every session again', async () => {
    const { onChange } = draw({ only: ['s2'] })
    expect(screen.getByRole('button', { name: 'Worship Leader 2 leads Worship 1' })).toHaveAttribute('aria-pressed', 'false')
    await userEvent.click(screen.getByRole('button', { name: 'Worship Leader 2 leads Worship 1' }))
    expect(onChange).toHaveBeenCalledWith(null)
  })

  it('will not take a leader off the last session they lead', () => {
    draw({ only: ['s2'] })
    expect(screen.getByRole('button', { name: 'Worship Leader 2 leads Worship 2' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Worship Leader 2 leads Worship 1' })).toBeEnabled()
  })

  it('reads a narrowing to a session that has gone as every session', () => {
    draw({ only: ['gone'] })
    expect(screen.getByRole('button', { name: 'Worship Leader 2 leads Worship 1' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('button', { name: 'Worship Leader 2 leads Worship 2' })).toHaveAttribute('aria-pressed', 'true')
  })

  it('tells somebody who cannot assign only when a leader does not lead them all', () => {
    const all = draw({ manage: false })
    expect(all.container).toBeEmptyDOMElement()
    all.unmount()
    draw({ manage: false, only: ['s2'] })
    expect(screen.getByText('Leads Worship 2 only')).toBeInTheDocument()
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
  })
})
