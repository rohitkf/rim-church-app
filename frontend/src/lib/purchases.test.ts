import { describe, expect, it, vi } from 'vitest'
import type { CapabilityKey } from './permissions'
import { hasPurchaseFile, mayReadPurchase, purchaseButtons, purchaseFilesOf, purchaseNeedsMe, purchaseProgress, purchasesSheet, putInInventory, type Purchase, type PurchaseStage, type PurchaseViewer } from './purchases'

const db = vi.hoisted(() => ({ insert: null as null | { code: string; message: string }, link: null as null | { code: string; message: string }, inserted: [] as Record<string, unknown>[], linked: [] as unknown[] }))
vi.mock('./supabaseClient', () => ({
  supabase: {
    rpc: async () => ({ data: 'MED-MIC-0001', error: null }),
    from: () => ({
      insert: async (row: Record<string, unknown>) => {
        db.inserted.push(row)
        return { error: db.insert }
      },
      update: (row: unknown) => {
        db.linked.push(row)
        return { eq: () => ({ select: () => ({ single: async () => ({ data: {}, error: db.link }) }) }) }
      },
    }),
  },
}))

const ASHA = 'asha'
const BEN = 'ben'
const stage = (over: Partial<PurchaseStage> = {}): PurchaseStage => ({ request_id: 'p1', head_people: ['Asha', 'Ben'], second_people: ['Paul'], buy_people: ['Mary'], mine: false, ...over })
const request = (over: Partial<Purchase> = {}): Purchase => ({
  id: 'p1', department_id: 'media', requested_by: ASHA, item_name: 'Radio mic', kind: 'asset', quantity: 2, estimated_cost: '120.50', product_url: 'https://shop.example/mic',
  reason: 'The old one drops out', decision_note: null, decided_at: null, created_at: '2026-12-01T09:00:00Z', inventory_item_id: null, status: 'requested', step: 'head', number: 7,
  specs: 'Handheld', supplier: null, insurance: 'None', responsible_id: BEN, responsible_name: 'Ben', location: 'Cupboard', requester: null, decider: null, department: { name: 'Media', color: null },
  submitted_by: ASHA, submitted_at: '2026-12-02T09:00:00Z', updated_at: '2026-12-02T09:00:00.123456+00:00', question_at: null, head_at: null, head_total: null, head_url: null, head_note: null, second_at: null, second_note: null,
  bought_at: null, paid_total: null, bought_note: null, files: [], events: [], stage: stage(), ...over,
})
const viewer = (me: string, caps: CapabilityKey[] = [], over: Partial<PurchaseViewer> = {}): PurchaseViewer => ({ me, isOwner: false, can: (c) => caps.includes(c), leads: [], headOf: [], previewing: false, ...over })

