import { useState } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Overlay } from '../components/Surface'
import { Select } from '../components/Select'

function Page({ typing = false, onDismiss }: { typing?: boolean; onDismiss?: () => void }) {
  const [form, setForm] = useState(false)
  const [sure, setSure] = useState(false)
  const [pick, setPick] = useState('')
  return (
    <>
      <button onClick={() => setForm(true)}>Add</button>
      <button>Behind</button>
      {form && (
        <Overlay
          label="Form"
          onDismiss={() => {
            onDismiss?.()
            setForm(false)
          }}
        >
          <div>
            <input aria-label="Name" autoFocus={typing} />
            <Select search aria-label="Team" value={pick} onChange={setPick} options={[{ value: 'a', label: 'Worship' }]} />
            <button disabled>Not now</button>
            <button onClick={() => setSure(true)}>Remove</button>
            <button
              onClick={() => {
                setForm(false)
                setSure(true)
              }}
            >
              Remove instead
            </button>
          </div>
        </Overlay>
      )}
      {sure && (
        <Overlay label="Sure?" closable={false} onDismiss={() => setSure(false)}>
          <button onClick={() => setSure(false)}>No</button>
        </Overlay>
      )}
    </>
  )
}

const press = (name: string) => userEvent.click(screen.getByRole('button', { name }))

describe('the keyboard in a dialog', () => {
  it('moves to the dialog itself, goes round inside it, and goes back to what opened it', async () => {
    render(<Page />)
    await press('Add')
    const form = screen.getByRole('dialog', { name: 'Form' })
    // Not the first field: on a phone that would open the keys.
    expect(form).toHaveFocus()

    const seen: (string | null)[] = []
    for (let i = 0; i < 6; i += 1) {
      await userEvent.tab()
      expect(form.contains(document.activeElement)).toBe(true)
      seen.push(document.activeElement!.getAttribute('aria-label') ?? document.activeElement!.textContent)
    }
    expect(seen).toEqual(['Name', 'Team', 'Remove', 'Remove instead', 'Close', 'Name'])
    await userEvent.tab({ shift: true })
    expect(within(form).getByRole('button', { name: 'Close' })).toHaveFocus()

    await userEvent.keyboard('{Escape}')
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(screen.getByRole('button', { name: 'Add' })).toHaveFocus()
  })

  it('goes backwards from the dialog itself to its last button', async () => {
    render(<Page />)
    await press('Add')
    await userEvent.tab({ shift: true })
    expect(screen.getByRole('button', { name: 'Close' })).toHaveFocus()
  })

  it('leaves a field that asks for the keyboard with it, and still goes back afterwards', async () => {
    render(<Page typing />)
    await press('Add')
    expect(screen.getByRole('textbox', { name: 'Name' })).toHaveFocus()
    await press('Close')
    expect(screen.getByRole('button', { name: 'Add' })).toHaveFocus()
  })

  it('belongs to the dialog on top, then to the one under it', async () => {
    render(<Page />)
    await press('Add')
    await press('Remove')
    const sure = screen.getByRole('dialog', { name: 'Sure?' })
    expect(sure).toHaveFocus()
    await userEvent.tab()
    await userEvent.tab()
    expect(within(sure).getByRole('button', { name: 'No' })).toHaveFocus()
    await userEvent.keyboard('{Enter}')
    expect(screen.getByRole('button', { name: 'Remove' })).toHaveFocus()
  })

  it('goes back to the page when the dialog that opened this one has gone', async () => {
    render(<Page />)
    await press('Add')
    await press('Remove instead')
    expect(screen.getByRole('dialog', { name: 'Sure?' })).toHaveFocus()
    await press('No')
    expect(screen.getByRole('button', { name: 'Add' })).toHaveFocus()
  })

  it('stays in the dialog through a menu opened from it, and Escape shuts only the menu', async () => {
    const onDismiss = vi.fn()
    render(<Page onDismiss={onDismiss} />)
    await press('Add')
    await userEvent.click(screen.getByRole('combobox', { name: 'Team' }))
    await userEvent.tab()
    expect(screen.getByRole('button', { name: 'Remove' })).toHaveFocus()

    const team = screen.getByRole('combobox', { name: 'Team' })
    await userEvent.click(team)
    await userEvent.keyboard('{Escape}')
    expect(team).toHaveFocus()
    expect(onDismiss).not.toHaveBeenCalled()
  })
})
