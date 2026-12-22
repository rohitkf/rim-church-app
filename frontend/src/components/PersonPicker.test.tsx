import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

/*
 * The name box finds a person by any part of their name. It used to match
 * only how a first or a last name starts, so "Ps Godlee Cherian" could not
 * be found as "Godlee" (the Owner, 22 December 2026).
 */
const db = vi.hoisted(() => ({ people: [] as object[], error: null as Error | null, offline: false, hang: false, asked: 0 }))
vi.mock('../lib/usePwa', () => ({ usePwa: () => ({ offline: db.offline }) }))
vi.mock('../lib/supabaseClient', () => ({
  supabase: { from: () => ({ select: () => ({ order: () => {
    db.asked += 1
    return db.hang ? new Promise(() => {}) : Promise.resolve({ data: db.people, error: db.error })
  } }) }) },
}))

import { PersonPicker } from './PersonPicker'

const person = (id: string, first_name: string, last_name: string) => ({ id, first_name, last_name, avatar_url: null })

beforeEach(() => {
  db.error = null
  db.offline = false
  db.hang = false
  db.asked = 0
  db.people = [person('me', 'Rohit', 'Test'), person('g', 'Ps Godlee', 'Cherian'), person('a', 'Anna Maria', 'Thomas'), person('b', 'Ben', 'Thomas')]
})

async function type(text: string, props: Partial<Parameters<typeof PersonPicker>[0]> = {}) {
  const onPick = vi.fn()
  render(<PersonPicker label="Name" myId="me" onPick={onPick} {...props} />)
  await userEvent.type(screen.getByRole('textbox', { name: 'Name' }), text)
  return onPick
}

describe('the name box', () => {
  it.each(['Godlee', 'godlee cherian', 'Ps Godlee Cherian', 'cherian', 'Cherian Godlee', 'godl'])('finds Ps Godlee Cherian by "%s"', async (typed) => {
    const onPick = await type(typed)
    await userEvent.click(await screen.findByRole('button', { name: /Ps Godlee Cherian/ }))
    expect(onPick).toHaveBeenCalledWith(expect.objectContaining({ id: 'g' }))
  })

  it('finds by a second first name, and leaves the others out', async () => {
    await type('maria')
    expect(await screen.findByRole('button', { name: /Anna Maria Thomas/ })).toBeInTheDocument()
    expect(screen.getAllByRole('button')).toHaveLength(1)
  })

  it('leaves out whoever is asking, and says when nobody matches', async () => {
    await type('rohit')
    expect(await screen.findByText('Nobody else on the app matches “rohit”.')).toBeInTheDocument()
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
  })

  it('says it could not look, rather than that nobody is there', async () => {
    db.error = new Error('offline')
    await type('godlee')
    expect(await screen.findByText(/Could not look that name up/)).toBeInTheDocument()
  })

  it('says so at once when offline, and looks by itself when the connection is back', async () => {
    db.offline = true
    const view = render(<PersonPicker label="Name" myId="me" onPick={vi.fn()} />)
    await userEvent.type(screen.getByRole('textbox', { name: 'Name' }), 'godlee')
    expect(screen.getByRole('status')).toHaveTextContent('You are offline, so names cannot be looked up.')
    expect(db.asked).toBe(0)
    db.offline = false
    view.rerender(<PersonPicker label="Name" myId="me" onPick={vi.fn()} />)
    expect(await screen.findByRole('button', { name: /Ps Godlee Cherian/ })).toBeInTheDocument()
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
  })

  it('says it is looking when the answer is slow, not that nobody is there', async () => {
    db.hang = true
    await type('godlee')
    expect(await screen.findByText('Looking…', undefined, { timeout: 2000 })).toBeInTheDocument()
    expect(screen.queryByText(/Nobody/)).not.toBeInTheDocument()
  })

  it('offers writing in by hand instead, where that is allowed', async () => {
    await type('zebedee', { onWriteIn: vi.fn() })
    expect(await screen.findByRole('button', { name: /Add “zebedee” by hand/ })).toBeInTheDocument()
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
  })
})