describe('where a purchase request is', () => {
  it('says who it goes to at each step', () => {
    expect(purchaseProgress(request(), stage()).caption).toBe('This request goes to Asha or Ben to check the price.')
    expect(purchaseProgress(request({ step: 'second' }), stage()).caption).toBe('This request goes to Paul to be approved.')
    expect(purchaseProgress(request({ step: 'second' }), stage({ second_people: [] })).caption).toBe('This request goes to the Owner to be approved.')
    // Whoever is ruled out is said, with why (0432).
    expect(purchaseProgress(request({ step: 'second' }), stage({ second_people: ['the Pastors'], left_out: [{ list: 'Church Office', name: 'Mary', why: 'checked' }] })).caption).toBe(
      'This request goes to the Pastors to be approved. Not Church Office this time: Mary checked the price, so somebody else approves it.',
    )
    expect(purchaseProgress(request(), stage({ head_people: ['the Pastors'], left_out: [{ list: 'Mary', name: 'Mary', why: 'asked' }] })).caption).toBe(
      'This request goes to the Pastors to check the price. Not Mary this time: they asked for it, so somebody else checks it.',
    )
    expect(purchaseProgress(request({ step: 'buying' }), stage()).caption).toBe('This request goes to Mary to be bought.')
    expect(purchaseProgress(request({ step: 'buying' }), undefined).caption).toBe('This request waits to be bought.')
    expect((['head', 'second', 'buying', 'bought', 'declined'] as const).map((step) => purchaseProgress(request({ step }), stage()).status)).toEqual([
      'Waiting for the team’s price check',
      'Waiting for secondary approval',
      'Approved, waiting to be bought',
      'Bought',
      'Sent back',
    ])
  })

  it('fills the line up to where it is, and ends it where it was sent back', () => {
    const states = (r: Purchase) => purchaseProgress(r, r.stage).steps.map((s) => `${s.label} ${s.state}`)
    expect(states(request())).toEqual(['Sent done', 'Team check current', 'Approve todo', 'Buying todo', 'Bought todo'])
    expect(states(request({ step: 'bought' })).every((s) => s.endsWith('done'))).toBe(true)
    expect(states(request({ step: 'declined', head_at: '2026-12-03T09:00:00Z' }))).toEqual(['Sent done', 'Team check done', 'Sent back current'])
  })
})

describe('which buttons somebody gets', () => {
  it('is whoever it waits on who moves it, as the database says', () => {
    const mine = stage({ mine: true })
    expect(purchaseButtons(request({ stage: mine }), viewer(BEN, ['inv.purchase_decide']))).toEqual(['check', 'answer', 'ask', 'decline', 'edit'])
    expect(purchaseButtons(request({ stage: mine, step: 'second' }), viewer('paul', ['buy.approve']))).toEqual(['approve', 'ask', 'decline'])
    expect(purchaseButtons(request({ stage: mine, step: 'buying' }), viewer('mary', ['buy.purchase']))).toEqual(['buy', 'ask', 'decline'])
    expect(purchaseButtons(request({ step: 'buying' }), viewer('paul', ['buy.approve']))).toEqual(['ask', 'decline'])
  })

  it('offers a bought one to be claimed back, once, to whoever had a part in it and may claim (0427)', () => {
    const bought = request({ step: 'bought', bought_by: 'mary' })
    for (const who of [ASHA, BEN, 'mary']) expect(purchaseButtons(bought, viewer(who, ['claims.raise']))).toEqual(['claim'])
    expect(purchaseButtons(bought, viewer('own', ['claims.raise'], { isOwner: true }))).toEqual(['claim', 'delete'])
    // Self sponsored (0434): nothing to claim back.
    expect(purchaseButtons({ ...bought, self_sponsored: true }, viewer(ASHA, ['claims.raise']))).toEqual([])
    expect(purchaseButtons(bought, viewer('paul', ['claims.raise', 'buy.approve']))).toEqual([])
    expect(purchaseButtons(bought, viewer(ASHA))).toEqual([])
    expect(purchaseButtons(request({ step: 'buying' }), viewer(ASHA, ['claims.raise']))).toEqual(['answer'])
    const claim = { id: 'c1', number: 12, by: 'Mary', status: 'raised' as const, opens: false }
    expect(purchaseButtons({ ...bought, stage: stage({ claim }) }, viewer(ASHA, ['claims.raise']))).toEqual([])
  })

  it('lets whoever asked change or delete it until it is approved, and not after', () => {
    const asha = viewer(ASHA, ['inv.purchase_ask'])
    expect(purchaseButtons(request(), asha)).toEqual(['answer', 'edit', 'delete'])
    expect(purchaseButtons(request({ step: 'declined' }), asha)).toEqual(['edit', 'delete'])
    expect(purchaseButtons(request({ step: 'second' }), asha)).toEqual(['answer'])
    expect(purchaseNeedsMe(request({ step: 'declined' }), asha)).toBe(true)
  })

  it('gives a Team Head the price check on their own, and nobody to ask or send it back to but themselves', () => {
    const own = request({ stage: stage({ mine: true, head_people: ['Asha'] }) })
    const head = viewer(ASHA, ['inv.purchase_ask', 'inv.purchase_decide'], { leads: ['media'], headOf: ['media'] })
    expect(purchaseButtons(own, head)).toEqual(['check', 'edit', 'delete'])
    expect(purchaseButtons({ ...own, question_at: '2026-12-03T09:00:00Z' }, head)).toContain('answer')
    expect(purchaseNeedsMe(own, head)).toBe(true)
    // Once checked it is with somebody else, who can be written to.
    expect(purchaseButtons(request({ step: 'second' }), head)).toEqual(['answer'])
  })

  it('previews that: the Head who asked, not an Assisting Head, and not another Head', () => {
    const sent = { events: [{ id: 'e1', kind: 'sent', by_name: 'Asha', note: null, at: '2026-12-02T09:00:00Z' }], stage: stage({ head_people: ['Asha'] }) }
    const as = (me: string, headOf: string[]) => purchaseButtons(request(sent), viewer(me, ['inv.purchase_decide'], { previewing: true, leads: ['media'], headOf })).includes('check')
    expect([as(ASHA, ['media']), as(ASHA, []), as('owner', ['media'])]).toEqual([true, false, false])
  })

  it('offers the inventory once, to somebody who may put it there', () => {
    const head = viewer(BEN, ['inv.items', 'inv.purchase_decide'])
    expect(purchaseButtons(request({ step: 'bought' }), head)).toEqual(['inventory'])
    expect(purchaseButtons(request({ step: 'bought', inventory_item_id: 'i1' }), head)).toEqual([])
    expect(purchaseButtons(request({ step: 'bought' }), viewer(BEN, ['inv.items']))).toEqual([])
  })

  it('goes by the previewed standing, not the viewer’s own, in View as', () => {
    const owners = request({ stage: stage({ mine: true }) })
    expect(purchaseButtons(owners, viewer('owner', ['inv.purchase_ask'], { previewing: true }))).toEqual([])
    expect(purchaseButtons(owners, viewer('owner', ['inv.purchase_decide'], { previewing: true, leads: ['media'] }))).toContain('check')
    expect(mayReadPurchase(request(), viewer('owner', ['buy.purchase'], { previewing: true }))).toBe(false)
    // Overwatch reads every team's and has no button on any (0425).
    const watching = viewer('watch', [], { previewing: true, overwatch: true })
    expect(mayReadPurchase(request(), watching)).toBe(true)
    expect(purchaseButtons(request(), watching)).toEqual([])
    expect(mayReadPurchase(request({ step: 'buying' }), viewer('owner', ['buy.purchase'], { previewing: true }))).toBe(true)
  })
})

