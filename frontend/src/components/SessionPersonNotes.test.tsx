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

describe('the planner’s description for each person on a session', () => {
  const GROUP = 'What each person on Worship should do'

  it('draws nothing until one is written or the row is opened', () => {
    show()
    expect(screen.queryByRole('group', { name: GROUP })).toBeNull()
  })

  it('opened from the menu, has a box for each person, saying who will read it', async () => {
    const { onSave, user } = show({ open: true })
    const group = screen.getByRole('group', { name: GROUP })
    expect(group).toHaveTextContent('For Grace · only they see it')
    expect(group).toHaveTextContent('For Sam · only they see it')
    expect(group).toHaveTextContent('Saved when you leave the box. They are told, and read it on their Dashboard.')
    const box = within(group).getByRole('textbox', { name: 'What Grace Mensah should do in Worship' })
    expect(box).toHaveAttribute('placeholder', 'What Grace should do in this session')
    expect(box).toHaveAttribute('maxlength', '2000')
    // Enter adds a line: a description is several.
    await user.type(box, 'Three songs:{Enter}1. The new one   {Enter}{Enter}{Enter}{Enter}Hand over to the Pastor.  ')
    expect(onSave).not.toHaveBeenCalled()
    await user.tab()
    expect(onSave).toHaveBeenCalledWith('a1', 'Three songs:\n1. The new one\n\nHand over to the Pastor.')
  })

  it('shows what the template already says, so nobody writes it again (0341)', () => {
    show({ templateNote: 'Three songs.\nHand over to the MC.' })
    const said = screen.getByRole('note', { name: 'What the template says to do in Worship' })
    expect(said).toHaveTextContent('From the template · whoever takes it reads this')
    expect(within(said).getByText(/Three songs/).textContent).toBe('Three songs.\nHand over to the MC.')
    // Shown as it is read: nothing to type in until the row is opened.
    expect(screen.queryByRole('textbox')).toBeNull()
  })

  it('says a box filled in for one person is read instead of the template’s, but not to a translator', () => {
    show({
      open: true,
      templateNote: 'Three songs.',
      people: [
        { assigneeId: 'a1', name: 'Grace Mensah', firstName: 'Grace', readsTemplate: true },
        { assigneeId: 'a3', name: 'Kit Thomas', firstName: 'Kit', readsTemplate: false },
      ],
    })
    expect(screen.getByRole('textbox', { name: 'What Grace Mensah should do in Worship' })).toHaveAttribute(
      'placeholder',
      'Only if Grace should do something different',
    )
    expect(screen.getByRole('textbox', { name: 'What Kit Thomas should do in Worship' })).toHaveAttribute('placeholder', 'What Kit should do in this session')
  })

  it('shows a person’s description where it stands, and only theirs when shut', () => {
    show({ notes: new Map([['a2', 'Be ready from 10:30.\nBring your own mic.']]) })
    const group = screen.getByRole('group', { name: GROUP })
    expect(within(group).getByRole('textbox', { name: 'What Sam Varghese should do in Worship' })).toHaveValue('Be ready from 10:30.\nBring your own mic.')
    expect(within(group).queryByRole('textbox', { name: 'What Grace Mensah should do in Worship' })).toBeNull()
    expect(within(group).queryByRole('button', { name: 'Done' })).toBeNull()
  })

  it('takes one off when it is cleared, and saves nothing when nothing changed', async () => {
    const { onSave, user } = show({ notes: new Map([['a2', 'Be ready from 10:30.']]) })
    const box = screen.getByRole('textbox', { name: 'What Sam Varghese should do in Worship' })
    await user.click(box)
    await user.tab()
    expect(onSave).not.toHaveBeenCalled()
    await user.clear(box)
    await user.tab()
    expect(onSave).toHaveBeenCalledWith('a2', null)
  })

  it('puts back what was there on Escape, and saves nothing', async () => {
    const { onSave, user } = show({ notes: new Map([['a2', 'Be ready from 10:30.']]) })
    const box = screen.getByRole('textbox', { name: 'What Sam Varghese should do in Worship' })
    await user.type(box, ' And something typed by mistake{Escape}')
    expect(box).toHaveValue('Be ready from 10:30.')
    expect(onSave).not.toHaveBeenCalled()
  })

  it('puts the empty boxes away with Done', async () => {
    const { onClose, user } = show({ open: true })
    await user.click(screen.getByRole('button', { name: 'Done' }))
    expect(onClose).toHaveBeenCalled()
  })
})
