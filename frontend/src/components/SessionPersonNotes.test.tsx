import { describe, expect, it, vi } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { SessionPersonNotes, type NotablePerson } from './SessionPersonNotes'

const people: NotablePerson[] = [
  { assigneeId: 'a1', name: 'Grace Mensah', firstName: 'Grace' },
  { assigneeId: 'a2', name: 'Sam Varghese', firstName: 'Sam' },
]

function show(over: Partial<Parameters<typeof SessionPersonNotes>[0]> = {}) {
  const onSave = vi.fn()
  const onClose = vi.fn()
  render(<SessionPersonNotes sessionName="Worship" people={people} notes={new Map()} open={false} onSave={onSave} onClose={onClose} {...over} />)
  return { onSave, onClose, user: userEvent.setup() }
}

describe('the planner’s notes for the people on a session', () => {
  it('draws nothing until one is written or the row is opened', () => {
    show()
    expect(screen.queryByRole('group', { name: 'Notes for the people on Worship' })).toBeNull()
  })

  it('opened from the menu, has a line for each person, saying who will read it', async () => {
    const { onSave, user } = show({ open: true })
    const group = screen.getByRole('group', { name: 'Notes for the people on Worship' })
    expect(group).toHaveTextContent('For Grace')
    expect(group).toHaveTextContent('For Sam')
    const box = within(group).getByRole('textbox', { name: 'Note for Grace Mensah about Worship' })
    expect(box).toHaveAttribute('placeholder', 'Only Grace sees this, on their Dashboard')
    await user.type(box, '  Start with   the new song.{Enter}')
    expect(onSave).toHaveBeenCalledWith('a1', 'Start with the new song.')
  })

  it('shows a person’s note where it stands, and only theirs when shut', () => {
    show({ notes: new Map([['a2', 'Be ready from 10:30.']]) })
    const group = screen.getByRole('group', { name: 'Notes for the people on Worship' })
    expect(within(group).getByRole('textbox', { name: 'Note for Sam Varghese about Worship' })).toHaveValue('Be ready from 10:30.')
    expect(within(group).queryByRole('textbox', { name: 'Note for Grace Mensah about Worship' })).toBeNull()
    expect(within(group).queryByRole('button', { name: 'Done' })).toBeNull()
  })

  it('takes a note off when it is cleared, and saves nothing when nothing changed', async () => {
    const { onSave, user } = show({ notes: new Map([['a2', 'Be ready from 10:30.']]) })
    const box = screen.getByRole('textbox', { name: 'Note for Sam Varghese about Worship' })
    await user.click(box)
    await user.tab()
    expect(onSave).not.toHaveBeenCalled()
    await user.clear(box)
    await user.tab()
    expect(onSave).toHaveBeenCalledWith('a2', null)
  })

  it('puts the empty lines away with Done', async () => {
    const { onClose, user } = show({ open: true })
    await user.click(screen.getByRole('button', { name: 'Done' }))
    expect(onClose).toHaveBeenCalled()
  })
})
