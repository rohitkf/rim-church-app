import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'

const state = vi.hoisted(() => ({ owner: true, church: 'classic', updates: [] as unknown[], answer: { data: [{ ui_look: 'glass' }] as unknown[] | null, error: null as unknown } }))
vi.mock('../auth/AuthContext', () => ({ useAuth: () => ({ isAdmin: true, isSuperAdmin: state.owner }) }))
vi.mock('../lib/supabaseClient', () => ({
  supabase: {
    rpc: () => Promise.resolve({ data: state.church, error: null }),
    from: () => ({
      update: (row: unknown) => {
        state.updates.push(row)
        return { eq: () => ({ select: () => Promise.resolve(state.answer) }) }
      },
    }),
  },
}))

import { AppLookCard } from './AppLookCard'
import { AppLook } from './SeasonLayer'
import { chooseLook, wearLook } from '../lib/useLooks'

const show = () =>
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <AppLook />
      <AppLookCard />
    </QueryClientProvider>,
  )
const worn = () => document.documentElement.dataset.look

beforeEach(() => {
  localStorage.clear()
  Object.assign(state, { owner: true, church: 'classic', updates: [], answer: { data: [{ ui_look: 'glass' }], error: null } })
  chooseLook('look', 'classic')
  localStorage.clear()
})

describe('Settings › App Look', () => {
  it('wears a look on this screen when it is tapped, and puts the church’s own back on leaving', async () => {
    const user = userEvent.setup()
    const { unmount } = show()
    expect(screen.getAllByRole('radio').map((r) => r.getAttribute('aria-label'))).toEqual(['Classic', 'Glass', 'Expressive', 'Crisp', 'Focus', 'Hearth', 'Aurora', 'Paper', 'Studio'])
    await user.click(screen.getByRole('radio', { name: 'Crisp' }))
    expect(worn()).toBe('crisp')
    expect(state.updates).toEqual([])
    expect(localStorage.getItem('rim-look')).toBeNull()
    unmount()
    expect(worn()).toBeUndefined()
  })

  it('saves it for everybody only when Save is pressed', async () => {
    const user = userEvent.setup()
    show()
    expect(screen.getByRole('button', { name: 'Save for everybody' })).toBeDisabled()
    await user.click(screen.getByRole('radio', { name: 'Glass' }))
    state.church = 'glass'
    await user.click(screen.getByRole('button', { name: 'Save for everybody' }))
    await waitFor(() => expect(screen.getByText('Saved.')).toBeInTheDocument())
    expect(state.updates).toEqual([{ ui_look: 'glass' }])
    expect(worn()).toBe('glass')
    expect(localStorage.getItem('rim-look')).toBe('glass')
  })

  it('says so when the database turns the save away, and keeps the choice on the screen', async () => {
    const user = userEvent.setup()
    state.answer = { data: [], error: null }
    show()
    await user.click(screen.getByRole('radio', { name: 'Glass' }))
    await user.click(screen.getByRole('button', { name: 'Save for everybody' }))
    expect(await screen.findByText(/The look was not saved/)).toBeInTheDocument()
    expect(screen.getByRole('radio', { name: 'Glass' })).toHaveAttribute('aria-checked', 'true')
    expect(localStorage.getItem('rim-look')).toBeNull()
  })

  it('tries a look over the Owner’s own choice, the church’s current one included, and gives the choice back', async () => {
    const user = userEvent.setup()
    wearLook('paper')
    const { unmount } = show()
    await user.click(screen.getByRole('radio', { name: 'Classic' }))
    expect(worn()).toBeUndefined()
    expect(screen.getByRole('button', { name: 'Save for everybody' })).toBeDisabled()
    unmount()
    expect(worn()).toBe('paper')
    wearLook(null)
  })

  it('is not there for anybody but the Owner, an Admin and the Owner’s own previews included', () => {
    state.owner = false
    show()
    expect(screen.queryByRole('radiogroup', { name: 'App look' })).toBeNull()
  })

  it('does not change the screen of somebody who chose their own', async () => {
    state.owner = false
    state.church = 'expressive'
    wearLook('focus')
    show()
    await waitFor(() => expect(localStorage.getItem('rim-look')).toBe('expressive'))
    expect(worn()).toBe('focus')
    wearLook(null)
    expect(worn()).toBe('expressive')
  })

  it('wears what the church has chosen as soon as it is heard', async () => {
    state.owner = false
    state.church = 'expressive'
    show()
    await waitFor(() => expect(worn()).toBe('expressive'))
  })
})
