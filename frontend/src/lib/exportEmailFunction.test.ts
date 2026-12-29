import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { fileStem } from '../components/ExportSheetDialog'
import { base64Of, EMAIL_LIMIT_BYTES } from './giveFile'
import { taxYear, toCsv } from './givingRecords'
import { inventoryFileName } from './inventoryExport'
import { buildPdf } from './pdfDoc'
import { registrationExportFileName } from './registrations'
import { exportFileName } from './volunteerExport'

/*
 * An export by email (supabase/functions/export-email, 0458): the function
 * itself, run with a pretend database and a pretend email service. It can send
 * to any address, so what it will not do matters as much as what it will.
 */

const world = vi.hoisted(() => ({
  user: { id: 'me' } as { id: string } | null,
  refused: null as { code: string; message: string } | null,
  name: 'Ama Owusu' as string | null,
  rpc: [] as { fn: string; args: Record<string, unknown> }[],
}))
vi.mock('@supabase/supabase-js', () => ({
  createClient: () => ({
    auth: { getUser: () => Promise.resolve({ data: { user: world.user }, error: null }) },
    rpc: (fn: string, args: Record<string, unknown>) => {
      world.rpc.push({ fn, args })
      if (fn === 'export_email_end') return Promise.resolve({ data: null, error: null })
      return Promise.resolve(world.refused ? { data: null, error: world.refused } : { data: { id: 'x1', to: args.p_to, name: world.name, email: 'ama@example.org' }, error: null })
    },
  }),
}))
vi.mock('./supabaseClient', () => ({ supabase: {} }))

interface FileRules {
  sizeOf: (base64: string) => number
  isOneOfOurs: (name: string, base64: string) => boolean
  oneLine: (text: string) => string
}
const [{ sizeOf, isOneOfOurs, oneLine }] = Object.values(import.meta.glob('../../../supabase/functions/export-email/file.ts', { eager: true })) as FileRules[]

let handle: (req: Request) => Promise<Response>
const resend = vi.fn<(url: string, init: RequestInit) => Promise<Response>>()
const logged = vi.spyOn(console, 'error').mockImplementation(() => {})
beforeAll(async () => {
  vi.stubGlobal('Deno', { env: { get: (k: string) => (k === 'REGISTRATION_FROM' ? 'Church <church@example.org>' : 'https://church.test') }, serve: (h: typeof handle) => { handle = h } })
  vi.stubGlobal('fetch', resend)
  const [load] = Object.values(import.meta.glob('../../../supabase/functions/export-email/index.ts'))
  await load()
})
beforeEach(() => {
  Object.assign(world, { user: { id: 'me' }, refused: null, name: 'Ama Owusu', rpc: [] })
  resend.mockReset().mockResolvedValue(new Response('{}'))
  logged.mockClear()
})

const text = (s: string) => base64Of(new TextEncoder().encode(s))
const bytes = (...b: number[]) => base64Of(new Uint8Array([...b, ...new Array<number>(300).fill(7)]))
const CSV = text('Giver,Gifts\r\nAma,3\r\n')
const post = async (body: unknown) => {
  const res = await handle(new Request('https://x.test', { method: 'POST', body: JSON.stringify(body) }))
  return { status: res.status, ...((await res.json()) as { error?: string; ok?: boolean; count?: number }) }
}
const sentBody = () => JSON.parse(resend.mock.calls[0][1].body as string) as { from: string; to: string[]; reply_to: string; subject: string; text: string; html: string; attachments: { filename: string; content: string }[] }

