import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { PublicNothing, PublicShell } from './PublicShell'
import { CHURCH_NAME } from '../lib/churchName'

/*
 * The frame round a page opened from a link carries the church's logo whether or not the page
 * brought it (0398). The Owner, 11 December 2026, of the guest pastors' open registration page,
 * which showed the name alone: "I want the logo in there as well".
 */

const db = vi.hoisted(() => ({
  path: 'logo/church.png' as string | null,
  refuse: false,
  asked: [] as string[],
  signed: [] as string[],
}))
vi.mock('../lib/supabaseClient', () => ({
  supabase: {
    rpc: (fn: string) => {
      db.asked.push(fn)
      return Promise.resolve(db.refuse ? { data: null, error: { message: 'no such function' } } : { data: db.path, error: null })
    },
    storage: {
      from: (bucket: string) => ({
        createSignedUrl: (path: string) => {
          db.signed.push(`${bucket}/${path}`)
          return Promise.resolve({ data: { signedUrl: `https://files.test/${path}?signed` }, error: null })
        },
      }),
    },
  },
}))

const show = (ui: React.ReactNode) =>
  render(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>{ui}</QueryClientProvider>)
const logo = () => document.querySelector('header img')

beforeEach(() => {
  db.path = 'logo/church.png'
  db.refuse = false
  db.asked = []
  db.signed = []
})

describe('the logo on a page opened from a link', () => {
  it('asks for the church’s own when the page brought none, and draws it beside the name', async () => {
    show(
      <PublicShell title="Guest pastor registration" logoPath={null}>
        <p>The form</p>
      </PublicShell>,
    )
    await waitFor(() => expect(logo()).not.toBeNull())
    expect(logo()).toHaveAttribute('src', 'https://files.test/logo/church.png?signed')
    expect(db.asked).toEqual(['church_logo_path'])
    expect(db.signed).toEqual(['branding/logo/church.png'])
    expect(screen.getAllByText(CHURCH_NAME).length).toBeGreaterThan(0)
    expect(screen.getByText('The form')).toBeInTheDocument()
  })

  it('uses the path a page did bring, and asks for nothing', async () => {
    show(
      <PublicShell title="Conference" logoPath="logo/from-the-event.png">
        <p>The event</p>
      </PublicShell>,
    )
    await waitFor(() => expect(logo()).toHaveAttribute('src', 'https://files.test/logo/from-the-event.png?signed'))
    expect(db.asked).toEqual([])
  })

  it('is on a page that has nothing else to show, too', async () => {
    show(<PublicNothing title="This link is not right" body="Ask whoever sent it for a new one." />)
    await waitFor(() => expect(logo()).not.toBeNull())
    expect(screen.getByRole('heading', { name: 'This link is not right' })).toBeInTheDocument()
  })

  it('leaves the name alone where the church has no logo', async () => {
    db.path = null
    show(
      <PublicShell title="Your visit" logoPath={null}>
        <p>The form</p>
      </PublicShell>,
    )
    await waitFor(() => expect(db.asked).toEqual(['church_logo_path']))
    expect(logo()).toBeNull()
    expect(db.signed).toEqual([])
    expect(screen.getByText('The form')).toBeInTheDocument()
  })

  it('shows the page all the same when the logo cannot be had', async () => {
    db.refuse = true
    show(
      <PublicShell title="Your expense claim" logoPath={null}>
        <p>The claim</p>
      </PublicShell>,
    )
    await waitFor(() => expect(db.asked).toEqual(['church_logo_path']))
    expect(logo()).toBeNull()
    expect(screen.getByText('The claim')).toBeInTheDocument()
  })
})
