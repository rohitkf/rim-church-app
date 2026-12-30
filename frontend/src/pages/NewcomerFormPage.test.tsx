import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { NewcomerFormPage, WELCOME_SECONDS } from './NewcomerFormPage'
import { chooseOption } from '../test/select'

/*
 * The newcomers' form (0460): filled in on a phone that is handed over and handed back. It asks for a name and a
 * number and nothing else, welcomes them in the church's own words, and is empty again for the next person.
 */

const state = vi.hoisted(() => ({
  view: null as null | Record<string, unknown>,
  sent: [] as { fn: string; args: Record<string, unknown> }[],
  fail: null as null | { message: string; code?: string },
}))

vi.mock('../lib/supabaseClient', () => ({
  supabase: {
    rpc: async (fn: string, args: Record<string, unknown>) => {
      if (fn === 'church_logo_path') return { data: null, error: null }
      state.sent.push({ fn, args })
      if (fn === 'newcomer_form_view') return { data: state.view, error: null }
      return state.fail ? { data: null, error: state.fail } : { data: null, error: null }
    },
    storage: { from: () => ({ createSignedUrl: async () => ({ data: null, error: { message: 'none' } }) }) },
  },
}))

const VIEW = { way: 'person', welcome: 'Welcome to Rehoboth', consent: 'May we take your photograph?', heard_from: ['Facebook', 'YouTube'], asks_prayer: true }
const LINK = '0123456789abcdef0123456789abcdef'
const submits = () => state.sent.filter((s) => s.fn === 'newcomer_form_submit')

beforeEach(() => Object.assign(state, { view: { ...VIEW }, sent: [], fail: null }))
afterEach(() => vi.useRealTimers())

function show(at = `/welcome/${LINK}`) {
  render(
    <MemoryRouter initialEntries={[at]}>
      <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
        <Routes>
          <Route path="/welcome" element={<NewcomerFormPage />} />
          <Route path="/welcome/:link" element={<NewcomerFormPage />} />
        </Routes>
      </QueryClientProvider>
    </MemoryRouter>,
  )
  return userEvent.setup()
}
const box = (name: string) => screen.findByRole('textbox', { name })
const heard = () => screen.getByRole('combobox', { name: /How did you hear about us\?/ })

