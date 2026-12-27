import { beforeEach, expect, it, vi } from 'vitest'
import { deleteStageBlock, requestStageMove } from './stage'
import { clearHealthEvents, fetchHealthEvents } from './appHealth'

/*
 * What the stage and App Health ask of the database: a delete that
 * removed nothing says so, and nothing the page knows is left out.
 */

const db = vi.hoisted(() => ({ rows: [] as unknown[], rpc: [] as unknown[], calls: [] as unknown[][] }))
vi.mock('./supabaseClient', () => {
  const query: Record<string, unknown> = {}
  for (const name of ['select', 'delete', 'eq', 'is', 'in', 'order', 'limit'])
    query[name] = (...args: unknown[]) => {
      db.calls.push([name, ...args])
      return query
    }
  query.then = (resolve: (v: unknown) => unknown) => Promise.resolve({ data: db.rows, error: null }).then(resolve)
  return {
    supabase: {
      from: () => query,
      rpc: (name: string, args: unknown) => {
        db.rpc.push([name, args])
        return Promise.resolve({ data: 2, error: null })
      },
    },
  }
})

beforeEach(() => {
  db.rows = []
  db.rpc = []
  db.calls = []
})

it('says a block was not removed when the database removed none', async () => {
  await expect(deleteStageBlock('b1')).rejects.toThrow(/was not removed/)
  db.rows = [{ id: 'b1' }]
  await expect(deleteStageBlock('b1')).resolves.toBeUndefined()
})

it('asks for a move in the area the block was dropped in', async () => {
  await requestStageMove('b1', { x: 1, y: 2, w: 40, h: 40, area_id: 'B' }, ' ')
  expect(db.rpc).toEqual([['request_stage_move', { p_block: 'b1', p_x: 1, p_y: 2, p_w: 40, p_h: 40, p_note: null, p_area: 'B' }]])
})

it('marks failures as put away, and reads only those that are not', async () => {
  expect(await clearHealthEvents([4, 5])).toBe(2)
  expect(db.rpc).toEqual([['put_away_health_events', { p_ids: [4, 5] }]])
  await fetchHealthEvents()
  expect(db.calls).toContainEqual(['is', 'put_away_at', null])
  expect(db.calls.some(([name]) => name === 'delete')).toBe(false)
})
