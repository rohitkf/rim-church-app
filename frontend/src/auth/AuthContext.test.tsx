import { beforeEach, describe, expect, it, vi } from 'vitest'
import { act, render, screen, waitFor } from '@testing-library/react'
import { AuthProvider, useAuth } from './AuthContext'

const mockSession = {
  user: { id: 'user-1' },
  access_token: 'token',
}

const mockRoles = [
  { id: 'r1', role_type: 'department_head', department_id: 'dept-media', service_id: null },
  { id: 'r2', role_type: 'assisting_head', department_id: 'dept-worship', service_id: null },
]

const mockProfile = {
  id: 'user-1',
  first_name: 'Sarah',
  last_name: 'Jenkins',
  dob: null,
  email: 's@x.com',
  phone: null,
  avatar_url: null,
}

// Lets one test make the session lookup fail the way a sleeping project or
// a dropped connection would.
const control = vi.hoisted(() => ({
  getSession: () => Promise.resolve({ data: { session: null as unknown }, error: null as unknown }),
  // Captures the callback the provider hands to onAuthStateChange, so a
  // test can fire it the way supabase-js does — from inside its auth lock.
  authCallback: null as null | ((event: string, session: unknown) => void),
  queriedTables: [] as string[],
  signOuts: [] as unknown[],
  /** What signing out did, in order. */
  leaving: [] as string[],
  release: () => Promise.resolve(),
  ownerId: null as string | null,
  profileMissing: false,
  /** Every read of who somebody is fails, as one with no answer does. */
  readsFail: false,
}))

vi.mock('../lib/supabaseClient', () => {
  function chain(found: unknown) {
    const error = control.readsFail ? { message: 'TypeError: Failed to fetch' } : null
    const result = error ? null : found
    const builder: Record<string, unknown> = {}
    const self = () => builder
    builder.select = self
    builder.eq = self
    builder.single = () => Promise.resolve({ data: result, error })
    builder.maybeSingle = () => Promise.resolve({ data: result, error })
    builder.then = (resolve: (v: unknown) => void) => resolve({ data: result, error })
    return builder
  }

  return {
    supabase: {
      auth: {
        getSession: () => control.getSession(),
        onAuthStateChange: (cb: (event: string, session: unknown) => void) => {
          control.authCallback = cb
          return { data: { subscription: { unsubscribe: () => {} } } }
        },
        signOut: (options?: unknown) => {
          control.signOuts.push(options)
          control.leaving.push('signed out')
          return Promise.resolve({ error: null })
        },
      },
      rpc: (fn: string) => {
        control.queriedTables.push(fn === 'my_profile' ? 'profiles' : fn)
        return chain(fn === 'my_profile' && !control.profileMissing ? mockProfile : null)
      },
      from: (table: string) => {
        control.queriedTables.push(table)
        if (table === 'profiles') return chain(mockProfile)
        // The app asks who owns it at sign-in; nobody does, in these tests.
        if (table === 'app_owner') return chain(control.ownerId ? { user_id: control.ownerId } : null)
        return chain(mockRoles)
      },
    },
  }
})

vi.mock('../lib/pushDevice', () => ({
  releasePushDevice: (id: string) => {
    control.leaving.push(`let go of ${id}`)
    return control.release()
  },
}))

function Probe() {
  const { loading, profile, isAdmin, hasRole, isDepartmentHead } = useAuth()
  if (loading) return <div>loading</div>
  return (
    <div>
      <div data-testid="name">{profile?.first_name}</div>
      <div data-testid="is-admin">{String(isAdmin)}</div>
      <div data-testid="head-of-media">{String(isDepartmentHead('dept-media'))}</div>
      <div data-testid="head-of-worship">{String(isDepartmentHead('dept-worship'))}</div>
      <div data-testid="head-of-audio">{String(isDepartmentHead('dept-audio'))}</div>
      <div data-testid="any-dept-head">{String(hasRole('department_head'))}</div>
    </div>
  )
}

beforeEach(() => {
  control.getSession = () => Promise.resolve({ data: { session: mockSession }, error: null })
  control.authCallback = null
  control.queriedTables = []
  control.signOuts = []
  control.leaving = []
  control.profileMissing = false
  control.readsFail = false
  localStorage.clear()
})

