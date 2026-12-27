import { type FormEvent, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { supabase } from '../lib/supabaseClient'
import { AuthCard, AuthLabel, authInputClasses, authSubmitClasses } from '../components/AuthCard'
import { errorMessage } from '../lib/errorMessage'
import { noAnswerText } from '../lib/networkFailure'
import { emailProblem, emailProblemWords } from '../lib/emailAddress'

export function ForgotPasswordPage() {
  // The address they were trying to sign in or sign up with, when they came from there.
  const from = (useLocation().state as { email?: unknown } | null)?.email
  const [email, setEmail] = useState(typeof from === 'string' ? from : '')
  const [sent, setSent] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setError(null)
    // No link can reach an address that cannot be one, and "check your
    // email" would send them to wait for it: said here instead.
    const wrong = emailProblem(email)
    if (wrong) {
      setError(emailProblemWords(wrong))
      return
    }
    setSubmitting(true)
    let error: { message: string } | null = null
    try {
      ;({ error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
        redirectTo: `${window.location.origin}/reset-password`,
      }))
    } catch (err: unknown) {
      // A request that never arrived is not the same as a rejected address,
      // so this one does get reported rather than silently claiming success.
      setError(errorMessage(err, "Couldn't reach the server. Check your connection and try again."))
      setSubmitting(false)
      return
    }
    setSubmitting(false)
    // No signal, a dropped connection: the client hands it back as an error like any other. Nothing was
    // asked for, so nobody is told to wait for it, and it says nothing about whether the address is known.
    const noAnswer = noAnswerText(error)
    if (noAnswer) {
      setError(noAnswer)
      return
    }
    // Deliberately the same outcome whether or not the address is
    // registered: telling a stranger which emails have accounts here is
    // not something a church directory should do.
    if (error && !/rate|limit/i.test(error.message)) {
      setSent(true)
      return
    }
    if (error) {
      setError(error.message)
      return
    }
    setSent(true)
  }

  return (
    <AuthCard
      title={sent ? 'Check your email' : 'Reset your password'}
      footer={
        <Link to="/login" className="font-medium text-accent-blue-soft">
          Back to sign in
        </Link>
      }
    >
      {sent ? (
        <p className="text-body-sm text-on-surface-variant">
          If an account exists for {email.trim()}, we&rsquo;ve sent a link to reset the password.
          Use it soon: it only works for a short time, and once.
        </p>
      ) : (
        <>
          <p className="text-body-sm text-on-surface-variant">
            Enter the email you signed up with and we&rsquo;ll send you a reset link.
          </p>
          <form onSubmit={handleSubmit} className="mt-5 flex flex-col gap-3.5">
            <label className="flex flex-col gap-2">
              <AuthLabel required>Email</AuthLabel>
              <input
                type="email"
                required
                autoComplete="username"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className={authInputClasses}
              />
            </label>
            {error && (
              <p className="rounded-[var(--radius-chip)] bg-error-container px-4 py-3 text-body-sm text-on-error-container">
                {error}
              </p>
            )}
            <button type="submit" disabled={submitting} className={`mt-1.5 ${authSubmitClasses}`}>
              {submitting ? 'Sending…' : 'Send reset link'}
            </button>
          </form>
        </>
      )}
    </AuthCard>
  )
}
