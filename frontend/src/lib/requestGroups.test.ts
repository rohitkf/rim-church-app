import { beforeEach, describe, expect, it } from 'vitest'
import { MIXED, groupRequests, readGroupBy, writeGroupBy } from './requestGroups'

const one = (id: string, team: string | null, category: string | null, worth = 10) => ({ id, team, category, worth })
const names = { team: (o: ReturnType<typeof one>) => o.team, category: (o: ReturnType<typeof one>) => o.category }
const list = [one('a', 'Worship', 'Food'), one('b', 'Media', MIXED, 5), one('c', null, null), one('d', 'Media', 'Travel', 7), one('e', 'Media', 'food ')]
const shape = (by: 'team' | 'category' | 'none') => groupRequests(list, by, names, (o) => o.worth).map((g) => [g.name, g.items.map((i) => i.id).join(''), g.total])

describe('claims and requests under headings', () => {
  it('goes by team, in name order, with those on no team last', () => {
    expect(shape('team')).toEqual([
      ['Media', 'bde', 22],
      ['Worship', 'a', 10],
      ['No team', 'c', 10],
    ])
  })

  it('goes by category, however it was typed, one of several sorts once and after the rest', () => {
    expect(shape('category').map(([n]) => n)).toEqual(['Food', 'Travel', MIXED, 'No category'])
    expect(shape('category').reduce((n, [, ids]) => n + String(ids).length, 0)).toBe(list.length)
  })

  it('is one list with no heading when that is wanted, and nothing when there is nothing', () => {
    expect(shape('none')).toEqual([['', 'abcde', 42]])
    expect(groupRequests([], 'none', names, () => 0)).toEqual([])
  })
})

describe('kept on the device', () => {
  beforeEach(() => window.localStorage.clear())
  it('is each page’s own, and its first setting when never chosen or not one there is', () => {
    expect(readGroupBy('claims', 'category')).toBe('category')
    writeGroupBy('claims', 'none')
    expect(readGroupBy('claims', 'category')).toBe('none')
    expect(readGroupBy('purchases', 'team')).toBe('team')
    window.localStorage.setItem('rim.groupRequests.purchases', 'colour')
    expect(readGroupBy('purchases', 'team')).toBe('team')
  })
})
