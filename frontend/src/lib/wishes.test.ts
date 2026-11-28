import { describe, expect, it } from 'vitest'
import { mayWish, peopleOf, wishCountWords, wishesFor } from './wishes'
import type { Occasion } from './celebrations'
import migration from '../../../supabase/migrations/0342_a_wish_on_the_day.sql?raw'

const birthday = (over: Partial<Occasion> = {}): Occasion => ({
  id: 'g:birthday', personId: 'g', name: 'Grace Mathew', kind: 'birthday', since: '1991-10-25', nextIso: '2026-10-25', daysAway: 0, years: 35, ...over,
})
const couple: Occasion = {
  ...birthday(), id: 'couple:a:b:anniversary', personId: 'b', kind: 'anniversary', name: 'Asha & Joel',
  couple: { ids: ['a', 'b'], names: ['Asha', 'Joel'] },
}

describe('a wish on the day', () => {
  it('may be sent on the day only, and never to yourself or your own couple', () => {
    expect(mayWish(birthday(), 'me')).toBe(true)
    expect(mayWish(birthday({ daysAway: 1 }), 'me')).toBe(false)
    expect(mayWish(birthday(), 'g')).toBe(false)
    expect(mayWish(couple, 'a')).toBe(false)
    expect(mayWish(couple, 'me')).toBe(true)
    expect(mayWish(birthday(), null)).toBe(false)
  })

  it('finds a couple’s wishes whichever of the two the database keeps them under', () => {
    expect(peopleOf(couple)).toEqual(['a', 'b'])
    const rows = [{ kind: 'anniversary' as const, people: ['a', 'b'], count: 4, mine: true }]
    expect(wishesFor(couple, rows)).toEqual({ count: 4, mine: true })
    // A birthday and an anniversary of the same person are two things.
    expect(wishesFor(birthday({ personId: 'a' }), rows)).toEqual({ count: 0, mine: false })
  })

  it('says how many, and never who', () => {
    expect(wishCountWords(0, false)).toBeNull()
    expect(wishCountWords(1, false)).toBe('1 wished')
    expect(wishCountWords(1, true)).toBe('1 person wished you')
    expect(wishCountWords(5, true)).toBe('5 people wished you')
    const today = migration.slice(migration.indexOf('function public.celebration_wishes_today'), migration.indexOf('$function$;', migration.indexOf('function public.celebration_wishes_today')))
    expect(today).not.toMatch(/'wisher'|first_name|last_name/)
  })

  it('is kept by the database as the Owner asked: once, on the day, told only to them, gone overnight', () => {
    expect(migration).toContain('primary key (kind, person_id, on_date, wisher)')
    expect(migration).toContain("raise exception 'It is not their day today.'")
    expect(migration).toContain("raise exception 'Nobody wishes themselves.'")
    expect(migration).toContain('revoke all on public.celebration_wishes from anon, authenticated;')
    expect(migration).toContain("'celebration_wish'")
    expect(migration).toContain('delete from public.celebration_wishes where on_date < public.church_today();')
  })
})
