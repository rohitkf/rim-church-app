import { act, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { beforeEach, describe, expect, it, vi } from 'vitest'

/*
 * An export that is ready: keep it, or email it (0458). The Owner: "if the
 * export file size is too big, ask to download instead".
 */
const state = vi.hoisted(() => ({
  may: true,
  before: [] as { sent_to: string[] }[],
  saved: [] as { name: string; bytes: number }[],
  sent: [] as { name: string; body: { to: string[]; name: string; content: string } }[],
  answer: (() => Promise.resolve({ ok: true })) as () => Promise<unknown>,
  toasts: [] as string[],
}))
vi.mock('../lib/usePermissions', () => ({ usePermissions: () => ({ can: (key: string) => key === 'app.email_exports' && state.may }) }))
vi.mock('../auth/AuthContext', () => ({ useAuth: () => ({ session: { user: { email: 'Me@example.org' } } }) }))
vi.mock('../lib/downloadFile', () => ({ downloadFile: (bytes: Uint8Array, name: string) => state.saved.push({ name, bytes: bytes.length }) }))
vi.mock('../lib/toast', () => ({ showToast: (text: string) => state.toasts.push(text) }))
vi.mock('../lib/edgeFunction', async () => ({
  ...(await vi.importActual<object>('../lib/edgeFunctionRefusal')),
  invokeEdgeFunction: (name: string, body: never) => {
    state.sent.push({ name, body })
    return state.answer()
  },
}))
vi.mock('../lib/supabaseClient', () => {
  const read = { select: () => read, is: () => read, order: () => read, limit: () => Promise.resolve({ data: state.before, error: null }) }
  return { supabase: { from: () => read } }
})

import { EdgeFunctionRefusal } from '../lib/edgeFunctionRefusal'
import { EMAIL_LIMIT_BYTES, doneWithFile, giveFile, givenFile } from '../lib/giveFile'
import { FileOffer } from './FileOffer'

const shell = () => {
  const view = render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <FileOffer />
    </QueryClientProvider>,
  )
  return { user: userEvent.setup(), ...view }
}
const give = (size = 3) => act(() => giveFile(new Uint8Array(size), 'givers-2026.csv', 'text/csv'))
const box = () => screen.getByRole('textbox', { name: /Email it to/ })
const emailIt = () => screen.getByRole('button', { name: 'Email it' })

beforeEach(() => {
  act(() => doneWithFile())
  Object.assign(state, { may: true, before: [], saved: [], sent: [], toasts: [], answer: () => Promise.resolve({ ok: true }) })
})