describe('AuthContext role checks', () => {
  it('derives per-department permission checks from the loaded roles', async () => {
    render(
      <AuthProvider>
        <Probe />
      </AuthProvider>,
    )

    await waitFor(() => expect(screen.getByTestId('name')).toHaveTextContent('Sarah'))

    // department_head on dept-media -> full head rights there
    expect(screen.getByTestId('head-of-media')).toHaveTextContent('true')
    // assisting_head on dept-worship also counts as "department head or assisting" for gating
    expect(screen.getByTestId('head-of-worship')).toHaveTextContent('true')
    // no role at all on dept-audio
    expect(screen.getByTestId('head-of-audio')).toHaveTextContent('false')
    // not an admin
    expect(screen.getByTestId('is-admin')).toHaveTextContent('false')
    // hasRole with no scope opts matches on role_type alone, regardless of department
    expect(screen.getByTestId('any-dept-head')).toHaveTextContent('true')
  })
})

describe('when the session cannot be read at all', () => {
  it('is not signed out when the sign-in is still held here and only its renewal got no answer', async () => {
    const noAnswer = { name: 'AuthRetryableFetchError', message: 'Failed to fetch' }
    control.getSession = () => Promise.resolve({ data: { session: null }, error: noAnswer })
    function ErrorProbe() {
      const { loading, authError } = useAuth()
      return <div data-testid="said">{loading ? 'loading' : (authError ?? 'signed out')}</div>
    }
    const show = () =>
      render(
        <AuthProvider>
          <ErrorProbe />
        </AuthProvider>,
      )
    localStorage.setItem('sb-example-auth-token', '{}')
    const { unmount } = show()
    await waitFor(() => expect(screen.getByTestId('said')).toHaveTextContent('Could not reach the server.'))
    unmount()
    // Nothing held: they are signed out, and the sign-in page is right.
    localStorage.clear()
    show()
    await waitFor(() => expect(screen.getByTestId('said')).toHaveTextContent('signed out'))
  })

  it('stops loading and reports why, instead of spinning for ever', async () => {
    // A sleeping Supabase project, dead DNS, a phone that lost signal
    // between the tap and the request. Whatever the cause, the app has to
    // come out of its loading state and say something.
    control.getSession = () => Promise.reject({ message: 'Failed to fetch' })

    function ErrorProbe() {
      const { loading, authError, session } = useAuth()
      return (
        <div>
          <div data-testid="loading">{String(loading)}</div>
          <div data-testid="error">{authError ?? ''}</div>
          <div data-testid="session">{String(!!session)}</div>
        </div>
      )
    }

    render(
      <AuthProvider>
        <ErrorProbe />
      </AuthProvider>,
    )

    await waitFor(() => expect(screen.getByTestId('loading')).toHaveTextContent('false'))
    // In words, not the browser's: "Failed to fetch" tells nobody what to do next.
    expect(screen.getByTestId('error')).toHaveTextContent('Could not reach the server. Check your connection and try again.')
    expect(screen.getByTestId('session')).toHaveTextContent('false')
  })
})

describe('when the session lookup never comes back at all', () => {
  it('ends the loading screen on a deadline rather than hanging for ever', async () => {
    // Not a rejection — a promise that simply never settles. supabase-js
    // serialises its auth work behind an internal queue, so one call that
    // never finishes takes the `.finally` with it and the app sits on
    // "Loading…" with nothing to press. The deadline is what turns that
    // into a screen a person can act on.
    vi.useFakeTimers()
    control.getSession = () => new Promise(() => {})

    function StuckProbe() {
      const { loading, authError } = useAuth()
      return (
        <div>
          <div data-testid="loading">{String(loading)}</div>
          <div data-testid="error">{authError ?? ''}</div>
        </div>
      )
    }

    render(
      <AuthProvider>
        <StuckProbe />
      </AuthProvider>,
    )

    expect(screen.getByTestId('loading')).toHaveTextContent('true')
    await act(async () => {
      vi.advanceTimersByTime(8_000)
    })

    expect(screen.getByTestId('loading')).toHaveTextContent('false')
    expect(screen.getByTestId('error')).toHaveTextContent('took too long')
    vi.useRealTimers()
  })
})

