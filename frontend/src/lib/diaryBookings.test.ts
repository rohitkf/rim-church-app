import { describe, expect, it } from 'vitest'
import { clearOf, lengthsFor, mayCancel, meetingFrom, onTheMark, otherTimes, queueLine, readBookings, startsIn, toStep, type TakenBlock } from './diaryBookings'

/*
 * Asking for time in the Pastor's diary (0362): what a press or a drag on
 * the free time asks for, and when a request may still be cancelled. The
 * database holds the same lines (diary_book_request()); these are what the
 * page offers before anybody runs into one.
 */
const t = (hm: string) => new Date(`2026-12-08T${hm}:00`)
const slots = [{ start: t('10:00'), end: t('12:00') }, { start: t('14:00'), end: t('14:30') }]

describe('a meeting asked for in free time', () => {
  it('is half an hour from a tap, on the quarter hour, inside the free time', () => {
    expect(meetingFrom(slots, t('10:20'), t('11:20'))).toMatchObject({ start: t('10:15'), end: t('11:20') })
    expect(meetingFrom(slots, t('10:00'), t('10:30'))).toMatchObject({ start: t('10:00'), end: t('10:30') })
  })

  it('stops at the end of the free time, and at two hours', () => {
    expect(meetingFrom(slots, t('11:45'), t('13:00'))?.end).toEqual(t('12:00'))
    expect(meetingFrom(slots, t('14:00'), t('16:00'))?.end).toEqual(t('14:30'))
    expect(meetingFrom([{ start: t('08:00'), end: t('18:00') }], t('09:00'), t('12:00'))?.end).toEqual(t('11:00'))
  })

  // The Owner's screenshot, 12 December 2026: free from 00:30, asked at 01:04, so free from 03:04:37 —
  // and pressing the green at 03:00 said "Choose a time in the green".
  it('takes free time that starts part of the way into the quarter hour the press snapped to', () => {
    const late = [{ start: t('03:05'), end: t('03:30') }]
    expect(meetingFrom(late, t('03:00'), t('04:00'))).toMatchObject({ start: t('03:05'), end: t('03:30') })
    expect(meetingFrom(late, t('03:15'), t('04:15'))).toMatchObject({ start: t('03:15'), end: t('03:30') })
    // A press wholly before it, or after it, is still not in it.
    expect(meetingFrom(late, t('02:00'), t('03:00'))).toBeNull()
    expect(meetingFrom(late, t('03:30'), t('04:30'))).toBeNull()
  })

  it('is free time on the five-minute marks, never 03:04:37, and five minutes at least', () => {
    const at = (hms: string) => new Date(`2026-12-08T${hms}`)
    expect(onTheMark([{ start: at('03:04:37'), end: at('03:30:00') }])).toEqual([{ start: at('03:05:00'), end: at('03:30:00') }])
    expect(onTheMark([{ start: at('03:10:00'), end: at('03:30:00') }])).toEqual([{ start: at('03:10:00'), end: at('03:30:00') }])
    // What is left once it is on the mark is under five minutes: nothing to ask for.
    expect(onTheMark([{ start: at('03:26:10'), end: at('03:30:00') }])).toEqual([])
    expect(onTheMark([{ start: at('03:24:10'), end: at('03:30:00') }])).toEqual([{ start: at('03:25:00'), end: at('03:30:00') }])
  })

  it('is nothing outside free time', () => {
    expect(meetingFrom(slots, t('12:30'), t('13:00'))).toBeNull()
  })

  it('snaps to the quarter hour', () => {
    expect(toStep(t('10:29'))).toEqual(t('10:15'))
  })
})

describe('a request nobody answered', () => {
  it('stops waiting once its time has passed, and one still to come goes on waiting', () => {
    const row = (id: string, at: string, status = 'waiting') => ({
      id, keeper_id: 'p', keeper_name: 'Paul Pastor', asked_by: 'm', asked_by_name: 'Mia Member', starts_at: t(at).toISOString(), ends_at: t('18:00').toISOString(),
      about: 'The choir', how: 'phone', status, reply: null, entry_id: null, created_at: t('07:00').toISOString(),
    })
    const read = readBookings([row('gone', '08:00'), row('ahead', '10:00'), row('met', '08:00', 'approved')], t('09:00'))
    expect(read.map((b) => [b.id, b.status])).toEqual([['gone', 'lapsed'], ['ahead', 'waiting'], ['met', 'approved']])
  })
})

describe('cancelling a request', () => {
  const now = t('09:00')
  it('may while it waits, or until a booked meeting begins', () => {
    expect(mayCancel({ status: 'waiting', starts_at: t('08:00').toISOString() }, now)).toBe(true)
    expect(mayCancel({ status: 'approved', starts_at: t('10:00').toISOString() }, now)).toBe(true)
    expect(mayCancel({ status: 'approved', starts_at: t('08:30').toISOString() }, now)).toBe(false)
    expect(mayCancel({ status: 'declined', starts_at: t('10:00').toISOString() }, now)).toBe(false)
  })
})

