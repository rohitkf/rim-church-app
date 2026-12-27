import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createEvent, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { ServicePlannerPage } from './ServicePlannerPage'
import { KIND_DRAG_TYPE } from '../lib/sessionKinds'

/*
 * The church's sessions to pick from (0402) in the running order: tapped
 * in at the end or dropped into place, with the right length, and every
 * session on the list that comes more than once numbered top to bottom
 * after anything is added, taken away, moved or renamed. The database
 * here keeps what it is told, so the names checked are the names saved.
 */

type Row = Record<string, unknown> & { id: string }
const db = vi.hoisted(() => ({
  rows: {} as Record<string, Row[]>,
  rights: [] as string[],
  made: 0,
}))

vi.mock('../lib/supabaseClient', () => {
  const chain = (table: string) => {
    let op: 'select' | 'insert' | 'update' | 'delete' = 'select'
    let payload: Record<string, unknown> = {}
    const eqs: [string, unknown][] = []
    let ordered: string | null = null
    let one = false
    const matching = () => (db.rows[table] ?? []).filter((r) => eqs.every(([c, v]) => r[c] === v))
    const run = () => {
      if (op === 'insert') {
        db.made += 1
        const row: Row = { id: `new${db.made}`, updated_at: `n${db.made}`, assignees: [], note: null, department_id: null, role_label: null, skipped_at: null, held_at: null, started_at: null, ...payload }
        db.rows[table] = [...(db.rows[table] ?? []), row]
        return { data: one ? row : [row], error: null }
      }
      if (op === 'update') {
        const hit = new Set(matching().map((r) => r.id))
        db.rows[table] = (db.rows[table] ?? []).map((r) => (hit.has(r.id) ? { ...r, ...payload, updated_at: `u${(db.made += 1)}` } : r))
        return { data: null, error: null }
      }
      if (op === 'delete') {
        const hit = new Set(matching().map((r) => r.id))
        db.rows[table] = (db.rows[table] ?? []).filter((r) => !hit.has(r.id))
        return { data: null, error: null }
      }
      let rows = matching()
      if (ordered) rows = [...rows].sort((a, b) => (a[ordered!] as number) - (b[ordered!] as number))
      return { data: one ? (rows[0] ?? null) : rows, error: null }
    }
    const proxy: unknown = new Proxy(
      {},
      {
        get: (_t, key) => {
          if (key === 'then') return (ok: (v: unknown) => unknown, bad: (e: unknown) => unknown) => Promise.resolve(run()).then(ok, bad)
          if (key === 'insert') return (v: Record<string, unknown>) => ((op = 'insert'), (payload = v), proxy)
          if (key === 'update') return (v: Record<string, unknown>) => ((op = 'update'), (payload = v), proxy)
          if (key === 'delete') return () => ((op = 'delete'), proxy)
          if (key === 'eq') return (c: string, v: unknown) => (eqs.push([c, v]), proxy)
          if (key === 'order') return (c: string) => ((ordered ??= c === 'order_index' || c === 'sort_order' ? c : null), proxy)
          if (key === 'single' || key === 'maybeSingle') return () => ((one = true), proxy)
          return () => proxy
        },
      },
    )
    return proxy
  }
  return {
    supabase: {
      from: (table: string) => chain(table),
      rpc: (fn: string, args: { ids?: string[] }) => {
        if (fn === 'reorder_service_sessions' && args.ids) {
          db.rows.service_sessions = db.rows.service_sessions.map((r) => ({ ...r, order_index: args.ids!.indexOf(r.id) + 1 }))
        }
        return Promise.resolve({ data: null, error: null })
      },
      channel: () => ({ on: () => ({ subscribe: () => ({}) }), subscribe: () => ({}) }),
      removeChannel: () => undefined,
    },
  }
})

vi.mock('../lib/usePageAccess', () => ({ usePageAccess: () => ({ settled: true, canOpen: () => false, standing: 'church' }) }))
vi.mock('../auth/AuthContext', () => ({
  useAuth: () => ({ session: { user: { id: 'me' } }, isAdmin: false, isSuperAdmin: false, isDepartmentHead: () => false }),
}))
vi.mock('../lib/usePermissions', () => ({ usePermissions: () => ({ can: (cap: string) => db.rights.includes(cap) }) }))
vi.mock('../lib/appSettings', async (original) => {
  const real = await original<typeof import('../lib/appSettings')>()
  return { ...real, useAppSettings: () => real.DEFAULT_SETTINGS }
})

