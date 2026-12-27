import { beforeEach, describe, expect, it, vi } from 'vitest'

/*
 * The Data API hands back a thousand rows at most and says nothing about
 * the rest (0438): the list's sums come from the database, and one event's
 * registrations are read a thousand at a time.
 */

const db = vi.hoisted(() => ({ orders: [] as Record<string, unknown>[], counts: [] as Record<string, unknown>[], ranges: [] as [number, number][] }))

vi.mock('./supabaseClient', () => {
  const event = {
    id: 'e1', slug: 'plc', title: 'PLC', description: null, image_path: null, status: 'published', date_mode: 'all', location_name: null, address: null,
    latitude: null, longitude: null, registration_opens_at: null, registration_closes_at: null, min_per_order: 1, max_per_order: 10, payment_links: [],
    payment_accounts: [], payment_use_church_giving: true, payment_note: null, allow_pay_at_reception: true, add_to_diary: false,
    created_at: '2026-11-01T10:00:00Z', updated_at: '2026-11-01T10:00:00Z',
  }
  const rows: Record<string, unknown[]> = { registration_events: [event, { ...event, id: 'e2' }], registration_event_dates: [] }
  return {
    supabase: {
      rpc: () => Promise.resolve({ data: db.counts, error: null }),
      from: (table: string) => {
        const query = {
          select: () => query,
          eq: () => query,
          order: () => query,
          range: (from: number, to: number) => {
            db.ranges.push([from, to])
            return Promise.resolve({ data: db.orders.slice(from, to + 1), error: null })
          },
          // Unasked for a range, it answers with a thousand and no error.
          then: (done: (answer: unknown) => unknown) => Promise.resolve({ data: (rows[table] ?? db.orders).slice(0, 1000), error: null }).then(done),
        }
        return query
      },
    },
  }
})

import { fetchRegistrationEvents, fetchRegistrationOrders } from './registrations'

beforeEach(() => {
  db.ranges = []
})

describe('more registrations than one answer holds', () => {
  it('reads every registration of an event', async () => {
    db.orders = Array.from({ length: 2300 }, (_, i) => ({
      id: `o${i}`, code: `C${i}`, date_id: null, name: 'Ama', email: null, phone: null, quantity: 1, subtotal_pence: 0, discount_pence: 0, total_pence: 0,
      promo_code: null, payment_status: 'not_needed', payment_method: null, status: 'confirmed', checked_in_at: null, notes: null, anonymised_at: null,
      created_at: '2026-11-02T10:00:00Z', tickets: [],
    }))
    const orders = await fetchRegistrationOrders('e1')
    expect(orders).toHaveLength(2300)
    expect(new Set(orders.map((o) => o.id)).size).toBe(2300)
    expect(db.ranges).toEqual([[0, 999], [1000, 1999], [2000, 2999]])
  })

  it('takes the list’s counts and money from the database’s own sums', async () => {
    db.counts = [{ event_id: 'e1', orders: 1500, tickets: 3100, received_pence: 500000, waived_pence: 2000, to_come_pence: 1000, awaiting: 3, reported: 1, owed: 2, anonymised: false }]
    const [first, second] = await fetchRegistrationEvents()
    expect(first).toMatchObject({ orders: 1500, tickets: 3100, received_pence: 500000, waived_pence: 2000, expected_pence: 501000, awaiting: 3, reported: 1, owed: 2, anonymised: false })
    // Nobody registered: no row for it.
    expect(second).toMatchObject({ orders: 0, tickets: 0, expected_pence: 0, owed: 0, anonymised: false })
  })
})
