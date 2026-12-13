import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createEvent, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { RouterProvider, createMemoryRouter } from 'react-router-dom'
import { ServiceTemplatesPage } from './ServiceTemplatesPage'
import { KIND_DRAG_TYPE } from '../lib/sessionKinds'

/*
 * The church's sessions to pick from (0402) in the template editor, and
 * the card that keeps the list. A template's sessions are numbered as the
 * form changes and saved as they read; the list is saved as it is changed.
 */

type Row = Record<string, unknown> & { id: string }
const db = vi.hoisted(() => ({
  kinds: [] as Row[],
  writes: [] as { op: string; payload?: unknown; id?: unknown }[],
  rpc: [] as { fn: string; args: Record<string, unknown> }[],
  fail: null as null | { code: string },
  made: 0,
}))

vi.mock('../lib/usePermissions', () => ({ usePermissions: () => ({ can: () => true }) }))
vi.mock('../lib/usePageAccess', () => ({ usePageAccess: () => ({ settled: true, canOpen: () => true }) }))
vi.mock('../lib/useErrorText', () => ({ useErrorText: () => (_: unknown, fallback: string) => fallback }))
vi.mock('../lib/queries', () => ({
  fetchServiceTemplates: () => Promise.resolve([]),
  fetchTemplateSessions: () => Promise.resolve([]),
}))
vi.mock('../lib/supabaseClient', () => {
  const chain = (table: string) => {
    let op = 'select'
    let payload: Record<string, unknown> = {}
    let id: unknown = null
    const run = () => {
      if (table !== 'session_kinds') return { data: [], error: null, count: 0 }
      if (op !== 'select') {
        db.writes.push({ op, payload, id })
        if (db.fail) return { data: null, error: db.fail }
      }
      if (op === 'insert') db.kinds = [...db.kinds, { id: `k${(db.made += 1)}`, ...payload }]
      if (op === 'update') db.kinds = db.kinds.map((k) => (k.id === id ? { ...k, ...payload } : k))
      if (op === 'delete') db.kinds = db.kinds.filter((k) => k.id !== id)
      return { data: [...db.kinds].sort((a, b) => (a.sort_order as number) - (b.sort_order as number)), error: null }
    }
    const proxy: unknown = new Proxy(
      {},
      {
        get: (_t, key) => {
          if (key === 'then') return (ok: (v: unknown) => unknown, bad: (e: unknown) => unknown) => Promise.resolve(run()).then(ok, bad)
          if (key === 'insert' || key === 'update') return (v: Record<string, unknown>) => ((op = key), (payload = v), proxy)
          if (key === 'delete') return () => ((op = 'delete'), proxy)
          if (key === 'eq') return (_c: string, v: unknown) => ((id = v), proxy)
          return () => proxy
        },
      },
    )
    return proxy
  }
  return {
    supabase: {
      from: (table: string) => chain(table),
      rpc: (fn: string, args: Record<string, unknown>) => {
        db.rpc.push({ fn, args })
        return Promise.resolve({ data: { id: 't1', updated: 0, kept: 0, untouched: 0 }, error: null })
      },
    },
  }
})

function show() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  const router = createMemoryRouter([{ path: '/', element: <ServiceTemplatesPage /> }])
  render(
    <QueryClientProvider client={client}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  )
  return userEvent.setup()
}

const names = () => screen.getAllByRole('textbox', { name: /^Session \d+ name$/ }).map((i) => (i as HTMLInputElement).value)
const tray = async () => within(await screen.findByRole('region', { name: 'Sessions to add' }))
const card = async () => within((await screen.findByRole('heading', { name: 'Sessions to pick from' })).closest('section')!)

beforeEach(() => {
  db.made = 0
  db.writes = []
  db.rpc = []
  db.fail = null
  db.kinds = [
    { id: 'k-w', name: 'Worship', minutes: 25, sort_order: 1 },
    { id: 'k-i', name: 'Intercessory', minutes: 8, sort_order: 2 },
  ]
})

