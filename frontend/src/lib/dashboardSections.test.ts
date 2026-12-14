import { describe, expect, it } from 'vitest'
import { dashboardSections } from './dashboardSections'

const TODAY = '2026-11-15'
const svc = (id: string, date: string) => ({ id, date })
const labels = (live: { id: string; date: string }[], running: string[] = []) =>
  dashboardSections(live, (s) => running.includes(s.id), TODAY).map((section) => [section.label, section.services.map((s) => s.id)])

describe('the headings over the Dashboard’s services', () => {
  it('does not call a service that is on now upcoming', () => {
    expect(labels([svc('mal', TODAY)], ['mal'])).toEqual([['On now', ['mal']]])
  })

  it('says what is still to come today under what is on, and later days after that', () => {
    expect(labels([svc('eng', TODAY), svc('mal', TODAY), svc('next', '2026-11-22')], ['eng'])).toEqual([
      ['On now', ['eng']],
      ['Later today', ['mal']],
      ['Next service', ['next']],
    ])
  })

  it('calls the day’s services today’s before any has started', () => {
    expect(labels([svc('eng', TODAY), svc('mal', TODAY)])).toEqual([['Today’s services', ['eng', 'mal']]])
  })

  it('puts the nearest service day under Next services, and only the days after it under Upcoming', () => {
    expect(
      labels([svc('xmas', '2026-11-22'), svc('eng', '2026-11-29'), svc('mal', '2026-11-29'), svc('new', '2026-12-06')]),
    ).toEqual([
      ['Next service', ['xmas']],
      ['Upcoming services', ['eng', 'mal', 'new']],
    ])
  })

  it('says Next services when the nearest day has more than one', () => {
    expect(labels([svc('a', '2026-11-22'), svc('b', '2026-11-22')])).toEqual([['Next services', ['a', 'b']]])
  })

  it('keeps today’s services first, then the next day, then the rest', () => {
    expect(labels([svc('eng', TODAY), svc('a', '2026-11-22'), svc('b', '2026-11-29')])).toEqual([
      ['Today’s services', ['eng']],
      ['Next service', ['a']],
      ['Upcoming services', ['b']],
    ])
  })

  it('still calls a service on now when it is marked not ended past midnight’s date, or dated another day', () => {
    // Whatever its date, a service that is running is on now.
    expect(labels([svc('late', '2026-11-14')], ['late'])).toEqual([['On now', ['late']]])
  })

  it('draws nothing for nothing', () => {
    expect(labels([])).toEqual([])
  })
})
