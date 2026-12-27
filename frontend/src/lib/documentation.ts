import { supabase } from './supabaseClient'

/*
 * The documentation of the app (documentation/, served at /documentation/)
 * is a site of plain files, and plain files know nobody. The reader's own
 * sign-in goes with each request for one in a cookie sent to that address
 * alone, and the server asks the database whether it is the Owner's
 * (api/_documentation.js). It lasts no longer than the sign-in itself.
 */
const COOKIE = 'rim-documentation'
const HOME = '/documentation/'

function setCookie(value: string, seconds: number) {
  const secure = window.location.protocol === 'https:' ? '; Secure' : ''
  document.cookie = `${COOKIE}=${value}; Path=/documentation; Max-Age=${seconds}; SameSite=Strict${secure}`
}

/** The page asked for, when it is one of the documentation's; its front page otherwise. */
export function documentationPage(to: string | null): string {
  return to && /^\/documentation\/[\w./-]*$/.test(to) ? to : HOME
}

/** Lets this browser read the documentation until the sign-in is due for renewal. */
export async function allowDocumentation(): Promise<void> {
  const { data, error } = await supabase.auth.getSession()
  if (error) throw error
  if (!data.session) throw new Error('Sign in again to open the documentation.')
  const left = Math.floor((data.session.expires_at ?? 0) - Date.now() / 1000)
  setCookie(data.session.access_token, Math.max(60, left))
}

/** Signing out takes it with it. */
export function forgetDocumentation() {
  setCookie('', 0)
}