describe('the list in a template', () => {
  it('starts an empty form with the one tapped, and numbers a second', async () => {
    const user = show()
    const t = await tray()
    await user.click(t.getByRole('button', { name: 'Add Worship, 25 minutes' }))
    expect(names()).toEqual(['Worship'])
    await user.click(t.getByRole('button', { name: 'Add Intercessory, 8 minutes' }))
    await user.click(t.getByRole('button', { name: 'Add Worship, 25 minutes' }))
    expect(names()).toEqual(['Worship 1', 'Intercessory', 'Worship 2'])
    expect(screen.getByText('Total: 58m')).toBeInTheDocument()
  })

  it('takes the number off the one left when the other is removed', async () => {
    const user = show()
    const t = await tray()
    await user.click(t.getByRole('button', { name: 'Add Worship, 25 minutes' }))
    await user.click(t.getByRole('button', { name: 'Add Worship, 25 minutes' }))
    await user.click(screen.getByRole('button', { name: 'Remove session 1' }))
    expect(names()).toEqual(['Worship'])
  })

  it('numbers a name typed in once the box is left, and not while it is typed', async () => {
    const user = show()
    await user.click((await tray()).getByRole('button', { name: 'Add Worship, 25 minutes' }))
    await user.click(screen.getByRole('button', { name: '+ Add session' }))
    await user.type(screen.getByRole('textbox', { name: 'Session 2 name' }), 'worship')
    expect(names()).toEqual(['Worship', 'worship'])
    await user.tab()
    expect(names()).toEqual(['Worship 1', 'Worship 2'])
  })

  it('puts a dropped one where it was let go', async () => {
    const user = show()
    const t = await tray()
    await user.click(t.getByRole('button', { name: 'Add Intercessory, 8 minutes' }))
    await user.click(t.getByRole('button', { name: 'Add Intercessory, 8 minutes' }))
    const list = screen.getByRole('textbox', { name: 'Session 1 name' }).closest('ul')!
    list.querySelectorAll<HTMLElement>(':scope > [data-drop-row]').forEach((row, i) => {
      row.getBoundingClientRect = () => ({ top: i * 100, bottom: i * 100 + 100, height: 100, left: 0, right: 0, width: 0, x: 0, y: i * 100, toJSON: () => ({}) })
    })
    const event = createEvent.drop(list, { dataTransfer: { types: [KIND_DRAG_TYPE], getData: () => 'k-w' } })
    Object.defineProperty(event, 'clientY', { value: 60 })
    fireEvent(list, event)
    expect(names()).toEqual(['Intercessory 1', 'Worship', 'Intercessory 2'])
  })

  it('saves the names as they read', async () => {
    const user = show()
    await user.type(screen.getByRole('textbox', { name: 'Template name' }), 'English')
    const t = await tray()
    await user.click(t.getByRole('button', { name: 'Add Worship, 25 minutes' }))
    await user.click(t.getByRole('button', { name: 'Add Worship, 25 minutes' }))
    await user.click(screen.getByRole('button', { name: 'Create template' }))
    await waitFor(() => expect(db.rpc).toHaveLength(1))
    expect((db.rpc[0].args.p_sessions as { session_name: string; duration_minutes: number }[]).map((s) => [s.session_name, s.duration_minutes])).toEqual([
      ['Worship 1', 25],
      ['Worship 2', 25],
    ])
  })
})

describe('keeping the list', () => {
  it('adds one with its length, at the end', async () => {
    const user = show()
    const c = await card()
    await user.type(c.getByRole('textbox', { name: 'New session’s name' }), '  Gospel   Sharing ')
    await user.click(c.getByRole('button', { name: 'Add to the list' }))
    await waitFor(() => expect(db.writes).toEqual([{ op: 'insert', payload: { name: 'Gospel Sharing', minutes: 5, sort_order: 3 }, id: null }]))
    expect(await (await tray()).findByRole('button', { name: 'Add Gospel Sharing, 5 minutes' })).toBeInTheDocument()
  })

  it('refuses a name with a number on the end, or one already there, without asking the database', async () => {
    const user = show()
    const c = await card()
    await user.type(c.getByRole('textbox', { name: 'New session’s name' }), 'Worship 2')
    await user.click(c.getByRole('button', { name: 'Add to the list' }))
    expect(await c.findByRole('alert')).toHaveTextContent('Leave the number off: the running order numbers it.')
    await user.clear(c.getByRole('textbox', { name: 'New session’s name' }))
    await user.type(c.getByRole('textbox', { name: 'New session’s name' }), 'worship')
    await user.click(c.getByRole('button', { name: 'Add to the list' }))
    expect(await c.findByRole('alert')).toHaveTextContent('That one is on the list already.')
    expect(db.writes).toEqual([])
  })

  it('says so when the database finds it already there', async () => {
    db.fail = { code: '23505' }
    const user = show()
    const c = await card()
    await user.type(c.getByRole('textbox', { name: 'New session’s name' }), 'Offering')
    await user.click(c.getByRole('button', { name: 'Add to the list' }))
    expect(await c.findByRole('alert')).toHaveTextContent('That one is on the list already.')
  })

  it('renames one when its box is left, and puts back a name that cannot be kept', async () => {
    const user = show()
    const c = await card()
    const box = c.getByRole('textbox', { name: 'Name of Intercessory' })
    await user.clear(box)
    await user.type(box, 'Intercessory Prayer')
    await user.tab()
    await waitFor(() => expect(db.writes).toEqual([{ op: 'update', payload: { name: 'Intercessory Prayer' }, id: 'k-i' }]))
    const worship = c.getByRole('textbox', { name: 'Name of Worship' })
    await user.clear(worship)
    await user.type(worship, 'Worship 3')
    await user.tab()
    expect(c.getByRole('alert')).toHaveTextContent('Leave the number off')
    expect(c.getByRole('textbox', { name: 'Name of Worship' })).toHaveValue('Worship')
    expect(db.writes).toHaveLength(1)
  })

  it('takes one off the list', async () => {
    const user = show()
    const c = await card()
    await user.click(c.getByRole('button', { name: 'Take Worship off the list' }))
    await waitFor(() => expect(db.writes).toEqual([{ op: 'delete', payload: {}, id: 'k-w' }]))
    await waitFor(() => expect((screen.queryByRole('region', { name: 'Sessions to add' }) as HTMLElement | null)?.textContent ?? '').not.toContain('Worship'))
  })
})
