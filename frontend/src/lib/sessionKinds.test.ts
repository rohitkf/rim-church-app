import { describe, expect, it } from 'vitest'
import { insertAt, kindOf, numberedNames, renames, tidyKindName } from './sessionKinds'

const KINDS = [{ name: 'Worship' }, { name: 'Intercessory' }, { name: 'Offering | Gospel Sharing' }]

describe('which session on the list a name is', () => {
  it('is the list’s, however it was typed, with or without a number after it', () => {
    expect(kindOf('Worship', KINDS)).toBe('Worship')
    expect(kindOf('  worship  ', KINDS)).toBe('Worship')
    expect(kindOf('Worship 3', KINDS)).toBe('Worship')
    expect(kindOf('WORSHIP   12', KINDS)).toBe('Worship')
    expect(kindOf('offering |  gospel sharing 2', KINDS)).toBe('Offering | Gospel Sharing')
  })

  it('is nobody’s when it only starts the same way', () => {
    expect(kindOf('Worship Night', KINDS)).toBeNull()
    expect(kindOf('Guest Worship', KINDS)).toBeNull()
    expect(kindOf('Worship2', KINDS)).toBeNull()
    expect(kindOf('New Session', KINDS)).toBeNull()
    expect(kindOf('', KINDS)).toBeNull()
  })
})

describe('numbering a running order', () => {
  it('numbers a session that comes more than once, in the order it comes', () => {
    expect(numberedNames(['Worship', 'Intercessory', 'Worship', 'Message', 'Worship'], KINDS)).toEqual([
      'Worship 1',
      'Intercessory',
      'Worship 2',
      'Message',
      'Worship 3',
    ])
  })

  it('takes the number off one that is left on its own', () => {
    expect(numberedNames(['Worship 2', 'Intercessory'], KINDS)).toEqual(['Worship', 'Intercessory'])
  })

  it('numbers again after a move, so the numbers always read top to bottom', () => {
    expect(numberedNames(['Worship 2', 'Message', 'Worship 1'], KINDS)).toEqual(['Worship 1', 'Message', 'Worship 2'])
  })

  it('writes the list’s spelling over the way it was typed', () => {
    expect(numberedNames(['worship', 'intercessory'], KINDS)).toEqual(['Worship', 'Intercessory'])
  })

  it('leaves every name not on the list exactly as it was typed', () => {
    const typed = ['Worship Night', 'Baby dedication ', 'Message 2', 'New Session', 'New Session']
    expect(numberedNames(typed, KINDS)).toEqual(typed)
  })

  it('does nothing at all with no list', () => {
    expect(numberedNames(['Worship', 'Worship'], [])).toEqual(['Worship', 'Worship'])
  })
})

describe('what has to be saved', () => {
  it('is only the sessions whose names change', () => {
    const sessions = [
      { id: 'a', session_name: 'Worship 1' },
      { id: 'b', session_name: 'Message' },
      { id: 'c', session_name: 'Worship' },
    ]
    expect(renames(sessions, KINDS)).toEqual([{ id: 'c', name: 'Worship 2' }])
  })

  it('is nothing when the running order already reads right', () => {
    expect(renames([{ id: 'a', session_name: 'Worship' }, { id: 'b', session_name: 'Message' }], KINDS)).toEqual([])
  })
})

describe('putting one in a list', () => {
  it('goes where it was dropped: the top, between two, or the foot', () => {
    expect(insertAt(['a', 'b'], 'x', 0)).toEqual(['x', 'a', 'b'])
    expect(insertAt(['a', 'b'], 'x', 1)).toEqual(['a', 'x', 'b'])
    expect(insertAt(['a', 'b'], 'x', 2)).toEqual(['a', 'b', 'x'])
    expect(insertAt(['a', 'b'], 'x', 99)).toEqual(['a', 'b', 'x'])
    expect(insertAt(['a', 'b'], 'x', -1)).toEqual(['a', 'b', 'x'])
  })
})

describe('a name for the list', () => {
  it('is tidied, and cannot end in a number, which is the numbering’s', () => {
    expect(tidyKindName('  Gospel   Sharing ')).toEqual({ name: 'Gospel Sharing' })
    expect(tidyKindName('Worship 2')).toEqual({ error: 'Leave the number off: the running order numbers it.' })
    expect(tidyKindName('   ')).toEqual({ error: 'Give it a name.' })
    expect(tidyKindName('x'.repeat(61))).toEqual({ error: 'Keep it to 60 letters.' })
  })
})
