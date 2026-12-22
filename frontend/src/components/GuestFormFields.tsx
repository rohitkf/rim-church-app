import type { ReactNode } from 'react'
import { inputClasses } from './Surface'
import { PhoneField } from './PhoneField'
import { MorePhones } from './MorePhones'
import type { PhoneStatus } from '../lib/phone'
import {
  ANSWER_MAX,
  ASSIST_LABEL,
  DIETS,
  DIET_LABEL,
  STAYS,
  STAY_LABEL,
  TRAVEL_LABEL,
  TRAVEL_MODES,
  type Diet,
  type FormProblem,
  type GuestAnswers,
  type MorePhone,
  dayAndTime,
  joinDayAndTime,
} from '../lib/guestForm'

/**
 * The questions of the church's "Guest Pastors' To Do Form", under the
 * paper's own headings and in its order (0367). Drawn twice: on the page a
 * pastor fills in from their link, and in the sheet the church fills in
 * for one who sent the form on paper. The confirmation is not here: it is
 * the pastor's alone, and the page that asks for it draws it.
 *
 * Every field's id is `gf-<answer>`, so whoever lists what is wrong can
 * send the reader to it.
 */

export function Block({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) {
  return (
    <fieldset className="m-0 flex min-w-0 flex-col gap-4 rounded-[var(--radius-card)] border-0 bg-surface-lowest p-5 hairline sm:p-6">
      <legend className="float-left mb-1 w-full p-0 text-headline-sm text-on-surface">{title}</legend>
      {hint && <p className="-mt-2 text-body-sm text-on-surface-variant">{hint}</p>}
      {children}
    </fieldset>
  )
}

export function Ask({ id, label, hint, children, required = false }: { id: string; label: string; hint?: string; children: ReactNode; required?: boolean }) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className={`text-body-sm font-medium text-on-surface ${required ? 'required-mark' : ''}`}>
        {label}
      </label>
      {children}
      {hint && <span className="text-label-sm text-on-surface-faint">{hint}</span>}
    </div>
  )
}

/** A heading inside a section, as the paper has them: "Contact Information:", "Special Requests:". */
function Sub({ children }: { children: ReactNode }) {
  return <p className="text-label-md font-semibold text-on-surface">{children}</p>
}

const tickRow = 'flex min-h-11 items-center gap-3 rounded-[var(--radius-chip)] bg-raised px-3 py-2 text-body-md text-on-surface'

