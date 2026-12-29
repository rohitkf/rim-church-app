import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Link, MemoryRouter } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { ChurchFeedbackPage } from './ChurchFeedbackPage'
import { toPutRight } from '../test/putRight'
import { markedLabels, unmarked } from '../test/required'
import { chooseOption, openOptions } from '../test/select'

/*
 * Church Feedback (0459): sent with a name or without, read by the Owner
 * and whoever they gave it to, and an anonymous one named to the Owner only.
 */

const state = vi.hoisted(() => ({
  /** The Owner, as themselves. Off for everybody else, and for the Owner while they preview somebody. */
  owner: false,
  can: [] as string[],
  rows: [] as Record<string, unknown>[],
  /** Everything asked of the database but the list itself. */
  sent: [] as { fn: string; args: Record<string, unknown> }[],
  fail: null as null | { message: string; code?: string },
  /** Holds what is sent until it is let go. */
  wait: null as null | Promise<void>,
}))

vi.mock('../auth/AuthContext', () => ({ useAuth: () => ({ isAdmin: state.owner, isSuperAdmin: state.owner, session: { user: { id: 'me' } } }) }))
vi.mock('../lib/usePermissions', () => ({ usePermissions: () => ({ can: (cap: string) => state.can.includes(cap) }) }))
vi.mock('../lib/supabaseClient', () => ({
  supabase: {
    rpc: async (fn: string, args: Record<string, unknown>) => {
      if (fn === 'church_feedback_list') return Promise.resolve({ data: state.rows.map((r) => ({ ...r })), error: null })
      state.sent.push({ fn, args })
      await state.wait
      if (state.fail) return Promise.resolve({ data: null, error: state.fail })
      if (fn === 'church_feedback_remove') state.rows = state.rows.filter((r) => r.id !== args.p_id)
      return Promise.resolve({ data: null, error: null })
    },
  },
}))

const row = (over: Record<string, unknown> = {}) => ({
  id: 'f1',
  topic: 'services',
  body: 'The second service starts late',
  anonymous: false,
  mine: false,
  sender: 'Grace Mensah',
  created_at: '2026-12-20T10:00:00Z',
  status: 'new',
  reply: null,
  replier: null,
  status_changed_at: null,
  ...over,
})
const hidden = (over: Record<string, unknown> = {}) => row({ id: 'a1', body: 'The hall is cold', topic: 'building', anonymous: true, sender: 'Daniel Okoro', ...over })

const SENDS = ['voice.send', 'feedback.send']
const READS = [...SENDS, 'voice.manage']
const asOwner = () => ((state.owner = true), (state.can = READS))
const asReader = () => ((state.owner = false), (state.can = READS))

beforeEach(() => {
  state.owner = false
  state.can = SENDS
  state.rows = []
  state.sent = []
  state.fail = null
  state.wait = null
})

let client: QueryClient
function show(at = '/church-feedback') {
  client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={[at]}>
        <Link to="/church-feedback?feedback=done1">The bell</Link>
        <ChurchFeedbackPage />
      </MemoryRouter>
    </QueryClientProvider>,
  )
  return userEvent.setup()
}
const card = async (body: string) => within((await screen.findByText(body)).closest('article')!)
const box = () => screen.getByRole('textbox', { name: 'Your feedback' })
const topic = () => screen.getByRole('combobox', { name: 'What it is about' })
const anonymously = () => screen.getByRole('switch', { name: 'Send it as anonymous' })
const send = () => screen.getByRole('button', { name: 'Send feedback' })

