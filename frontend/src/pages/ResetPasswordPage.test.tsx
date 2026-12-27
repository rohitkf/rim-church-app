import { describe, expect, it, vi, beforeEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { ResetPasswordPage } from './ResetPasswordPage'
import { toPutRight } from '../test/putRight'
import { unmarked } from '../test/required'

const session = { user: { id: 'u1' } }
let arrived: typeof session | null = session
const updateUser = vi.fn()
const profileUpdate = vi.fn()
let profileRow: { first_name: string; last_name: string } | null = null

vi.mock('../lib/supabaseClient', () => ({
  supabase: {
    auth: {
      getSession: () => Promise.resolve({ data: { session: arrived } }),
      getUser: () => Promise.resolve({ data: { user: session.user } }),
      onAuthStateChange: () => ({ data: { subscription: { unsubscribe: () => {} } } }),
      updateUser: (...args: unknown[]) => updateUser(...(args as [])),
    },
    from: () => ({
      select: () => ({
        eq: () => ({ maybeSingle: () => Promise.resolve({ data: profileRow, error: null }) }),
      }),
      update: (patch: unknown) => ({
        eq: (_col: string, id: string) => profileUpdate(patch, id),
      }),
    }),
  },
}))

function show() {
  render(
    <MemoryRouter>
      <ResetPasswordPage />
    </MemoryRouter>,
  )
  return userEvent.setup()
}

/** The two password boxes are worded differently for a new arrival. */
const password = async (user: ReturnType<typeof userEvent.setup>, welcoming = true) => {
  await user.type(
    screen.getByLabelText(welcoming ? 'Choose a password' : 'New password'),
    'Str0ng!pass',
  )
  await user.type(
    screen.getByLabelText(welcoming ? 'Re-enter password' : 'Re-enter new password'),
    'Str0ng!pass',
  )
}

describe('ResetPasswordPage', () => {
  beforeEach(() => {
    arrived = session
    updateUser.mockReset().mockResolvedValue({ error: null })
    profileUpdate.mockReset().mockResolvedValue({ error: null })
  })

  it('says what to do about an old link, an invitation as well as a reset', async () => {
    arrived = null
    show()
    expect(await screen.findByText('Link expired')).toBeInTheDocument()
    expect(screen.getByText(/If it was your invitation to the app, ask whoever invited you to send another\./)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Reset my password' })).toHaveAttribute('href', '/forgot-password')
  })

  describe('somebody arriving on an invitation, with no name on file', () => {
    beforeEach(() => {
      profileRow = { first_name: '', last_name: '' }
    })

    it('welcomes them rather than talking about a password they never had', async () => {
      show()
      expect(await screen.findByText(/Welcome — finish setting up/)).toBeInTheDocument()
      expect(screen.queryByText(/Choose a new password/)).not.toBeInTheDocument()
    })

    it('asks for a name, and will not continue without a first one', async () => {
      const user = show()
      await screen.findByLabelText('First name')
      const go = screen.getByRole('button', { name: /Set password and continue/ })
      await user.click(go)
      expect(toPutRight()).toEqual(['Enter your first name.', 'Choose a password.', 'Enter the password a second time.'])
      expect(unmarked()).toEqual([])
      await password(user)
      expect(toPutRight()).toEqual(['Enter your first name.'])
      await user.click(go)
      expect(updateUser).not.toHaveBeenCalled()
      await user.type(screen.getByLabelText('First name'), 'Grace')
      expect(screen.queryByRole('alert', { name: 'What to put right' })).toBeNull()
    })

    it('saves the name and the password, name first', async () => {
      const user = show()
      await screen.findByLabelText('First name')
      await user.type(screen.getByLabelText('First name'), 'Grace')
      await user.type(screen.getByLabelText('Last name'), 'Mensah')
      await password(user)
      await user.click(screen.getByRole('button', { name: /Set password and continue/ }))
      await waitFor(() => expect(updateUser).toHaveBeenCalled())
      expect(profileUpdate).toHaveBeenCalledWith({ first_name: 'Grace', last_name: 'Mensah' }, 'u1')
      expect(profileUpdate.mock.invocationCallOrder[0]).toBeLessThan(
        updateUser.mock.invocationCallOrder[0],
      )
      expect(await screen.findByText(/Good to have you, Grace/)).toBeInTheDocument()
    })

    it('takes a first name alone — a surname is not worth locking somebody out over', async () => {
      const user = show()
      await screen.findByLabelText('First name')
      await user.type(screen.getByLabelText('First name'), 'Grace')
      await password(user)
      await user.click(screen.getByRole('button', { name: /Set password and continue/ }))
      await waitFor(() =>
        expect(profileUpdate).toHaveBeenCalledWith({ first_name: 'Grace', last_name: '' }, 'u1'),
      )
    })

    it('keeps welcoming them even though the profile now has a name', async () => {
      // The auth listener fires again on the password change, and a re-read
      // would find the name just saved and decide they were never new — so
      // the page would change its wording underneath them mid-submit. It is
      // asked once and then left alone; the browser caught this, not the
      // mocks, so the test exists to keep it caught.
      const user = show()
      await screen.findByLabelText('First name')
      await user.type(screen.getByLabelText('First name'), 'Grace')
      await password(user)
      profileRow = { first_name: 'Grace', last_name: '' } // as a re-read would find it
      await user.click(screen.getByRole('button', { name: /Set password and continue/ }))
      expect(await screen.findByText(/Good to have you, Grace/)).toBeInTheDocument()
      expect(screen.getByText(/You’re all set/)).toBeInTheDocument()
    })

    it('says there was no signal in words when the password could not be sent', async () => {
      updateUser.mockResolvedValue({ error: { message: 'Failed to fetch' } })
      const user = show()
      await user.type(await screen.findByLabelText('First name'), 'Grace')
      await password(user)
      await user.click(screen.getByRole('button', { name: /Set password and continue/ }))
      expect(await screen.findByText('Could not reach the server. Check your connection and try again.')).toBeInTheDocument()
      expect(screen.queryByText(/You’re all set/)).toBeNull()
    })

    it('leaves the password alone when the name could not be saved', async () => {
      profileUpdate.mockResolvedValue({ error: { message: 'Could not save your name.' } })
      const user = show()
      await screen.findByLabelText('First name')
      await user.type(screen.getByLabelText('First name'), 'Grace')
      await password(user)
      await user.click(screen.getByRole('button', { name: /Set password and continue/ }))
      expect(await screen.findByText('Could not save your name.')).toBeInTheDocument()
      // Nothing half-done: they can simply try again.
      expect(updateUser).not.toHaveBeenCalled()
    })
  })

  describe('somebody who already has a name, resetting a password', () => {
    beforeEach(() => {
      profileRow = { first_name: 'Rohit', last_name: 'Kumar' }
    })

    it('says what it has always said', async () => {
      show()
      expect(await screen.findByText(/Choose a new password/)).toBeInTheDocument()
      expect(screen.queryByLabelText('First name')).not.toBeInTheDocument()
    })

    it('changes the password and touches nothing else', async () => {
      const user = show()
      await screen.findByText(/Choose a new password/)
      await password(user, false)
      await user.click(screen.getByRole('button', { name: 'Update password' }))
      await waitFor(() => expect(updateUser).toHaveBeenCalledWith({ password: 'Str0ng!pass' }))
      expect(profileUpdate).not.toHaveBeenCalled()
      expect(await screen.findByText(/signed in with your new password/)).toBeInTheDocument()
    })
  })
})
