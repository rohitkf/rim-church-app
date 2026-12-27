import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { DocumentationCard } from './DocumentationCard'
import { documentationPage } from '../lib/documentation'

const state = vi.hoisted(() => ({ owner: true, session: true, went: [] as string[] }))
vi.mock('../auth/AuthContext', () => ({ useAuth: () => ({ isSuperAdmin: state.owner }) }))
vi.mock('../lib/useErrorText', () => ({ useErrorText: () => (e: unknown, fallback: string) => (e instanceof Error ? e.message : fallback) }))
vi.mock('../lib/supabaseClient', () => ({
  supabase: { auth: { getSession: () => Promise.resolve({ data: { session: state.session ? { access_token: 'a.b.c', expires_at: Date.now() / 1000 + 900 } : null }, error: null }) } },
}))

const show = (at = '/settings/documentation') => render(<MemoryRouter initialEntries={[at]}><DocumentationCard /></MemoryRouter>)
const cookies = vi.fn()

beforeEach(() => {
  Object.assign(state, { owner: true, session: true, went: [] })
  cookies.mockClear()
  vi.stubGlobal('location', { ...window.location, protocol: 'https:', assign: (to: string) => state.went.push(to) })
  vi.spyOn(document, 'cookie', 'set').mockImplementation(cookies)
})

describe('Settings › Documentation', () => {
  it('is the Owner’s alone', () => {
    state.owner = false
    const { container } = show('/settings/documentation?to=/documentation/')
    expect(container).toBeEmptyDOMElement()
    expect(cookies).not.toHaveBeenCalled()
  })

  it('opens it, with a cookie for that address alone and no longer than the sign-in', async () => {
    show()
    await userEvent.click(screen.getByRole('button', { name: 'Open the documentation' }))
    await waitFor(() => expect(state.went).toEqual(['/documentation/']))
    const said = String(cookies.mock.calls[0][0])
    expect(said).toMatch(/^rim-documentation=a\.b\.c; Path=\/documentation; Max-Age=(899|900); SameSite=Strict; Secure$/)
  })

  it('goes straight back to the page somebody came from, but not when it was refused', async () => {
    show('/settings/documentation?to=/documentation/screens/calendar.html')
    await waitFor(() => expect(state.went).toEqual(['/documentation/screens/calendar.html']))
    show('/settings/documentation?to=/documentation/&refused=1')
    expect(await screen.findByRole('alert')).toHaveTextContent('did not open')
    expect(state.went).toHaveLength(1)
  })

  it('says so when the sign-in has gone', async () => {
    state.session = false
    show()
    await userEvent.click(screen.getByRole('button', { name: 'Open the documentation' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Sign in again')
    expect(screen.getByRole('button', { name: 'Open the documentation' })).toBeEnabled()
  })

  it('only ever goes to a page of the documentation', () => {
    for (const bad of [null, 'https://bad.test', '//bad.test', '/documentation/?x=//bad', 'javascript:alert(1)', '/settings']) expect(documentationPage(bad)).toBe('/documentation/')
  })
})
