import { describe, expect, it, vi } from 'vitest'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { DiaryAnswerSheet, DiaryRequestSheet, DiaryRequestsWaiting, MyDiaryRequests } from './DiaryBookingParts'
import type { DiaryBooking } from '../lib/diaryBookings'

/*
 * Asking for time in the Pastor's diary (0362), on screen: asking, inside
 * the free slot; the keeper answering; and the asker's own list, with
 * Cancel while it can be.
 */
const calls = vi.hoisted(() => [] as { fn: string; args: Record<string, unknown> }[])
vi.mock('../lib/supabaseClient', () => ({
  supabase: {
    rpc: (fn: string, args: Record<string, unknown>) => {
      calls.push({ fn, args })
      return Promise.resolve({ data: 'b1', error: null })
    },
  },
}))
vi.mock('../auth/AuthContext', () => ({ useAuth: () => ({ isAdmin: false }) }))

const t = (hm: string) => new Date(`2026-12-08T${hm}:00`)
const booking = (over: Partial<DiaryBooking> = {}): DiaryBooking => ({
  id: 'b1', keeper_id: 'p1', keeper_name: 'Paul Pastor', asked_by: 'm1', asked_by_name: 'Mia Member',
  starts_at: t('10:00').toISOString(), ends_at: t('10:30').toISOString(), about: 'A word about the youth weekend',
  how: 'phone', status: 'waiting', reply: null, entry_id: null, created_at: t('08:00').toISOString(), ...over,
})

describe('asking for a meeting', () => {
  it('offers times inside the free slot only, and sends what it is about and how', async () => {
    calls.length = 0
    const onDone = vi.fn(async () => {})
    render(<DiaryRequestSheet keeper="p1" keeperName="Paul Pastor" slot={{ start: t('10:00'), end: t('11:00') }} start={t('10:00')} end={t('10:30')} onDone={onDone} onClose={() => {}} />)
    const user = userEvent.setup()
    await user.click(screen.getByRole('button', { name: 'Ask for this time' }))
    expect(screen.getByText('Say what it is about, in a few words.')).toBeInTheDocument()
    expect(calls).toEqual([])
    // An hour at most: the slot ends at 11:00.
    await user.click(screen.getByRole('combobox', { name: 'For' }))
    expect(screen.queryByRole('option', { name: '90 minutes' })).toBeNull()
    expect(screen.getByRole('option', { name: 'An hour' })).toBeInTheDocument()
    await user.keyboard('{Escape}')
    await user.click(screen.getByRole('radio', { name: 'By phone' }))
    await user.type(screen.getByRole('textbox', { name: 'What it is about' }), 'A word about the youth weekend')
    await user.click(screen.getByRole('button', { name: 'Ask for this time' }))
    await waitFor(() => expect(onDone).toHaveBeenCalled())
    expect(calls[0]).toEqual({
      fn: 'diary_book_request',
      args: { p_keeper: 'p1', p_start: t('10:00').toISOString(), p_end: t('10:30').toISOString(), p_about: 'A word about the youth weekend', p_how: 'phone' },
    })
  })
})

describe('asking for a shorter time, or one somebody else has asked for (0382)', () => {
  it('offers five minutes, and sends it', async () => {
    calls.length = 0
    const onDone = vi.fn(async () => {})
    render(<DiaryRequestSheet keeper="p1" keeperName="Paul Pastor" slot={{ start: t('10:00'), end: t('11:00') }} start={t('10:00')} end={t('10:30')} onDone={onDone} onClose={() => {}} />)
    const user = userEvent.setup()
    await user.click(screen.getByRole('combobox', { name: 'For' }))
    await user.click(screen.getByRole('option', { name: '5 minutes' }))
    await user.type(screen.getByRole('textbox', { name: 'What it is about' }), 'A quick word')
    await user.click(screen.getByRole('button', { name: 'Ask for this time' }))
    await waitFor(() => expect(onDone).toHaveBeenCalled())
    expect(calls[0].args).toMatchObject({ p_start: t('10:00').toISOString(), p_end: t('10:05').toISOString() })
  })

  it('says when the time is already asked for, offers others, and asks for the one chosen', async () => {
    calls.length = 0
    const onDone = vi.fn(async () => {})
    const slots = [{ start: t('10:00'), end: t('11:00') }, { start: t('14:00'), end: t('15:00') }]
    render(
      <DiaryRequestSheet
        keeper="p1"
        keeperName="Paul Pastor"
        slot={slots[0]}
        start={t('10:00')}
        end={t('10:30')}
        slots={slots}
        taken={[{ start: t('10:00'), end: t('10:20'), state: 'waiting' }]}
        onDone={onDone}
        onClose={() => {}}
      />,
    )
    expect(screen.getByRole('status')).toHaveTextContent('Somebody else has already asked for this time.')
    const offered = within(screen.getByRole('status')).getAllByRole('button')
    expect(offered).toHaveLength(3)
    const user = userEvent.setup()
    // The afternoon one: another free time altogether.
    await user.click(offered[1])
    expect(screen.queryByRole('status')).toBeNull()
    await user.type(screen.getByRole('textbox', { name: 'What it is about' }), 'About the baptism')
    await user.click(screen.getByRole('button', { name: 'Ask for this time' }))
    await waitFor(() => expect(onDone).toHaveBeenCalled())
    expect(calls[0].args).toMatchObject({ p_start: t('14:00').toISOString(), p_end: t('14:30').toISOString() })
  })

  it('says nothing of a time nobody else has asked for', () => {
    render(
      <DiaryRequestSheet keeper="p1" keeperName="Paul Pastor" slot={{ start: t('10:00'), end: t('11:00') }} start={t('10:30')} end={t('11:00')}
        taken={[{ start: t('10:00'), end: t('10:20'), state: 'waiting' }]} onDone={async () => {}} onClose={() => {}} />,
    )
    expect(screen.queryByRole('status')).toBeNull()
  })
})

