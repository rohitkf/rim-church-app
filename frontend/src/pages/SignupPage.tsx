import { BREACHED_PASSWORD, seenInBreaches } from '../lib/breachedPassword'
import { type FormEvent, useState } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { supabase } from '../lib/supabaseClient'
import { AuthCard, AuthLabel, authInputClasses, authSubmitClasses } from '../components/AuthCard'
import { OneNameBox } from '../components/OneNameBox'
import { errorMessage } from '../lib/errorMessage'
import { useAuth } from '../auth/AuthContext'
import { PasswordInput } from '../components/PasswordInput'
import { CheckEmailDialog } from '../components/CheckEmailDialog'
import { alreadyHasAccount } from '../lib/signInWords'
import { nameProblem, tidyName } from '../lib/personName'
import { emailMeant, emailProblem } from '../lib/emailAddress'
import { mailDomainAccepts, mailDomainProblem } from '../lib/mailDomain'
import { confirmationLanding } from '../lib/authLinks'
import { sameEmail } from '../lib/emailDelivery'
import { ConfirmEmailDialog } from '../components/ConfirmEmailDialog'
import { passwordChecks, passwordScore, strengthColorClass, strengthLabel } from '../lib/passwordStrength'
import { CheckIcon } from '../components/icons'
import { RequiredKey } from '../components/Surface'
import { PutRight, Reason } from '../components/PutRight'
import { usePutRight, type Fault } from '../lib/usePutRight'

type Spot = 'first' | 'last' | 'email' | 'emailAgain' | 'password' | 'passwordAgain'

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