it('shows the proof of this sending once there is one, not the picture from before it as well', () => {
  const file = (id: string, created_at: string) => ({ id, kind: 'price_check' as const, path: id, file_name: 'a.jpg', mime: 'image/jpeg', created_at })
  const old = file('old', '2026-12-01T10:00:00Z')
  const now = file('new', '2026-12-02T10:00:00Z')
  expect(purchaseFilesOf(request({ files: [old] }), 'price_check').map((f) => f.id)).toEqual(['old'])
  expect(purchaseFilesOf(request({ files: [old, now] }), 'price_check').map((f) => f.id)).toEqual(['new'])
})

describe('a question about one', () => {
  const asked = (over: Partial<Purchase> = {}) =>
    request({ question_at: '2026-12-03T09:00:00Z', stage: stage({ mine: true }), events: [{ id: 'e1', kind: 'sent', by_name: 'Asha', note: null, at: '2026-12-02T09:00:00Z' }], ...over })

  it('says who has to answer, and waits on them rather than on whoever asked it', () => {
    expect(purchaseProgress(asked(), stage()).caption).toBe('There is a question about this request. It waits for an answer from Asha or Ben.')
    expect(purchaseProgress(asked(), stage()).status).toBe('Waiting for an answer')
    expect(purchaseNeedsMe(asked({ stage: stage() }), viewer(ASHA))).toBe(true)
    expect(purchaseNeedsMe(asked({ stage: stage() }), viewer(BEN))).toBe(true)
    expect(purchaseNeedsMe(asked(), viewer('hana', ['inv.purchase_decide']))).toBe(false)
  })

  it('is for whoever it was put to by name, and nobody else', () => {
    const put = asked({ step: 'second', question_to: ['paul'], stage: stage() })
    expect(purchaseNeedsMe(put, viewer('paul'))).toBe(true)
    expect(purchaseNeedsMe(put, viewer(ASHA))).toBe(false)
    expect(purchaseButtons(put, viewer('paul'))).toEqual(['answer'])
    expect(purchaseButtons(put, viewer(ASHA))).toEqual(['answer'])
  })

  it('is asked by whoever has the request, who may still move it on', () => {
    expect(purchaseButtons(asked(), viewer('hana'))).toEqual(['check', 'ask', 'decline'])
    expect(purchaseButtons(asked({ step: 'buying', stage: stage() }), viewer('paul', ['buy.approve']))).toEqual(['ask', 'decline'])
    expect(purchaseButtons(asked({ stage: stage() }), viewer('zed'))).toEqual([])
  })

  it('is over with the request: nobody asks or answers about one bought, sent back or not sent', () => {
    for (const step of ['bought', 'declined'] as const) {
      const buttons = purchaseButtons(request({ step, stage: stage() }), viewer(ASHA, [], { isOwner: true }))
      expect(buttons).not.toContain('ask')
      expect(buttons).not.toContain('answer')
    }
  })

  it('goes by the previewed standing in View as', () => {
    expect(purchaseButtons(asked(), viewer('owner', ['buy.purchase'], { previewing: true }))).toEqual([])
    expect(purchaseButtons(asked(), viewer('owner', ['inv.purchase_decide'], { previewing: true, leads: ['media'] }))).toContain('ask')
  })
})