describe('the auth state callback', () => {
  it('never queries from inside it, which would deadlock the client', async () => {
    // supabase-js runs this callback while holding the lock that every
    // query needs to attach the access token, and its own guidance is to
    // make no Supabase call from inside it. Where the two contend the
    // sign-in promise never settles: nothing throws, it just never
    // finishes, so only keeping this shape prevents it.
    render(
      <AuthProvider>
        <Probe />
      </AuthProvider>,
    )
    await waitFor(() => expect(control.authCallback).not.toBeNull())

    control.queriedTables = []
    control.authCallback!('SIGNED_IN', { ...mockSession, access_token: 'a new sign-in' })

    // Synchronously after the callback: nothing may have been asked for.
    expect(control.queriedTables).toEqual([])

    // On a later task it catches up, so the profile still loads.
    await waitFor(() => expect(control.queriedTables).toContain('profiles'))
  })

  it('clears the profile immediately on sign-out, which needs no query', async () => {
    render(
      <AuthProvider>
        <Probe />
      </AuthProvider>,
    )
    await waitFor(() => expect(screen.getByTestId('name')).toHaveTextContent('Sarah'))

    control.queriedTables = []
    control.authCallback!('SIGNED_OUT', null)
    expect(control.queriedTables).toEqual([])
    await waitFor(() => expect(screen.getByTestId('name')).toBeEmptyDOMElement())
  })
})

describe('reading who the person is', () => {
  const reads = () => control.queriedTables.filter((t) => t === 'profiles').length

  async function open() {
    render(
      <AuthProvider>
        <Probe />
      </AuthProvider>,
    )
    // What supabase-js does as soon as it is listened to.
    act(() => control.authCallback!('INITIAL_SESSION', mockSession))
    await waitFor(() => expect(screen.getByTestId('name')).toHaveTextContent('Sarah'))
    await act(() => new Promise((r) => setTimeout(r, 5)))
  }
  const told = async (event: string, session: unknown) => {
    act(() => control.authCallback!(event, session))
    await act(() => new Promise((r) => setTimeout(r, 5)))
  }

  it('happens once when the app opens, though the session is told of twice', async () => {
    await open()
    expect(reads()).toBe(1)
    expect(control.queriedTables.filter((t) => t === 'user_roles')).toHaveLength(1)
    await told('SIGNED_IN', mockSession)
    expect(reads()).toBe(1)
  })

  it('happens again for a new token, after a minute, and for whoever signs in next', async () => {
    await open()
    await told('MFA_CHALLENGE_VERIFIED', { ...mockSession, access_token: 'with the code given' })
    expect(reads()).toBe(2)
    const now = vi.spyOn(Date, 'now').mockReturnValue(Date.now() + 61_000)
    await told('SIGNED_IN', { ...mockSession, access_token: 'with the code given' })
    now.mockRestore()
    expect(reads()).toBe(3)
    await told('SIGNED_OUT', null)
    await told('SIGNED_IN', mockSession)
    expect(reads()).toBe(4)
    expect(screen.getByTestId('name')).toHaveTextContent('Sarah')
  })

  it('keeps who they are when a later read gets no answer, and never carries it over to somebody else', async () => {
    await open()
    expect(screen.getByTestId('head-of-media')).toHaveTextContent('true')
    control.readsFail = true
    await told('TOKEN_REFRESHED', { ...mockSession, access_token: 'renewed' })
    expect(screen.getByTestId('name')).toHaveTextContent('Sarah')
    expect(screen.getByTestId('head-of-media')).toHaveTextContent('true')
    await told('SIGNED_IN', { user: { id: 'user-2' }, access_token: 'theirs' })
    expect(screen.getByTestId('name')).toBeEmptyDOMElement()
    expect(screen.getByTestId('head-of-media')).toHaveTextContent('false')
  })

  it('happens again when the last one brought nothing back', async () => {
    control.profileMissing = true
    render(
      <AuthProvider>
        <Probe />
      </AuthProvider>,
    )
    await waitFor(() => expect(screen.getByTestId('is-admin')).toBeInTheDocument())
    expect(reads()).toBe(1)
    control.profileMissing = false
    await told('SIGNED_IN', mockSession)
    expect(reads()).toBe(2)
    expect(screen.getByTestId('name')).toHaveTextContent('Sarah')
  })
})

