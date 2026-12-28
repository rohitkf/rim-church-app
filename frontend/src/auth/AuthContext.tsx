import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import type { Session } from '@supabase/supabase-js'
import { idleTooLong, noteIdleSignOut, noteUse } from '../lib/idleSignOut'
import { SIGN_OUT_SCOPE } from '../lib/signOutScope'
import { supabase } from '../lib/supabaseClient'
import { errorMessage } from '../lib/errorMessage'
import { profileSchema, userRoleSchema, type Profile, type RoleType, type UserRole } from './types'
import { z } from 'zod'
import { isTeamPreview } from '../lib/viewAs'
import { fetchMyProfileGaps } from '../lib/gettingSetUp'
import { noteSession } from '../lib/clientErrors'
import { holdsASignIn } from '../lib/heldSignIn'
import { forgetRecent } from '../lib/searchRecent'
import { forgetDocumentation } from '../lib/documentation'
import { releasePushDevice } from '../lib/pushDevice'

/**
 * Who an Admin is previewing the app as. The pages, the dock and the
 * buttons follow it; the database does not — every read still carries the
 * Admin's own access, which the banner says out loud.
 */
export type ViewAs =
  | { as: 'church' }
  | { as: 'member'; departmentId: string; departmentName: string }
  | { as: 'head'; departmentId: string; departmentName: string }
  | { as: 'assistant'; departmentId: string; departmentName: string }
  // On the team, and in its Team Coordinator role at every service — the
  // rota decides that for real, one service at a time.
  | { as: 'coordinator'; departmentId: string; departmentName: string }
  // Overwatch on no team of its own (0187).
  | { as: 'overwatch' }
  // A Pastor on no team of its own: reads private prayer requests (0197).
  | { as: 'pastor' }
  // An Admin without the owner's keys — the owner's to take.
  | { as: 'admin' }

const VIEW_AS_KEY = 'rim-view-as'

