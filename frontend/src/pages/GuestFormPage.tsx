import { useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { PublicNothing, PublicShell } from '../components/PublicShell'
import { ActionButton, inputClasses } from '../components/Surface'
import { Ask, Block, GuestFormFields } from '../components/GuestFormFields'
import { SignaturePad } from '../components/SignaturePad'
import { GuestVisitDetails } from '../components/GuestVisitDetails'
import { CheckIcon } from '../components/icons'
import { CHURCH_NAME } from '../lib/churchName'
import { humanError } from '../lib/humanError'
import type { PhoneStatus } from '../lib/phone'
import { ANSWER_MAX, CONFIRMATION, formProblems, tidyAnswers, type FormProblem, type GuestAnswers } from '../lib/guestForm'
import { FORM_PATH, GUEST_PASTORS_KEY, PHOTO_TYPES, fetchGuestForm, fetchOpenForm, formUrl, submitGuestForm, submitOpenForm, uploadFormPhoto, visitDays, type GuestFormView } from '../lib/guestPastors'

type OpenForm = Extract<GuestFormView, { state: 'open' }>

/**
 * The church's guest form (0366), for a visiting pastor: opened from the
 * link the church sent, with no account. It asks what the paper form asks,
 * under the paper's headings and in its order (components/GuestFormFields),
 * and ends as the paper does: the confirmation, the date and a signature. A returning pastor finds last time's answers in it. They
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

/** A form nobody has filled in, for somebody the church does not know yet: every answer theirs to give, the days included. */
const BLANK: OpenForm = {
  state: 'open',
  name: '',
  occasion: null,
  from: null,
  to: null,
  asks_days: true,
  sent: false,
  by_church: false,
  sent_at: null,
  from_last_time: false,
  has_photo: false,
  plan: null,
  talks: [],
  answers: {},
}

/**
 * The church's open link (0384): a guest pastor the church has not added
 * registers themselves, with the same form. What they send waits for
 * whoever keeps the directory to approve it; they are handed their own
 * link, to come back to and change it.
 */
export function GuestOpenFormPage() {
  const { token = '' } = useParams<{ token: string }>()
  const open = useQuery({ queryKey: [...GUEST_PASTORS_KEY, 'open-form', token], queryFn: () => fetchOpenForm(token), retry: 1 })
  if (open.isLoading) {
    return (
      <PublicShell title="Guest pastor registration" logoPath={null}>
        <p className="mt-10 text-center text-body-md text-on-surface-variant">Opening the form…</p>
      </PublicShell>
    )
  }
  if (open.error) return <PublicNothing title="The form could not be opened" body="Check your connection and open the link again." />
  if (!open.data) return <PublicNothing title="This link is no longer open" body="The church has closed or replaced it. Please ask the church for a new link." />
  return (
    <PublicShell title="Guest pastor registration" logoPath={null}>
      <TheForm token={token} view={BLANK} open />
    </PublicShell>
  )
}

function TheForm({ token, view, open = false }: { token: string; view: OpenForm; open?: boolean }) {
  const queryClient = useQueryClient()
  // Signed afresh each time it is sent: last time's tick is not this time's.
  const [a, setA] = useState<GuestAnswers>({
    ...view.answers,
    // A form from before the box had the words alone: the words say the box is ticked.
    accessibility_needed: view.answers.accessibility_needed ?? !!view.answers.accessibility,
    confirmed: false,
    signed_name: view.sent ? (view.answers.signed_name ?? '') : '',
    signature: '',
  })
  const [phone, setPhone] = useState<PhoneStatus>('empty')
  const [otherPhoneWrong, setOtherPhoneWrong] = useState(false)
  const [photo, setPhoto] = useState<File | null>(null)
  const [busy, setBusy] = useState(false)
  const [tried, setTried] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [done, setDone] = useState<{ photoMissed: boolean; theirs?: string } | null>(null)
  const top = useRef<HTMLDivElement>(null)
  const [today] = useState(() => new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }))

  // Once they have tried to send it, what is wrong is said as it stands now: a line goes as soon as its answer is given.
  const problems: FormProblem[] = tried ? formProblems(a, phone === 'invalid', view.asks_days, otherPhoneWrong) : []

  const send = async () => {
    const found = formProblems(a, phone === 'invalid', view.asks_days, otherPhoneWrong)
    setTried(true)
    setError(null)
    if (found.length) {
      document.getElementById(`gf-${found[0].spot}`)?.focus()
      return
    }
    setBusy(true)
    try {
      if (open) {
        // Through the open link: no photo, and their own link comes back.
        setDone({ photoMissed: false, theirs: await submitOpenForm(token, tidyAnswers(a)) })
      } else {
        const path = photo ? await uploadFormPhoto(token, photo) : null
        await submitGuestForm(token, tidyAnswers(a), path)
        setDone({ photoMissed: !!photo && !path })
      }
      top.current?.scrollIntoView({ block: 'start' })
    } catch (err) {
      setError(humanError(err, 'The form could not be sent. Please try again.', false))
    } finally {
      setBusy(false)
    }
  }

  if (done?.theirs) {
    const link = formUrl(done.theirs, window.location.origin)
    return (
      <div ref={top} className="mt-6 flex flex-col gap-4 rounded-[var(--radius-card)] bg-surface-lowest p-6 hairline">
        <p className="flex items-start gap-3 text-headline-sm text-on-surface">
          <CheckIcon width={22} height={22} className="mt-1 shrink-0 text-accent-green-soft" aria-hidden="true" />
          Thank you. The church has your details.
        </p>
        <p className="text-body-md text-on-surface-variant">
          The people who arrange guests’ visits at {CHURCH_NAME} have been told, and will be in touch. Keep the link below: it is yours alone, and it is where you change anything and, once the church has
          arranged your visit, see the details.
        </p>
        <p className="break-all rounded-[var(--radius-chip)] bg-raised px-3 py-2 font-mono text-label-md text-on-surface">{link}</p>
        <div className="flex flex-wrap gap-2">
          <ActionButton
            onClick={() => {
              void navigator.clipboard?.writeText(link)
            }}
          >
            Copy my link
          </ActionButton>
          <Link to={`${FORM_PATH}/${done.theirs}`} className="self-center text-body-md font-medium text-primary underline-offset-2 hover:underline">
            Open it now
          </Link>
        </div>
      </div>
    )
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
        <GuestVisitDetails plan={view.plan} talks={view.talks ?? []} />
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
      {/* What the church has arranged (0384), first: it is what they opened the link for once the form is sent. */}
      <GuestVisitDetails plan={view.plan} talks={view.talks ?? []} />
      <div ref={top}>
        <h1 className="text-headline-lg text-on-surface">{open ? 'Welcome,' : `Dear ${view.name},`}</h1>
        <p className="mt-2 text-body-md text-on-surface-variant">
          We are looking forward to having you with us at {CHURCH_NAME}
          {view.occasion ? ` for ${view.occasion}` : ''}
          {view.from && view.to
            ? `, ${visitDays(view.from, view.to)}. So that we can host you well, please tell us about your travel, your stay and anything you need.`
            : '. Please tell us the days you can come, and so that we can host you well, about your travel, your stay and anything you need.'}
        </p>
        {view.sent ? (
          <p className="mt-3 rounded-[var(--radius-chip)] bg-raised px-4 py-3 text-body-sm text-on-surface">You have already sent this form. Change anything that is different, sign again at the foot, and send it again.</p>
        ) : view.by_church ? (
          <p className="mt-3 rounded-[var(--radius-chip)] bg-raised px-4 py-3 text-body-sm text-on-surface">The church has filled this in from what you told them. Please check it, change anything that is different, then sign at the foot and send it.</p>
        ) : (
          view.from_last_time && (
            <p className="mt-3 rounded-[var(--radius-chip)] bg-raised px-4 py-3 text-body-sm text-on-surface">Welcome back. What you told us last time is filled in: please check it, and change what is different.</p>
          )
        )}
      </div>

      <GuestFormFields
        a={a}
        change={setA}
        problems={problems}
        phoneStart={view.answers.phone ?? ''}
        phoneWrong={phone === 'invalid'}
        onPhoneStatus={setPhone}
        morePhonesStart={view.answers.more_phones ?? []}
        onMorePhonesWrong={setOtherPhoneWrong}
        showErrors={tried}
        voice="pastor"
        asksDays={view.asks_days}
        afterPersonal={
          // Not through the open link: nothing is uploaded by somebody the church has not looked at yet.
          open ? undefined : <Ask id="gf-photo" label="A photo of you" hint={view.has_photo ? 'The church has one already. Choose another only if you would like it changed.' : 'If you would like, for the church to know you by. A JPEG or PNG picture.'}>
            <input
              id="gf-photo"
              type="file"
              accept={PHOTO_TYPES.join(',')}
              className="text-body-sm text-on-surface-variant file:mr-3 file:rounded-[var(--radius-chip)] file:border-0 file:bg-raised file:px-3 file:py-2 file:text-on-surface"
              onChange={(e) => setPhoto(e.target.files?.[0] ?? null)}
            />
          </Ask>
        }
      />

      <Block title="Confirmation" hint="Please confirm the accuracy of the information:">
        <label className="flex items-start gap-3 text-body-md text-on-surface">
          <input id="gf-confirmed" type="checkbox" className="mt-1" checked={!!a.confirmed} onChange={(e) => setA((was) => ({ ...was, confirmed: e.target.checked }))} />
          {CONFIRMATION}
        </label>
        {problem('confirmed')}
        <p className="text-body-md text-on-surface">
          <span className="font-medium">Date:</span> {today}
        </p>
        <Ask id="gf-signed_name" label="Signature: your full name, typed">
          <input
            id="gf-signed_name"
            className={inputClasses}
            value={a.signed_name ?? ''}
            maxLength={ANSWER_MAX.signed_name}
            autoComplete="off"
            onChange={(e) => setA((was) => ({ ...was, signed_name: e.target.value }))}
          />
          {problem('signed_name')}
        </Ask>
        <div className="flex flex-col gap-1.5">
          <span className="text-body-sm font-medium text-on-surface">And signed by hand, if you can</span>
          <SignaturePad label="Your signature" value={a.signature ?? ''} onChange={(path) => setA((was) => ({ ...was, signature: path }))} />
        </div>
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
        ask the church.{open ? '' : ' This link is yours alone: please do not pass it on.'}
      </p>
    </form>
  )
}