describe('an Admin previewing the app as somebody else', () => {
  function PreviewProbe() {
    const { loading, isAdmin, canPreview, viewAs, setViewAs, isDepartmentHead, ledDepartmentIds } =
      useAuth()
    if (loading) return <div>loading</div>
    return (
      <div>
        <div data-testid="is-admin">{String(isAdmin)}</div>
        <div data-testid="can-preview">{String(canPreview)}</div>
        <div data-testid="view-as">{viewAs?.as ?? 'none'}</div>
        <div data-testid="led">{ledDepartmentIds.join(',')}</div>
        <div data-testid="head-of-audio">{String(isDepartmentHead('dept-audio'))}</div>
        <button onClick={() => setViewAs({ as: 'church' })}>church</button>
        <button
          onClick={() =>
            setViewAs({ as: 'head', departmentId: 'dept-audio', departmentName: 'Audio' })
          }
        >
          head
        </button>
        <button onClick={() => setViewAs(null)}>exit</button>
      </div>
    )
  }

  beforeEach(() => {
    sessionStorage.clear()
    mockRoles.push({ id: 'r9', role_type: 'admin', department_id: null, service_id: null } as never)
    return () => {
      mockRoles.pop()
    }
  })

  it('narrows what the pages are told, and puts it back on exit', async () => {
    render(
      <AuthProvider>
        <PreviewProbe />
      </AuthProvider>,
    )
    await waitFor(() => expect(screen.getByTestId('is-admin')).toHaveTextContent('true'))
    expect(screen.getByTestId('can-preview')).toHaveTextContent('true')

    act(() => screen.getByText('church').click())
    expect(screen.getByTestId('is-admin')).toHaveTextContent('false')
    expect(screen.getByTestId('led')).toHaveTextContent('')
    // Still allowed to leave the preview it is in.
    expect(screen.getByTestId('can-preview')).toHaveTextContent('true')

    act(() => screen.getByText('head').click())
    expect(screen.getByTestId('is-admin')).toHaveTextContent('false')
    expect(screen.getByTestId('led')).toHaveTextContent('dept-audio')
    expect(screen.getByTestId('head-of-audio')).toHaveTextContent('true')

    act(() => screen.getByText('exit').click())
    expect(screen.getByTestId('is-admin')).toHaveTextContent('true')
    expect(screen.getByTestId('view-as')).toHaveTextContent('none')
  })

  it('previews Overwatch as the role alone: every team seen, no team led, no Admin', async () => {
    function OverwatchProbe() {
      const { loading, isAdmin, isOverwatch, seesAllTeams, ledDepartmentIds, setViewAs } = useAuth()
      if (loading) return <div>loading</div>
      return (
        <div>
          <div data-testid="out">{`${isAdmin}|${isOverwatch}|${seesAllTeams}|${ledDepartmentIds.length}`}</div>
          <button onClick={() => setViewAs({ as: 'overwatch' })}>overwatch</button>
        </div>
      )
    }
    render(
      <AuthProvider>
        <OverwatchProbe />
      </AuthProvider>,
    )
    await waitFor(() => expect(screen.getByTestId('out')).toHaveTextContent('true|false|true|'))
    act(() => screen.getByText('overwatch').click())
    expect(screen.getByTestId('out')).toHaveTextContent('false|true|true|0')
    // And it survives a reload, as the other previews do.
    expect(JSON.parse(sessionStorage.getItem('rim-view-as')!)).toEqual({ as: 'overwatch' })
  })

  function RolesProbe() {
    const { loading, isAdmin, isSuperAdmin, ledDepartmentIds, hasRole, previewCoordinates, viewAs, setViewAs } =
      useAuth()
    if (loading) return <div>loading</div>
    return (
      <div>
        <div data-testid="out">
          {[
            viewAs?.as ?? 'none',
            isAdmin,
            isSuperAdmin,
            ledDepartmentIds.join(','),
            hasRole('assisting_head', { departmentId: 'dept-audio' }),
            hasRole('department_head', { departmentId: 'dept-audio' }),
            previewCoordinates ?? '-',
          ].join('|')}
        </div>
        <button onClick={() => setViewAs({ as: 'assistant', departmentId: 'dept-audio', departmentName: 'Audio' })}>
          assistant
        </button>
        <button onClick={() => setViewAs({ as: 'coordinator', departmentId: 'dept-audio', departmentName: 'Audio' })}>
          coordinator
        </button>
        <button onClick={() => setViewAs({ as: 'admin' })}>admin</button>
      </div>
    )
  }

  it('previews an Assisting Head as assisting, not heading, the one team', async () => {
    render(
      <AuthProvider>
        <RolesProbe />
      </AuthProvider>,
    )
    await waitFor(() => expect(screen.getByTestId('out')).toHaveTextContent(/^none\|true/))
    act(() => screen.getByText('assistant').click())
    expect(screen.getByTestId('out')).toHaveTextContent('assistant|false|false|dept-audio|true|false|-')
  })

  it('previews a Team Coordinator as leading nothing, and coordinating the one team', async () => {
    render(
      <AuthProvider>
        <RolesProbe />
      </AuthProvider>,
    )
    await waitFor(() => expect(screen.getByTestId('out')).toHaveTextContent(/^none\|true/))
    act(() => screen.getByText('coordinator').click())
    expect(screen.getByTestId('out')).toHaveTextContent('coordinator|false|false||false|false|dept-audio')
  })

  it('previews an Admin for the owner, without the owner’s keys', async () => {
    control.ownerId = 'user-1'
    render(
      <AuthProvider>
        <RolesProbe />
      </AuthProvider>,
    )
    await waitFor(() => expect(screen.getByTestId('out')).toHaveTextContent(/^none\|true\|true/))
    act(() => screen.getByText('admin').click())
    expect(screen.getByTestId('out')).toHaveTextContent('admin|true|false||false|false|-')
    control.ownerId = null
  })

  it('does not let an Admin who is not the owner preview an Admin', async () => {
    render(
      <AuthProvider>
        <RolesProbe />
      </AuthProvider>,
    )
    await waitFor(() => expect(screen.getByTestId('out')).toHaveTextContent(/^none\|true\|false/))
    act(() => screen.getByText('admin').click())
    // The request is refused: still themselves.
    expect(screen.getByTestId('out')).toHaveTextContent(/^none\|true\|false/)
  })
})

