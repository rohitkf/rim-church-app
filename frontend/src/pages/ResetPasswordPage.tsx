import { BREACHED_PASSWORD, seenInBreaches } from '../lib/breachedPassword'
import { type FormEvent, useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabaseClient'
import { AuthCard, AuthLabel, authInputClasses, authSubmitClasses } from '../components/AuthCard'
import { errorMessage } from '../lib/errorMessage'
import { PasswordInput } from '../components/PasswordInput'
import { nameProblem, tidyName } from '../lib/personName'
import { passwordChecks, passwordScore, strengthColorClass, strengthLabel } from '../lib/passwordStrength'
import { CheckIcon } from '../components/icons'
import { PutRight, Reason } from '../components/PutRight'
import { usePutRight, type Fault } from '../lib/usePutRight'

function CheckHint({ ok, children }: { ok: boolean; children: string }) {
  return (
    <li className={`flex items-center gap-1.5 ${ok ? 'text-success' : 'text-on-surface-variant'}`}>
      {ok ? (
        <CheckIcon aria-hidden="true" width={14} height={14} className="shrink-0" />
      ) : (
        <span aria-hidden="true" className="flex h-3.5 w-3.5 shrink-0 items-center justify-center">
          <span className="h-1 w-1 rounded-full bg-current" />
        </span>
      )}
      {children}
    </li>
  )
}

/**
 * Where the emailed link lands — for a password somebody has forgotten, and
 * for an invitation, which is the same act at a different moment. Supabase
 * turns either link into a short-lived session as the page loads, and that
 * session is what authorises the change below; the route stays outside
 * ProtectedRoute so it doesn't bounce a signed-in visitor away.
 *
 * An invited person arrives with an account already made for them and no
 * name on it — `inviteUserByEmail` has no name to give. If the inviter did
 * not supply one, this is the single moment that person is guaranteed to be
 * looking at the app, so it asks. Getting it here is the difference between
 * a rota that reads "Grace Mensah" and one with a blank where a name should
 * be, waiting for somebody to notice and go hunting through Profile.
 *
 * The page decides which it is from the profile rather than from the URL:
 * supabase-js strips the token fragment as soon as it has read the session,
 * so `type=invite` is gone by the time React looks. "This profile has no
 * name" is the fact worth acting on anyway — it is true of an invited
 * person, and false of somebody resetting a password ten months in.
 */
export function ResetPasswordPage() {
  const navigate = useNavigate()
  const [ready, setReady] = useState(false)
  const [linkValid, setLinkValid] = useState(false)
  // Null until the profile has been looked at: the form must not flash the
  // wrong wording at somebody while it decides.
  const [needsName, setNeedsName] = useState<boolean | null>(null)
  const [firstName, setFirstName] = useState('')
  const [lastName, setLastName] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [done, setDone] = useState(false)

  // Asked once and then left alone. The auth listener fires again on a token
  // refresh and on the password change itself, and a second read would both
  // wipe what they are halfway through typing and — once the name has just
  // been saved — decide they never needed asking, changing the wording of
  // the page underneath them at the last moment.
  const decided = useRef(false)

  useEffect(() => {
    let cancelled = false

    /** Has this person got a name on file, or did they arrive without one? */
    async function readProfile(userId: string) {
      if (decided.current) return
      const { data } = await supabase
        .from('profiles')
        .select('first_name, last_name')
        .eq('id', userId)
        .maybeSingle()
      if (cancelled || decided.current) return
      const first = (data?.first_name ?? '').trim()
      const last = (data?.last_name ?? '').trim()
      decided.current = true
      setFirstName(first)
      setLastName(last)
      // No row at all is treated as "no name": better to ask than to assume.
      setNeedsName(!first && !last)
    }

    supabase.auth.getSession().then(({ data: { session } }) => {
      if (cancelled) return
      setLinkValid(!!session)
      setReady(true)
      if (session) void readProfile(session.user.id)
    })
    // The session can land a beat after mount, while Supabase parses the
    // recovery token out of the URL.
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (cancelled) return
      if (session) {
        setLinkValid(true)
        void readProfile(session.user.id)
      }
      setReady(true)
    })
    return () => {
      cancelled = true
      subscription.unsubscribe()
    }
  }, [])

  const checks = passwordChecks(password)
  const score = passwordScore(password)
  const passwordsMatch = password === confirmPassword
  const welcoming = needsName === true
  // A first name is asked for, a surname is offered. Blocking somebody out
  // of the app over a surname would be a worse fault than the blank row
  // this is here to prevent.
  const wrong: Fault<'first' | 'last' | 'password' | 'passwordAgain'>[] = []
  if (welcoming) {
    const first = firstName.trim() ? nameProblem(firstName, 'First name') : 'Enter your first name.'
    const last = nameProblem(lastName, 'Last name')
    if (first) wrong.push({ spot: 'first', text: first })
    if (last) wrong.push({ spot: 'last', text: last })
  }
  if (!checks.minLength) wrong.push({ spot: 'password', text: password ? 'The password needs at least 8 characters.' : 'Choose a password.' })
  if (!confirmPassword) wrong.push({ spot: 'passwordAgain', text: 'Enter the password a second time.' })
  else if (!passwordsMatch) wrong.push({ spot: 'passwordAgain', text: 'The two passwords are different. They have to be the same.' })
  const form = usePutRight(wrong)

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setError(null)
    if (!form.check()) return
    setSubmitting(true)
    try {
      // A password already found in other people's breaches is refused
      // before anything is changed (lib/breachedPassword).
      if (await seenInBreaches(password)) {
        setError(BREACHED_PASSWORD)
        return
      }
      // The name goes first. If it fails, nothing has been changed and they
      // can simply try again; the other way round would sign them in
      // nameless, which is the state this exists to prevent.
      if (welcoming) {
        const { data: userData } = await supabase.auth.getUser()
        const id = userData?.user?.id
        if (!id) {
          setError('Your link has expired. Ask for another one.')
          return
        }
        const { error: nameError } = await supabase
          .from('profiles')
          .update({ first_name: tidyName(firstName), last_name: tidyName(lastName) })
          .eq('id', id)
        if (nameError) {
          setError(errorMessage(nameError, 'Could not save your name.'))
          return
        }
      }

      const { error } = await supabase.auth.updateUser({ password })
      if (error) {
        setError(errorMessage(error, "Couldn't reach the server. Check your connection and try again."))
        return
      }
      setDone(true)
    } catch (err: unknown) {
      setError(errorMessage(err, "Couldn't reach the server. Check your connection and try again."))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AuthCard
      title={
        !ready
          ? 'Checking your link…'
          : done
            ? welcoming
              ? 'You’re all set'
              : 'Password updated'
            : !linkValid
              ? 'Link expired'
              : welcoming
                ? 'Welcome — finish setting up'
                : 'Choose a new password'
      }
    >

        {!ready ? (
          <p className="text-body-sm text-on-surface-variant">One moment.</p>
        ) : done ? (
          <>
            <p className="text-body-sm text-on-surface-variant">
              {welcoming
                ? `Good to have you, ${tidyName(firstName) || 'friend'}. You're signed in.`
                : "You're signed in with your new password."}
            </p>
            <button
              onClick={() => navigate('/')}
              className={`mt-6 ${authSubmitClasses}`}
            >
              Go to Dashboard
            </button>
          </>
        ) : !linkValid ? (
          <>
            <p className="text-body-sm text-on-surface-variant">
              This link no longer works. A link lasts a short time and can only be used once.
            </p>
            <p className="mt-3 text-body-sm text-on-surface-variant">
              If it was your invitation to the app, ask whoever invited you to send another. If you were resetting
              your password, request a new link here.
            </p>
            <Link
              to="/forgot-password"
              className={`mt-6 ${authSubmitClasses}`}
            >
              Reset my password
            </Link>
          </>
        ) : (
          <>
            {welcoming && (
              <p className="mb-4 text-body-sm text-on-surface-variant">
                You’ve been invited to the church’s app. Tell us your name and choose a password —
                your name is what the rota and the team lists will show.
              </p>
            )}
            <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
              {welcoming && (
                <>
                  <label ref={form.at('first')} className="flex flex-col gap-2">
                    <AuthLabel required>First name</AuthLabel>
                    <input
                      value={firstName}
                      onChange={(e) => setFirstName(e.target.value)}
                      onBlur={() => setFirstName(tidyName(firstName))}
                      required
                      maxLength={80}
                      autoComplete="given-name"
                      autoFocus
                      placeholder="Grace"
                      className={`${authInputClasses} ${form.of('first') ? 'field-error' : ''}`}
                      {...form.marked('first')}
                    />
                  </label>
                  <Reason id={form.reasonId('first')} text={form.of('first')} className="-mt-2" />
                  <label ref={form.at('last')} className="flex flex-col gap-2">
                    <AuthLabel>Last name</AuthLabel>
                    <input
                      value={lastName}
                      onChange={(e) => setLastName(e.target.value)}
                      onBlur={() => setLastName(tidyName(lastName))}
                      maxLength={80}
                      autoComplete="family-name"
                      placeholder="Mensah"
                      className={`${authInputClasses} ${form.of('last') ? 'field-error' : ''}`}
                      {...form.marked('last')}
                    />
                  </label>
                  <Reason id={form.reasonId('last')} text={form.of('last')} className="-mt-2" />
                </>
              )}

              <label ref={form.at('password')} className="flex flex-col gap-2">
                <AuthLabel required>{welcoming ? 'Choose a password' : 'New password'}</AuthLabel>
                <PasswordInput value={password} onChange={setPassword} required minLength={8} autoComplete="new-password" {...form.marked('password')} />
              </label>
              <Reason id={form.reasonId('password')} text={form.of('password')} className="-mt-2" />

              {password.length > 0 && (
                <div>
                  <div className="flex items-center gap-2">
                    <div className="flex h-1.5 flex-1 gap-1">
                      {[1, 2, 3, 4].map((step) => (
                        <div
                          key={step}
                          className={`flex-1 rounded-full ${score >= step ? strengthColorClass(score) : 'bg-surface-container'}`}
                        />
                      ))}
                    </div>
                    <span className="font-mono text-label-sm text-on-surface-variant">{strengthLabel[score]}</span>
                  </div>
                  <ul className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1 text-label-sm">
                    <CheckHint ok={checks.minLength}>8+ characters</CheckHint>
                    <CheckHint ok={checks.hasUpperLower}>Upper &amp; lower case</CheckHint>
                    <CheckHint ok={checks.hasNumber}>A number</CheckHint>
                    <CheckHint ok={checks.hasSymbol}>A symbol</CheckHint>
                  </ul>
                </div>
              )}

              <label ref={form.at('passwordAgain')} className="flex flex-col gap-2">
                <AuthLabel required>{welcoming ? 'Re-enter password' : 'Re-enter new password'}</AuthLabel>
                <PasswordInput value={confirmPassword} onChange={setConfirmPassword} required autoComplete="new-password" {...form.marked('passwordAgain')} />
              </label>
              <Reason id={form.reasonId('passwordAgain')} text={form.of('passwordAgain')} className="-mt-2" />
              {confirmPassword.length > 0 && !form.of('passwordAgain') && (
                <p className={`-mt-2 font-mono text-label-sm ${passwordsMatch ? 'text-success' : 'text-error'}`}>
                  {passwordsMatch ? 'Passwords match' : 'Passwords don’t match'}
                </p>
              )}

              <PutRight title={welcoming ? 'Not set up yet:' : 'Not changed yet:'} faults={form.faults} onGo={form.goTo} />
              {error && (
                <p className="rounded-[var(--radius-chip)] bg-error-container px-3 py-2 text-body-sm text-on-error-container">
                  {error}
                </p>
              )}
              <button
                type="submit"
                disabled={submitting}
                className="rounded-full bg-primary px-4 py-2.5 text-body-sm font-semibold text-on-primary hover:opacity-90 disabled:opacity-50"
              >
                {submitting
                  ? welcoming
                    ? 'Setting up…'
                    : 'Updating…'
                  : welcoming
                    ? 'Set password and continue'
                    : 'Update password'}
              </button>
            </form>
          </>
        )}
    </AuthCard>
  )
}
