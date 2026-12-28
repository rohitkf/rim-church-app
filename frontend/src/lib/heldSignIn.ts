/**
 * Whether this device holds a sign-in at this moment: yes, no, or null
 * when the storage will not say (a private window that refuses it). The
 * sign-in library keeps it under `sb-<project>-auth-token` and removes it
 * when it finds the session dead.
 */
export function holdsASignIn(): boolean | null {
  try {
    if (typeof localStorage === 'undefined') return null
    for (let i = 0; i < localStorage.length; i += 1) {
      if (/^sb-.+-auth-token$/.test(localStorage.key(i) ?? '')) return true
    }
    return false
  } catch {
    // Storage refused: nothing is held that we can know of.
    return null
  }
}
