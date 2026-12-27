/*
 * Who may read the documentation: the Owner.
 *
 * The documentation (documentation/, built beside the app into
 * dist/documentation) is plain files, and a plain file answers whoever
 * asks. So every page of it, and its search, is asked for through here
 * first (middleware.js). The app leaves the reader's own sign-in in a
 * cookie only these pages are sent (src/lib/documentation.ts), and the
 * database is asked, as that person, whether they are the Owner: it is the
 * database that says a sign-in is real, so nothing has to be kept here and
 * a handed-over ownership is known within the minute.
 *
 * The styles, scripts and pictures are not asked about: they say nothing
 * by themselves, and a page has dozens.
 */
export const COOKIE = 'rim-documentation'
export const REMEMBER_MS = 60_000
const known = new Map()

/** The part of a sign-in that says whose it is. Not believed until the database has accepted the whole of it. */
function whose(token) {
  try {
    const { sub } = JSON.parse(atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')))
    return /^[0-9a-f-]{36}$/.test(sub) ? sub : null
  } catch {
    return null
  }
}

/**
 * 'yes', 'no', or 'unknown' when the database could not be asked.
 * @param {string} token
 * @param {{ url: string, key: string }} supabase
 */
export async function isOwner(token, supabase, get = fetch, clock = Date.now) {
  const id = whose(token)
  if (!id) return 'no'
  if ((known.get(token) ?? 0) > clock()) return 'yes'
  if (!supabase.url || !supabase.key) return 'unknown'
  try {
    const res = await get(`${supabase.url}/rest/v1/app_owner?select=user_id&user_id=eq.${id}`, {
      headers: { apikey: supabase.key, Authorization: `Bearer ${token}` },
      signal: AbortSignal.timeout(8000),
    })
    if (res.status === 401 || res.status === 403) return 'no'
    if (!res.ok) return 'unknown'
    const rows = await res.json()
    if (!Array.isArray(rows) || rows.length !== 1 || rows[0].user_id !== id) return 'no'
    known.clear()
    known.set(token, clock() + REMEMBER_MS)
    return 'yes'
  } catch {
    return 'unknown'
  }
}

/**
 * Nothing when the page may be read; otherwise what to answer instead.
 * @param {Request} request
 * @returns {Promise<Response | undefined>}
 */
export async function guard(request, supabase, get = fetch, clock = Date.now) {
  const { pathname } = new URL(request.url)
  if (/\.(css|js|webp|svg)$/.test(pathname) && !pathname.includes('/pagefind/')) return undefined
  const token = (request.headers.get('cookie') ?? '').split(/;\s*/).find((c) => c.startsWith(`${COOKIE}=`))?.slice(COOKIE.length + 1)
  const answer = token ? await isOwner(token, supabase, get, clock) : 'no'
  if (answer === 'yes') return undefined
  const headers = { 'Cache-Control': 'no-store' }
  if (answer === 'unknown') return new Response('The documentation could not check who you are just now. Try again in a minute.', { status: 503, headers })
  if (!(request.headers.get('accept') ?? '').includes('text/html')) return new Response(null, { status: 403, headers })
  // Back to the app's own room, which signs the Owner in again and comes straight back; `refused` stops it going round.
  const room = new URL('/settings/documentation', request.url)
  room.searchParams.set('to', pathname)
  if (token) room.searchParams.set('refused', '1')
  return new Response(null, { status: 307, headers: { ...headers, Location: room.pathname + room.search } })
}