describe('an export that is ready', () => {
  it('asks nothing of somebody who may not email one: it downloads', () => {
    state.may = false
    shell()
    give()
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(state.saved).toEqual([{ name: 'givers-2026.csv', bytes: 3 }])
  })

  it('says what it is, and downloads it', async () => {
    const { user } = shell()
    expect(screen.queryByRole('dialog')).toBeNull()
    give(84 * 1024)
    expect(screen.getByRole('dialog', { name: 'Your file is ready' })).toHaveTextContent('givers-2026.csv, 84 KB')
    expect(state.saved).toEqual([])
    await user.click(screen.getByRole('button', { name: 'Download' }))
    expect(state.saved).toEqual([{ name: 'givers-2026.csv', bytes: 84 * 1024 }])
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('emails it to one address', async () => {
    const { user } = shell()
    give()
    await user.type(box(), 'Ama@Example.org')
    await user.click(emailIt())
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    expect(state.sent).toEqual([{ name: 'export-email', body: { to: ['ama@example.org'], name: 'givers-2026.csv', content: 'AAAA' } }])
    expect(state.toasts).toEqual(['Emailed to ama@example.org'])
    expect(state.saved).toEqual([])
  })

  it('emails it to several, with the ones sent to before a press away', async () => {
    state.before = [{ sent_to: ['ben@example.org', 'me@example.org'] }, { sent_to: ['ben@example.org'] }]
    const { user } = shell()
    give()
    await user.type(box(), 'ama@example.org')
    await user.click(await screen.findByRole('button', { name: 'Add ben@example.org' }))
    await user.click(screen.getByRole('button', { name: 'Add me@example.org' }))
    // Chosen, so no longer offered.
    expect(screen.queryByRole('button', { name: /^Add / })).toBeNull()
    await user.click(emailIt())
    await waitFor(() => expect(state.toasts).toEqual(['Emailed to 3 addresses']))
    expect(state.sent[0].body.to).toEqual(['ama@example.org', 'ben@example.org', 'me@example.org'])
  })

  it('names an address that is not one, and sends nothing', async () => {
    const { user } = shell()
    give()
    await user.click(emailIt())
    expect(screen.getByRole('alert')).toHaveTextContent('Add an email address to send it to.')
    await user.type(box(), 'ama@example.org, not-one')
    expect(screen.queryByRole('alert')).toBeNull()
    await user.click(emailIt())
    expect(screen.getByRole('alert')).toHaveTextContent('not-one is not an email address.')
    expect(state.sent).toEqual([])
  })

  it('offers the address that was meant', async () => {
    const { user } = shell()
    give()
    await user.type(box(), 'ama@gmail.con')
    await user.click(screen.getByRole('button', { name: 'ama@gmail.com' }))
    expect(box()).toHaveValue('ama@gmail.com')
  })

  it('takes ten addresses and no more', async () => {
    const { user } = shell()
    give()
    await user.click(box())
    await user.paste(Array.from({ length: 11 }, (_, i) => `p${i}@example.org`).join(', '))
    await user.click(emailIt())
    expect(screen.getByRole('alert')).toHaveTextContent('Send it to 10 addresses at most.')
    expect(state.sent).toEqual([])
    await user.clear(box())
    await user.paste(Array.from({ length: 10 }, (_, i) => `p${i}@example.org`).join('\n'))
    await user.click(emailIt())
    await waitFor(() => expect(state.sent).toHaveLength(1))
  })

  it('says one over 10 MB is too big, with only the download', async () => {
    const { user } = shell()
    give(EMAIL_LIMIT_BYTES + 1)
    expect(screen.getByRole('note')).toHaveTextContent('This file is too big to email: the most is 10.0 MB. Download it instead.')
    expect(screen.queryByRole('textbox')).toBeNull()
    expect(screen.queryByRole('button', { name: 'Email it' })).toBeNull()
    await user.click(screen.getByRole('button', { name: 'Download' }))
    expect(state.saved).toHaveLength(1)
  })

  it('takes one of exactly 10 MB', () => {
    shell()
    give(EMAIL_LIMIT_BYTES)
    expect(box()).toBeInTheDocument()
  })

  it('shows the server’s refusal and keeps the file', async () => {
    state.answer = () => Promise.reject(new EdgeFunctionRefusal('You have emailed 30 exports in a day, which is the most. Download this one instead.', 400))
    const { user } = shell()
    give()
    await user.type(box(), 'ama@example.org')
    await user.click(emailIt())
    expect(await screen.findByRole('alert')).toHaveTextContent('You have emailed 30 exports in a day')
    expect(box()).toHaveValue('ama@example.org')
    await user.click(screen.getByRole('button', { name: 'Download' }))
    expect(state.saved).toHaveLength(1)
  })

  it('does not call no answer a no: it may have been sent', async () => {
    state.answer = () => Promise.reject(Object.assign(new Error('Failed to send a request to the Edge Function'), { name: 'FunctionsFetchError' }))
    const { user } = shell()
    give()
    await user.type(box(), 'ama@example.org')
    await user.click(emailIt())
    expect(await screen.findByRole('alert')).toHaveTextContent('it may or may not have been sent')
    expect(givenFile()).not.toBeNull()
  })

  it('sends once however often it is pressed, and cannot be shut half way', async () => {
    let settle: (answer: unknown) => void = () => {}
    state.answer = () => new Promise((done) => (settle = done))
    const { user } = shell()
    give()
    await user.type(box(), 'ama@example.org')
    await user.dblClick(emailIt())
    expect(screen.getByRole('button', { name: 'Sending…' })).toBeDisabled()
    await user.click(screen.getByRole('button', { name: 'Sending…' }))
    await user.keyboard('{Escape}')
    expect(screen.getByRole('dialog')).toBeInTheDocument()
    expect(state.sent).toHaveLength(1)
    await act(async () => settle({ ok: true }))
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    expect(state.sent).toHaveLength(1)
  })

  it('leaves nothing for the next person when the shell goes', () => {
    const { unmount } = shell()
    give()
    unmount()
    expect(givenFile()).toBeNull()
  })
})
