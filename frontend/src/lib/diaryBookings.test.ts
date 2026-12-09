import { describe, expect, it } from 'vitest'
import { mayCancel, meetingFrom, queueLine, toStep } from './diaryBookings'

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

  it('is nothing outside free time', () => {
    expect(meetingFrom(slots, t('12:30'), t('13:00'))).toBeNull()
  })

  it('snaps to the quarter hour', () => {
    expect(toStep(t('10:29'))).toEqual(t('10:15'))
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
