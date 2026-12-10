import { describe, expect, it } from 'vitest'
import { callNeedsMe, dialable, inCallOrder, isOpen, reportOf, standingWords, stepsForCall, tidyPhone, type CallRequest, type CallViewer } from './callRequests'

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
