import { holdsASignIn } from './heldSignIn'

/**
 * Nobody who is signed in is ever asked for as a stranger.
 *
 * A sign-in is renewed about once an hour. When a renewal fails for want
 * of an answer, the library keeps the sign-in, remembers the failure for a
 * minute, and until then says there is no session; its client then sends
 * every request with the app's public key alone. The database answers a
 * stranger: refusals and empty lists, on a page that says who is signed in
 * (one phone, 27 December 2026: about 130 refused reads in twenty seconds).
 *
 * So a request about to go out as a stranger, from a device that holds a
 * sign-in, waits for the renewal to be tried again. With an answer it goes
 * as the person; without one it fails as any request with no answer does,
 * which the pages already know how to say. A device that holds no sign-in,
 * and the sign-in calls themselves, pass straight through.
 */

/** How soon after a failed renewal it is worth trying another. */
const TRY_AGAIN_AFTER_MS = 3_000
/** How long the library keeps a failure (REFRESH_FAILURE_COOLDOWN_MS); signedInFetch.test.ts holds it to that. */
const FAILURE_KEPT_MS = 60_000

export interface SignInClient {
  getSession: () => Promise<{ data: { session: { access_token: string } | null } }>
}
/** Not in the library's types. The test runs the real library, and fails if it is ever renamed. */
type RemembersFailure = { lastRefreshFailure?: { expiresAt: number } | null }

export function signedInFetch(baseFetch: typeof fetch, publicKey: string, client: () => SignInClient): typeof fetch {
  // One attempt at a time, and the one answer for every request waiting on it.
  let renewing: Promise<string | null> | null = null

  const renew = async (): Promise<string | null> => {
    const auth = client() as SignInClient & RemembersFailure
    const failed = auth.lastRefreshFailure
    if (failed && failed.expiresAt - Date.now() > FAILURE_KEPT_MS - TRY_AGAIN_AFTER_MS) return null
    auth.lastRefreshFailure = null
    const { data } = await auth.getSession()
    return data.session?.access_token ?? null
  }

  return async (input, init) => {
    const headers = new Headers(init?.headers)
    const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url
    if (headers.get('Authorization') !== `Bearer ${publicKey}` || url.includes('/auth/v1/') || holdsASignIn() !== true) {
      return baseFetch(input, init)
    }
    renewing ??= renew().finally(() => {
      renewing = null
    })
    const token = await renewing
    if (token) {
      headers.set('Authorization', `Bearer ${token}`)
      return baseFetch(input, { ...init, headers })
    }
    // Ended for good while this waited: they are a stranger now, and the app is told so.
    if (holdsASignIn() !== true) return baseFetch(input, init)
    // Chromium's own words for no answer, so everything that knows a lost connection knows this (lib/networkFailure).
    throw new TypeError('Failed to fetch: the sign-in could not be renewed.')
  }
}
