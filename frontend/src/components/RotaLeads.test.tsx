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
  const view = render(<RotaLeads role="Worship Leader 2" following={two} not={null} manage busy={false} onChange={onChange} {...props} />)
  return { onChange, ...view }
}

describe('the sessions a leader on the rota leads', () => {
  it('says nothing where the service has only one session for them to lead, and they lead it', () => {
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
    expect(onChange).toHaveBeenCalledWith(['s1'])
  })

  it('puts them back on, which is every session again', async () => {
    const { onChange } = draw({ not: ['s1'] })
    expect(screen.getByRole('button', { name: 'Worship Leader 2 leads Worship 1' })).toHaveAttribute('aria-pressed', 'false')
    await userEvent.click(screen.getByRole('button', { name: 'Worship Leader 2 leads Worship 1' }))
    expect(onChange).toHaveBeenCalledWith(null)
  })

  it('takes no notice of a session that has gone', () => {
    draw({ not: ['gone'] })
    expect(screen.getByRole('button', { name: 'Worship Leader 2 leads Worship 1' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('button', { name: 'Worship Leader 2 leads Worship 2' })).toHaveAttribute('aria-pressed', 'true')
  })

  // 0380: a planner took them off the one worship there is, in the running order. The rota has to
  // show that, or the worship head reads a leader who is not leading.
  it('shows a leader taken off the only session there is, and puts them back on it', async () => {
    const { onChange } = draw({ following: [two[0]], not: ['s1'] })
    const pill = screen.getByRole('button', { name: 'Worship Leader 2 leads Worship 1' })
    expect(pill).toHaveAttribute('aria-pressed', 'false')
    await userEvent.click(pill)
    expect(onChange).toHaveBeenCalledWith(null)
  })

  it('tells somebody who cannot assign only when a leader does not lead them all', () => {
    const all = draw({ manage: false })
    expect(all.container).toBeEmptyDOMElement()
    all.unmount()
    const some = draw({ manage: false, not: ['s1'] })
    expect(screen.getByText('Leads Worship 2 only')).toBeInTheDocument()
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
    some.unmount()
    draw({ manage: false, not: ['s1', 's2'] })
    expect(screen.getByText('Not leading Worship 1 or Worship 2')).toBeInTheDocument()
  })
})
