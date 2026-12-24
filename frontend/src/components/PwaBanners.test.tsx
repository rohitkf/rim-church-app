import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, render as mount, screen } from '@testing-library/react'
import { QueryClient, QueryClientProvider, onlineManager, useMutation } from '@tanstack/react-query'
import type { ReactElement } from 'react'
import { PwaBanners } from './PwaBanners'
import { initPwa, resetPwaStateForTests } from '../lib/pwa'

let teardown: () => void = () => {}
const render = (ui: ReactElement) => mount(<QueryClientProvider client={new QueryClient()}>{ui}</QueryClientProvider>)

beforeEach(() => {
  resetPwaStateForTests()
  teardown = initPwa()
})

afterEach(() => {
  teardown()
  vi.unstubAllGlobals()
})

describe('PwaBanners', () => {
  it('says nothing while online and up to date', () => {
    const { container } = render(<PwaBanners />)
    expect(container).toBeEmptyDOMElement()
  })

  it('warns that changes will not save once the connection drops', () => {
    render(<PwaBanners />)
    act(() => window.dispatchEvent(new Event('offline')))
    expect(screen.getByText(/offline/i)).toBeInTheDocument()
  })

  it('clears the warning when the connection returns', () => {
    render(<PwaBanners />)
    act(() => window.dispatchEvent(new Event('offline')))
    expect(screen.getByText(/offline/i)).toBeInTheDocument()
    act(() => window.dispatchEvent(new Event('online')))
    expect(screen.queryByText(/offline/i)).not.toBeInTheDocument()
  })

  it('counts what is waiting, so it does not say nothing saves beside a save that will', async () => {
    const saved: string[] = []
    function Tick({ name }: { name: string }) {
      const save = useMutation({ mutationFn: async () => { saved.push(name) } })
      return <button onClick={() => save.mutate()}>{name}</button>
    }
    render(<><PwaBanners /><Tick name="Lights" /><Tick name="Doors" /></>)
    act(() => { window.dispatchEvent(new Event('offline')); onlineManager.setOnline(false) })
    expect(screen.getByRole('status')).toHaveTextContent(/nothing saves until the signal is back/)
    await act(async () => screen.getByText('Lights').click())
    await vi.waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('Waiting for signal: 1 change is held until it is back. Keep the app open.'))
    await act(async () => screen.getByText('Doors').click())
    await vi.waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('2 changes are held'))
    expect(saved).toEqual([])
    await act(async () => { window.dispatchEvent(new Event('online')); onlineManager.setOnline(true) })
    await vi.waitFor(() => expect(saved).toEqual(['Lights', 'Doors']))
    expect(screen.queryByRole('status')).toBeNull()
  })
})
