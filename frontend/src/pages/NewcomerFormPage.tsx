import { type FormEvent, useEffect, useRef, useState } from 'react'
import { useParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { Confetti } from '../components/Confetti'
import { NewcomerPhones } from '../components/NewcomerPhones'
import { NewcomerQuestions } from '../components/NewcomerQuestions'
import { PublicNothing, PublicShell } from '../components/PublicShell'
import { PutRight, Reason, Refused } from '../components/PutRight'
import { Select } from '../components/Select'
import { ActionButton, Field, FieldGroup, RequiredKey, Tile, inputClasses } from '../components/Surface'
import { YesNoSwitch } from '../components/YesNoSwitch'
import { humanError } from '../lib/humanError'
import {
  BLANK_ANSWERS,
  FRIEND,
  MOST,
  NEWCOMER_FORM_KEY,
  OTHER,
  answerFaults,
  fetchFormView,
  heardChoices,
  heardLabel,
  submitForm,
  type FormView,
  type NewcomerAnswers,
  type PhoneStates,
} from '../lib/newcomers'
import { usePutRight } from '../lib/usePutRight'

/** How long the welcome stays up on a phone that is to be handed back, before the form is there again by itself. */
export const WELCOME_SECONDS = 8

/**
 * The newcomers' form (0460), outside the app's own frame: somebody new to
 * the church fills it in on a phone that was handed to them, or on their
 * own from the church's QR code.
 *
 * The Owner, 30 December 2026: "They just see the registration page and
 * they fill in the details. Once they submit, have like an animation that
 * says WELCOME TO REHOBOTH ... And then they give it back to the
 * volunteers. They refresh the link in the browser and it opens the form
 * again." So nothing here leads anywhere else, the form is empty again
 * after every send, and nothing typed is kept by the phone: the boxes take
 * no suggestions, and going back shows nobody the last person's answers.
 */
export function NewcomerFormPage() {
  const { link = null } = useParams<{ link: string }>()
  const view = useQuery({ queryKey: [...NEWCOMER_FORM_KEY, 'view', link], queryFn: () => fetchFormView(link), retry: 1 })

  if (view.isLoading) {
    return (
      <PublicShell title="Welcome" logoPath={null}>
        <p className="mt-10 text-center text-body-md text-on-surface-variant">Opening the form…</p>
      </PublicShell>
    )
  }
  if (view.error) return <PublicNothing title="The form could not be opened" body="Check your connection and open it again." />
  if (!view.data) {
    return (
      <PublicNothing
        title="This form is not open"
        body={
          link
            ? 'The link has been turned off or replaced, or it has run out. Please ask one of the team, or hand the phone back to whoever gave it to you.'
            : 'Please hand the phone back to whoever gave it to you. They can open it again from the Newcomers page.'
        }
      />
    )
  }
  return (
    <PublicShell title="Welcome" logoPath={null}>
      <TheForm link={link} view={view.data} />
    </PublicShell>
  )
}

function TheForm({ link, view }: { link: string | null; view: FormView }) {
  // A new one for each person: the same press sent twice is one newcomer, and the next person is another.
  const [id, setId] = useState(() => crypto.randomUUID())
  const [a, setA] = useState<NewcomerAnswers>(BLANK_ANSWERS)
  const [busy, setBusy] = useState(false)
  const [refused, setRefused] = useState<string | null>(null)
  /** Whoever has just registered, while the welcome is up. */
  const [welcomed, setWelcomed] = useState<string | null>(null)
  const top = useRef<HTMLDivElement>(null)
  const [phones, setPhones] = useState<PhoneStates>({ phone: 'empty', phone_2: 'empty' })
  const form = usePutRight(answerFaults(a, 'your', phones))
  const set = (patch: Partial<NewcomerAnswers>) => setA((was) => ({ ...was, ...patch }))
  const choices = heardChoices(view.heard_from)

  const send = async (e: FormEvent) => {
    e.preventDefault()
    if (busy || !form.check()) return
    setBusy(true)
    setRefused(null)
    try {
      await submitForm(link, id, a)
      setWelcomed(a.first_name.trim())
    } catch (err) {
      // What was typed stays where it is: they press again when there is signal.
      setRefused(humanError(err, 'That was not sent. Check the signal and press Register again.', false))
    } finally {
      setBusy(false)
    }
  }

  const next = () => {
    setA(BLANK_ANSWERS)
    setId(crypto.randomUUID())
    setRefused(null)
    setWelcomed(null)
    form.clear()
    window.scrollTo?.(0, 0)
    top.current?.focus?.({ preventScroll: true })
  }

  if (welcomed !== null) return <Welcome words={view.welcome} name={welcomed} handBack={view.way === 'person'} onNext={next} />

  // The boxes are named afresh for each person, and take no suggestions: a phone that is passed round must not offer
  // the next person what the last one typed.
  const box = (field: string) => ({ name: `${field}-${id.slice(0, 8)}`, autoComplete: 'off' as const })

  return (
    <div ref={top} tabIndex={-1} className="outline-none">
      <h1 className="mt-4 text-headline-lg text-on-surface">Welcome</h1>
      <p className="mt-1 text-body-md text-on-surface-variant">We are glad you are here. Tell us a little about yourself, so we can get to know you.</p>
      <RequiredKey className="mt-3" />

      <form noValidate autoComplete="off" onSubmit={(e) => void send(e)} className="mt-4">
        <Tile className="flex flex-col gap-5">
          <div className="grid gap-5 sm:grid-cols-2">
            <div ref={form.at('first_name')} className="flex flex-col gap-2">
              <Field required label="First name">
                <input
                  {...box('first')}
                  value={a.first_name}
                  maxLength={MOST.first_name}
                  autoCapitalize="words"
                  onChange={(e) => set({ first_name: e.target.value })}
                  className={`${inputClasses} ${form.of('first_name') ? 'field-error' : ''}`}
                  {...form.marked('first_name')}
                />
              </Field>
              <Reason id={form.reasonId('first_name')} text={form.of('first_name')} />
            </div>
            <Field label="Last name">
              <input {...box('last')} value={a.last_name} maxLength={MOST.last_name} autoCapitalize="words" onChange={(e) => set({ last_name: e.target.value })} className={inputClasses} />
            </Field>
          </div>

          {/* The whole width: a country and a number do not fit side by side in half of it. */}
          <NewcomerPhones
            key={id}
            first=""
            second=""
            whose="your"
            showErrors={form.tried}
            missing={form.of('phone')}
            missingId={form.reasonId('phone')}
            at={{ phone: form.at('phone'), phone_2: form.at('phone_2') }}
            onChange={set}
            onStates={setPhones}
          />

          <div ref={form.at('email')} className="flex flex-col gap-2">
            <Field label="Email address">
              <input
                {...box('email')}
                type="email"
                inputMode="email"
                autoCapitalize="none"
                value={a.email}
                maxLength={MOST.email}
                onChange={(e) => set({ email: e.target.value })}
                className={`${inputClasses} ${form.of('email') ? 'field-error' : ''}`}
                {...form.marked('email')}
              />
            </Field>
            <Reason id={form.reasonId('email')} text={form.of('email')} />
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="How did you hear about us?">
              <Select value={a.heard_from} onChange={(heard_from) => set({ heard_from })} options={choices.map((c) => ({ value: c, label: heardLabel(c) }))} placeholder="Choose one" />
            </Field>
            {a.heard_from === FRIEND && (
              <Field label="Who invited you?">
                <input {...box('friend')} value={a.referrer} maxLength={MOST.referrer} autoCapitalize="words" onChange={(e) => set({ referrer: e.target.value })} className={inputClasses} />
              </Field>
            )}
            {a.heard_from === OTHER && (
              <Field label="How was that?">
                <input {...box('how')} value={a.other_details} maxLength={MOST.other_details} onChange={(e) => set({ other_details: e.target.value })} className={inputClasses} />
              </Field>
            )}
          </div>

          <Field label="Where do you come from?" hint="Your town or area.">
            <input {...box('place')} value={a.location} maxLength={MOST.location} autoCapitalize="words" onChange={(e) => set({ location: e.target.value })} className={inputClasses} />
          </Field>

          <FieldGroup label="Are you a member of another church?">
            <YesNoSwitch label="Are you a member of another church?" value={a.other_church} onChange={(other_church) => set({ other_church })} />
          </FieldGroup>

          <NewcomerQuestions a={a} whose="your" onChange={set} />

          {view.asks_prayer && (
            <Field label="Is there anything we can pray for with you?" hint="Only the people who look after newcomers read this.">
              <textarea {...box('prayer')} value={a.prayer_request} maxLength={MOST.prayer_request} rows={3} onChange={(e) => set({ prayer_request: e.target.value })} className={`${inputClasses} min-h-24 py-2.5`} />
            </Field>
          )}

          <FieldGroup label="Photographs and videos">
            <label className="flex items-start gap-3 rounded-[var(--radius-row)] bg-raised p-4 text-body-sm text-on-surface">
              <input type="checkbox" checked={a.photo_consent} onChange={(e) => set({ photo_consent: e.target.checked })} className="mt-0.5 h-5 w-5 shrink-0 accent-[var(--color-primary)]" />
              <span className="whitespace-pre-line [overflow-wrap:anywhere]">{view.consent}</span>
            </label>
            <p className="text-label-sm text-on-surface-faint">Tick the box if you agree. You can register without it.</p>
          </FieldGroup>
        </Tile>

        <p className="mt-4 text-label-md text-on-surface-variant">
          The church keeps what you give here so that it can welcome you and keep in touch.{' '}
          <a href="/privacy" target="_blank" rel="noopener noreferrer" className="text-accent-blue-soft underline underline-offset-2">
            What the church keeps, and your rights
            <span className="sr-only"> (opens in a new tab)</span>
          </a>
        </p>

        <PutRight title="Before you register:" faults={form.faults} onGo={form.goTo} className="mt-4" />
        <Refused text={refused} className="mt-4" />
        <ActionButton type="submit" disabled={busy} className="mt-4 w-full sm:w-auto">
          {busy ? 'Sending…' : 'Register'}
        </ActionButton>
      </form>
    </div>
  )
}

/**
 * The welcome, over the whole screen, in the church's own words (Newcomers › what the form says). On a phone that was
 * handed over it asks for the phone back and then makes way for the next person by itself; on somebody's own phone it
 * stays until they are done with it.
 */
function Welcome({ words, name, handBack, onNext }: { words: string; name: string; handBack: boolean; onNext: () => void }) {
  const heading = useRef<HTMLHeadingElement>(null)
  // The latest one, without starting the wait again each time the form above is drawn.
  const next = useRef(onNext)
  useEffect(() => {
    next.current = onNext
  })
  useEffect(() => {
    heading.current?.focus({ preventScroll: true })
    window.scrollTo?.(0, 0)
    if (!handBack) return
    const wait = window.setTimeout(() => next.current(), WELCOME_SECONDS * 1000)
    return () => window.clearTimeout(wait)
  }, [handBack])

  return (
    <div role="status" className="fixed inset-0 z-50 flex flex-col items-center justify-center overflow-y-auto bg-background px-6 py-10 text-center">
      <Confetti count={60} />
      {/* As big as the screen has room for: the church's own words, whole words to a line. */}
      <h1 ref={heading} tabIndex={-1} style={{ fontSize: 'clamp(2.25rem, 11vw, 4.75rem)' }} className="welcome-beat w-full max-w-3xl text-balance break-words text-display text-on-surface outline-none">
        {words}
      </h1>
      <p className="welcome-stagger mt-5 max-w-sm text-body-lg text-on-surface [animation-delay:200ms] [overflow-wrap:anywhere]">Thank you, {name}. You are registered.</p>
      <p className="welcome-stagger mt-2 max-w-sm text-body-md text-on-surface-variant [animation-delay:320ms]">
        {handBack ? 'Please hand the phone back.' : 'You can close this page now.'}
      </p>
      <div className="welcome-stagger relative mt-8 [animation-delay:440ms]">
        <ActionButton tone="quiet" onClick={onNext}>
          Register another person
        </ActionButton>
      </div>
    </div>
  )
}
