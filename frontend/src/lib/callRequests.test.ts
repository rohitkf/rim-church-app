import { describe, expect, it } from 'vitest'
import { REMIND_EVERY_MS, callNeedsMe, callStages, dialable, inCallOrder, isOpen, mayRemind, remindWaitMinutes, reportOf, standingWords, stepsForCall, tidyPhone, trackingOf, type CallRequest, type CallViewer } from './callRequests'

const MIA = '00000000-0000-4000-8000-0000000000c1'
const PAUL = '00000000-0000-4000-8000-0000000000a3'
const QUINN = '00000000-0000-4000-8000-0000000000a4'

const request = (over: Partial<CallRequest> = {}): CallRequest => ({
  id: 'r1', number: 4, asked_by: MIA, asked_by_name: 'Mia Member', phone: '07700 900123', about: 'My father passed away this morning',
  urgency: 'now', best_times: null, status: 'waiting', taken_by: null, taken_by_name: null, taken_at: null, called: null,
  close_reason: null, finished_at: null, created_at: '2026-12-02T09:00:00Z', events: [], ...over,
})
// A Pastor takes calls and oversees them (0383); an Admin whose "Oversee calls" is off only takes them.
const pastor: CallViewer = { me: PAUL, takes: true, isOwner: false, oversees: true, helps: true }
const taker: CallViewer = { me: QUINN, takes: true, isOwner: false }
const KOFI = '00000000-0000-4000-8000-0000000000a5'
const helper: CallViewer = { me: KOFI, takes: false, isOwner: false, helps: true }
const member: CallViewer = { me: MIA, takes: false, isOwner: false }
const steps = (r: CallRequest, v: CallViewer) => stepsForCall(r, v).map((s) => s.step)

describe('a phone number', () => {
  it('takes a number as people write one, and refuses what cannot be called', () => {
    expect(tidyPhone(' 07700  900123 ')).toBe('07700 900123')
    expect(tidyPhone('+44 (0)7700 900-123')).toBe('+44 (0)7700 900-123')
    for (const bad of ['', 'call me', '12345', '0770090012300000000', '07700 9OO123']) expect(tidyPhone(bad), bad).toBeNull()
  })

  it('dials the digits, keeping a leading plus', () => {
    expect(dialable('07700 900123')).toBe('07700900123')
    expect(dialable('+44 7700 900123')).toBe('+447700900123')
  })
})

describe('the buttons each person is given', () => {
  it('gives whoever takes calls I’ll call first on a waiting request, and one primary', () => {
    expect(steps(request(), pastor)).toEqual(['take', 'called', 'tried', 'close'])
    expect(stepsForCall(request(), pastor).filter((s) => s.tone === 'primary').map((s) => s.step)).toEqual(['take'])
  })

  it('gives Called first once somebody has said they will call', () => {
    expect(steps(request({ status: 'taken', taken_by: PAUL }), pastor)).toEqual(['called', 'tried', 'close'])
  })

  it('gives nothing to the asker, on a finished request, or on your own — bar the Owner', () => {
    expect(steps(request(), member)).toEqual([])
    for (const status of ['done', 'withdrawn'] as const) expect(steps(request({ status }), pastor)).toEqual([])
    expect(steps(request({ asked_by: PAUL }), pastor)).toEqual([])
    expect(steps(request({ asked_by: PAUL }), { ...pastor, isOwner: true })).toEqual(['take', 'called', 'tried', 'close'])
  })

  it('needs words only to close one, which the asker is told', () => {
    const byStep = Object.fromEntries(stepsForCall(request(), pastor).map((s) => [s.step, s.note]))
    expect(byStep).toEqual({ take: 'none', called: 'optional', tried: 'optional', close: 'required' })
  })

  it('is yours to deal with while it waits, or once you said you would call', () => {
    expect(callNeedsMe(request(), pastor)).toBe(true)
    expect(callNeedsMe(request({ status: 'taken', taken_by: PAUL }), pastor)).toBe(true)
    expect(callNeedsMe(request({ status: 'taken', taken_by: QUINN }), pastor)).toBe(false)
    expect(callNeedsMe(request(), member)).toBe(false)
  })
})

describe('the order to deal with them', () => {
  it('puts the most urgent first, then the longest waiting', () => {
    const list = inCallOrder([
      request({ id: 'week', urgency: 'week', created_at: '2026-12-01T08:00:00Z' }),
      request({ id: 'now-late', urgency: 'now', created_at: '2026-12-02T10:00:00Z' }),
      request({ id: 'today', urgency: 'today', created_at: '2026-12-02T07:00:00Z' }),
      request({ id: 'now-early', urgency: 'now', created_at: '2026-12-02T08:00:00Z' }),
    ])
    expect(list.map((r) => r.id)).toEqual(['now-early', 'now-late', 'today', 'week'])
  })
})

