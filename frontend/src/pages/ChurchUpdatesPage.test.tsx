import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { QueryClient, QueryClientProvider, onlineManager } from '@tanstack/react-query'
import { ChurchUpdatesPage } from './ChurchUpdatesPage'
import { toPutRight } from '../test/putRight'
import { unmarked } from '../test/required'

const auth = { isAdmin: false, session: { user: { id: 'u1' } } }
vi.mock('../auth/AuthContext', () => ({ useAuth: () => auth }))
vi.mock('../lib/appSettings', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../lib/appSettings')>()
  return { ...actual, useAppSettings: () => actual.DEFAULT_SETTINGS }
})

const state = vi.hoisted(() => ({
  rows: [] as Record<string, unknown>[],
  rpc: [] as { name: string; args: Record<string, unknown> }[],
  updates: [] as { patch: Record<string, unknown>; id: unknown }[],
  noSignal: false,
}))

vi.mock('../lib/supabaseClient', () => ({
  supabase: {
    rpc: (name: string, args: Record<string, unknown>) => {
      if (state.noSignal) return Promise.resolve({ data: null, error: { message: 'TypeError: Failed to fetch' } })
      state.rpc.push({ name, args })
      return Promise.resolve({ data: 'new-id', error: null })
    },
    from: () => {
      const builder: Record<string, unknown> = {}
      let patch: Record<string, unknown> | null = null
      builder.select = () => builder
      builder.order = () => builder
      builder.update = (p: Record<string, unknown>) => {
        patch = p
        return builder
      }
      builder.delete = () => builder
      builder.eq = (_col: string, id: unknown) => {
        if (patch && state.noSignal) return Promise.resolve({ error: { message: 'TypeError: Failed to fetch' } })
        if (patch) state.updates.push({ patch, id })
        return Promise.resolve({ error: null })
      }
      builder.then = (resolve: (v: unknown) => void) => resolve({ data: state.rows, error: null })
      return builder
    },
  },
}))

const now = new Date().toISOString()
const inDays = (n: number) => new Date(Date.now() + n * 86_400_000).toISOString()
const row = (over: Record<string, unknown>) => ({
  id: 'u1',
  title: 'Harvest thank-you',
  body: 'Thank you to everyone.\nWe raised plenty.',
  pinned: false,
  created_at: now,
  updated_at: now,
  ends_at: inDays(20),
  author: { first_name: 'Grace', last_name: 'Mensah' },
  ...over,
})

function show() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(
    <QueryClientProvider client={client}>
      <MemoryRouter>
        <ChurchUpdatesPage />
      </MemoryRouter>
    </QueryClientProvider>,
  )
  return userEvent.setup()
}

beforeEach(() => {
  auth.isAdmin = false
  state.rows = []
  state.rpc = []
  state.updates = []
  state.noSignal = false
  onlineManager.setOnline(true)
})

