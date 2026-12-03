import { describe, expect, it } from 'vitest'
import { answerHeadline, answerSections, formProblems, tidyAnswers, whenWords, type GuestAnswers } from './guestForm'

/*
 * The church's guest form (0366): what stops it being sent, what is sent,
 * and how a filled one reads back on the visit's card.
 */
const filled: GuestAnswers = {
  full_name: 'Pastor Godlee Cherian',
  phone: '+91 98470 12345',
  email: 'godlee@example.org',
  home_church: 'Grace Church',
  place: 'Kochi, India',
  meeting_times: 'Saturday afternoon',
  arrival: '2027-06-04T14:30',
  departure: '2027-06-07T09:00',
  travel_mode: 'airplane',
  travel_details: 'EK 17 into Manchester',
  assist_local: true,
  accommodation: 'hotel',
  diet: ['vegetarian', 'allergies'],
  allergies: 'Peanuts',
  other_needs: 'A lectern',
  confirmed: true,
  signed_name: 'Godlee Cherian',
}

describe('what stops the form being sent', () => {
  it('lets a whole form through', () => {
    expect(formProblems(filled)).toEqual([])
  })

  it('needs a name, a way to reach them, the tick and the signature', () => {
    expect(formProblems({}).map((p) => p.spot)).toEqual(['full_name', 'phone', 'confirmed', 'signed_name'])
  })

  it('takes a phone or an email, either alone', () => {
    expect(formProblems({ ...filled, email: '' })).toEqual([])
    expect(formProblems({ ...filled, phone: '' })).toEqual([])
  })

  it('catches an email that is not one and a departure before the arrival', () => {
    expect(formProblems({ ...filled, email: 'godlee at example' }).map((p) => p.spot)).toEqual(['email'])
    expect(formProblems({ ...filled, departure: '2027-06-03T09:00' }).map((p) => p.spot)).toEqual(['departure'])
  })
})

describe('what is sent', () => {
  it('trims, leaves out blanks, and drops what a choice no longer needs', () => {
    const sent = tidyAnswers({ ...filled, home_church: '  Grace Church ', place: '   ', travel_other: 'By boat', accommodation_other: 'A friend', diet: ['vegetarian'], allergies: 'Peanuts', assist_booking: false, signed_on: '2020-01-01' })
    expect(sent.home_church).toBe('Grace Church')
    expect(sent).not.toHaveProperty('place')
    // "Other" was not chosen, so its box is not sent; nor allergies without the tick.
    expect(sent).not.toHaveProperty('travel_other')
    expect(sent).not.toHaveProperty('accommodation_other')
    expect(sent).not.toHaveProperty('allergies')
    expect(sent).not.toHaveProperty('assist_booking')
    // The day it is signed is the database's to say.
    expect(sent).not.toHaveProperty('signed_on')
  })
})

describe('a filled form, read back', () => {
  it('keeps the form’s order and leaves out what nobody answered', () => {
    const sections = answerSections({ ...filled, signed_on: '2027-05-20' })
    expect(sections.map((s) => s.title)).toEqual(['Who they are', 'Meeting', 'Travel', 'Where they stay', 'Food', 'Anything else', 'Confirmation'])
    const travel = sections.find((s) => s.title === 'Travel')!
    expect(travel.rows).toEqual([
      { label: 'Arrival', value: 'Friday 4 June 2027, 14:30' },
      { label: 'Departure', value: 'Monday 7 June 2027, 09:00' },
      { label: 'Travelling by', value: 'Airplane' },
      { label: 'Travel details', value: 'EK 17 into Manchester' },
      { label: 'Help needed', value: 'Local transport' },
    ])
    expect(sections.find((s) => s.title === 'Food')!.rows).toEqual([
      { label: 'Diet', value: 'Vegetarian, Allergies' },
      { label: 'Allergies', value: 'Peanuts' },
    ])
  })

  it('says what "other" was', () => {
    const sections = answerSections({ travel_mode: 'other', travel_other: 'By ferry', accommodation: 'other', accommodation_other: 'With family' })
    expect(sections.flatMap((s) => s.rows.map((r) => r.value))).toEqual(['By ferry', 'With family'])
  })

  it('reads their own clock, never moved to ours', () => {
    expect(whenWords('2027-06-04T00:15')).toBe('Friday 4 June 2027, 00:15')
    expect(whenWords(undefined)).toBeNull()
  })

  it('has a line for the top of the card', () => {
    expect(answerHeadline(filled)).toBe('Arrives Friday 4 June 2027, 14:30 · Hotel · Vegetarian, Allergies')
    expect(answerHeadline({})).toBe('')
  })
})