describe('what the asker is told', () => {
  it('says where it stands in plain words', () => {
    expect(standingWords(request())).toBe('Waiting. The Pastor has been told.')
    expect(standingWords(request({ status: 'taken', taken_by_name: 'Paul Pastor' }))).toBe('Paul Pastor will call you.')
    expect(standingWords(request({ status: 'done', called: true, taken_by_name: 'Paul Pastor' }))).toBe('Called by Paul Pastor.')
    expect(standingWords(request({ status: 'done', called: false, close_reason: 'Spoke after the service' }))).toBe('Closed without a call: Spoke after the service')
    expect(standingWords(request({ status: 'withdrawn' }))).toBe('You withdrew it.')
  })
})

describe('a request handed to somebody, and its report (0383)', () => {
  const handed = request({ status: 'taken', taken_by: KOFI, taken_by_name: 'Kofi Helper', assigned_by_name: 'Paul Pastor' })
  const reported = request({ status: 'reported', taken_by: KOFI, taken_by_name: 'Kofi Helper', called: true, events: [
    { id: 'e1', kind: 'tried', by_name: 'Kofi Helper', note: 'Left a voicemail', at: '2026-12-02T10:00:00Z' },
    { id: 'e2', kind: 'called', by_name: 'Kofi Helper', note: 'We prayed together.', at: '2026-12-02T11:00:00Z' },
  ] })

  it('gives somebody handed a request the ring and the report, and nothing on any other', () => {
    expect(steps(handed, helper)).toEqual(['called', 'tried'])
    expect(steps(request(), helper)).toEqual([])
    expect(steps(request({ status: 'taken', taken_by: PAUL }), helper)).toEqual([])
    // Handed, but no longer somebody who may be: nothing.
    expect(steps(handed, { ...helper, helps: false })).toEqual([])
    expect(callNeedsMe(handed, helper)).toBe(true)
  })

  it('asks anybody who does not oversee calls for a report with Called', () => {
    expect(stepsForCall(handed, helper).find((b) => b.step === 'called')?.note).toBe('required')
    expect(stepsForCall(request(), taker).find((b) => b.step === 'called')?.note).toBe('required')
    expect(stepsForCall(request(), pastor).find((b) => b.step === 'called')?.note).toBe('optional')
  })

  it('once the report is in, gives whoever oversees calls Close and a follow-up, and nobody else anything', () => {
    expect(stepsForCall(reported, pastor).map((b) => [b.step, b.note, b.tone])).toEqual([
      ['finish', 'optional', 'primary'],
      ['follow_up', 'required', 'quiet'],
    ])
    expect(steps(reported, helper)).toEqual([])
    expect(steps(reported, taker)).toEqual([])
    expect(callNeedsMe(reported, pastor)).toBe(true)
    expect(callNeedsMe(reported, helper)).toBe(false)
  })

  it('a reported request is no longer waiting on a call, and the asker is told only that they were called', () => {
    expect(isOpen(reported)).toBe(false)
    expect(standingWords(reported)).toBe('Called by Kofi Helper.')
  })

  it('reads the report as the last thing whoever called wrote', () => {
    expect(reportOf(reported)?.note).toBe('We prayed together.')
    expect(reportOf(handed)).toBeNull()
  })
})

/*
 * The Owner, 10 December 2026: "For requests assigned to someone else, can
 * we keep tract of the status until they send back the report ? Can we
 * click a button to remind them to complete it ?"
 */
