import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import migration from '../../../supabase/migrations/0465_a_no_can_come_with_its_reason.sql?raw'
import { DeclineWithReason, MOST_REASON } from './DeclineWithReason'

describe('a no, with room for why', () => {
  it('is one button under the page’s own word, until it is pressed', async () => {
    const onDecline = vi.fn()
    render(<DeclineWithReason label="Not me" who="Whoever added you" onDecline={onDecline} />)
    expect(screen.getAllByRole('button').map((b) => b.textContent)).toEqual(['Not me'])
    expect(screen.queryByRole('textbox')).toBeNull()
    await userEvent.click(screen.getByRole('button', { name: 'Not me' }))
    expect(onDecline).not.toHaveBeenCalled()
    expect(screen.getAllByRole('button').map((b) => b.textContent)).toEqual(['Not me', 'Back'])
    expect(screen.getByRole('textbox', { name: 'Why not?' })).toHaveAccessibleDescription('Whoever added you will see this. You can leave it empty.')
  })

  it('gives what was typed, trimmed, and an empty reason as an empty one', async () => {
    const onDecline = vi.fn()
    render(<DeclineWithReason onDecline={onDecline} />)
    await userEvent.click(screen.getByRole('button', { name: 'Decline' }))
    await userEvent.click(screen.getByRole('button', { name: 'Decline' }))
    expect(onDecline).toHaveBeenLastCalledWith('')
    await userEvent.type(screen.getByRole('textbox', { name: 'Why not?' }), '  Not this term  ')
    await userEvent.click(screen.getByRole('button', { name: 'Decline' }))
    expect(onDecline).toHaveBeenLastCalledWith('Not this term')
  })

  it('cannot be sent twice while the first is on its way', async () => {
    const onDecline = vi.fn()
    const { rerender } = render(<DeclineWithReason onDecline={onDecline} />)
    await userEvent.click(screen.getByRole('button', { name: 'Decline' }))
    rerender(<DeclineWithReason busy onDecline={onDecline} />)
    expect(screen.getByRole('button', { name: 'Sending…' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Back' })).toBeDisabled()
    await userEvent.type(screen.getByRole('textbox', { name: 'Why not?' }), 'x{Enter}')
    expect(onDecline).not.toHaveBeenCalled()
  })

  it('takes as much as the database keeps', () => {
    expect(migration).toContain(`'g')), ${MOST_REASON}), '')`)
    for (const column of ['team_join_requests add column if not exists decline_reason', 'rota_release_requests add column if not exists decision_note', 'stage_move_requests add column if not exists decision_note', 'stage_template_requests add column if not exists decision_note', 'ownership_transfers add column if not exists decline_reason'])
      expect(migration).toMatch(new RegExp(`${column} text check \\(char_length\\(\\w+\\) <= ${MOST_REASON}\\)`))
  })

  it('is asked for by every answer the migration gave a reason to', () => {
    // Each of the seven is dropped under its old arguments and made again with p_reason last.
    for (const fn of ['respond_team_join', 'answer_release_request', 'decide_stage_move', 'decide_stage_template_request', 'respond_ownership_transfer', 'answer_family_link', 'church_card_answer']) {
      expect(migration, fn).toMatch(new RegExp(`drop function if exists public\\.${fn}\\(`))
      expect(migration, fn).toMatch(new RegExp(`FUNCTION public\\.${fn}\\([^)]*p_reason text DEFAULT NULL::text\\)`))
    }
  })
})
