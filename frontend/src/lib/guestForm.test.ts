import { describe, expect, it } from 'vitest'
import { CONFIRMATION, tidyPhones, answerHeadline, answerSections, dayAndTime, entryProblems, formProblems, joinDayAndTime, tidyAnswers, whenWords, type GuestAnswers } from './guestForm'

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

  it('says a number that is not one of its country is wrong, not missing', () => {
    expect(formProblems({ ...filled, phone: '' }, true)).toEqual([{ spot: 'phone', text: 'That phone number does not look right for the country chosen.' }])
  })

  // The church asked them for the days (0368): the visit takes them from the form.
  it('needs the day they arrive and the day they leave, where the church asked for the days', () => {
    const undated: GuestAnswers = { ...filled, arrival: undefined, departure: undefined }
    expect(formProblems(undated)).toEqual([])
    expect(formProblems(undated, false, true).map((p) => [p.spot, p.text])).toEqual([
      ['arrival', 'Give the day you arrive.'],
      ['departure', 'Give the day you leave.'],
    ])
    // The day alone is enough: the time can wait.
    expect(formProblems({ ...undated, arrival: '2027-06-04', departure: '2027-06-07' }, false, true)).toEqual([])
  })

  it('sets a day with no time against one with: its start for arriving, its end for leaving', () => {
    // Arriving at ten and leaving "that day" is not leaving before arriving.
    expect(formProblems({ ...filled, arrival: '2027-06-04T10:00', departure: '2027-06-04' })).toEqual([])
    expect(formProblems({ ...filled, arrival: '2027-06-04', departure: '2027-06-04T08:00' })).toEqual([])
    expect(formProblems({ ...filled, arrival: '2027-06-05', departure: '2027-06-04' }).map((p) => p.spot)).toEqual(['departure'])
    expect(formProblems({ ...filled, arrival: '2027-06-04T10:00', departure: '2027-06-04T09:00' }).map((p) => p.spot)).toEqual(['departure'])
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

  it('keeps where from, where to and a drawn signature; and what they need only with the box ticked', () => {
    const sent = tidyAnswers({ ...filled, arrival_from: ' Newtown ', departure_to: 'Leicester', accessibility_needed: true, accessibility: 'A ramp', signature: 'M1 2 L3 4' })
    expect(sent).toMatchObject({ arrival_from: 'Newtown', departure_to: 'Leicester', accessibility_needed: true, accessibility: 'A ramp', signature: 'M1 2 L3 4' })
    expect(tidyAnswers({ ...filled, accessibility_needed: false, accessibility: 'A ramp' })).not.toHaveProperty('accessibility')
  })

  it('leaves the confirmation and the signature out of a form the church fills in for them', () => {
    const entered = tidyAnswers({ ...filled, signature: 'M1 2 L3 4' }, 'church')
    for (const k of ['confirmed', 'signed_name', 'signature', 'signed_on']) expect(entered, k).not.toHaveProperty(k)
    expect(entered).toMatchObject({ full_name: 'Pastor Godlee Cherian', accommodation: 'hotel' })
  })
})

/*
 * More than one number (0369): the main one, and up to two more, each said
 * to be what it is.
 */
describe('a pastor’s other phone numbers', () => {
  it('are sent trimmed, without the rows left empty, and two at most', () => {
    expect(tidyPhones(undefined)).toEqual([])
    expect(tidyPhones([{ label: 'whatsapp', number: ' +919847012345 ' }, { label: 'home', number: '  ' }, { label: 'office', number: '+913532500000' }, { label: 'other', number: '+911111111111' }])).toEqual([
      { label: 'whatsapp', number: '+919847012345' },
      { label: 'office', number: '+913532500000' },
    ])
  })

  it('go with the form only where there is one to send', () => {
    expect(tidyAnswers({ ...filled, more_phones: [{ label: 'whatsapp', number: '+919847012345' }] }).more_phones).toEqual([{ label: 'whatsapp', number: '+919847012345' }])
    // A row added and never filled in is not sent as an empty list either: that would read as "clear them".
    expect(tidyAnswers({ ...filled, more_phones: [{ label: 'home', number: '' }] })).not.toHaveProperty('more_phones')
    expect(tidyAnswers({ ...filled, more_phones: [] })).not.toHaveProperty('more_phones')
    // The church filling the form in for them sends them too.
    expect(tidyAnswers({ ...filled, more_phones: [{ label: 'office', number: '+913532500000' }] }, 'church').more_phones).toHaveLength(1)
  })

  it('read back under what each is, straight after the main number', () => {
    const personal = answerSections({ phone: '+919074828460', more_phones: [{ label: 'whatsapp', number: '+447911123456' }, { label: 'office', number: '+913532500000' }], email: 'a@b.co' })[0]
    expect(personal.rows).toEqual([
      { label: 'Phone Number', value: '+91 90748 28460' },
      { label: 'WhatsApp number', value: '+44 7911 123456' },
      { label: 'Office number', value: '+91 353 250 0000' },
      { label: 'Email Address', value: 'a@b.co' },
    ])
  })

  it('stop the form where one of them is not a number, and say which box to look at', () => {
    expect(formProblems(filled, false, false, true)).toEqual([{ spot: 'more_phones', text: 'One of the other phone numbers does not look right for its country.' }])
    expect(entryProblems({ full_name: 'A' }, false, true).map((p) => p.spot)).toEqual(['more_phones'])
  })
})