describe('somebody who is not an Admin', () => {
  it('cannot be put into a preview, even by a stored one', async () => {
    sessionStorage.setItem('rim-view-as', JSON.stringify({ as: 'church' }))
    function Probe2() {
      const { loading, canPreview, viewAs, ledDepartmentIds } = useAuth()
      if (loading) return <div>loading</div>
      return (
        <div data-testid="out">{`${canPreview}|${viewAs?.as ?? 'none'}|${ledDepartmentIds.length}`}</div>
      )
    }
    render(
      <AuthProvider>
        <Probe2 />
      </AuthProvider>,
    )
    await waitFor(() => expect(screen.getByTestId('out')).toHaveTextContent('false|none|2'))
    sessionStorage.clear()
  })
})

describe('signing out', () => {
  it('ends the session on this device only, never the person’s other devices', async () => {
    function SignOutProbe() {
      const { loading, signOut } = useAuth()
      return loading ? <div>loading</div> : <button onClick={() => void signOut()}>out</button>
    }
    render(
      <AuthProvider>
        <SignOutProbe />
      </AuthProvider>,
    )
    const button = await screen.findByRole('button', { name: 'out' })
    await act(async () => {
      button.click()
    })
    // The library's default is every session the person has: signing out of
    // a browser tab then signs them out of the app on their phone as well.
    expect(control.signOuts).toEqual([{ scope: 'local' }])
    // While the session is still theirs: the phone they leave behind stops showing their notifications.
    expect(control.leaving).toEqual(['let go of user-1', 'signed out'])
  })
})
