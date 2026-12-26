import { act, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { Named, OnlineSign } from './Named'
import { reportOnline, reportPeople } from '../lib/online'

const person = (id: string, first_name: string, last_name = '') => ({ id, first_name, last_name })
const PEOPLE = [
  person('grace', 'Grace', 'Mathew'),
  person('annie', 'Annie', 'Grace Mathew'),
  person('joel', 'Joel', 'Mathew'),
  person('t1', 'Rose', 'Kurian'),
  person('t2', 'Rose', 'Kurian'),
  person('one', 'Shiny'),
  person('dot', 'J. (Jo)', 'Peter'),
]
/** The words, with each sign as it is read out. */
function drawn(text: string, id?: string) {
  const { container, unmount } = render(<Named text={text} id={id} />)
  const words = [...container.querySelectorAll('[role=img]')].reduce((all, sign) => {
    sign.replaceWith(`[${sign.getAttribute('aria-label')}]`)
    return all
  }, container).textContent
  unmount()
  return words?.replaceAll('\u00A0', ' ')
}

afterEach(() => {
  act(() => {
    reportOnline(null)
    reportPeople([])
  })
})

describe('a name, and whether they are online', () => {
  const ready = () => {
    reportPeople(PEOPLE)
    reportOnline(['grace', 'one'])
  }

  it('signs a name, a list of names, and a name in a sentence', () => {
    ready()
    expect(drawn('Grace Mathew')).toBe('Grace Mathew [Online]')
    expect(drawn('Joel Mathew')).toBe('Joel Mathew [Offline]')
    expect(drawn('Joel Mathew, Grace Mathew')).toBe('Joel Mathew [Offline], Grace Mathew [Online]')
    expect(drawn(' · Approved by Grace Mathew, 3 Jan')).toBe(' · Approved by Grace Mathew [Online], 3 Jan')
    expect(drawn('J. (Jo) Peter asks')).toBe('J. (Jo) Peter [Offline] asks')
  })

  it('takes the longest name, and never part of one', () => {
    ready()
    expect(drawn('With Annie Grace Mathew')).toBe('With Annie Grace Mathew [Offline]')
    expect(drawn('Grace Mathews')).toBe('Grace Mathews')
    expect(drawn('Grace Mathew-Jones')).toBe('Grace Mathew-Jones')
    expect(drawn('Grace Mathew’s family')).toBe('Grace Mathew’s family')
  })

  it('takes a one-word name only when it is all there is', () => {
    ready()
    expect(drawn('Shiny')).toBe('Shiny [Online]')
    expect(drawn('Shiny new microphone')).toBe('Shiny new microphone')
  })

  it('does not guess between two people of one name, unless told which', () => {
    ready()
    expect(drawn('Rose Kurian')).toBe('Rose Kurian')
    expect(drawn('Rose Kurian', 't2')).toBe('Rose Kurian [Offline]')
  })

  it('says nothing about somebody with no account, or while it cannot know', () => {
    reportPeople(PEOPLE)
    expect(drawn('Grace Mathew')).toBe('Grace Mathew')
    expect(drawn('Grace Mathew', 'grace')).toBe('Grace Mathew')
    reportOnline(['grace'])
    expect(drawn('A Guest')).toBe('A Guest')
    expect(drawn('')).toBe('')
  })

  it('changes as they come and go, and can say it in a word', () => {
    ready()
    render(<OnlineSign id="joel" word />)
    expect(screen.getByText('Offline')).toBeInTheDocument()
    act(() => reportOnline(['joel']))
    expect(screen.getByText('Online')).toBeInTheDocument()
  })
})