describe('a day, and a time where it is known', () => {
  it('comes apart into the two boxes the form has, and goes back together', () => {
    expect(dayAndTime('2027-06-04T14:30')).toEqual({ day: '2027-06-04', time: '14:30' })
    expect(dayAndTime('2027-06-04')).toEqual({ day: '2027-06-04', time: '' })
    expect(dayAndTime(undefined)).toEqual({ day: '', time: '' })
    expect(joinDayAndTime('2027-06-04', '14:30')).toBe('2027-06-04T14:30')
    expect(joinDayAndTime('2027-06-04', '')).toBe('2027-06-04')
    // A time with no day says nothing.
    expect(joinDayAndTime('', '14:30')).toBe('')
  })

  it('reads back as the day alone where no time was given', () => {
    expect(whenWords('2027-06-04')).toBe('Friday 4 June 2027')
    expect(answerHeadline({ arrival: '2027-06-04' })).toBe('Arrives Friday 4 June 2027')
  })
})

describe('the confirmation', () => {
  it('is the paper’s, word for word', () => {
    expect(CONFIRMATION).toBe('I confirm that the above information is accurate and authorize the organizing team to arrange my travel and stay based on this information.')
  })
})

describe('what stops the church saving a form it fills in for a pastor', () => {
  it('is less than the pastor is held to: a paper form comes back half filled', () => {
    expect(entryProblems({ arrival_from: 'Kochi' })).toEqual([])
    expect(entryProblems({ full_name: 'Pr. John Thomas', diet: ['non_vegetarian'] })).toEqual([])
  })

  it('still needs something written, an email that is one, a number that is one and days the right way round', () => {
    expect(entryProblems({}).map((p) => p.text)).toEqual(['Nothing is filled in yet.'])
    // A tick that is the pastor's to give is not something written.
    expect(entryProblems({ confirmed: true, signed_name: 'X' }).map((p) => p.text)).toEqual(['Nothing is filled in yet.'])
    expect(entryProblems({ full_name: 'A', email: 'nope' }).map((p) => p.spot)).toEqual(['email'])
    expect(entryProblems({ full_name: 'A' }, true).map((p) => p.spot)).toEqual(['phone'])
    expect(entryProblems({ arrival: '2027-06-04T10:00', departure: '2027-06-03T10:00' }).map((p) => p.spot)).toEqual(['departure'])
  })
})

describe('a filled form, read back', () => {
  it('keeps the form’s order and leaves out what nobody answered', () => {
    const sections = answerSections({ ...filled, signed_on: '2027-05-20' })
    // The paper's own headings, in the paper's order (the Owner's picture of it, 3 December 2026).
    expect(sections.map((s) => s.title)).toEqual([
      'Personal Information',
      'Meeting Schedule',
      'Travel Details',
      'Accommodation Preferences',
      'Dietary Requirements',
      'Additional Needs or Preferences',
      'Confirmation',
    ])
    const travel = sections.find((s) => s.title === 'Travel Details')!
    expect(travel.rows).toEqual([
      { label: 'Arrival Date', value: 'Friday 4 June 2027, 14:30' },
      { label: 'Departure Date', value: 'Monday 7 June 2027, 09:00' },
      { label: 'Preferred Mode of Travel', value: 'Airplane' },
      { label: 'Flight or train number', value: 'EK 17 into Manchester' },
      { label: 'Travel Assistance Required', value: 'Local transportation' },
    ])
    // The allergy is said once, by name, not as a tick and then again.
    expect(sections.find((s) => s.title === 'Dietary Requirements')!.rows).toEqual([
      { label: 'Dietary Restrictions', value: 'Vegetarian' },
      { label: 'Allergies', value: 'Peanuts' },
    ])
    expect(sections.find((s) => s.title === 'Confirmation')!.rows).toEqual([
      { label: 'Date', value: 'Thursday 20 May 2027' },
      { label: 'Signature', value: 'Godlee Cherian' },
    ])
  })

  it('says where they arrive from and go on to, as the paper does on one line', () => {
    const travel = answerSections({ arrival: '2026-08-23T19:00', arrival_from: 'Newtown', departure: '2026-08-25T18:00', departure_to: ' Leicester ' })[0]
    expect(travel.rows).toEqual([
      { label: 'Arrival Date', value: 'Sunday 23 August 2026, 19:00, from Newtown' },
      { label: 'Departure Date', value: 'Tuesday 25 August 2026, 18:00, to Leicester' },
    ])
    // A place with no day yet is still worth knowing.
    expect(answerSections({ arrival_from: 'Kochi' })[0].rows).toEqual([{ label: 'Arrival Date', value: 'from Kochi' }])
  })

  it('writes a phone number from any country the way it is dialled from abroad', () => {
    const personal = (phone: string) => answerSections({ phone })[0].rows[0].value
    expect(personal('+919074828460')).toBe('+91 90748 28460')
    expect(personal('+2348031234567')).toBe('+234 803 123 4567')
    expect(personal('+14155552671')).toBe('+1 415 555 2671')
  })

  it('says the accessibility box was ticked, with what they need where they said', () => {
    const access = (a: GuestAnswers) => answerSections(a).flatMap((s) => s.rows).find((r) => r.label === 'Accessibility requirements')?.value
    expect(access({ accessibility_needed: true })).toBe('Yes')
    expect(access({ accessibility_needed: true, accessibility: 'A ramp' })).toBe('A ramp')
    // A form from before the box had the words alone.
    expect(access({ accessibility: 'A ramp' })).toBe('A ramp')
    expect(access({})).toBeUndefined()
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