describe('church updates', () => {
  it('shows every member the updates, pinned marked, with no way to post', async () => {
    state.rows = [row({ id: 'p', title: 'Building hours', pinned: true }), row({})]
    show()
    expect(await screen.findByRole('heading', { name: 'Building hours' })).toBeInTheDocument()
    expect(screen.getByText('Pinned')).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Harvest thank-you' })).toBeInTheDocument()
    expect(screen.getAllByText(/Grace Mensah/)).toHaveLength(2)
    expect(screen.queryByRole('form', { name: 'Post a church update' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Pin to top' })).not.toBeInTheDocument()
  })

  it('lets an Admin post one, which goes through the function that tells everybody', async () => {
    auth.isAdmin = true
    const user = show()
    const post = await screen.findByRole('button', { name: 'Post update' })
    await user.click(post)
    expect(toPutRight()).toEqual(['Give it a title.', 'Write what it says.'])
    expect(screen.getByLabelText('Title')).toHaveAttribute('aria-invalid', 'true')
    expect(unmarked()).toEqual([])
    expect(state.rpc).toHaveLength(0)
    await user.type(screen.getByLabelText('Title'), 'The hall now opens at 9')
    await user.type(screen.getByLabelText('What it says'), 'Side door, from Sunday.')
    await user.click(screen.getByLabelText('Pin to the top'))
    await user.click(post)
    await waitFor(() => expect(state.rpc).toHaveLength(1))
    expect(state.rpc[0]).toMatchObject({
      name: 'post_church_update',
      args: { title: 'The hall now opens at 9', body: 'Side door, from Sunday.', pinned: true },
    })
    // Every update ends; the form starts a month ahead (0128).
    const ends = new Date(state.rpc[0].args.ends_at as string).getTime()
    expect(Math.round((ends - Date.now()) / 86_400_000)).toBe(30)
    expect(await screen.findByText(/everybody has been told/)).toBeInTheDocument()
    // The form has emptied itself: that is not a mistake to put right.
    expect(screen.getByLabelText('Title')).toHaveValue('')
    expect(screen.queryByRole('alert')).toBeNull()
  })

  it('with no signal, is refused at once rather than held to tell everybody hours later', async () => {
    auth.isAdmin = true
    const user = show()
    await user.type(await screen.findByLabelText('Title'), 'Hall shut')
    await user.type(screen.getByLabelText('What it says'), 'Until nine.')
    state.noSignal = true
    onlineManager.setOnline(false)
    await user.click(screen.getByRole('button', { name: 'Post update' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Could not reach the server.')
    expect(screen.getByLabelText('Title')).toHaveValue('Hall shut')
    state.noSignal = false
    onlineManager.setOnline(true)
    await new Promise((r) => setTimeout(r, 30))
    expect(state.rpc).toHaveLength(0)
  })

  it('says once why an edit was not saved, in the form, and has forgotten it next time', async () => {
    auth.isAdmin = true
    state.rows = [row({})]
    const user = show()
    await user.click(await screen.findByRole('button', { name: 'Edit' }))
    state.noSignal = true
    await user.click(screen.getByRole('button', { name: 'Save' }))
    expect(await screen.findAllByText(/Could not reach the server/)).toHaveLength(1)
    await user.click(screen.getByRole('button', { name: 'Cancel' }))
    await user.click(await screen.findByRole('button', { name: 'Edit' }))
    expect(screen.queryByText(/Could not reach the server/)).toBeNull()
  })

  it('lets an Admin pin an update', async () => {
    auth.isAdmin = true
    state.rows = [row({})]
    const user = show()
    await user.click(await screen.findByRole('button', { name: 'Pin to top' }))
    await waitFor(() => expect(state.updates).toHaveLength(1))
    // The patch alone: a time of change with it marked a pinned update "edited".
    expect(state.updates[0].patch).toEqual({ pinned: true })
    expect(state.updates[0].id).toBe('u1')
  })

  it('says when each update ends, and takes one off the screen once it has', async () => {
    state.rows = [row({ id: 'a', title: 'Still on' }), row({ id: 'b', title: 'Over', ends_at: inDays(-1) })]
    show()
    expect(await screen.findByRole('heading', { name: 'Still on' })).toBeInTheDocument()
    expect(screen.getByText(/Ends in 20 days/)).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: 'Over' })).toBeNull()
  })

  it('needs an end time to post, with the month already filled in', async () => {
    auth.isAdmin = true
    show()
    expect(await screen.findByText(/Gone for everybody then, pinned or not — in 30 days/)).toBeInTheDocument()
    expect(screen.getByText('Ends')).toBeInTheDocument()
  })

  it('lets an Admin change when an update ends', async () => {
    auth.isAdmin = true
    state.rows = [row({})]
    const user = show()
    await user.click(await screen.findByRole('button', { name: 'Edit' }))
    await user.click(screen.getByRole('button', { name: 'Save' }))
    await waitFor(() => expect(state.updates).toHaveLength(1))
    expect(typeof state.updates[0].patch.ends_at).toBe('string')
    expect(typeof state.updates[0].patch.updated_at).toBe('string')
  })
})