function readViewAs(): ViewAs | null {
  try {
    const raw = sessionStorage.getItem(VIEW_AS_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as ViewAs
    if (parsed?.as === 'church' || parsed?.as === 'overwatch' || parsed?.as === 'pastor' || parsed?.as === 'admin') return parsed
    if (isTeamPreview(parsed) && parsed.departmentId) return parsed
    return null
  } catch {
    return null
  }
}

interface AuthContextValue {
  session: Session | null
  profile: Profile | null
  roles: UserRole[]
  loading: boolean
  /** Why the session couldn't be read, when it couldn't. */
  authError: string | null
  isAdmin: boolean
  /**
   * Overwatch (0187): sees every team, as an Admin does, and may change
   * almost nothing — what it may do is Settings › Overwatch.
   */
  isOverwatch: boolean
  /**
   * Whether pages show every team rather than the person's own: an Admin
   * or Overwatch. Only for what is drawn, never for what may be changed.
   */
  seesAllTeams: boolean
  /** The single account that owns the app: it alone may take Admin away. */
  isSuperAdmin: boolean
  ownerId: string | null
  hasRole: (role: RoleType, opts?: { departmentId?: string; serviceId?: string }) => boolean
  isDepartmentHead: (departmentId: string) => boolean
  /** Departments this user heads or assists — an Assisting Head has the
   * same authority as the Head for their own team. */
  ledDepartmentIds: string[]
  refreshProfile: () => Promise<void>
  /**
   * The joining form's questions this person has not answered (0276), by
   * its field names. Null until it is known, and when it could not be
   * asked — which is never a reason to shut anybody out. See ProtectedRoute.
   */
  profileGaps?: string[] | null
  signOut: () => Promise<void>
  /** Whether this person may preview the app as somebody else: an Admin, or the owner. */
  canPreview: boolean
  /** The team a Team Coordinator preview coordinates, at every service. */
  previewCoordinates: string | null
  /** The preview in force, if any. */
  viewAs: ViewAs | null
  setViewAs: (next: ViewAs | null) => void
}

/** How long the app may sit on "Loading…" before it has to say something. */
const BOOT_TIMEOUT_MS = 8_000

/** How long what was just read about the person is good for, on the same sign-in token. */
const JUST_READ_MS = 60_000

export const AuthContext = createContext<AuthContextValue | undefined>(undefined)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [profile, setProfile] = useState<Profile | null>(null)
  const [profileGaps, setProfileGaps] = useState<string[] | null>(null)
  const [realRoles, setRoles] = useState<UserRole[]>([])
  // Who owns the app. One account holds it; it decides who may take Admin
  // away, and it can only move by being offered and accepted.
  const [ownerId, setOwnerId] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  // Set when the session couldn't be established at all, so the shell can
  // say so rather than sitting on a spinner.
  const [authError, setAuthError] = useState<string | null>(null)
  // For this tab only: a preview left on should not greet the Admin again
  // tomorrow as a Church Member.
  const [viewAsState, setViewAsState] = useState<ViewAs | null>(readViewAs)

  /*
   * Opening the app is told of the session twice, by getSession and by the
   * listener, and coming back to the tab tells it again. Each used to read
   * all of this again, on a database that small. A new token (signed in, the
   * authenticator's code given, an hour gone) always reads; so does a read
   * that brought nothing back.
   */
  const lastRead = useRef<{ token: string; at: number; done: Promise<void> } | null>(null)

  function loadOnce(from: Session): Promise<void> {
    const last = lastRead.current
    if (last?.token === from.access_token && Date.now() - last.at < JUST_READ_MS) return last.done
    const forget = () => {
      if (lastRead.current === mine) lastRead.current = null
    }
    const done = loadProfileAndRoles(from.user.id).then(
      (found) => {
        if (!found) forget()
      },
      (err: unknown) => {
        forget()
        throw err
      },
    )
    const mine = { token: from.access_token, at: Date.now(), done }
    lastRead.current = mine
    return done
  }

  /** Whose profile and roles are being shown, once they have been read. */
  const readFor = useRef<string | null>(null)

  /** Whether the person's own row came back. */
  async function loadProfileAndRoles(userId: string): Promise<boolean> {
    const [{ data: profileData, error: profileError }, { data: roleData, error: rolesError }, { data: ownerData, error: ownerError }, gaps] = await Promise.all([
      // Your own row, every column, through my_profile() (0126): email,
      // phone and marital status are closed on `profiles` to everybody
      // but the Owner's function (0127), so `select('*')` would be refused.
      supabase.rpc('my_profile').maybeSingle(),
      supabase.from('user_roles').select('id, role_type, department_id, service_id').eq('user_id', userId),
      supabase.from('app_owner').select('user_id').maybeSingle(),
      // Which of the joining form's questions are still blank (0276).
      fetchMyProfileGaps(),
    ])
    setProfileGaps(gaps)

    // A read that failed says nothing about who they are: what was read of this same person stands.
    const known = readFor.current === userId
    if (!ownerError || !known) {
      setOwnerId(
        ownerData && typeof (ownerData as { user_id?: unknown }).user_id === 'string'
          ? (ownerData as { user_id: string }).user_id
          : null,
      )
    }

    const profileResult = profileData ? profileSchema.safeParse(profileData) : null
    if (profileResult && !profileResult.success) {
      console.error('Profile response did not match expected shape:', profileResult.error)
    }
    if (!profileError || !known) setProfile(profileResult?.success ? profileResult.data : null)

    const rolesResult = z.array(userRoleSchema).safeParse(roleData ?? [])
    if (!rolesResult.success) {
      console.error('Roles response did not match expected shape:', rolesResult.error)
    }
    if (!rolesError || !known) setRoles(rolesResult.success ? rolesResult.data : [])
    const found = !!profileData && !!roleData
    if (found) readFor.current = userId
    return found
  }

  useEffect(() => {
    // Whatever happens, the loading screen has to end. A rejected session
    // lookup — the project asleep, DNS gone, a phone that lost signal
    // between the tap and the request — used to leave the app on "Loading…"
    // for ever, with nothing said and nothing to press.
    // A deadline on the session lookup itself, not just on the request it
    // makes. supabase-js serialises its auth work behind an internal queue,
    // so a call that never settles — a storage read that hangs, a queue
    // entry that never drains — takes `.finally` down with it and the
    // loading screen never ends. Racing it means the screen always
    // resolves to something a person can act on.
    let settled = false
    const bootDeadline = window.setTimeout(() => {
      if (settled) return
      settled = true
      setAuthError('The server took too long to answer.')
      setLoading(false)
    }, BOOT_TIMEOUT_MS)

    // Asked once, now, before anything below can count as use: the
    // session the browser kept is announced to the listener further down
    // as soon as it is found, and that announcement must not be what
    // makes a device unused for a month look used a moment ago.
    let stoodIdle = idleTooLong()

    supabase.auth
      .getSession()
      .then(async ({ data: { session }, error }) => {
        // Still held here, and the renewal got no answer: not signed out, so not the sign-in page.
        if (!session && error && holdsASignIn()) throw error
        // A device nobody has used for a month does not open as its owner
        // (lib/idleSignOut): signed out here, before anything is read.
        if (session && stoodIdle) {
          noteIdleSignOut()
          forgetRecent()
          await releasePushDevice(session.user.id)
          await supabase.auth.signOut({ scope: SIGN_OUT_SCOPE }).catch(() => undefined)
          stoodIdle = false
          setSession(null)
          noteSession(false)
          return
        }
        stoodIdle = false
        if (session) noteUse()
        setSession(session)
        noteSession(!!session)
        if (session?.user) return loadOnce(session)
      })
      .catch((err: unknown) => {
        console.error('Could not read the session:', err)
        setAuthError(errorMessage(err, 'Could not reach the server.'))
      })
      .finally(() => {
        settled = true
        window.clearTimeout(bootDeadline)
        setLoading(false)
      })

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      // Signing in, and every quiet renewal of the token, is the app in
      // use. Not while a month's standing idle is still being dealt with.
      if (nextSession && !stoodIdle) noteUse()
      setSession(nextSession)
      // A read refused after this is the session's doing, not the app's (lib/clientErrors).
      noteSession(!!nextSession)
      if (nextSession?.user) {
        // This callback runs while supabase-js holds the lock for the
        // sign-in that triggered it, and every query below needs that same
        // lock to attach the access token. Supabase's own guidance is to
        // make no Supabase call from inside this callback for exactly that
        // reason: where the two do contend, the queries wait on the lock
        // and the lock waits on the callback, and the sign-in promise
        // never settles — no error, nothing failed, it simply never
        // finishes. Deferring to a fresh task lets the lock go first.
        setTimeout(() => {
          void loadOnce(nextSession).catch((err: unknown) => {
            console.error('Could not load the profile:', err)
          })
        }, 0)
      } else {
        lastRead.current = null
        readFor.current = null
        setProfile(null)
        setProfileGaps(null)
        setRoles([])
      }
    })

    return () => {
      window.clearTimeout(bootDeadline)
      subscription.unsubscribe()
    }
  }, [])

  const realIsAdmin = realRoles.some((r) => r.role_type === 'admin')
  const realIsSuperAdmin = !!ownerId && ownerId === session?.user.id
  const canPreview = realIsAdmin || realIsSuperAdmin
  // A preview only ever narrows, and only for somebody allowed to take one.
  // Previewing an Admin is the owner's alone: for an Admin it would be
  // themselves.
  const viewAs = canPreview && (viewAsState?.as !== 'admin' || realIsSuperAdmin) ? viewAsState : null

  function setViewAs(next: ViewAs | null) {
    setViewAsState(next)
    try {
      if (next) sessionStorage.setItem(VIEW_AS_KEY, JSON.stringify(next))
      else sessionStorage.removeItem(VIEW_AS_KEY)
    } catch {
      // Storage refused: the preview still works, it just will not survive a reload.
    }
  }

  // The roles the pages are shown. A Church Member, a Team Member and a
  // Team Coordinator hold none (the coordinator's is the rota's); a Head
  // or an Assisting Head holds the one team being previewed; Overwatch, a
  // Pastor and an Admin hold their one church-wide role, as Volunteers
  // grants them.
  const preview = (role_type: RoleType, department_id: string | null = null): UserRole[] => [
    { id: 'preview', role_type, department_id, service_id: null },
  ]
  const roles: UserRole[] = !viewAs
    ? realRoles
    : viewAs.as === 'admin'
      ? preview('admin')
      : viewAs.as === 'overwatch'
        ? preview('overwatch')
        : viewAs.as === 'pastor'
          ? preview('pastor')
        : viewAs.as === 'head'
          ? preview('department_head', viewAs.departmentId)
          : viewAs.as === 'assistant'
            ? preview('assisting_head', viewAs.departmentId)
            : []
  /** The team a Team Coordinator preview coordinates, at every service. */
  const previewCoordinates = viewAs?.as === 'coordinator' ? viewAs.departmentId : null

  function hasRole(role: RoleType, opts?: { departmentId?: string; serviceId?: string }) {
    return roles.some((r) => {
      if (r.role_type !== role) return false
      if (opts?.departmentId && r.department_id !== opts.departmentId) return false
      if (opts?.serviceId && r.service_id !== opts.serviceId) return false
      return true
    })
  }

  const isAdmin = hasRole('admin')
  const isOverwatch = hasRole('overwatch')
  const seesAllTeams = isAdmin || isOverwatch
  const isSuperAdmin = realIsSuperAdmin && !viewAs

  const ledDepartmentIds = roles
    .filter((r) => r.role_type === 'department_head' || r.role_type === 'assisting_head')
    .map((r) => r.department_id)
    .filter((id): id is string => !!id)

  function isDepartmentHead(departmentId: string) {
    return (
      hasRole('department_head', { departmentId }) || hasRole('assisting_head', { departmentId })
    )
  }

  async function refreshProfile() {
    if (session?.user) await loadProfileAndRoles(session.user.id)
  }

  /*
   * This device only. The library's default ends every session the person
   * has, so signing out of a browser tab also signed them out of the app
   * on their phone — which reads as "it logged me out by itself", and for
   * somebody who has not typed their password since they joined is a
   * locked door (November 2026).
   */
  async function signOut() {
    // What was last chosen from the search is this person's, not the next
    // one's to sign in on this phone (lib/globalSearch).
    forgetRecent()
    forgetDocumentation()
    if (session) await releasePushDevice(session.user.id)
    await supabase.auth.signOut({ scope: SIGN_OUT_SCOPE })
  }

  return (
    <AuthContext.Provider
      value={{
        session,
        profile,
        roles,
        loading,
        authError,
        isAdmin,
        isOverwatch,
        seesAllTeams,
        isSuperAdmin,
        ownerId,
        hasRole,
        isDepartmentHead,
        ledDepartmentIds,
        refreshProfile,
        profileGaps,
        signOut,
        canPreview,
        previewCoordinates,
        viewAs,
        setViewAs,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within an AuthProvider')
  return ctx
}