describe('which files are the app’s own', () => {
  it('takes every kind the app makes, by the names it gives them', async () => {
    const xlsx = bytes(0x50, 0x4b, 3, 4)
    const pdf = base64Of(buildPdf({ width: 100, height: 100, rects: [], texts: [] }))
    const at = new Date('2026-12-29T10:00:00Z')
    for (const name of [exportFileName(at), inventoryFileName('Worship & Sound', at), registrationExportFileName('pastors-2026', at), 'purchase-requests.xlsx', 'expense-claims-2026-12-29.xlsx', 'staff-time-sheets-2026-12-22-to-2026-12-28.xlsx']) {
      expect(isOneOfOurs(name, xlsx), name).toBe(true)
    }
    // The tax year has a dash of its own in it.
    for (const name of [`givers-${taxYear(2026).label}.csv`, 'gift-aid-claim-12.csv', 'gift-aid-declarations-2026-12-29.csv']) expect(isOneOfOurs(name, CSV), name).toBe(true)
    expect(isOneOfOurs(`${fileStem('2026-12-29-Malayalam Service', 'dark')}.pdf`, pdf)).toBe(true)
    expect(isOneOfOurs(`${fileStem('2026-12-29-Malayalam Service', 'light')}.jpg`, bytes(0xff, 0xd8, 0xff, 0xe0))).toBe(true)
  })

  it('takes a real CSV, with a byte order mark or without', () => {
    const real = toCsv([['Giver', 'Reference', 'Given 2026–27'], ['Zoë, "Z"', 'RIM-1', '£12.00'], ['=1+1', '-', '']])
    expect(isOneOfOurs('givers.csv', text(real))).toBe(true)
    expect(isOneOfOurs('givers.csv', text(`\ufeff${real}`))).toBe(true)
    expect(isOneOfOurs('givers.csv', text(real.repeat(400)))).toBe(true)
  })

  it('refuses a file that is not what its ending says', () => {
    expect(isOneOfOurs('a.xlsx', CSV)).toBe(false)
    expect(isOneOfOurs('a.pdf', bytes(0x50, 0x4b, 3, 4))).toBe(false)
    expect(isOneOfOurs('a.jpg', text('<svg onload="x()">'))).toBe(false)
    for (const page of ['<html><script>', '  \r\n<!doctype html>', '\ufeff<html>', '\ufeff \n<html>', '%PDF-1.7', 'PK\u0003\u0004', 'MZ\u0090']) expect(isOneOfOurs('a.csv', text(page)), page).toBe(false)
  })

  it('refuses any other ending, and a name that says something', () => {
    for (const name of ['a.exe', 'a.html', 'a.csv.exe', 'a.CSV ', 'csv', '.csv', '', 'invoice.exe.csv', 'Your account is locked.csv', 'visit example.org.csv', '../a.csv', 'a\\b.csv', 'a\r\nBcc: x@example.org.csv', 'a"b.csv', '<b>a.csv', 'a\u202evsc.csv', `${'a'.repeat(156)}.csv`]) {
      expect(isOneOfOurs(name, CSV), name).toBe(false)
    }
  })

  it('refuses what is not base64', () => {
    for (const content of ['', '=', '==', 'abc', 'ab=c', 'a===', '????', `${CSV}\n`, `data:text/csv;base64,${CSV}`]) expect(isOneOfOurs('a.csv', content), content).toBe(false)
  })

  it('knows the size without unpacking it', () => {
    for (const n of [1, 2, 3, 4, 1000]) expect(sizeOf(base64Of(new Uint8Array(n)))).toBe(n)
  })

  it('keeps a name to one line', () => {
    expect(oneLine(' Ama\r\nBcc: x@example.org\u2028\u202e Owusu ')).toBe('Ama Bcc: x@example.org Owusu')
    expect(oneLine('a'.repeat(300))).toHaveLength(100)
  })
})

