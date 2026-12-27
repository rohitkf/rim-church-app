import { supabase } from './supabaseClient'
import { pushTurnedOff, subscribeToPush, unsubscribeFromPush } from './push'

/**
 * Remember this browser so the server can reach it while the app is shut.
 *
 * Permission alone only buys notifications while the app is open; this is
 * the half that makes a phone buzz in a pocket. Safe to call again: the
 * browser hands back the subscription it already has, and the write is an
 * upsert keyed on the endpoint. False when this browser has no push to
 * register (no key in this build, or no PushManager).
 */
export async function registerPushDevice(): Promise<boolean> {
  const subscription = await subscribeToPush()
  if (!subscription?.endpoint) return false
  const { error } = await supabase.rpc('register_push_device', {
    p_endpoint: subscription.endpoint,
    p_p256dh: subscription.keys?.p256dh ?? '',
    p_auth: subscription.keys?.auth ?? '',
  })
  if (error) throw error
  return true
}

/** Whose notifications this device had when they signed out, so signing in again brings them back. */
const AGAIN_KEY = 'rim-push-again'
const RELEASE_MS = 3_000

/**
 * Signing out: this device stops being theirs, so their notifications do
 * not go on arriving on a phone somebody else may be holding. Called
 * before the session ends, because the row is only theirs to delete.
 * Never fails, and never holds the sign-out up for long: a worker that is
 * not there never answers.
 */
export async function releasePushDevice(userId: string): Promise<void> {
  const released = (async () => {
    const endpoint = await unsubscribeFromPush()
    if (!endpoint) return
    localStorage.setItem(AGAIN_KEY, userId)
    await supabase.from('push_subscriptions').delete().eq('endpoint', endpoint)
  })().catch(() => undefined)
  await Promise.race([released, new Promise((done) => setTimeout(done, RELEASE_MS))])
}

/** The same person signed in here again: their notifications come back without being asked for twice. */
export async function resumePushDevice(userId: string): Promise<void> {
  try {
    if (localStorage.getItem(AGAIN_KEY) !== userId || pushTurnedOff()) return
    await registerPushDevice()
    localStorage.removeItem(AGAIN_KEY)
  } catch {
    // Tried again the next time the app opens.
  }
}