describe('sending', () => {
  it('asks for what it is about and the words, says so when they are missing, and sends nothing', async () => {
    const user = show()
    expect(markedLabels()).toEqual(['What it is about', 'Your feedback'])
    expect(unmarked()).toEqual([])
    await user.click(send())
    expect(toPutRight()).toEqual(['Choose what it is about.', 'Write your feedback.'])
    expect(topic()).toHaveAttribute('aria-invalid', 'true')
    expect(box()).toHaveAttribute('aria-invalid', 'true')
    await user.type(box(), '   ')
    await chooseOption(user, topic(), 'Events')
    expect(toPutRight()).toEqual(['Write your feedback.'])
    await user.click(send())
    expect(state.sent).toEqual([])
  })

  it('offers the eight topics', async () => {
    const user = show()
    const options = within(await openOptions(user, topic())).getAllByRole('option').map((o) => o.textContent)
    expect(options.filter((o) => o !== 'Choose')).toEqual([
      'Sunday services', 'Worship and music', 'Preaching and teaching', 'Children and youth', 'Welcome and fellowship', 'Events', 'Building and facilities', 'Something else',
    ])
  })

  it('goes with their name unless they say otherwise, and the form says who will see it', async () => {
    const user = show()
    expect(anonymously()).not.toBeChecked()
    expect(screen.getByText('Your name is shown to the Owner and whoever else reads the feedback.')).toBeInTheDocument()
    await chooseOption(user, topic(), 'Worship and music')
    await user.type(box(), '  Loved the choir  ')
    await user.click(send())
    expect(await screen.findByText('Thank you, it has been sent. Any reply shows here.')).toBeInTheDocument()
    expect(state.sent).toEqual([{ fn: 'church_feedback_send', args: { p_id: expect.any(String), p_topic: 'worship', p_body: 'Loved the choir', p_anonymous: false } }])
    // Emptied for the next one, which is not at once told what it is missing.
    expect(box()).toHaveValue('')
    expect(screen.queryByRole('alert')).toBeNull()
  })

  it('goes as anonymous when they ask for it, having said the Owner still sees who it was', async () => {
    const user = show()
    await user.click(anonymously())
    expect(screen.getByText('It is marked Anonymous, and nobody who reads it sees your name except the Owner of the app.')).toBeInTheDocument()
    await chooseOption(user, topic(), 'Something else')
    await user.type(box(), 'More parking')
    await user.click(send())
    await waitFor(() => expect(state.sent).toHaveLength(1))
    expect(state.sent[0].args).toMatchObject({ p_topic: 'other', p_body: 'More parking', p_anonymous: true })
    // The next one starts with their name again: it is asked each time.
    await waitFor(() => expect(anonymously()).not.toBeChecked())
  })

  it('keeps what was written when it fails, and tries again as the same piece; the next is another', async () => {
    const user = show()
    await user.click(anonymously())
    await chooseOption(user, topic(), 'Events')
    await user.type(box(), 'Another picnic')
    state.fail = { message: 'TypeError: Failed to fetch' }
    await user.click(send())
    expect(await screen.findByRole('alert')).toBeInTheDocument()
    expect(box()).toHaveValue('Another picnic')
    expect(anonymously()).toBeChecked()
    state.fail = null
    await user.click(send())
    await screen.findByText(/^Thank you/)
    expect(screen.queryByRole('alert')).toBeNull()
    await chooseOption(user, topic(), 'Events')
    await user.type(box(), 'And a walk')
    await user.click(send())
    await waitFor(() => expect(state.sent).toHaveLength(3))
    const [first, again, next] = state.sent.map((s) => s.args.p_id)
    expect(again).toBe(first)
    expect(next).not.toBe(first)
  })

  it('holds the form still while it goes, so nothing changed in that moment is lost or thought sent', async () => {
    let letGo = () => {}
    state.wait = new Promise((done) => (letGo = done))
    const user = show()
    await chooseOption(user, topic(), 'Events')
    await user.type(box(), 'More of these')
    await user.click(send())
    expect(box()).toBeDisabled()
    expect(anonymously()).toBeDisabled()
    letGo()
    await waitFor(() => expect(box()).toHaveValue(''))
    expect(box()).toBeEnabled()
  })

  it('sends somebody to the page about the app only where they have it', () => {
    show()
    expect(screen.getByText(/use Feedback in the menu/)).toBeInTheDocument()
  })

  it('does not send somebody on no team to a page they have not got', () => {
    state.can = ['voice.send']
    show()
    expect(screen.getByText('About the church.')).toBeInTheDocument()
    expect(screen.queryByText(/use Feedback in the menu/)).toBeNull()
  })

  it('is not offered to somebody who may only read it', async () => {
    state.can = ['voice.manage']
    state.rows = [row()]
    show()
    await screen.findByText('The second service starts late')
    expect(screen.queryByRole('button', { name: 'Send feedback' })).toBeNull()
  })
})

describe('for somebody who may only send', () => {
  it('shows their own and nobody else’s, with where it stands and the reply, and no way to answer', async () => {
    state.rows = [
      hidden({ mine: true, sender: 'Me Myself', status: 'looking', reply: 'The heating is being mended.', replier: 'Sam' }),
      // Whatever came back, nothing of anybody else's is drawn.
      row(),
    ]
    show()
    const mine = await card('The hall is cold')
    expect(mine.getByText('You')).toBeInTheDocument()
    expect(mine.getByText('Anonymous')).toBeInTheDocument()
    expect(mine.getByText('Building and facilities')).toBeInTheDocument()
    expect(mine.getByText('Looking into it')).toBeInTheDocument()
    expect(mine.getByText('Reply from Sam')).toBeInTheDocument()
    expect(mine.getByText('The heating is being mended.')).toBeInTheDocument()
    expect(mine.queryByRole('button')).toBeNull()
    expect(screen.queryByText('The second service starts late')).toBeNull()
    expect(screen.queryByRole('tab', { name: /Everyone’s/ })).toBeNull()
  })

  it('lets them take one back while it is New, having asked first', async () => {
    state.rows = [row({ mine: true })]
    const user = show()
    await user.click((await card('The second service starts late')).getByRole('button', { name: 'Take back' }))
    expect(state.sent).toEqual([])
    expect(screen.getByText('Nobody has answered it yet, so it simply goes.')).toBeInTheDocument()
    await user.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Take back' }))
    await waitFor(() => expect(screen.queryByText('The second service starts late')).toBeNull())
    expect(state.sent).toEqual([{ fn: 'church_feedback_remove', args: { p_id: 'f1' } }])
    expect(screen.getByText(/^Nothing sent yet/)).toBeInTheDocument()
  })
})

