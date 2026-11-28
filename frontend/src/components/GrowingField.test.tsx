import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { GrowingField } from './GrowingField'

const LONG = 'Welcome, Notices & Church Family News'

function show(value = LONG) {
  const onCommit = vi.fn()
  render(<GrowingField value={value} label="Session name" onCommit={onCommit} />)
  return { onCommit, user: userEvent.setup(), field: screen.getByLabelText('Session name') }
}

describe('GrowingField', () => {
  it('holds the whole value, with nothing scrolled out of sight', () => {
    const { field } = show()
    expect((field as HTMLTextAreaElement).value).toBe(LONG)
    // A textarea that sizes itself to its content has no reason to scroll,
    // and an overflow it cannot show is exactly the failure this replaced.
    // (jsdom applies no stylesheet, so the classes are what can be checked.)
    expect(field.className).toContain('overflow-hidden')
    expect(field.className).toContain('resize-none')
    expect(field.tagName).toBe('TEXTAREA')
  })

  it('commits on blur', async () => {
    const { onCommit, user, field } = show()
    await user.clear(field)
    await user.type(field, 'Offering')
    await user.tab()
    expect(onCommit).toHaveBeenCalledWith('Offering')
  })

  it('commits on Enter rather than starting a second line', async () => {
    const { onCommit, user, field } = show()
    await user.clear(field)
    await user.type(field, 'Offering{Enter}')
    expect((field as HTMLTextAreaElement).value).not.toContain('\n')
    expect(onCommit).toHaveBeenCalledWith('Offering')
  })

  it('trims, and says nothing when nothing changed', async () => {
    const { onCommit, user, field } = show()
    await user.click(field)
    await user.tab()
    expect(onCommit).not.toHaveBeenCalled()

    await user.clear(field)
    await user.type(field, '  Offering  ')
    await user.tab()
    expect(onCommit).toHaveBeenCalledWith('Offering')
  })

  it('puts the old value back rather than accepting an empty name', async () => {
    const { onCommit, user, field } = show()
    await user.clear(field)
    await user.tab()
    expect(onCommit).not.toHaveBeenCalled()
    expect((field as HTMLTextAreaElement).value).toBe(LONG)
  })

  describe('a field that may be left empty', () => {
    function note(value: string) {
      const onCommit = vi.fn()
      const onRest = vi.fn()
      render(
        <GrowingField value={value} label="Note" onCommit={onCommit} onRest={onRest} allowEmpty maxLength={500} placeholder="For everyone" autoFocus={!value} />,
      )
      return { onCommit, onRest, user: userEvent.setup(), field: screen.getByLabelText('Note') as HTMLTextAreaElement }
    }

    it('commits the empty string when it is cleared', async () => {
      const { onCommit, onRest, user, field } = note('Two songs only.')
      await user.clear(field)
      await user.tab()
      expect(onCommit).toHaveBeenCalledWith('')
      expect(onRest).not.toHaveBeenCalled()
    })

    it('says it was left alone, and commits nothing, when it is empty and stays so', async () => {
      const { onCommit, onRest, user, field } = note('')
      expect(field).toHaveFocus()
      expect(field).toHaveAttribute('placeholder', 'For everyone')
      expect(field).toHaveAttribute('maxlength', '500')
      await user.tab()
      expect(onCommit).not.toHaveBeenCalled()
      expect(onRest).toHaveBeenCalledTimes(1)
    })

    it('still commits what is typed', async () => {
      const { onCommit, user, field } = note('')
      await user.type(field, 'Reading first{Enter}')
      expect(onCommit).toHaveBeenCalledWith('Reading first')
    })
  })

  describe('a field of several lines (a session’s note)', () => {
    function lines(value: string) {
      const onCommit = vi.fn()
      render(<GrowingField value={value} label="Note" onCommit={onCommit} allowEmpty lines />)
      return { onCommit, user: userEvent.setup(), field: screen.getByLabelText('Note') as HTMLTextAreaElement }
    }

    it('adds a line on Enter, and saves every line when it is left', async () => {
      const { onCommit, user, field } = lines('')
      await user.click(field)
      await user.type(field, 'Communion follows.{Enter}Elements by 10:40.')
      expect(field).toHaveFocus()
      expect(onCommit).not.toHaveBeenCalled()
      expect(field.value).toBe('Communion follows.\nElements by 10:40.')
      await user.tab()
      expect(onCommit).toHaveBeenCalledWith('Communion follows.\nElements by 10:40.')
    })

    it('puts back what was there on Escape, and saves nothing', async () => {
      const { onCommit, user, field } = lines('Two songs only.')
      await user.click(field)
      await user.type(field, '{Enter}Something else')
      await user.keyboard('{Escape}')
      expect(field.value).toBe('Two songs only.')
      expect(onCommit).not.toHaveBeenCalled()
    })
  })
})