describe('proof of a price', () => {
  it('is for this sending, not one before it was sent back', () => {
    const file = (created_at: string) => request({ files: [{ id: 'f', kind: 'price_check', path: 'p', file_name: 'a.png', mime: 'image/png', created_at }] })
    expect(hasPurchaseFile(file('2026-12-01T09:00:00Z'), 'price_check')).toBe(false)
    expect(hasPurchaseFile(file('2026-12-02T10:00:00Z'), 'price_check')).toBe(true)
  })
})

describe('putting it in the inventory', () => {
  it('uses the request’s own id and what was paid for one, so a second try cannot add it twice', async () => {
    db.link = { code: '', message: 'Failed to fetch' }
    await expect(putInInventory(request({ step: 'bought', paid_total: 230 }))).rejects.toBeTruthy()
    expect(db.inserted[0]).toMatchObject({ id: 'p1', name: 'Radio mic', estimated_cost: 115, asset_tag: 'MED-MIC-0001' })
    db.insert = { code: '23505', message: 'duplicate key value violates unique constraint "inventory_items_pkey"' }
    db.link = null
    await putInInventory(request({ step: 'bought', paid_total: 230 }))
    expect(db.inserted.every((i) => i.id === 'p1')).toBe(true)
    expect(db.linked.at(-1)).toEqual({ inventory_item_id: 'p1' })
  })
})

describe('the spreadsheet', () => {
  it('has a cell for every column, the money as numbers', () => {
    const sheet = purchasesSheet([request(), request({ step: 'declined', decision_note: 'Too dear' })])
    expect(sheet.rows.every((r) => r.length === sheet.columns.length)).toBe(true)
    expect(sheet.rows[0]).toContain(241)
    expect(sheet.rows[1].slice(-1)).toEqual(['Too dear'])
  })
})