export function SignupPage() {
  const { session } = useAuth()
  const [firstName, setFirstName] = useState('')
  const [lastName, setLastName] = useState('')
  // "I only have one name" (0323): no last name is asked for, and the account is made saying so.
  const [singleName, setSingleName] = useState(false)
  const [email, setEmail] = useState('')
  // Typed a second time, as registering for an event asks (November 2026):
  // a slip is rarely made the same way twice.
  const [emailAgain, setEmailAgain] = useState('')
  // Which of the two boxes has been left, or the form sent: a slip is said then.
  const [emailLeft, setEmailLeft] = useState<{ first?: boolean; again?: boolean }>({})
  // "Is this your email address?" is open, between Sign up and the account.
  const [confirming, setConfirming] = useState(false)
  // The server is being asked whether the address's domain takes mail at
  // all (lib/mailDomain), between Sign up and "Is this your email address?".
  const [checking, setChecking] = useState(false)
  // The address whose domain turned out to take none. Kept as the address,
  // so that changing what is in the box takes the complaint away with it.
  const [noMail, setNoMail] = useState<string | null>(null)
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  // The address the confirmation went to, while the dialog about it is open.
  const [sentTo, setSentTo] = useState<string | null>(null)
  // The address that turned out to have an account already.
  const [taken, setTaken] = useState<string | null>(null)
  // A name is called wrong once its box has been left, or the form sent.
  const [left, setLeft] = useState<{ first?: boolean; last?: boolean }>({})


  // Whether the address can be one at all, and whether the two boxes say the same.
  const emailWrong = email.trim() ? emailProblem(email) : null
  const emailsDiffer = !!email.trim() && !!emailAgain.trim() && !sameEmail(email, emailAgain)
  const emailsAgree = !!emailAgain.trim() && !emailWrong && sameEmail(email, emailAgain)
  // Can be an address, and nothing receives mail where it points: said of
  // the address that was asked about, and of no other.
  const domainDead = !emailWrong && !!noMail && sameEmail(noMail, email)
  const domainMeant = domainDead ? emailMeant(email) : null
  /** Take the address they meant: in the first box, and in the second if the same slip was typed there. */
  const takeMeant = (meant: string) => {
    if (sameEmail(email, emailAgain)) setEmailAgain(meant)
    setEmail(meant)
  }

  const checks = passwordChecks(password)
  const score = passwordScore(password)
  const passwordsMatch = password === confirmPassword

  // Everything that stops an account being made, in the order it stands on
  // the page. The button is never greyed out for any of it: pressed, it says.
  const wrong: Fault<Spot>[] = []
  const say = (spot: Spot, text: string | null | undefined) => void (text && wrong.push({ spot, text }))
  say('first', firstName.trim() ? nameProblem(firstName, 'First name') : 'Enter your first name.')
  if (!singleName) say('last', lastName.trim() ? nameProblem(lastName, 'Last name') : 'Enter your last name, or tick that you only have one name.')
  say('email', email.trim() ? emailWrong?.text : 'Enter your email address.')
  say('emailAgain', !emailAgain.trim() ? 'Enter your email address a second time.' : emailsDiffer ? 'The two email addresses are different. They have to be the same.' : null)
  say('password', !password ? 'Choose a password.' : !checks.minLength ? 'The password needs at least 8 characters.' : null)
  say('passwordAgain', !confirmPassword ? 'Enter the password a second time.' : !passwordsMatch ? 'The two passwords are different. They have to be the same.' : null)
  const form = usePutRight(wrong)
  // A slip is said as its box is left; a box left empty, only once they have tried.
  const firstProblem = form.of('first') ?? (left.first ? nameProblem(firstName, 'First name') : null)
  const lastProblem = form.of('last') ?? (left.last && !singleName ? nameProblem(lastName, 'Last name') : null)
  const emailSaid = form.of('email') ?? (emailLeft.first ? (emailWrong?.text ?? null) : null)
  const againSaid = form.of('emailAgain') ?? (emailLeft.again && emailsDiffer ? 'The two email addresses are different. They have to be the same.' : null)
  // Once they have tried, the list by the button is what is announced, all of it at once.
  const slipRole = form.tried ? undefined : 'alert'

  if (session) return <Navigate to="/" replace />

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setError(null)
    setTaken(null)
    // Saved as a name is written, and refused here with the reason when it
    // is not one: the database would salvage what it could and say nothing.
    const first = tidyName(firstName)
    const last = singleName ? '' : tidyName(lastName)
    setFirstName(first)
    setLastName(last)
    // An address that cannot be one gets no confirmation email, and an
    // account nobody can confirm; nor one typed two ways. Said under the
    // boxes, where they are put right, and listed by the button.
    if (!form.check()) return
    // It can be an address. Whether mail can reach its domain at all is
    // asked next: an account at a domain nobody owns can never be
    // confirmed. Only a definite no stops here; not being able to ask
    // (no signal, a slow answer) stops nobody.
    setChecking(true)
    // And whether the password is one already found in other people's
    // breaches (lib/breachedPassword), asked alongside: the same wait.
    const [accepts, seen] = await Promise.all([mailDomainAccepts(email), seenInBreaches(password)])
    setChecking(false)
    if (accepts === false) {
      setNoMail(email.trim())
      return
    }
    setNoMail(null)
    if (seen) {
      setError(BREACHED_PASSWORD)
      return
    }
    // Not made yet: the address is shown on its own first, and asked about.
    setConfirming(true)
  }

  /** Make the account, once they have said the address is theirs. */
  async function createAccount() {
    const first = tidyName(firstName)
    const last = singleName ? '' : tidyName(lastName)
    setSubmitting(true)
    try {
      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        // Where the link in the email lands is said here, not left to a setting (lib/authLinks).
        options: { emailRedirectTo: confirmationLanding(), data: { first_name: first, last_name: last, ...(singleName ? { single_name: true } : {}) } },
      })
      if (error) {
        setError(errorMessage(error, "Couldn't reach the server. Check your connection and try again."))
        return
      }
      // No account was made and no email sent: say so, rather than "check your email".
      if (alreadyHasAccount(data?.user)) {
        setTaken(email.trim())
        return
      }
      setSentTo(email.trim())
    } catch (err: unknown) {
      setError(errorMessage(err, "Couldn't reach the server. Check your connection and try again."))
    } finally {
      setSubmitting(false)
      // Whatever came of it is said on the form or over it, not behind this.
      setConfirming(false)
    }
  }

  return (
    <AuthCard
      title="Create an account"
      footer={
        <>
          Already have an account?{' '}
          <Link to="/login" className="font-medium text-accent-blue-soft">
            Sign in
          </Link>
          {/* Said before anything is given, not after. */}
          <span className="mt-3 block">
            <Link to="/privacy" className="font-medium text-accent-blue-soft">
              What the app keeps about you
            </Link>
          </span>
        </>
      }
    >
        <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
          <RequiredKey />
          <div className="flex gap-3">
            <label ref={form.at('first')} className="flex min-w-0 flex-1 flex-col gap-2">
              <AuthLabel required>First name</AuthLabel>
              <input
                required
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                onBlur={() => {
                  setFirstName(tidyName(firstName))
                  setLeft((was) => ({ ...was, first: true }))
                }}
                autoComplete="given-name"
                aria-invalid={firstProblem ? true : undefined}
                aria-describedby={firstProblem ? 'signup-first-problem' : undefined}
                className={`${authInputClasses} ${firstProblem ? 'field-error' : ''}`}
              />
            </label>
            <label ref={form.at('last')} className="flex min-w-0 flex-1 flex-col gap-2">
              <AuthLabel required={!singleName}>Last name</AuthLabel>
              <input
                required={!singleName}
                disabled={singleName}
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
                onBlur={() => {
                  setLastName(tidyName(lastName))
                  setLeft((was) => ({ ...was, last: true }))
                }}
                autoComplete="family-name"
                aria-invalid={lastProblem ? true : undefined}
                aria-describedby={lastProblem ? 'signup-last-problem' : undefined}
                className={`${authInputClasses} ${lastProblem ? 'field-error' : ''} disabled:opacity-50`}
              />
            </label>
          </div>
          {/* Outside the labels: words inside one become part of the field's name. */}
          {/* Not everybody has two names (0323): ticked, no last name is asked for. */}
          <OneNameBox
            className="-mt-1"
            checked={singleName}
            onChange={(one) => {
              setSingleName(one)
              if (one) setLastName('')
            }}
          />
          {(firstProblem || lastProblem) && (
            <div role={slipRole} className="-mt-2 flex flex-col gap-1 text-body-sm text-error">
              {firstProblem && <p id="signup-first-problem">{firstProblem}</p>}
              {lastProblem && <p id="signup-last-problem">{lastProblem}</p>}
            </div>
          )}
          <label ref={form.at('email')} className="flex flex-col gap-2">
            <AuthLabel required>Email</AuthLabel>
            <input
              type="email"
              inputMode="email"
              autoComplete="email"
              autoCapitalize="off"
              required
              maxLength={254}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              onBlur={() => setEmailLeft((was) => ({ ...was, first: true }))}
              aria-invalid={emailSaid || domainDead ? true : undefined}
              aria-describedby={emailSaid ? 'signup-email-problem' : domainDead ? 'signup-email-domain' : undefined}
              className={`${authInputClasses} ${emailSaid || domainDead ? 'field-error' : ''}`}
            />
          </label>
          {/* The address is shaped like one, and nothing receives mail at its
              domain: said where it is put right, like every other slip. */}
          {domainDead && (
            <div role="alert" id="signup-email-domain" className="-mt-2 flex flex-col gap-1 text-body-sm">
              <p className="text-error [overflow-wrap:anywhere]">{mailDomainProblem(email)}</p>
              {domainMeant && (
                <p className="text-on-surface [overflow-wrap:anywhere]">
                  Did you mean{' '}
                  <button type="button" onClick={() => takeMeant(domainMeant)} className="tap font-semibold text-accent-blue-soft underline underline-offset-2">
                    {domainMeant}
                  </button>
                  ?
                </p>
              )}
            </div>
          )}
          {/* Outside the label, like the names': why it cannot be an address, and the one they meant. */}
          {emailSaid && (
            <div role={slipRole} id="signup-email-problem" className="-mt-2 flex flex-col gap-1 text-body-sm">
              <p className="text-error">{emailSaid}</p>
              {emailWrong?.meant && (
                <p className="text-on-surface [overflow-wrap:anywhere]">
                  Did you mean{' '}
                  <button type="button" onClick={() => takeMeant(emailWrong.meant!)} className="tap font-semibold text-accent-blue-soft underline underline-offset-2">
                    {emailWrong.meant}
                  </button>
                  ?
                </p>
              )}
            </div>
          )}
          <label ref={form.at('emailAgain')} className="flex flex-col gap-2">
            <AuthLabel required>Confirm email</AuthLabel>
            <input
              type="email"
              inputMode="email"
              autoComplete="off"
              autoCapitalize="off"
              autoCorrect="off"
              spellCheck={false}
              required
              maxLength={254}
              value={emailAgain}
              onChange={(e) => setEmailAgain(e.target.value)}
              onBlur={() => setEmailLeft((was) => ({ ...was, again: true }))}
              aria-invalid={againSaid ? true : undefined}
              aria-describedby={againSaid ? 'signup-email-again-problem' : undefined}
              className={`${authInputClasses} ${againSaid ? 'field-error' : ''}`}
            />
          </label>
          {againSaid ? (
            <p role={slipRole} id="signup-email-again-problem" className="-mt-2 text-body-sm text-error">
              {againSaid}
            </p>
          ) : emailsAgree ? (
            <p className="-mt-2 text-label-md text-accent-green-soft">The same as the one above.</p>
          ) : (
            <p className="-mt-2 text-label-md text-on-surface-faint">Type it again, so a slip in either shows.</p>
          )}
          <label ref={form.at('password')} className="flex flex-col gap-2">
            <AuthLabel required>Password</AuthLabel>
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
                <CheckHint ok={checks.hasUpperLower}>Upper & lower case</CheckHint>
                <CheckHint ok={checks.hasNumber}>A number</CheckHint>
                <CheckHint ok={checks.hasSymbol}>A symbol</CheckHint>
              </ul>
            </div>
          )}

          <label ref={form.at('passwordAgain')} className="flex flex-col gap-2">
            <AuthLabel required>Re-enter password</AuthLabel>
            <PasswordInput value={confirmPassword} onChange={setConfirmPassword} required autoComplete="new-password" {...form.marked('passwordAgain')} />
          </label>
          <Reason id={form.reasonId('passwordAgain')} text={form.of('passwordAgain')} className="-mt-2" />
          {confirmPassword.length > 0 && !form.of('passwordAgain') && (
            <p className={`-mt-2 font-mono text-label-sm ${passwordsMatch ? 'text-success' : 'text-error'}`}>
              {passwordsMatch ? 'Passwords match' : 'Passwords don’t match'}
            </p>
          )}

          <PutRight title="No account made yet:" faults={form.faults} onGo={form.goTo} />
          {error && <p className="rounded-[var(--radius-chip)] bg-error-container px-3 py-2 text-body-sm text-on-error-container">{error}</p>}
          {taken && (
            <div role="alert" className="rounded-[var(--radius-chip)] bg-error-container px-4 py-3 text-body-sm text-on-error-container">
              <p className="font-medium">There&rsquo;s already an account for {taken}.</p>
              <p className="mt-1">Nothing new was made and no email was sent. Sign in with it, or set a new password if you&rsquo;ve forgotten yours.</p>
              <p className="mt-2 flex flex-wrap gap-x-5 gap-y-1">
                <Link to="/login" className="font-semibold underline">
                  Sign in
                </Link>
                <Link to="/forgot-password" state={{ email: taken }} className="font-semibold underline">
                  Reset my password
                </Link>
              </p>
            </div>
          )}
          <button
            type="submit"
            disabled={submitting || checking}
            className={`mt-1.5 ${authSubmitClasses}`}
          >
            {submitting ? 'Creating account…' : checking ? 'Checking the address…' : 'Sign up'}
          </button>
        </form>
      {/* Over the form rather than instead of it: "wrong address" is one tap
          back to what they typed. */}
      {sentTo && <CheckEmailDialog email={sentTo} onClose={() => setSentTo(null)} />}
      {/* The address on its own, to be read, before anything is made
          (components/ConfirmEmailDialog): Yes waits five seconds. */}
      {confirming && (
        <ConfirmEmailDialog
          email={email.trim()}
          confirmLabel="Sign up"
          note="The link to confirm your account is sent here, and nowhere else. Check each letter: one slip and it never arrives."
          busyLabel="Creating account…"
          busy={submitting}
          onConfirm={() => void createAccount()}
          onChange={() => setConfirming(false)}
          // The spelling offered is taken for both boxes: it is one address.
          onUse={(next) => {
            setEmail(next)
            setEmailAgain(next)
          }}
        />
      )}
    </AuthCard>
  )
}