const SUNDAY = '2099-01-04'
const session = (id: string, name: string, order: number, minutes = 20): Row => ({
  id,
  service_id: 'svc',
  order_index: order,
  start_time: new Date(`${SUNDAY}T10:00:00`).toISOString(),
  duration_minutes: minutes,
  session_name: name,
  department_id: null,
  role_label: null,
  note: null,
  updated_at: `o${id}`,
  assignees: [],
})

function show() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={['/services/svc']}>
        <Routes>
          <Route path="/services/:serviceId" element={<ServicePlannerPage />} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  )
  return userEvent.setup()
}

/** The running order as saved: names, top to bottom. */
const saved = () => [...db.rows.service_sessions].sort((a, b) => (a.order_index as number) - (b.order_index as number)).map((r) => r.session_name)
const tray = async () => within(await screen.findByRole('region', { name: 'Sessions to add' }))

beforeEach(() => {
  db.made = 0
  db.rights = ['svc.sessions']
  db.rows = {
    services: [{ id: 'svc', date: SUNDAY, service_type: 'English', created_at: '', ended_at: null, end_held_at: null, series_id: null }],
    service_sessions: [session('s1', 'Worship', 1, 25), session('s2', 'Message', 2, 40), session('s3', 'Baby dedication', 3, 5)],
    session_kinds: [
      { id: 'k-w', name: 'Worship', minutes: 25, sort_order: 1 },
      { id: 'k-i', name: 'Intercessory', minutes: 8, sort_order: 2 },
      { id: 'k-m', name: 'Message', minutes: 55, sort_order: 3 },
    ],
  }
})

