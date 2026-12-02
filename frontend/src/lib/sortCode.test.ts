import { describe, expect, it } from 'vitest'
import { nextSortCode, typingSortCode } from './sortCode'

/*
 * A sort code as it is typed or pasted: the dashes go in by themselves,
 * whatever was pasted around the digits, and a backspace over a dash takes
 * the digit before it rather than being put straight back.
 */
describe('a sort code being typed', () => {
  it('puts the dashes in as the digits arrive', () => {
    expect(['1', '12', '123', '1234', '12345', '123456'].map(typingSortCode)).toEqual(['1', '12', '12-3', '12-34', '12-34-5', '12-34-56'])
  })

  it('tidies whatever was pasted into six digits with dashes', () => {
    expect(typingSortCode('123456')).toBe('12-34-56')
    expect(typingSortCode('12 34 56')).toBe('12-34-56')
    expect(typingSortCode(' 12–34–56 ')).toBe('12-34-56')
    expect(typingSortCode('Sort code: 12.34.56')).toBe('12-34-56')
    expect(typingSortCode('1234567')).toBe('12-34-56')
    expect(typingSortCode('')).toBe('')
  })

  it('types on from what was there', () => {
    expect(nextSortCode('12-3', '12-34')).toBe('12-34')
    expect(nextSortCode('12-34', '12-345')).toBe('12-34-5')
    expect(nextSortCode('', '401162')).toBe('40-11-62')
  })

  it('takes the digit before a dash that is backspaced over', () => {
    expect(nextSortCode('12-34', '1234')).toBe('13-4')
    expect(nextSortCode('12-34-56', '12-3456')).toBe('12-35-6')
    expect(nextSortCode('12-34-56', '12-34-5')).toBe('12-34-5')
    expect(nextSortCode('12', '1')).toBe('1')
  })
})