describe('the newcomers’ form', () => {
  it('asks the database for what it says with the code on its address, and with none on a signed-in window', async () => {
    show()
    await box('First name')
    expect(state.sent[0]).toEqual({ fn: 'newcomer_form_view', args: { p_link: LINK } })
    expect(screen.getByRole('heading', { level: 1, name: 'Welcome' })).toBeInTheDocument()
  })

  it('opens with no code too', async () => {
    show('/welcome')
    await box('First name')
    expect(state.sent[0].args).toEqual({ p_link: null })
  })

  it('says it is not open when the link is off or has run out, and shows no form', async () => {
    state.view = null
    show()
    expect(await screen.findByRole('heading', { name: 'This form is not open' })).toBeInTheDocument()
    expect(screen.getByText(/turned off or replaced, or it has run out/)).toBeInTheDocument()
    expect(screen.queryByRole('textbox')).toBeNull()
  })

  it('needs a first name and a phone number, and says so by name before anything is sent', async () => {
    const user = show()
    await user.click(await screen.findByRole('button', { name: 'Register' }))
    const alert = screen.getByRole('alert', { name: 'What to put right' })
    expect(alert).toHaveTextContent('Please give your first name.')
    expect(alert).toHaveTextContent('Please give your phone number.')
    expect(await box('First name')).toHaveAttribute('aria-invalid', 'true')
    expect(submits()).toEqual([])
    // Only those two are marked as needed.
    expect(await box('First name')).toHaveAttribute('aria-required', 'true')
    expect(await box('Phone number')).toHaveAttribute('aria-required', 'true')
    for (const name of ['Last name', 'Email address', /^Where do you come from\?/]) expect(await screen.findByRole('textbox', { name })).not.toHaveAttribute('aria-required')
  })

  it('refuses a phone number that is not one, and an email that is not one', async () => {
    const user = show()
    await user.type(await box('First name'), 'Grace')
    await user.type(await box('Phone number'), 'call me')
    await user.type(await box('Email address'), 'grace@')
    await user.click(screen.getByRole('button', { name: 'Register' }))
    const alert = screen.getByRole('alert', { name: 'What to put right' })
    expect(alert).toHaveTextContent('That phone number does not look right.')
    expect(alert).toHaveTextContent('That email address does not look right.')
    expect(submits()).toEqual([])
  })

  it('offers the church’s ways of hearing, then a friend and other, each with a box of its own', async () => {
    const user = show()
    await box('First name')
    expect(screen.queryByRole('textbox', { name: 'Who invited you?' })).toBeNull()
    await chooseOption(user, heard(), 'A friend')
    expect(await box('Who invited you?')).toBeInTheDocument()
    await chooseOption(user, heard(), 'Other')
    expect(await box('How was that?')).toBeInTheDocument()
    expect(screen.queryByRole('textbox', { name: 'Who invited you?' })).toBeNull()
    await chooseOption(user, heard(), 'YouTube')
    expect(screen.queryByRole('textbox', { name: 'How was that?' })).toBeNull()
  })

  it('sends what was typed, welcomes them by name in the church’s words, and is empty for the next person', async () => {
    const user = show()
    await user.type(await box('First name'), ' Grace ')
    await user.type(await box('Last name'), 'Mensah')
    await user.type(await box('Phone number'), '07123 456789')
    await chooseOption(user, heard(), 'A friend')
    await user.type(await box('Who invited you?'), 'Hana')
    await user.click(screen.getByRole('button', { name: 'No' }))
    await user.type(screen.getByRole('textbox', { name: /^Is there anything we can pray for with you\?/ }), 'My mum')
    await user.click(screen.getByRole('checkbox', { name: 'May we take your photograph?' }))
    await user.click(screen.getByRole('button', { name: 'Register' }))

    expect(await screen.findByRole('heading', { name: 'Welcome to Rehoboth' })).toBeInTheDocument()
    expect(screen.getByRole('status')).toHaveTextContent('Thank you, Grace. You are registered.')
    expect(screen.getByRole('status')).toHaveTextContent('Please hand the phone back.')
    expect(screen.queryByRole('textbox')).toBeNull()
    const [first] = submits()
    expect(first.args).toMatchObject({
      p_link: LINK,
      p_answers: { first_name: 'Grace', last_name: 'Mensah', phone: '07123 456789', email: '', heard_from: 'Friend', referrer: 'Hana', other_details: '', other_church: false, photo_consent: true, prayer_request: 'My mum' },
    })
    expect(first.args.p_id).toMatch(/^[0-9a-f-]{36}$/)

    await user.click(screen.getByRole('button', { name: 'Register another person' }))
    for (const name of ['First name', 'Last name', 'Phone number', 'Email address']) expect(await box(name)).toHaveValue('')
    expect(screen.getByRole('checkbox', { name: 'May we take your photograph?' })).not.toBeChecked()
    expect(screen.queryByRole('alert')).toBeNull()
    // The next person is another person: a new id, and nothing of the last one's.
    await user.type(await box('First name'), 'Ben')
    await user.type(await box('Phone number'), '07000 000001')
    await user.click(screen.getByRole('button', { name: 'Register' }))
    await screen.findByRole('heading', { name: 'Welcome to Rehoboth' })
    expect(submits()).toHaveLength(2)
    expect(submits()[1].args.p_id).not.toBe(first.args.p_id)
    expect(submits()[1].args.p_answers).toMatchObject({ first_name: 'Ben', last_name: '', heard_from: '', referrer: '', other_church: null, photo_consent: false, prayer_request: '' })
  })

  it('registers somebody who leaves the consent unticked', async () => {
    const user = show()
    await user.type(await box('First name'), 'Grace')
    await user.type(await box('Phone number'), '07123456789')
    await user.click(screen.getByRole('button', { name: 'Register' }))
    await screen.findByRole('heading', { name: 'Welcome to Rehoboth' })
    expect(submits()[0].args.p_answers).toMatchObject({ photo_consent: false })
  })

  it('keeps what was typed when it cannot be sent, says why, and sends the same one again', async () => {
    state.fail = { message: 'Many people are registering just now. Please try again in a few minutes, or ask one of the team.', code: '22023' }
    const user = show()
    await user.type(await box('First name'), 'Grace')
    await user.type(await box('Phone number'), '07123456789')
    await user.click(screen.getByRole('button', { name: 'Register' }))
    expect(await screen.findByText(/Many people are registering just now/)).toBeInTheDocument()
    expect(await box('First name')).toHaveValue('Grace')
    expect(screen.queryByRole('heading', { name: 'Welcome to Rehoboth' })).toBeNull()
    state.fail = null
    await user.click(screen.getByRole('button', { name: 'Register' }))
    await screen.findByRole('heading', { name: 'Welcome to Rehoboth' })
    expect(submits()[1].args.p_id).toBe(submits()[0].args.p_id)
  })

  it('makes way for the next person by itself on a phone that is handed back', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
    show()
    await user.type(await box('First name'), 'Grace')
    await user.type(await box('Phone number'), '07123456789')
    await user.click(screen.getByRole('button', { name: 'Register' }))
    await screen.findByRole('heading', { name: 'Welcome to Rehoboth' })
    act(() => void vi.advanceTimersByTime(WELCOME_SECONDS * 1000 - 100))
    expect(screen.getByRole('heading', { name: 'Welcome to Rehoboth' })).toBeInTheDocument()
    act(() => void vi.advanceTimersByTime(200))
    await waitFor(() => expect(screen.queryByRole('heading', { name: 'Welcome to Rehoboth' })).toBeNull())
    expect(await box('First name')).toHaveValue('')
  })

  it('stays on their own phone until they are done, and does not ask for it back', async () => {
    state.view = { ...VIEW, way: 'link' }
    vi.useFakeTimers({ shouldAdvanceTime: true })
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
    show()
    await user.type(await box('First name'), 'Grace')
    await user.type(await box('Phone number'), '07123456789')
    await user.click(screen.getByRole('button', { name: 'Register' }))
    await screen.findByRole('heading', { name: 'Welcome to Rehoboth' })
    act(() => void vi.advanceTimersByTime(WELCOME_SECONDS * 3000))
    expect(screen.getByRole('status')).toHaveTextContent('You can close this page now.')
    expect(screen.getByRole('status')).not.toHaveTextContent('hand the phone back')
  })

  it('leaves the prayer box out when the church has turned it off', async () => {
    show()
    await box('First name')
    expect(screen.getByRole('textbox', { name: /pray for with you/ })).toBeInTheDocument()
    cleanup()
    state.view = { ...VIEW, asks_prayer: false }
    show()
    await box('First name')
    expect(screen.queryByRole('textbox', { name: /pray for with you/ })).toBeNull()
  })

  it('takes no suggestions from the phone, so the next person is not offered the last one’s answers', async () => {
    show()
    const first = await box('First name')
    expect(first.closest('form')).toHaveAttribute('autocomplete', 'off')
    for (const el of screen.getAllByRole('textbox')) expect(el).toHaveAttribute('autocomplete', 'off')
  })

  it('does not send twice for two quick presses', async () => {
    show()
    fireEvent.change(await box('First name'), { target: { value: 'Grace' } })
    fireEvent.change(await box('Phone number'), { target: { value: '07123456789' } })
    const send = screen.getByRole('button', { name: 'Register' })
    fireEvent.click(send)
    fireEvent.click(send)
    await screen.findByRole('heading', { name: 'Welcome to Rehoboth' })
    expect(submits()).toHaveLength(1)
  })

  it('leads nowhere else but the church’s privacy page, in a new tab', async () => {
    show()
    await box('First name')
    const links = screen.getAllByRole('link')
    expect(links).toHaveLength(1)
    expect(links[0]).toHaveAttribute('href', '/privacy')
    expect(links[0]).toHaveAttribute('target', '_blank')
  })
})