describe('the list in the running order', () => {
  it('adds a tapped session at the end with its usual length, and numbers the two worships', async () => {
    const user = show()
    await user.click((await tray()).getByRole('button', { name: 'Add Worship, 25 minutes' }))
    await waitFor(() => expect(saved()).toEqual(['Worship 1', 'Message', 'Baby dedication', 'Worship 2']))
    const added = db.rows.service_sessions.find((r) => r.id === 'new1')!
    expect(added.duration_minutes).toBe(25)
    // On the page, too, once it has read the running order again.
    expect(await screen.findByDisplayValue('Worship 2')).toBeInTheDocument()
  })

  it('puts a dropped session where it was let go, and numbers from the top', async () => {
    show()
    const list = (await screen.findAllByRole('textbox', { name: 'Session name' }))[0].closest('ul')!
    // The browser here draws nothing, so each row is given a place: 100px tall, one under another.
    list.querySelectorAll<HTMLElement>(':scope > [data-drop-row]').forEach((row, i) => {
      row.getBoundingClientRect = () => ({ top: i * 100, bottom: i * 100 + 100, height: 100, left: 0, right: 0, width: 0, x: 0, y: i * 100, toJSON: () => ({}) })
    })
    const carrying = { types: [KIND_DRAG_TYPE], getData: (t: string) => (t === KIND_DRAG_TYPE ? 'k-w' : ''), dropEffect: 'none' }
    // Let go at 160px: past the middle of the second row, above the middle of the third.
    const at = (make: typeof createEvent.drop) => {
      const event = make(list, { dataTransfer: carrying })
      Object.defineProperty(event, 'clientY', { value: 160 })
      return event
    }
    fireEvent(list, at(createEvent.dragOver))
    fireEvent(list, at(createEvent.drop))
    await waitFor(() => expect(saved()).toEqual(['Worship 1', 'Message', 'Worship 2', 'Baby dedication']))
    expect(db.rows.service_sessions.find((r) => r.id === 'new1')!.duration_minutes).toBe(25)
  })

  it('ignores something dragged in that is not from the list', async () => {
    show()
    const list = (await screen.findAllByRole('textbox', { name: 'Session name' }))[0].closest('ul')!
    const file = { types: ['Files'], getData: () => '', dropEffect: 'none' }
    fireEvent.drop(list, { dataTransfer: file, clientY: -1 })
    await new Promise((r) => setTimeout(r, 50))
    expect(saved()).toEqual(['Worship', 'Message', 'Baby dedication'])
  })

  it('takes the number off the one left when the other is removed', async () => {
    db.rows.service_sessions = [session('s1', 'Worship 1', 1), session('s2', 'Message', 2), session('s3', 'Worship 2', 3)]
    const user = show()
    await user.click(await screen.findByRole('button', { name: 'Actions for Worship 1' }))
    await user.click(within(screen.getByRole('menu')).getByRole('menuitem', { name: /Remove this session/ }))
    await user.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Remove' }))
    await waitFor(() => expect(saved()).toEqual(['Message', 'Worship']))
  })

  it('leaves the times of the sessions before the one removed as they were recorded', async () => {
    const at = (hhmm: string) => new Date(`${SUNDAY}T${hhmm}:00`).toISOString()
    // The Message was started 15 minutes late, and the last session goes.
    db.rows.service_sessions = [
      { ...session('s1', 'Worship', 1, 20), start_time: at('10:00') },
      { ...session('s2', 'Message', 2, 20), start_time: at('10:35') },
      { ...session('s3', 'Baby dedication', 3, 20), start_time: at('10:55') },
      { ...session('s4', 'Notices', 4, 20), start_time: at('11:15') },
    ]
    const user = show()
    await user.click(await screen.findByRole('button', { name: 'Actions for Baby dedication' }))
    await user.click(within(screen.getByRole('menu')).getByRole('menuitem', { name: /Remove this session/ }))
    await user.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Remove' }))
    await waitFor(() => expect(db.rows.service_sessions.map((r) => [r.session_name, r.order_index, r.start_time])).toEqual([
      ['Worship', 1, at('10:00')],
      ['Message', 2, at('10:35')],
      ['Notices', 3, at('10:55')],
    ]))
  })

  it('numbers again after a move, so the numbers read top to bottom', async () => {
    db.rows.service_sessions = [session('s1', 'Worship 1', 1), session('s2', 'Message', 2), session('s3', 'Worship 2', 3)]
    const user = show()
    const handle = await screen.findByRole('button', { name: /^Reorder Worship 2\./ })
    handle.focus()
    await user.keyboard('{ArrowUp}{ArrowUp}')
    await waitFor(() => expect(saved()).toEqual(['Worship 1', 'Worship 2', 'Message']))
    // The one that was second is first now, and is called first.
    expect(db.rows.service_sessions.find((r) => r.id === 's3')!.session_name).toBe('Worship 1')
  })

  it('numbers a name typed in that is on the list, and leaves one that is not exactly as typed', async () => {
    const user = show()
    const names = await screen.findAllByRole('textbox', { name: 'Session name' })
    await user.clear(names[2])
    await user.type(names[2], 'worship')
    await user.tab()
    await waitFor(() => expect(saved()).toEqual(['Worship 1', 'Message', 'Worship 2']))
    const again = await screen.findAllByRole('textbox', { name: 'Session name' })
    await user.clear(again[1])
    await user.type(again[1], 'Message for the kids')
    await user.tab()
    await waitFor(() => expect(saved()).toEqual(['Worship 1', 'Message for the kids', 'Worship 2']))
  })

  it('is not there for somebody who cannot plan the service', async () => {
    db.rights = []
    show()
    expect(await screen.findByRole('heading', { name: 'English' })).toBeInTheDocument()
    expect(screen.queryByRole('region', { name: 'Sessions to add' })).not.toBeInTheDocument()
  })

  it('links to where the list is kept, for whoever builds templates', async () => {
    db.rights = ['svc.sessions', 'svc.templates']
    show()
    expect((await tray()).getByRole('link', { name: 'Change the list' })).toHaveAttribute('href', '/service-planner/templates#session-list')
  })

  it('starts an empty service from the list', async () => {
    db.rows.service_sessions = []
    const user = show()
    await user.click((await tray()).getByRole('button', { name: 'Add Intercessory, 8 minutes' }))
    await waitFor(() => expect(saved()).toEqual(['Intercessory']))
    expect(db.rows.service_sessions[0].duration_minutes).toBe(8)
  })
})
