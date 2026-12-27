import { describe, expect, it } from 'vitest'
import { PERMISSIONS } from './permissionMatrix'
import { ruleFor } from './permissions'

/* A note says who has a right out of the box; nothing drew it from the cells, so it went on saying "the Owner alone" after 0361. */
describe('a right’s note and its cells', () => {
  it('never says a right is not an Admin’s when an Admin starts with it', () => {
    const wrong = PERMISSIONS.flatMap((area) => area.capabilities)
      .filter((c) => c.key && ruleFor(c.key, 'admin').byDefault === 'all')
      .filter((c) => /alone,? out of the box|not Admins|an Admin only (?:once|if|when)|nobody else’?s? out of the box|by default nobody/i.test(c.note ?? ''))
      .map((c) => `${c.key}: ${c.note}`)
    expect(wrong).toEqual([])
  })
})