export function GuestFormFields({
  a,
  change,
  problems,
  phoneStart,
  phoneWrong,
  onPhoneStatus,
  morePhonesStart,
  onMorePhonesWrong,
  showErrors,
  voice,
  asksDays = false,
  afterPersonal,
}: {
  a: GuestAnswers
  /** Change the answers from what they are now: never from what they were when a field was drawn. */
  change: (next: (was: GuestAnswers) => GuestAnswers) => void
  problems: FormProblem[]
  /** The number the phone box opens with. What is typed after is the box's own. */
  phoneStart: string
  /** The box holds a number that is not one: it says so itself, so the line under it is not said twice. */
  phoneWrong: boolean
  onPhoneStatus: (status: PhoneStatus) => void
  /** Their other numbers as the form opens (0369). What is typed after is the boxes' own. */
  morePhonesStart: MorePhone[]
  onMorePhonesWrong: (wrong: boolean) => void
  /** The form was sent and something was wrong: say so under each field, visited or not. */
  showErrors: boolean
  /** Whose hand is on the form: the pastor's own, or the church's for them. */
  voice: 'pastor' | 'church'
  /** The church asked the pastor for the days (0368): the visit takes them from the arrival and the departure. */
  asksDays?: boolean
  /** Under the personal details: the pastor's own photo, on their page. */
  afterPersonal?: ReactNode
}) {
  const theirs = voice === 'pastor'
  const set = (k: keyof GuestAnswers, v: unknown) => change((was) => ({ ...was, [k]: v }))
  const text = (k: keyof GuestAnswers) => ({
    id: `gf-${k}`,
    className: inputClasses,
    value: (a[k] as string | undefined) ?? '',
    maxLength: ANSWER_MAX[k],
    onChange: (e: { target: { value: string } }) => set(k, e.target.value),
  })
  const diet = a.diet ?? []
  const arrival = dayAndTime(a.arrival)
  const departure = dayAndTime(a.departure)
  const toggleDiet = (d: Diet) => set('diet', diet.includes(d) ? diet.filter((x) => x !== d) : [...diet, d])
  const problem = (spot: keyof GuestAnswers) => {
    const said = problems.find((p) => p.spot === spot)?.text
    return said ? (
      <span role="alert" className="text-body-sm text-error">
        {said}
      </span>
    ) : null
  }

  return (
    <>
      <Block title="Personal Information">
        <Ask required={theirs} id="gf-full_name" label="Full Name">
          <input {...text('full_name')} autoComplete={theirs ? 'name' : 'off'} />
          {problem('full_name')}
        </Ask>
        <Sub>Contact Information</Sub>
        {theirs && <p className="-mt-2 text-label-sm text-on-surface-faint">A phone number or an email is needed, so the church can reach you. Either will do.</p>}
        <div id="gf-phone" tabIndex={-1} className="flex flex-col gap-1.5 outline-none">
          <PhoneField
            value={phoneStart}
            onChange={(e164) => set('phone', e164)}
            onStatus={onPhoneStatus}
            showError={showErrors}
            normalise
            label="Phone Number"
            countryLabel="Country of the phone number"
            autoComplete={theirs ? 'tel-national' : 'off'}
          />
          <span className="text-label-sm text-on-surface-faint">Any country: choose it from the list, or type the number starting with + and the country code.</span>
          {!phoneWrong && problem('phone')}
        </div>
        <div id="gf-more_phones" tabIndex={-1} className="outline-none">
          <MorePhones value={morePhonesStart} onChange={(list) => set('more_phones', list)} onWrong={onMorePhonesWrong} showErrors={showErrors} theirs={theirs} />
        </div>
        <Ask id="gf-email" label="Email Address">
          <input {...text('email')} type="email" autoComplete={theirs ? 'email' : 'off'} />
          {problem('email')}
        </Ask>
        <Sub>Home Church/Organization</Sub>
        <Ask id="gf-home_church" label="Organization Name">
          <input {...text('home_church')} autoComplete={theirs ? 'organization' : 'off'} />
        </Ask>
        <Ask id="gf-place" label="Place" hint="The town or city, and the country.">
          <input {...text('place')} />
        </Ask>
        {afterPersonal}
      </Block>

      <Block title="Meeting Schedule">
        <Ask id="gf-meeting_times" label="Preferred Meeting Times" hint="For example: Friday night, Saturday night, Sunday morning.">
          <textarea {...text('meeting_times')} rows={2} />
        </Ask>
      </Block>

      <Block title="Travel Details">
        {asksDays && (
          <p className="rounded-[var(--radius-chip)] bg-raised px-4 py-3 text-body-sm text-on-surface">
            {theirs ? 'Please tell us the day you arrive and the day you leave: these are the days of your visit. The times can wait until you know them.' : 'The day they arrive and the day they leave become the days of this visit.'}
          </p>
        )}
        {/* A day, and a time where it is known: somebody asked when they are coming often knows the day and not yet the train.
            One under the other on a phone: side by side, the time box cut "07:00 PM" short. */}
        <div className="grid gap-3 sm:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
          <Ask required={theirs && asksDays} id="gf-arrival" label="Arrival Date">
            <input id="gf-arrival" type="date" className={inputClasses} value={arrival.day} onChange={(e) => set('arrival', joinDayAndTime(e.target.value, arrival.time))} />
          </Ask>
          <Ask id="gf-arrival-time" label="Arrival time">
            <input id="gf-arrival-time" type="time" className={inputClasses} value={arrival.time} disabled={!arrival.day} onChange={(e) => set('arrival', joinDayAndTime(arrival.day, e.target.value))} />
          </Ask>
        </div>
        {problem('arrival')}
        <Ask id="gf-arrival_from" label="Arriving from" hint="The place the journey to us starts.">
          <input {...text('arrival_from')} />
        </Ask>
        <div className="grid gap-3 sm:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
          <Ask required={theirs && asksDays} id="gf-departure" label="Departure Date">
            <input id="gf-departure" type="date" className={inputClasses} value={departure.day} min={arrival.day || undefined} onChange={(e) => set('departure', joinDayAndTime(e.target.value, departure.time))} />
          </Ask>
          <Ask id="gf-departure-time" label="Departure time">
            <input id="gf-departure-time" type="time" className={inputClasses} value={departure.time} disabled={!departure.day} onChange={(e) => set('departure', joinDayAndTime(departure.day, e.target.value))} />
          </Ask>
        </div>
        {problem('departure')}
        <Ask id="gf-departure_to" label="Going on to" hint="Where the journey goes after us.">
          <input {...text('departure_to')} />
        </Ask>
        <div role="radiogroup" aria-label="Preferred Mode of Travel" className="flex flex-col gap-2">
          <Sub>Preferred Mode of Travel</Sub>
          <div className="grid gap-2 sm:grid-cols-2">
            {TRAVEL_MODES.map((m) => (
              <label key={m} className={tickRow}>
                <input type="radio" name="gf-travel" checked={a.travel_mode === m} onChange={() => set('travel_mode', m)} />
                {TRAVEL_LABEL[m]}
              </label>
            ))}
          </div>
        </div>
        {a.travel_mode === 'other' && (
          <Ask id="gf-travel_other" label="Other mode of travel">
            <input {...text('travel_other')} />
          </Ask>
        )}
        <Ask id="gf-travel_details" label="Flight or train number" hint="If there is one yet, and where it comes in.">
          <input {...text('travel_details')} />
        </Ask>
        <div role="group" aria-label="Travel Assistance Required" className="flex flex-col gap-2">
          <Sub>Travel Assistance Required</Sub>
          <label className={tickRow}>
            <input type="checkbox" checked={!!a.assist_booking} onChange={(e) => set('assist_booking', e.target.checked)} />
            {ASSIST_LABEL.assist_booking}
          </label>
          <label className={tickRow}>
            <input type="checkbox" checked={!!a.assist_local} onChange={(e) => set('assist_local', e.target.checked)} />
            {ASSIST_LABEL.assist_local}
          </label>
        </div>
        {(a.assist_booking || a.assist_local) && (
          <Ask id="gf-assist_notes" label="What assistance would be best?">
            <textarea {...text('assist_notes')} rows={2} />
          </Ask>
        )}
      </Block>

      <Block title="Accommodation Preferences">
        <div role="radiogroup" aria-label="Type of Accommodation Preferred" className="flex flex-col gap-2">
          <Sub>Type of Accommodation Preferred</Sub>
          <div className="grid gap-2 sm:grid-cols-2">
            {STAYS.map((s) => (
              <label key={s} className={tickRow}>
                <input type="radio" name="gf-stay" checked={a.accommodation === s} onChange={() => set('accommodation', s)} />
                {STAY_LABEL[s]}
              </label>
            ))}
          </div>
        </div>
        {a.accommodation === 'other' && (
          <Ask id="gf-accommodation_other" label="Other accommodation">
            <input {...text('accommodation_other')} />
          </Ask>
        )}
        <div role="group" aria-label="Special Requests" className="flex flex-col gap-2">
          <Sub>Special Requests</Sub>
          <label className={tickRow}>
            <input type="checkbox" checked={!!a.accessibility_needed} onChange={(e) => set('accessibility_needed', e.target.checked)} />
            Accessibility requirements
          </label>
        </div>
        {a.accessibility_needed && (
          <Ask id="gf-accessibility" label="What would help?" hint="Steps, a wheelchair, hearing, sight.">
            <textarea {...text('accessibility')} rows={2} />
          </Ask>
        )}
        <Ask id="gf-special_other" label="Other special requests">
          <textarea {...text('special_other')} rows={2} />
        </Ask>
      </Block>

      <Block title="Dietary Requirements">
        <div role="group" aria-label="Dietary Restrictions" className="flex flex-col gap-2">
          <Sub>Dietary Restrictions</Sub>
          <div className="grid gap-2 sm:grid-cols-2">
            {DIETS.map((d) => (
              <label key={d} className={tickRow}>
                <input type="checkbox" checked={diet.includes(d)} onChange={() => toggleDiet(d)} />
                {d === 'allergies' ? 'Allergies (please specify)' : DIET_LABEL[d]}
              </label>
            ))}
          </div>
        </div>
        {diet.includes('allergies') && (
          <Ask id="gf-allergies" label="Allergies">
            <textarea {...text('allergies')} rows={2} />
          </Ask>
        )}
      </Block>

      <Block title="Additional Needs or Preferences">
        <Ask id="gf-other_needs" label="Other Requirements or Preferences" hint="Anything for ministering — a lectern, a screen, a translator — or anything else.">
          <textarea {...text('other_needs')} rows={3} />
        </Ask>
      </Block>
    </>
  )
}
