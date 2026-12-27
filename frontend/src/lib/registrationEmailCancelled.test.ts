import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'

/*
 * "Email everybody that the event is cancelled", asked twice at once: two
 * people press it, or the first answer is slow and it is pressed again
 * (supabase/functions/registration-email). Each address hears once.
 */

type Row = { id: string; email: string; email_sent_at: string | null }
const world = vi.hoisted(() => ({ rows: [] as Row[], mailed: [] as string[], refuse: [] as string[] }))
const CANCELLED = '2026-11-17T10:00:00.123456+00:00'

vi.mock('@supabase/supabase-js', () => {
  const event = { id: 'e', slug: 'e', title: 'Event', cancelled_at: CANCELLED, cancel_note: null, attendance: 'in_person', dates: [{ starts_at: '2027-01-01T10:00:00Z', ends_at: null, label: null, sort_order: 0 }] }
  const full = (r: Row) => ({ code: 'ABCDEFGHJKLM', name: 'N', quantity: 1, total_pence: 0, payment_status: 'not_needed', status: 'confirmed', refund_status: null, anonymised_at: null, date: null, tickets: [], ...r, event })
  const orders = () => {
    let ids: string[] | null = null
    let before: number | null = null
    let set: Partial<Row> | null = null
    const run = () => {
      const hit = world.rows.filter((r) => (!ids || ids.includes(r.id)) && (before === null || !r.email_sent_at || Date.parse(r.email_sent_at) < before))
      if (set) for (const r of hit) Object.assign(r, set)
      return { data: hit.map(full), error: null }
    }
    const chain: Record<string, unknown> = { then: (ok: (v: unknown) => unknown) => Promise.resolve(run()).then(ok) }
    for (const step of ['select', 'not', 'is', 'order', 'range']) chain[step] = () => chain
    chain.eq = (column: string, id: string) => ((ids = column === 'id' ? [id] : ids), chain)
    chain.in = (_: string, v: string[]) => ((ids = v), chain)
    chain.or = (v: string) => ((before = Date.parse(v.split('.lt.')[1])), chain)
    chain.update = (v: Partial<Row>) => ((set = v), chain)
    return chain
  }
  return {
    createClient: () => ({
      auth: { getUser: () => Promise.resolve({ data: { user: { id: 'office' } } }) },
      rpc: (fn: string, args: { p_orders?: string[]; p_ref?: string }) => Promise.resolve({ data: fn === 'registration_can', error: args.p_ref && fn === 'registration_email_end' ? { message: 'not kept' } : null }),
      from: (table: string) => (table === 'app_settings' ? { select: () => ({ limit: () => ({ maybeSingle: () => Promise.resolve({ data: { timezone: 'Europe/London' } }) }) }) } : orders()),
    }),
  }
})

let handle: (req: Request) => Promise<Response>
beforeAll(async () => {
  vi.spyOn(console, 'error').mockImplementation(() => undefined)
  vi.stubGlobal('Deno', { env: { get: () => 'https://church.test' }, serve: (h: typeof handle) => { handle = h } })
  vi.stubGlobal('fetch', async (_: string, init: { body: string }) => {
    const [to] = (JSON.parse(init.body) as { to: string[] }).to
    await new Promise((done) => setTimeout(done, 5))
    if (world.refuse.includes(to)) return new Response('{"message":"no"}', { status: 429 })
    world.mailed.push(to)
    return new Response('{}')
  })
  const [load] = Object.values(import.meta.glob('../../../supabase/functions/registration-email/index.ts'))
  await load()
})

const tell = async () => (await (await handle(new Request('https://x.test', { method: 'POST', headers: { Authorization: 'Bearer t' }, body: JSON.stringify({ kind: 'event_cancelled', event_id: 'e' }) }))).json()) as { count: number; failed: number }

beforeEach(() => {
  world.mailed = []
  world.refuse = []
  world.rows = [
    { id: '1', email: 'a@x.test', email_sent_at: null },
    { id: '2', email: 'b@x.test', email_sent_at: '2026-11-01T10:00:00Z' },
    { id: '3', email: 'B@x.test', email_sent_at: null },
    { id: '4', email: 'c@x.test', email_sent_at: null },
  ]
})

describe('telling everybody an event is cancelled', () => {
  it('writes to each address once when it is asked twice at the same time', async () => {
    const [one, two] = await Promise.all([tell(), tell()])
    expect(world.mailed.map((m) => m.toLowerCase()).sort()).toEqual(['a@x.test', 'b@x.test', 'c@x.test'])
    expect(one.count + two.count).toBe(3)
  })

  it('writes again only to the one that could not be sent', async () => {
    world.refuse = ['b@x.test']
    expect(await tell()).toMatchObject({ count: 2, failed: 1 })
    expect(world.rows.find((r) => r.id === '2')?.email_sent_at).toBe('2026-11-01T10:00:00Z')
    world.refuse = []
    world.mailed = []
    expect(await tell()).toMatchObject({ count: 1, failed: 0 })
    expect(world.mailed).toEqual(['b@x.test'])
  })
})