describe('sending one', () => {
  it('goes to the addresses, from the church, with a reply to whoever sent it', async () => {
    expect(await post({ to: ['a@example.org', 'b@example.org'], name: 'givers.csv', content: CSV })).toEqual({ status: 200, ok: true, count: 2 })
    expect(world.rpc.map((r) => r.fn)).toEqual(['export_email_begin', 'export_email_end'])
    expect(world.rpc[0].args).toEqual({ p_to: ['a@example.org', 'b@example.org'], p_file: 'givers.csv', p_bytes: 20 })
    expect(world.rpc[1].args).toEqual({ p_id: 'x1', p_failed: null })
    expect(sentBody()).toMatchObject({ from: 'Church <church@example.org>', to: ['a@example.org', 'b@example.org'], reply_to: 'ama@example.org', subject: 'givers.csv, from Ama Owusu', attachments: [{ filename: 'givers.csv', content: CSV }] })
  })

  it('takes nothing else the caller says: not the words, the sender or the reply', async () => {
    await post({ to: ['a@example.org'], name: 'givers.csv', content: CSV, from: 'x@evil.test', subject: 'Pay now', html: '<b>Pay</b>', reply_to: 'x@evil.test' })
    expect(resend.mock.calls[0][1].body).not.toMatch(/evil|Pay/)
  })

  it('cannot be given a page or a heading through somebody’s own name', async () => {
    world.name = 'Ama <a href="https://evil.test">\r\nBcc: x@evil.test'
    await post({ to: ['a@example.org'], name: 'givers.csv', content: CSV })
    expect(sentBody().subject).not.toMatch(/[\r\n]/)
    expect(sentBody().html).not.toContain('<a')
  })

  it('takes a file of exactly 10 MB, and not one over', async () => {
    const most = new Uint8Array(EMAIL_LIMIT_BYTES)
    most.set([0x50, 0x4b, 3, 4])
    const body = JSON.stringify({ to: Array.from({ length: 10 }, (_, i) => `${i}${'a'.repeat(240)}@example.org`), name: `${'a'.repeat(155)}.xlsx`, content: base64Of(most) })
    const send = (b: string) => handle(new Request('https://x.test', { method: 'POST', body: b, headers: { 'Content-Length': String(new TextEncoder().encode(b).length) } }))
    expect((await send(body)).status).toBe(200)
    expect(world.rpc[0].args.p_bytes).toBe(EMAIL_LIMIT_BYTES)
    resend.mockClear()
    const over = await handle({ method: 'POST', headers: new Headers({ 'content-length': '13989300' }), json: () => Promise.reject(new Error('it was read')) } as unknown as Request)
    expect(over.status).toBe(413)
    // Said to be small, or not said at all: it is measured again once it is here.
    expect(await post({ to: ['a@example.org'], name: 'a.xlsx', content: 'A'.repeat(14_000_000) })).toMatchObject({ status: 413 })
    expect(resend).not.toHaveBeenCalled()
  }, 30_000)

  it('sends nothing for somebody signed out, or without the right, or over the day’s most', async () => {
    world.user = null
    expect(await post({ to: ['a@example.org'], name: 'givers.csv', content: CSV })).toMatchObject({ status: 401 })
    expect(world.rpc).toEqual([])
    world.user = { id: 'me' }
    world.refused = { code: '42501', message: 'Emailing an export is not open to you.' }
    expect(await post({ to: ['a@example.org'], name: 'givers.csv', content: CSV })).toEqual({ status: 403, error: 'Emailing an export is not open to you.' })
    world.refused = { code: '22023', message: 'You have emailed 30 exports in a day.' }
    expect(await post({ to: ['a@example.org'], name: 'givers.csv', content: CSV })).toEqual({ status: 400, error: 'You have emailed 30 exports in a day.' })
    // Anything else the database says is not for them.
    world.refused = { code: '42883', message: 'function export_email_begin does not exist' }
    expect(await post({ to: ['a@example.org'], name: 'givers.csv', content: CSV })).toEqual({ status: 500, error: 'That could not be checked. Try again.' })
    expect(resend).not.toHaveBeenCalled()
  })

  it('asks for the right shapes', async () => {
    for (const body of [null, {}, { to: 'a@example.org', name: 'a.csv', content: CSV }, { to: [1], name: 'a.csv', content: CSV }, { to: ['a@example.org'], name: 'a.csv' }]) expect(await post(body)).toMatchObject({ status: 400 })
    expect(await post({ to: ['a@example.org'], name: 'a.html', content: CSV })).toEqual({ status: 400, error: 'Only a file the app has made can be emailed.' })
    expect(world.rpc).toEqual([])
  })

  it('writes down why one did not go, and logs no address', async () => {
    resend.mockResolvedValue(new Response('Invalid `to`: a@example.org', { status: 422 }))
    expect(await post({ to: ['a@example.org'], name: 'givers.csv', content: CSV })).toMatchObject({ status: 502 })
    expect(world.rpc[1].args.p_failed).toBe('resend 422: Invalid `to`: a@example.org')
    expect(JSON.stringify(logged.mock.calls)).not.toContain('@')
    expect(logged.mock.calls[0]).toContain('resend 422')
  })
})