describe('who sent it', () => {
  beforeEach(() => {
    state.rows = [hidden(), row()]
  })

  it('is told to the Owner every time, with a tag on one that asked to be anonymous', async () => {
    asOwner()
    show()
    const cold = await card('The hall is cold')
    expect(cold.getByText('Daniel Okoro')).toBeInTheDocument()
    expect(cold.getByText('Anonymous')).toBeInTheDocument()
    const late = await card('The second service starts late')
    expect(late.getByText('Grace Mensah')).toBeInTheDocument()
    expect(late.queryByText('Anonymous')).toBeNull()
  })

  it('is not told to anybody else who reads it, once and not twice', async () => {
    asReader()
    // What the database sends them (0459): no name at all.
    state.rows = [hidden({ sender: null }), row()]
    show()
    expect((await card('The hall is cold')).getAllByText('Anonymous')).toHaveLength(1)
    expect((await card('The second service starts late')).getByText('Grace Mensah')).toBeInTheDocument()
  })

  // The Owner is sent every name, so in a preview the page is what holds it back.
  it('is not shown to the Owner previewing somebody else, and cannot be found by looking for the name', async () => {
    asReader()
    const user = show()
    expect((await card('The hall is cold')).getAllByText('Anonymous')).toHaveLength(1)
    expect(screen.queryByText(/Daniel|Okoro/)).toBeNull()
    const search = screen.getByRole('searchbox', { name: 'Find a piece of feedback' })
    await user.type(search, 'Okoro')
    expect(screen.queryByText('The hall is cold')).toBeNull()
    await user.clear(search)
    await user.type(search, 'anonymous')
    expect(screen.getByText('The hall is cold')).toBeInTheDocument()
    expect(screen.queryByText('The second service starts late')).toBeNull()
  })

  it('finds one by the name for the Owner', async () => {
    asOwner()
    const user = show()
    await user.type(await screen.findByRole('searchbox', { name: 'Find a piece of feedback' }), 'Okoro')
    expect(screen.getByText('The hall is cold')).toBeInTheDocument()
    expect(screen.queryByText('The second service starts late')).toBeNull()
  })
})