describe('your place in the queue', () => {
  it('says who is first, and nobody ahead', () => {
    expect(queueLine({ place: 1, waiting: 3, sameTimeBefore: 0 })).toEqual({ line: '1st in the queue: nobody asked before you', sameTime: null })
  })
  it('counts the people who asked before you', () => {
    expect(queueLine({ place: 2, waiting: 3, sameTimeBefore: 0 }).line).toBe('2nd in the queue: 1 person asked before you')
    expect(queueLine({ place: 3, waiting: 3, sameTimeBefore: 0 }).line).toBe('3rd in the queue: 2 people asked before you')
    expect(queueLine({ place: 11, waiting: 12, sameTimeBefore: 0 }).line).toBe('11th in the queue: 10 people asked before you')
    expect(queueLine({ place: 22, waiting: 30, sameTimeBefore: 0 }).line).toBe('22nd in the queue: 21 people asked before you')
  })
  it('warns when somebody ahead asked for the same time', () => {
    expect(queueLine({ place: 2, waiting: 2, sameTimeBefore: 1 }).sameTime).toBe('Somebody ahead of you asked for the same time. If they are given it, you are told, and you can ask for another.')
    expect(queueLine({ place: 4, waiting: 4, sameTimeBefore: 2 }).sameTime).toBe('2 people ahead of you asked for the same time. If one of them is given it, you are told, and you can ask for another.')
  })
})

describe('time somebody else has asked for (0382)', () => {
  const at = (hm: string, day = '2026-12-08') => new Date(`${day}T${hm}:00`)
  const slots = [
    { start: at('10:00'), end: at('11:00') },
    { start: at('14:00'), end: at('16:00') },
    { start: at('09:00', '2026-12-09'), end: at('09:20', '2026-12-09') },
  ]
  const waiting: TakenBlock[] = [{ start: at('10:00'), end: at('10:20'), state: 'waiting' }]

  it('says whether a time runs into one somebody else is waiting on', () => {
    expect(clearOf(waiting, at('10:00'), at('10:30'))).toBe(false)
    expect(clearOf(waiting, at('10:20'), at('10:50'))).toBe(true)
    // A booked time is not free time at all, so it is never in the way of a choice inside free time.
    expect(clearOf([{ start: at('10:00'), end: at('10:20'), state: 'booked' }], at('10:00'), at('10:30'))).toBe(true)
  })

  it('offers up to three other times of the same length, nearest first, none of them asked for', () => {
    const got = otherTimes(slots, waiting, at('10:00'), 30)
    expect(got.map((t) => `${t.start.toISOString()}`)).toEqual([at('10:30').toISOString(), at('14:00').toISOString(), at('14:30').toISOString()])
    expect(got.every((t) => t.end.getTime() - t.start.getTime() === 30 * 60_000)).toBe(true)
  })

  it('offers what is left of the same free time first, on the quarter hour where it can', () => {
    // 10:20 to 11:00 is clear: a quarter hour's meeting starts at 10:30, not 10:20.
    expect(otherTimes(slots, waiting, at('10:00'), 15)[0].start.toISOString()).toBe(at('10:30').toISOString())
    // Forty minutes only fits from 10:20 itself.
    expect(otherTimes(slots, waiting, at('10:00'), 40)[0].start.toISOString()).toBe(at('10:20').toISOString())
  })

  it('offers nothing when nothing else of that length is free', () => {
    expect(otherTimes([{ start: at('10:00'), end: at('10:30') }], [{ start: at('10:00'), end: at('10:30'), state: 'waiting' }], at('10:00'), 30)).toEqual([])
  })
})

describe('what the request sheet offers (0382)', () => {
  const at = (hm: string) => new Date(`2026-12-08T${hm}:00`)
  const hm = (d: Date) => d.toTimeString().slice(0, 5)

  it('starts on the quarter hour, and where the free time itself starts', () => {
    expect(startsIn({ start: at('10:05'), end: at('11:00') }).map(hm)).toEqual(['10:05', '10:15', '10:30', '10:45'])
    expect(startsIn({ start: at('10:00'), end: at('10:20') }).map(hm)).toEqual(['10:00', '10:15'])
  })

  it('offers five and ten minutes as well as the longer ones, as far as the free time goes', () => {
    expect(lengthsFor(60)).toEqual([5, 10, 15, 30, 45, 60])
    expect(lengthsFor(240)).toEqual([5, 10, 15, 30, 45, 60, 90, 120])
    expect(lengthsFor(5)).toEqual([5])
  })
})

