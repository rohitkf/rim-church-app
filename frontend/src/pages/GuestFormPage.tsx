import { useRef, useState, type ReactNode } from 'react'
import { useParams } from 'react-router-dom'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { PublicNothing, PublicShell } from '../components/PublicShell'
import { ActionButton, inputClasses } from '../components/Surface'
import { CheckIcon } from '../components/icons'
import { CHURCH_NAME } from '../lib/churchName'
import { humanError } from '../lib/humanError'
import {
  ANSWER_MAX,
  CONFIRMATION,
  DIETS,
  DIET_LABEL,
  STAYS,
  STAY_LABEL,
  TRAVEL_LABEL,
  TRAVEL_MODES,
  formProblems,
  tidyAnswers,
  type Diet,
  type FormProblem,
  type GuestAnswers,
} from '../lib/guestForm'
import { GUEST_PASTORS_KEY, PHOTO_TYPES, fetchGuestForm, submitGuestForm, uploadFormPhoto, visitDays, type GuestFormView } from '../lib/guestPastors'

type OpenForm = Extract<GuestFormView, { state: 'open' }>

/**
 * The church's guest form (0366), for a visiting pastor: opened from the
 * link the church sent, with no account. It asks what the paper form asked,
 * in the same order — who they are, when they would like to meet, their
 * travel, where they stay, anything they need, what they eat — and their
 * confirmation. A returning pastor finds last time's answers in it. They
 * can come back and change it until the visit is over.
 */
export function GuestFormPage() {
  const { token = '' } = useParams<{ token: string }>()
  const form = useQuery({ queryKey: [...GUEST_PASTORS_KEY, 'form', token], queryFn: () => fetchGuestForm(token), retry: 1 })

  if (form.isLoading) {
    return (
      <PublicShell title="Your visit" logoPath={null}>
        <p className="mt-10 text-center text-body-md text-on-surface-variant">Opening your form…</p>
      </PublicShell>
    )
  }
  if (form.error) return <PublicNothing title="The form could not be opened" body="Check your connection and open the link again." />
  if (!form.data) return <PublicNothing title="This link is not one of ours" body="Please use the link in the email the church sent you, whole. If it still does not open, ask the church for a new one." />
  if (form.data.state === 'closed') return <PublicNothing title="This form is closed" body="The visit it was for is over. Thank you for coming. If something still needs saying, please get in touch with the church." />
  return (
    <PublicShell title="Your visit" logoPath={null}>
      <TheForm key={form.data.sent_at ?? 'new'} token={token} view={form.data} />
    </PublicShell>
  )
}