describe('reading and answering', () => {
  it('marks where it stands and replies, and says an anonymous sender stays anonymous', async () => {
    asReader()
    state.rows = [hidden({ sender: null })]
    const user = show()
    const cold = await card('The hall is cold')
    await user.click(cold.getByRole('button', { name: 'Answer' }))
    // Opening an answer moves a New one on to Looking into it.
    expect(cold.getByRole('radio', { name: 'Looking into it' })).toBeChecked()
    const reply = cold.getByRole('textbox', { name: 'Reply to the sender' })
    expect(reply).toHaveAttribute('placeholder', 'A line back. It reaches them, and they stay anonymous. Optional.')
    await user.click(cold.getByRole('radio', { name: 'Dealt with' }))
    await user.type(reply, 'Mended.')
    await user.click(cold.getByRole('button', { name: 'Save and tell them' }))
    await waitFor(() => expect(state.sent).toEqual([{ fn: 'church_feedback_answer', args: { p_id: 'a1', p_status: 'done', p_reply: 'Mended.' } }]))
    await waitFor(() => expect(cold.queryByRole('textbox')).toBeNull())
  })

  it('keeps the answer that could not be saved, and says why', async () => {
    asReader()
    state.rows = [row()]
    const user = show()
    const late = await card('The second service starts late')
    await user.click(late.getByRole('button', { name: 'Answer' }))
    await user.type(late.getByRole('textbox', { name: 'Reply to the sender' }), 'Sorry')
    state.fail = { message: 'Answering church feedback is not open to you.', code: '42501' }
    await user.click(late.getByRole('button', { name: 'Save and tell them' }))
    expect(await late.findByRole('alert')).toHaveTextContent('Answering church feedback is not open to you.')
    expect(late.getByRole('textbox', { name: 'Reply to the sender' })).toHaveValue('Sorry')
  })

  it('offers deleting to the Owner alone, and asks first', async () => {
    asOwner()
    state.rows = [row({ status: 'looking' })]
    const user = show()
    await user.click((await card('The second service starts late')).getByRole('button', { name: 'Delete' }))
    expect(screen.getByText('It goes for good, for you and for whoever sent it, with any reply.')).toBeInTheDocument()
    expect(state.sent).toEqual([])
    await user.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Delete' }))
    await waitFor(() => expect(state.sent).toEqual([{ fn: 'church_feedback_remove', args: { p_id: 'f1' } }]))
  })

  it('offers no deleting to anybody else who reads it, nor to the Owner in a preview', async () => {
    asReader()
    state.rows = [row(), row({ id: 'm1', body: 'My own, answered', mine: true, status: 'looking' })]
    show()
    for (const body of ['The second service starts late', 'My own, answered']) {
      expect((await card(body)).queryByRole('button', { name: /Delete|Take back/ })).toBeNull()
    }
  })

  it('has what is dealt with under its own heading, and each person’s own under Yours', async () => {
    asReader()
    state.rows = [row(), row({ id: 'd1', body: 'Thank you for the meal', status: 'done' }), row({ id: 'm1', body: 'My own', mine: true })]
    const user = show()
    await screen.findByText('My own')
    expect(screen.getByRole('tab', { name: 'Everyone’s (2 open)' })).toBeInTheDocument()
    expect(screen.queryByText('Thank you for the meal')).toBeNull()
    await user.click(screen.getByRole('radio', { name: 'Dealt with (1)' }))
    expect(screen.getByText('Thank you for the meal')).toBeInTheDocument()
    await user.click(screen.getByRole('tab', { name: 'Yours (1)' }))
    expect(screen.getByText('My own')).toBeInTheDocument()
    expect(screen.queryByText('Thank you for the meal')).toBeNull()
  })

  it('does not say everything has been dealt with when nothing was ever sent', async () => {
    asOwner()
    show()
    expect(await screen.findByText('No feedback here yet.')).toBeInTheDocument()
    expect(screen.queryByText(/has been dealt with/)).toBeNull()
  })
})

describe('a reply being written', () => {
  const reply = () => screen.getByRole('textbox', { name: 'Reply to the sender' })
  beforeEach(() => {
    asReader()
    state.rows = [row(), row({ id: 'done1', body: 'Thank you for the meal', status: 'done' })]
  })

  it('stays when somebody else marks the same one as dealt with, and goes with its card once put away', async () => {
    const user = show()
    await user.click((await card('The second service starts late')).getByRole('button', { name: 'Answer' }))
    await user.type(reply(), 'We will')
    state.rows = [row({ status: 'done' }), state.rows[1]]
    await client.invalidateQueries()
    expect(await screen.findByRole('radio', { name: 'Open (0)' })).toBeInTheDocument()
    expect(reply()).toHaveValue('We will')
    await user.click(screen.getByRole('button', { name: 'Cancel' }))
    expect(screen.queryByText('The second service starts late')).toBeNull()
  })

  it('stays when a notification about another is opened', async () => {
    const user = show()
    await user.click((await card('The second service starts late')).getByRole('button', { name: 'Answer' }))
    await user.type(reply(), 'We will')
    await user.click(screen.getByRole('link', { name: 'The bell' }))
    expect(await screen.findByText('Thank you for the meal')).toBeInTheDocument()
    expect(reply()).toHaveValue('We will')
  })
})

describe('a tap on a notification', () => {
  const lit = (body: string) => screen.getByText(body).closest('article')!.className.includes('inset')

  it('opens the one it is about, dealt with or not, and marks it', async () => {
    asReader()
    state.rows = [row(), row({ id: 'done1', body: 'Thank you for the meal', status: 'done' })]
    show('/church-feedback?feedback=done1')
    await screen.findByText('Thank you for the meal')
    expect(lit('Thank you for the meal')).toBe(true)
    expect(lit('The second service starts late')).toBe(false)
  })

  it('opens it on a page already open, whatever that was showing', async () => {
    asReader()
    state.rows = [row(), row({ id: 'done1', body: 'Thank you for the meal', status: 'done' })]
    const user = show()
    await user.click(await screen.findByRole('tab', { name: /^Yours/ }))
    await user.click(screen.getByRole('link', { name: 'The bell' }))
    expect(await screen.findByText('Thank you for the meal')).toBeInTheDocument()
    expect(lit('Thank you for the meal')).toBe(true)
  })

  it('opens a reply to your own', async () => {
    state.rows = [row({ id: 'done1', body: 'My own', mine: true, status: 'done', reply: 'Thank you.' }), row({ id: 'm2', body: 'Another of mine', mine: true })]
    show('/church-feedback?feedback=done1')
    await screen.findByText('My own')
    expect(lit('My own')).toBe(true)
    expect(lit('Another of mine')).toBe(false)
  })
})
