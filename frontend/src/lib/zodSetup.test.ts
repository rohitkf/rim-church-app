import './zodSetup'
import { describe, expect, it } from 'vitest'
import { z } from 'zod'
import { util } from 'zod/v4/core'

/*
 * Zod never asks whether it may make a function (lib/zodSetup): the page's
 * content policy refuses that, and some browsers report the refusal to App
 * Health even though Zod carries on without it.
 */
describe('reading answers without making a function', () => {
  it('reads an object the plain way, having never asked', () => {
    const schema = z.object({ id: z.string(), n: z.number() })
    expect(schema.parse({ id: 'a', n: 1 })).toEqual({ id: 'a', n: 1 })
    expect(z.config().jitless).toBe(true)
    // Asked here, where eval is allowed, it would answer true: false means it was never asked.
    expect(util.allowsEval.value).toBe(false)
  })
})