function Block({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) {
  return (
    <fieldset className="m-0 flex min-w-0 flex-col gap-4 rounded-[var(--radius-card)] border-0 bg-surface-lowest p-5 hairline">
      <legend className="float-left mb-1 w-full p-0 text-headline-sm text-on-surface">{title}</legend>
      {hint && <p className="-mt-2 text-body-sm text-on-surface-variant">{hint}</p>}
      {children}
    </fieldset>
  )
}

function Ask({ id, label, hint, children }: { id: string; label: string; hint?: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-body-sm font-medium text-on-surface">
        {label}
      </label>
      {children}
      {hint && <span className="text-label-sm text-on-surface-faint">{hint}</span>}
    </div>
  )
}

const tickRow = 'flex min-h-11 items-center gap-3 rounded-[var(--radius-chip)] bg-raised px-3 py-2 text-body-md text-on-surface'

function TheForm({ token, view }: { token: string; view: OpenForm }) {
  const queryClient = useQueryClient()
  // Signed afresh each time it is sent: last time's tick is not this time's.
  const [a, setA] = useState<GuestAnswers>({ ...view.answers, confirmed: false, signed_name: view.sent ? (view.answers.signed_name ?? '') : '' })
  const [photo, setPhoto] = useState<File | null>(null)
  const [busy, setBusy] = useState(false)
  const [problems, setProblems] = useState<FormProblem[]>([])
  const [error, setError] = useState<string | null>(null)
  const [done, setDone] = useState<{ photoMissed: boolean } | null>(null)
  const top = useRef<HTMLDivElement>(null)
  const [today] = useState(() => new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }))

  const text = (k: keyof GuestAnswers) => ({
    id: `gf-${k}`,
    className: inputClasses,
    value: (a[k] as string | undefined) ?? '',
    maxLength: ANSWER_MAX[k],
    onChange: (e: { target: { value: string } }) => setA({ ...a, [k]: e.target.value }),
  })
  const diet = a.diet ?? []
  const toggleDiet = (d: Diet) => setA({ ...a, diet: diet.includes(d) ? diet.filter((x) => x !== d) : [...diet, d] })

  const send = async () => {
    const found = formProblems(a)
    setProblems(found)
    setError(null)
    if (found.length) {
      document.getElementById(`gf-${found[0].spot}`)?.focus()
      return
    }
    setBusy(true)
    try {
      const path = photo ? await uploadFormPhoto(token, photo) : null
      await submitGuestForm(token, tidyAnswers(a), path)
      setDone({ photoMissed: !!photo && !path })
      top.current?.scrollIntoView({ block: 'start' })
    } catch (err) {
      setError(humanError(err, 'The form could not be sent. Please try again.', false))
    } finally {
      setBusy(false)
    }
  }

  if (done) {
    return (
      <div ref={top} className="mt-6 flex flex-col gap-4 rounded-[var(--radius-card)] bg-surface-lowest p-6 hairline">
        <p className="flex items-start gap-3 text-headline-sm text-on-surface">
          <CheckIcon width={22} height={22} className="mt-1 shrink-0 text-accent-green-soft" aria-hidden="true" />
          Thank you. The church has your details.
        </p>
        <p className="text-body-md text-on-surface-variant">
          The people preparing for your visit have been told. If anything changes — a flight, a time, something you need — open the same link and change it, up to the end of your visit.
        </p>
        {done.photoMissed && <p className="text-body-sm text-on-surface-variant">Your photo could not be uploaded, so the form went without it. The church can add one for you.</p>}
        <div>
          <ActionButton tone="quiet" onClick={() => void queryClient.invalidateQueries({ queryKey: [...GUEST_PASTORS_KEY, 'form', token] }).then(() => setDone(null))}>
            Change my answers
          </ActionButton>
        </div>
      </div>
    )
  }

  /** What is wrong with one answer, said under it. */
  const problem = (spot: keyof GuestAnswers) => {
    const said = problems.find((p) => p.spot === spot)?.text
    return said ? (
      <span role="alert" className="text-body-sm text-error">
        {said}
      </span>
    ) : null
  }

  return (
    <form
      noValidate
      className="mt-2 flex flex-col gap-5"
      onSubmit={(e) => {
        e.preventDefault()
        void send()
      }}
    >
      <div ref={top}>
        <h1 className="text-headline-lg text-on-surface">Dear {view.name},</h1>
        <p className="mt-2 text-body-md text-on-surface-variant">
          We are looking forward to having you with us at {CHURCH_NAME}
          {view.occasion ? ` for ${view.occasion}` : ''}, {visitDays(view.from, view.to)}. So that we can host you well, please tell us about your travel, your stay and anything you need.
        </p>
        {view.sent ? (
          <p className="mt-3 rounded-[var(--radius-chip)] bg-raised px-4 py-3 text-body-sm text-on-surface">You have already sent this form. Change anything that is different, sign again at the foot, and send it again.</p>
        ) : (
          view.from_last_time && (
            <p className="mt-3 rounded-[var(--radius-chip)] bg-raised px-4 py-3 text-body-sm text-on-surface">Welcome back. What you told us last time is filled in: please check it, and change what is different.</p>
          )
        )}
      </div>

      <Block title="About you">
        <Ask id="gf-full_name" label="Your name">
          <input {...text('full_name')} autoComplete="name" />
          {problem('full_name')}
        </Ask>
        <div className="grid gap-4 sm:grid-cols-2">
          <Ask id="gf-phone" label="Phone number" hint="With the country code, if you are coming from abroad.">
            <input {...text('phone')} type="tel" autoComplete="tel" />
            {problem('phone')}
          </Ask>
          <Ask id="gf-email" label="Email">
            <input {...text('email')} type="email" autoComplete="email" />
            {problem('email')}
          </Ask>
        </div>
        <Ask id="gf-home_church" label="Home church or organisation">
          <input {...text('home_church')} autoComplete="organization" />
        </Ask>
        <Ask id="gf-place" label="Place" hint="The town and country you are coming from.">
          <input {...text('place')} />
        </Ask>
        <Ask id="gf-photo" label="A photo of you" hint={view.has_photo ? 'The church has one already. Choose another only if you would like it changed.' : 'If you would like, for the church to know you by. A JPEG or PNG picture.'}>
          <input
            id="gf-photo"
            type="file"
            accept={PHOTO_TYPES.join(',')}
            className="text-body-sm text-on-surface-variant file:mr-3 file:rounded-[var(--radius-chip)] file:border-0 file:bg-raised file:px-3 file:py-2 file:text-on-surface"
            onChange={(e) => setPhoto(e.target.files?.[0] ?? null)}
          />
        </Ask>
      </Block>

      <Block title="Meeting with the church">
        <Ask id="gf-meeting_times" label="Preferred meeting times" hint="When it would suit you to meet the pastor or the leaders while you are here.">
          <textarea {...text('meeting_times')} rows={3} />
        </Ask>
      </Block>

      <Block title="Your travel">
        <div className="grid gap-4 sm:grid-cols-2">
          <Ask id="gf-arrival" label="Arrival: day and time">
            <input id="gf-arrival" type="datetime-local" className={inputClasses} value={a.arrival ?? ''} onChange={(e) => setA({ ...a, arrival: e.target.value })} />
          </Ask>
          <Ask id="gf-departure" label="Departure: day and time">
            <input id="gf-departure" type="datetime-local" className={inputClasses} value={a.departure ?? ''} min={a.arrival || undefined} onChange={(e) => setA({ ...a, departure: e.target.value })} />
            {problem('departure')}
          </Ask>
        </div>
        <div role="radiogroup" aria-label="How you are travelling" className="flex flex-col gap-2">
          <span className="text-body-sm font-medium text-on-surface">How are you travelling?</span>
          <div className="grid gap-2 sm:grid-cols-2">
            {TRAVEL_MODES.map((m) => (
              <label key={m} className={tickRow}>
                <input type="radio" name="gf-travel" checked={a.travel_mode === m} onChange={() => setA({ ...a, travel_mode: m })} />
                {TRAVEL_LABEL[m]}
              </label>
            ))}
          </div>
        </div>
        {a.travel_mode === 'other' && (
          <Ask id="gf-travel_other" label="How, then?">
            <input {...text('travel_other')} />
          </Ask>
        )}
        <Ask id="gf-travel_details" label="Travel details" hint="A flight or train number and where it comes in, if you have them.">
          <input {...text('travel_details')} />
        </Ask>
        <div role="group" aria-label="Help with travel" className="flex flex-col gap-2">
          <span className="text-body-sm font-medium text-on-surface">Do you need help with your travel?</span>
          <label className={tickRow}>
            <input type="checkbox" checked={!!a.assist_booking} onChange={(e) => setA({ ...a, assist_booking: e.target.checked })} />
            Booking the travel
          </label>
          <label className={tickRow}>
            <input type="checkbox" checked={!!a.assist_local} onChange={(e) => setA({ ...a, assist_local: e.target.checked })} />
            Local transport while I am there
          </label>
        </div>
        {(a.assist_booking || a.assist_local) && (
          <Ask id="gf-assist_notes" label="What help would be best?">
            <textarea {...text('assist_notes')} rows={2} />
          </Ask>
        )}
      </Block>

      <Block title="Where you stay">
        <div role="radiogroup" aria-label="Accommodation" className="grid gap-2 sm:grid-cols-2">
          {STAYS.map((s) => (
            <label key={s} className={tickRow}>
              <input type="radio" name="gf-stay" checked={a.accommodation === s} onChange={() => setA({ ...a, accommodation: s })} />
              {STAY_LABEL[s]}
            </label>
          ))}
        </div>
        {a.accommodation === 'other' && (
          <Ask id="gf-accommodation_other" label="Where, then?">
            <input {...text('accommodation_other')} />
          </Ask>
        )}
      </Block>

      <Block title="Special requests">
        <Ask id="gf-accessibility" label="Accessibility" hint="Steps, a wheelchair, hearing, sight: anything that would help.">
          <textarea {...text('accessibility')} rows={2} />
        </Ask>
        <Ask id="gf-special_other" label="Other requests">
          <textarea {...text('special_other')} rows={2} />
        </Ask>
      </Block>

      <Block title="Food">
        <div role="group" aria-label="Dietary needs" className="grid gap-2 sm:grid-cols-2">
          {DIETS.map((d) => (
            <label key={d} className={tickRow}>
              <input type="checkbox" checked={diet.includes(d)} onChange={() => toggleDiet(d)} />
              {DIET_LABEL[d]}
            </label>
          ))}
        </div>
        {diet.includes('allergies') && (
          <Ask id="gf-allergies" label="Which allergies?">
            <textarea {...text('allergies')} rows={2} />
          </Ask>
        )}
      </Block>

      <Block title="Anything else">
        <Ask id="gf-other_needs" label="Other needs" hint="What you need for ministering — a lectern, a screen, a translator — or anything else we should know.">
          <textarea {...text('other_needs')} rows={3} />
        </Ask>
      </Block>

      <Block title="Confirmation">
        <label className="flex items-start gap-3 text-body-md text-on-surface">
          <input id="gf-confirmed" type="checkbox" className="mt-1" checked={!!a.confirmed} onChange={(e) => setA({ ...a, confirmed: e.target.checked })} />
          {CONFIRMATION}
        </label>
        {problem('confirmed')}
        <Ask id="gf-signed_name" label="Type your name to sign" hint={`Signed today, ${today}.`}>
          <input {...text('signed_name')} autoComplete="off" />
          {problem('signed_name')}
        </Ask>
      </Block>

      {problems.length > 0 && (
        <div role="alert" className="rounded-[var(--radius-chip)] bg-error-container px-4 py-3 text-body-sm text-on-error-container">
          <p className="font-semibold">Not sent yet:</p>
          <ul className="mt-1 list-disc space-y-0.5 pl-5">
            {problems.map((p) => (
              <li key={p.spot + p.text}>
                <button type="button" className="text-left font-medium underline underline-offset-2" onClick={() => document.getElementById(`gf-${p.spot}`)?.focus()}>
                  {p.text}
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
      {error && (
        <p role="alert" className="rounded-[var(--radius-chip)] bg-error-container px-4 py-3 text-body-sm text-on-error-container">
          {error}
        </p>
      )}
      <div>
        <ActionButton type="submit" disabled={busy}>
          {busy ? 'Sending…' : view.sent ? 'Send it again' : 'Send to the church'}
        </ActionButton>
      </div>
      <p className="text-label-sm text-on-surface-faint">
        What you send is kept by {CHURCH_NAME} and seen only by its pastor and the people who arrange guests’ visits, to host you and to keep a record of your visit. To have it changed or removed,
        ask the church. This link is yours alone: please do not pass it on.
      </p>
    </form>
  )
}