describe('the keeper answering', () => {
  it('lists who is asking, and says yes with a word back', async () => {
    calls.length = 0
    const onAnswer = vi.fn()
    const { unmount } = render(<DiaryRequestsWaiting bookings={[booking(), booking({ id: 'b2', status: 'approved' })]} onAnswer={onAnswer} />)
    expect(screen.getByRole('heading', { name: 'One person is asking for your time' })).toBeInTheDocument()
    const user = userEvent.setup()
    await user.click(screen.getByRole('button', { name: 'Answer Mia Member' }))
    expect(onAnswer).toHaveBeenCalledWith(expect.objectContaining({ id: 'b1' }))
    unmount()
    const onDone = vi.fn(async () => {})
    render(<DiaryAnswerSheet booking={booking()} onDone={onDone} onClose={() => {}} />)
    await user.type(screen.getByRole('textbox', { name: 'A word back' }), 'See you then')
    await user.click(screen.getByRole('button', { name: 'Yes, meet them' }))
    await waitFor(() => expect(onDone).toHaveBeenCalledWith('In the diary'))
    expect(calls).toEqual([{ fn: 'diary_book_decide', args: { p_booking: 'b1', p_approve: true, p_reply: 'See you then' } }])
  })

  it('lists them in the order they asked, the queue each asker sees', () => {
    render(
      <DiaryRequestsWaiting
        bookings={[
          booking({ id: 'late', asked_by_name: 'Lena Third', starts_at: t('09:00').toISOString(), created_at: t('08:30').toISOString() }),
          booking({ id: 'early', asked_by_name: 'Kofi First', starts_at: t('15:00').toISOString(), created_at: t('07:30').toISOString() }),
        ]}
        onAnswer={() => {}}
      />,
    )
    expect(screen.getAllByRole('button', { name: /^Answer / }).map((b) => b.getAttribute('aria-label'))).toEqual(['Answer Kofi First', 'Answer Lena Third'])
    expect(screen.getByText('In the order they asked. Each sees their place in the queue.')).toBeInTheDocument()
  })

  it('leaves out one whose time passed with no answer, and tells whoever asked', () => {
    const lapsed = booking({ status: 'lapsed' })
    const { container, unmount } = render(<DiaryRequestsWaiting bookings={[lapsed]} onAnswer={() => {}} />)
    expect(container).toBeEmptyDOMElement()
    unmount()
    render(<MyDiaryRequests bookings={[lapsed]} now={t('12:00')} onChanged={async () => {}} />)
    expect(screen.getByText('Not answered in time')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Cancel the request/ })).toBeNull()
  })

  it('shows nothing when nobody is asking', () => {
    const { container } = render(<DiaryRequestsWaiting bookings={[booking({ status: 'declined' })]} onAnswer={() => {}} />)
    expect(container).toBeEmptyDOMElement()
  })
})

describe('your own requests', () => {
  it('says where each stands and what was said back, and cancels one still to come', async () => {
    calls.length = 0
    const onChanged = vi.fn(async () => {})
    render(
      <MyDiaryRequests
        bookings={[booking({ status: 'approved', reply: 'See you then' }), booking({ id: 'b3', status: 'declined', starts_at: t('12:00').toISOString(), ends_at: t('12:30').toISOString() })]}
        now={t('07:00')}
        onChanged={onChanged}
      />,
    )
    expect(screen.getByText('Booked')).toBeInTheDocument()
    expect(screen.getByText('Not possible')).toBeInTheDocument()
    expect(screen.getByText('“See you then”')).toBeInTheDocument()
    const user = userEvent.setup()
    const cancels = screen.getAllByRole('button', { name: /^Cancel the request for / })
    expect(cancels).toHaveLength(1)
    await user.click(cancels[0])
    await user.click(screen.getByRole('button', { name: 'Cancel it' }))
    await waitFor(() => expect(onChanged).toHaveBeenCalledWith('Cancelled'))
    expect(calls).toEqual([{ fn: 'diary_book_cancel', args: { p_booking: 'b1' } }])
  })

  it('says a waiting request\'s place in the queue, and when somebody ahead wants the same time', () => {
    render(
      <MyDiaryRequests
        bookings={[booking(), booking({ id: 'b4', status: 'approved', starts_at: t('14:00').toISOString(), ends_at: t('14:30').toISOString() })]}
        queue={new Map([['b1', { place: 3, waiting: 4, sameTimeBefore: 1 }], ['b4', { place: 1, waiting: 4, sameTimeBefore: 0 }]])}
        now={t('07:00')}
        onChanged={async () => {}}
      />,
    )
    expect(screen.getByText('3rd in the queue: 2 people asked before you')).toBeInTheDocument()
    expect(screen.getByText(/^Somebody ahead of you asked for the same time/)).toBeInTheDocument()
    // A booked meeting has no place in a queue.
    expect(screen.queryByText(/^1st in the queue/)).not.toBeInTheDocument()
  })
})
