import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { ForgotPasswordPage } from './ForgotPasswordPage'

const reset = vi.hoisted(() => vi.fn((): Promise<{ error: { message: string } | null }> => Promise.resolve({ error: null })))
vi.mock('../lib/supabaseClient', () => ({ supabase: { auth: { resetPasswordForEmail: reset } } }))

beforeEach(() => reset.mockClear())

async function ask(email: string) {
  const user = userEvent.setup()
  render(
    <MemoryRouter>
      <ForgotPasswordPage />
    </MemoryRouter>,
  )
  await user.type(screen.getByRole('textbox'), email)
  await user.click(screen.getByRole('button', { name: /send|reset/i }))
  return user
}

describe('asking for a link to reset a password', () => {
  it('sends one to an address that can be one', async () => {
    await ask('ada@gmail.com')
    expect(reset).toHaveBeenCalledWith('ada@gmail.com', expect.anything())
    expect(await screen.findByText(/If an account exists for ada@gmail\.com/)).toBeInTheDocument()
  })

  // With no signal the client hands the failure back rather than throwing it, and the page said
  // "Check your email" for a link nobody had been asked to send (23 December 2026).
  it('says it could not get through when it could not, and does not send them to wait for an email', async () => {
    reset.mockResolvedValueOnce({ error: { message: 'Failed to fetch' } })
    const user = await ask('ada@gmail.com')
    expect(await screen.findByText('Could not reach the server. Check your connection and try again.')).toBeInTheDocument()
    expect(screen.queryByText(/If an account exists/)).toBeNull()
    expect(screen.getByRole('textbox')).toHaveValue('ada@gmail.com')
    await user.click(screen.getByRole('button', { name: /send|reset/i }))
    expect(await screen.findByText(/If an account exists for ada@gmail\.com/)).toBeInTheDocument()
  })

  it('still says nothing about whether an address has an account', async () => {
    reset.mockResolvedValueOnce({ error: { message: 'User not found' } })
    await ask('ada@gmail.com')
    expect(await screen.findByText(/If an account exists for ada@gmail\.com/)).toBeInTheDocument()
    expect(screen.queryByText(/not found/)).toBeNull()
  })

  // No link can reach "…@gmail.con", and "check your email" would send them to wait for it.
  it('does not ask for one for an address that cannot be one, and says the one that was meant', async () => {
    await ask('ada@gmail.con')
    expect(reset).not.toHaveBeenCalled()
    expect(screen.getByText(/Email addresses do not end in “\.con”.*Did you mean ada@gmail\.com\?/)).toBeInTheDocument()
    expect(screen.queryByText(/If an account exists/)).toBeNull()
  })
})