describe('where a request with somebody stands', () => {
  const ev = (kind: string, at: string, note: string | null = null) => ({ id: `${kind}-${at}`, kind, by_name: 'Paul Pastor', note, at })
  const states = (r: CallRequest) => callStages(r)?.map((s) => `${s.label}:${s.state}`)

  it('walks from asked to closed, one place at a time', () => {
    expect(states(request())).toEqual(['Asked:current', 'Calling:todo', 'Report:todo', 'Closed:todo'])
    expect(states(request({ status: 'taken', taken_by: KOFI }))).toEqual(['Asked:done', 'Calling:current', 'Report:todo', 'Closed:todo'])
    expect(states(request({ status: 'reported', taken_by: KOFI }))).toEqual(['Asked:done', 'Calling:done', 'Report:current', 'Closed:todo'])
    expect(states(request({ status: 'done', called: true }))).toEqual(['Asked:done', 'Calling:done', 'Report:done', 'Closed:done'])
  })

  it('has no steps for one that never got that far', () => {
    expect(callStages(request({ status: 'withdrawn' }))).toBeNull()
    expect(callStages(request({ status: 'done', called: false, close_reason: 'Wrong number' }))).toBeNull()
  })

  it('is nothing to track until somebody has it, or once the report is in', () => {
    expect(trackingOf(request())).toBeNull()
    expect(trackingOf(request({ status: 'reported', taken_by: KOFI }))).toBeNull()
  })

  it('counts the tries and the reminders since it came to them', () => {
    const r = request({
      status: 'taken', taken_by: KOFI, taken_at: '2026-12-02T10:00:00Z',
      events: [ev('asked', '2026-12-02T09:00:00Z'), ev('assigned', '2026-12-02T10:00:00Z', 'Kofi Helper'), ev('tried', '2026-12-02T11:00:00Z'), ev('reminded', '2026-12-02T12:00:00Z', 'Kofi Helper'), ev('tried', '2026-12-02T13:00:00Z', 'Voicemail')],
    })
    expect(trackingOf(r)).toEqual({ since: '2026-12-02T10:00:00Z', followUp: null, tries: 2, lastTried: '2026-12-02T13:00:00Z', reminders: 1, lastReminded: '2026-12-02T12:00:00Z' })
  })

  it('does not count an earlier caller’s tries, or a reminder to them, against whoever has it now', () => {
    const r = request({
      status: 'taken', taken_by: KOFI, taken_at: '2026-12-03T10:00:00Z',
      events: [ev('assigned', '2026-12-02T10:00:00Z', 'Quinn'), ev('tried', '2026-12-02T11:00:00Z'), ev('reminded', '2026-12-02T12:00:00Z', 'Quinn'), ev('assigned', '2026-12-03T10:00:00Z', 'Kofi Helper')],
    })
    expect(trackingOf(r)).toMatchObject({ since: '2026-12-03T10:00:00Z', tries: 0, lastTried: null, reminders: 0, lastReminded: null })
  })

  it('starts again when a report is sent back for a follow-up, and says what was asked', () => {
    const r = request({
      status: 'taken', taken_by: KOFI, taken_at: '2026-12-02T10:00:00Z',
      events: [ev('assigned', '2026-12-02T10:00:00Z', 'Kofi Helper'), ev('tried', '2026-12-02T11:00:00Z'), ev('called', '2026-12-02T12:00:00Z', 'We spoke'), ev('follow_up', '2026-12-03T09:00:00Z', 'Ring her again on Friday')],
    })
    expect(trackingOf(r)).toMatchObject({ since: '2026-12-03T09:00:00Z', followUp: 'Ring her again on Friday', tries: 0 })
  })

  it('falls back to when it was taken where the history is not this reader’s', () => {
    expect(trackingOf(request({ status: 'taken', taken_by: KOFI, taken_at: '2026-12-02T10:00:00Z' }))).toMatchObject({ since: '2026-12-02T10:00:00Z', tries: 0, reminders: 0 })
  })
})

describe('reminding whoever is to call', () => {
  const with_ = (who: string) => request({ status: 'taken', taken_by: who })

  it('is for whoever oversees calls, while it is with somebody else', () => {
    expect(mayRemind(with_(KOFI), pastor)).toBe(true)
    // Their own call: there is nobody to remind.
    expect(mayRemind(with_(PAUL), pastor)).toBe(false)
    // Takes calls, does not oversee them; is handed calls; asked for one.
    for (const v of [taker, helper, member]) expect(mayRemind(with_(KOFI), v)).toBe(false)
  })

  it('is not offered before somebody has it, or after the report is in', () => {
    expect(mayRemind(request(), pastor)).toBe(false)
    for (const status of ['reported', 'done', 'withdrawn'] as const) expect(mayRemind(request({ status, taken_by: KOFI }), pastor)).toBe(false)
  })

  it('waits an hour between reminders, and says how long is left', () => {
    const at = new Date('2026-12-02T12:00:00Z').getTime()
    const t = { since: null, followUp: null, tries: 0, lastTried: null, reminders: 1, lastReminded: '2026-12-02T12:00:00Z' }
    expect(REMIND_EVERY_MS).toBe(3_600_000)
    expect(remindWaitMinutes(t, at + 60_000)).toBe(59)
    expect(remindWaitMinutes(t, at + 59 * 60_000 + 1)).toBe(1)
    expect(remindWaitMinutes(t, at + 60 * 60_000)).toBe(0)
    expect(remindWaitMinutes({ ...t, reminders: 0, lastReminded: null }, at)).toBe(0)
    expect(remindWaitMinutes(null, at)).toBe(0)
  })
})
