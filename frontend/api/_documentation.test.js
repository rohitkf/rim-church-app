import { describe, expect, it, vi } from 'vitest'
import { COOKIE, REMEMBER_MS, guard } from './_documentation.js'

const OWNER = '11111111-1111-4111-8111-111111111111'
const supabase = { url: 'https://db.test', key: 'anon' }
let n = 0
/** A sign-in nobody has seen yet, so nothing is remembered from the test before. */
const token = (sub = OWNER) => `h.${btoa(JSON.stringify({ sub, n: ++n }))}.s`
const ask = (path, { cookie, accept = 'text/html' } = {}) => new Request(`https://app.test${path}`, { headers: { accept, ...(cookie ? { cookie: `other=1; ${COOKIE}=${cookie}` } : {}) } })
const says = (status, rows) => vi.fn(async () => new Response(JSON.stringify(rows), { status }))

describe('who may read the documentation', () => {
  it('lets the Owner in, asking the database as them', async () => {
    const t = token(), get = says(200, [{ user_id: OWNER }])
    expect(await guard(ask('/documentation/screens/calendar.html', { cookie: t }), supabase, get)).toBeUndefined()
    expect(get.mock.calls[0][0]).toBe(`https://db.test/rest/v1/app_owner?select=user_id&user_id=eq.${OWNER}`)
    expect(get.mock.calls[0][1].headers.Authorization).toBe(`Bearer ${t}`)
  })

  it('sends anybody else to the room in Settings, once', async () => {
    const nobody = await guard(ask('/documentation/'), supabase, says(200, []))
    expect(nobody.status).toBe(307)
    expect(nobody.headers.get('location')).toBe('/settings/documentation?to=%2Fdocumentation%2F')
    const member = await guard(ask('/documentation/data/privacy.html', { cookie: token() }), supabase, says(200, []))
    expect(member.headers.get('location')).toContain('refused=1')
  })

  it('refuses a sign-in the database does not accept, or that is not one', async () => {
    expect((await guard(ask('/documentation/', { cookie: token() }), supabase, says(401, {}))).status).toBe(307)
    const get = says(200, [{ user_id: OWNER }])
    for (const bad of ['nonsense', 'a.b.c', token('*'), token('x&user_id=not.is.null')]) expect((await guard(ask('/documentation/', { cookie: bad }), supabase, get)).status).toBe(307)
    expect(get).not.toHaveBeenCalled()
  })

  it('guards the search as well, and lets styles, scripts and pictures by', async () => {
    const get = says(200, [])
    for (const path of ['/documentation/pagefind/pagefind.js', '/documentation/pagefind/index/en_1.pf_index', '/documentation/sitemap.xml']) {
      expect((await guard(ask(path, { accept: '*/*' }), supabase, get)).status, path).toBe(403)
    }
    expect(await guard(ask('/documentation/shots/rota-phone.webp', { accept: 'image/*' }), supabase, get)).toBeUndefined()
  })

  it('says so when the database cannot be asked, and does not let anybody in', async () => {
    expect((await guard(ask('/documentation/', { cookie: token() }), supabase, says(500, {}))).status).toBe(503)
    expect((await guard(ask('/documentation/', { cookie: token() }), supabase, () => Promise.reject(new Error('down')))).status).toBe(503)
  })

  it('asks once a minute, not once a file', async () => {
    const t = token(), get = says(200, [{ user_id: OWNER }])
    let now = 0
    for (const at of [0, 1000, REMEMBER_MS - 1, REMEMBER_MS + 1]) { now = at; await guard(ask('/documentation/', { cookie: t }), supabase, get, () => now) }
    expect(get).toHaveBeenCalledTimes(2)
  })
})
