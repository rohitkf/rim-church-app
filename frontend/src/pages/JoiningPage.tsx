import { useEffect, useState, type FormEvent } from 'react'
import { supabase } from '../lib/supabaseClient'
import { useAuth } from '../auth/AuthContext'
import { Select, triggerClasses } from '../components/Select'
import { DateField } from '../components/DateTimeFields'
import { todayIso } from '../lib/monthGrid'
import { OneNameBox } from '../components/OneNameBox'
import { latestOwnDob } from '../lib/ownAge'
import { AppMark } from '../components/AppMark'
import { PhoneField } from '../components/PhoneField'
import { AgeNote } from '../components/AgeNote'
import { VisaNoteField } from '../components/VisaNoteField'
import type { PhoneStatus } from '../lib/phone'
import { useErrorText } from '../lib/useErrorText'
import { tidyName } from '../lib/personName'
import { fetchHouseholds, myFamily, saveAddress, type Household } from '../lib/family'
import { DbsFields } from '../components/DbsFields'
import { RequiredKey } from '../components/Surface'
import { dbsAsked, fetchDbs, saveMyDbs, type DbsAnswers, type DbsDetails, type DbsField } from '../lib/dbs'
import {
  ADDRESS_LIMITS,
  DBS_JOINING_FIELD,
  dbsOf,
  EMERGENCY_NAME_LIMIT,
  emergencyRelationOf,
  emergencyRelationOptions,
  MARITAL_STATUSES,
  VISA_TYPES,
  MISSING_TEXT,
  isSettledStatus,
  invalidAnswers,
  joiningFieldId,
  missingAnswers,
  toProfileRows,
  type JoiningAnswers,
  type MaritalStatus,
} from '../lib/joining'

/**
 * The form somebody fills in once, on their way in.
 *
 * Signing up took an email and a password. Everything the church actually
 * runs on — a number to ring, a birthday to mark, what allows somebody to
 * work here, whether they hold a DBS check — was left to a Settings page
 * people visit once and never again, so the records were whatever anybody
 * had got round to typing.
 *
 * So it is asked here, and it is not skippable: until it is answered the
 * app is this page. That is a strong thing to do to somebody who has just
 * arrived, and it is the only honest place to put it — a rota built on
 * half-known people is guesswork, and the compliance half of it is not
 * guesswork anybody should be doing.
 *
 * Two questions are only asked when they mean something. An anniversary is
 * asked of somebody married. An expiry date is asked of somebody whose
 * status runs out — and then only if they say theirs has one, because "no
 * expiry" and "nobody has asked" are different facts and the app stores
 * them differently.
 *
 * Since 0301 it also asks where they live and who to ring if something
 * happens to them. The address is their household's (0149), so somebody
 * whose spouse has already given it finds it filled in.
 */

const inputClasses =
  'w-full rounded-[var(--radius-chip)] bg-raised px-3 py-2.5 text-body-md text-on-surface hairline placeholder:text-on-surface-faint focus:outline-none focus:ring-1 focus:ring-secondary'
const labelClasses = 'flex flex-col gap-1.5 text-body-sm text-on-surface-variant'
/** The app's own date field, dressed like the other boxes on this form. */
const fieldTriggerClasses = `${inputClasses} flex items-center justify-between gap-3 text-left`

/** A yes/no that has no default, so an unanswered one is visibly unanswered. */
function YesNo({
  value,
  onChange,
  label,
  yes = 'Yes',
  no = 'No',
  invalid = false,
  'aria-describedby': describedBy,
}: {
  value: boolean | null
  onChange: (next: boolean) => void
  label: string
  yes?: string
  no?: string
  /** Not answered yet, and they have tried to go on. */
  invalid?: boolean
  'aria-describedby'?: string
}) {
  return (
    <div
      role="group"
      aria-label={label}
      aria-describedby={describedBy}
      className={`flex gap-2 rounded-full ${invalid ? 'field-error' : ''}`}
    >
      {[
        { on: true, text: yes },
        { on: false, text: no },
      ].map((option) => (
        <button
          key={option.text}
          type="button"
          aria-pressed={value === option.on}
          onClick={() => onChange(option.on)}
          className={`flex-1 rounded-full px-4 py-2.5 text-body-sm transition-colors duration-200 ${
            value === option.on
              ? 'bg-primary font-semibold text-on-primary'
              : 'bg-raised text-on-surface hairline hover:border-secondary'
          }`}
        >
          {option.text}
        </button>
      ))}
    </div>
  )
}

/** What is already on record of the half only they, the Owner, the Admins and a Pastor can read. */
interface StoredStatus {
  visa_type: string | null
  visa_has_expiry: boolean | null
  visa_expiry: string | null
  has_dbs: boolean | null
  visa_note: string | null
}

/**
 * `completing` is the same form for somebody already in (0276): one of its
 * questions has no answer on their profile, so they are back at the door
 * until it does. What they gave before is filled in, the blanks are marked
 * from the start, and the words say why they are seeing it.
 */
export function JoiningPage({ completing = false }: { completing?: boolean }) {
  const { profile, refreshProfile, signOut } = useAuth()
  const errorText = useErrorText()
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  /*
   * Signed out under their feet. The save then goes up with no sign-in at
   * all, the database refuses an anonymous visitor, and the app used to
   * call that "You don't have permission to do that" — which a newcomer
   * with every right to save their own details could do nothing with
   * (Jessa, November 2026: three refused saves, then signing in again
   * fixed it). So it is said as what it is, with the way out.
   */
  const [signedOut, setSignedOut] = useState(false)
  /** Set on the first attempt to finish, so nothing is red before it is due. */
  const [tried, setTried] = useState(completing)
  /** Their status and DBS answer as saved, read once, when completing. */
  const [stored, setStored] = useState<StoredStatus | null>(null)
  const profileId = profile?.id
  useEffect(() => {
    if (!completing || !profileId) return
    let cancelled = false
    void supabase
      .from('profile_sensitive')
      .select('visa_type, has_dbs, visa_expiry, visa_has_expiry, visa_note')
      .eq('user_id', profileId)
      .maybeSingle()
      .then(({ data }) => {
        if (!cancelled && data) setStored(data as StoredStatus)
      })
    return () => {
      cancelled = true
    }
  }, [completing, profileId])
  /*
   * The details of their DBS as saved (0324), read once, when completing:
   * null for none, undefined until the database has answered. Until then
   * the DBS questions are not drawn, so what they gave before is never
   * shown as blanks to fill in again. A read that fails is "none": they
   * are asked, which is the safe way to be wrong.
   */
  const [storedDbs, setStoredDbs] = useState<DbsDetails | null | undefined>(completing ? undefined : null)
  useEffect(() => {
    if (!completing || !profileId) return
    let cancelled = false
    fetchDbs(profileId)
      .then((record) => {
        if (!cancelled) setStoredDbs(record.details)
      })
      .catch(() => {
        if (!cancelled) setStoredDbs(null)
      })
    return () => {
      cancelled = true
    }
  }, [completing, profileId])
  /*
   * Their household's address as saved, read once: theirs from the profile,
   * or their spouse's from a household they were linked into. Until it has
   * been read the address boxes are not drawn, so a saved address is never
   * shown as a blank to be typed again.
   */
  const [home, setHome] = useState<Household | null | undefined>(undefined)
  useEffect(() => {
    if (!profileId) return
    let cancelled = false
    void fetchHouseholds()
      .then((data) => {
        if (!cancelled) setHome(myFamily(data, profileId).home)
      })
      .catch(() => {
        // Could not be read: the boxes are shown empty rather than not at all.
        if (!cancelled) setHome(null)
      })
    return () => {
      cancelled = true
    }
  }, [profileId])
  /** Whether what is in the phone box is a number; the box itself knows. */
  const [phoneStatus, setPhoneStatus] = useState<PhoneStatus>('empty')
  const [emergencyPhoneStatus, setEmergencyPhoneStatus] = useState<PhoneStatus>('empty')

  /*
   * What they have typed, over what signing up already knew.
   *
   * Held as the edits alone rather than as a filled-in copy of the
   * profile, so there is no effect syncing one piece of state from
   * another — which is the shape that loops the moment the thing it
   * syncs from is a new object on every render, as a context's value is.
   * An untouched field simply reads through to the profile.
   */
  const [edits, setEdits] = useState<Partial<JoiningAnswers>>({})

  const savedMarital: MaritalStatus | '' =
    MARITAL_STATUSES.find((m) => m.value === profile?.marital_status)?.value ?? ''

  const answers: JoiningAnswers = {
    firstName: edits.firstName ?? profile?.first_name ?? '',
    lastName: edits.lastName ?? profile?.last_name ?? '',
    singleName: edits.singleName ?? profile?.single_name === true,
    phone: edits.phone ?? profile?.phone ?? '',
    dob: edits.dob ?? profile?.dob ?? '',
    maritalStatus: edits.maritalStatus ?? savedMarital,
    anniversary: edits.anniversary ?? profile?.anniversary ?? '',
    visaType: edits.visaType ?? stored?.visa_type ?? '',
    // A date on record says there is one, whether or not the yes was ever stored.
    visaHasExpiry: edits.visaHasExpiry ?? stored?.visa_has_expiry ?? (stored?.visa_expiry ? true : null),
    visaExpiry: edits.visaExpiry ?? stored?.visa_expiry ?? '',
    // Asked afresh of a newcomer; somebody completing has answered it before.
    hasDbs: edits.hasDbs ?? (completing && stored ? stored.has_dbs === true : null),
    dbsKind: edits.dbsKind ?? storedDbs?.kind ?? '',
    dbsCertificate: edits.dbsCertificate ?? storedDbs?.certificate_number ?? '',
    dbsShareCode: edits.dbsShareCode ?? storedDbs?.share_code ?? '',
    // The surname on the certificate is nearly always the one above: offered, and theirs to change.
    dbsSurname: edits.dbsSurname ?? storedDbs?.surname ?? edits.lastName ?? profile?.last_name ?? '',
    dbsIssued: edits.dbsIssued ?? storedDbs?.issued_on?.slice(0, 10) ?? '',
    dbsWorkforce: edits.dbsWorkforce ?? storedDbs?.workforce ?? '',
    dbsUpdateService: edits.dbsUpdateService ?? storedDbs?.update_service ?? null,
    // Permission stands for what is already saved, and is asked again the moment a detail changes.
    dbsConsent: edits.dbsConsent ?? !!storedDbs,
    visaNote: edits.visaNote ?? stored?.visa_note ?? '',
    addressLine1: edits.addressLine1 ?? home?.address_line1 ?? '',
    addressLine2: edits.addressLine2 ?? home?.address_line2 ?? '',
    town: edits.town ?? home?.town ?? '',
    postcode: edits.postcode ?? home?.postcode ?? '',
    emergencyName: edits.emergencyName ?? profile?.emergency_contact_name ?? '',
    emergencyRelation: edits.emergencyRelation ?? emergencyRelationOf(profile?.emergency_contact_relation),
    emergencyPhone: edits.emergencyPhone ?? profile?.emergency_contact_phone ?? '',
  }

  const set = <K extends keyof JoiningAnswers>(key: K, value: JoiningAnswers[K]) =>
    setEdits((current) => ({ ...current, [key]: value }))
  /** A DBS detail changed: permission is for the details as they stand, so the box is unticked. */
  const setDbs = (patch: Partial<DbsAnswers>) =>
    setEdits((current) => {
      const next: Partial<JoiningAnswers> = { ...current }
      const write = next as Record<string, unknown>
      for (const field of Object.keys(patch) as DbsField[]) write[DBS_JOINING_FIELD[field]] = patch[field]
      if (!('consent' in patch)) next.dbsConsent = false
      return next
    })
  const dbsAnswers = dbsOf(answers)
  const dbsEdited = (Object.values(DBS_JOINING_FIELD) as (keyof JoiningAnswers)[]).some((field) => field in edits)

  const missing = missingAnswers(answers)
  const bad = invalidAnswers(answers)
  // A number that is typed but not valid is a problem, not a missing answer.
  const phoneBad = phoneStatus === 'invalid'
  const emergencyPhoneBad = emergencyPhoneStatus === 'invalid'
  const blocked = missing.length > 0 || phoneBad || emergencyPhoneBad || Object.keys(bad).length > 0
  // Red when it is blank after a try to go on, or filled in and wrong.
  const wants = (field: keyof JoiningAnswers) => (tried && missing.includes(field)) || !!bad[field]
  const redRing = (field: keyof JoiningAnswers) => (wants(field) ? 'field-error' : '')
  // What is wrong with a field, in words: wrong beats blank, and a blank
  // only speaks up once they have tried to go in.
  const messageFor = (field: keyof JoiningAnswers) =>
    bad[field] ?? (tried && missing.includes(field) ? MISSING_TEXT[field].message : null)
  const problem = (field: keyof JoiningAnswers) => {
    const text = messageFor(field)
    return text ? (
      <span id={`${joiningFieldId(field)}-error`} className="text-label-sm text-error">
        {text}
      </span>
    ) : null
  }
  /** For the control itself: marked wrong, and pointing at the words. */
  const described = (field: keyof JoiningAnswers) =>
    messageFor(field) ? { 'aria-invalid': true, 'aria-describedby': `${joiningFieldId(field)}-error` } : {}
  const settled = isSettledStatus(answers.visaType)

  /*
   * Everything standing between them and the app, in the order it sits on
   * the page — so "take me there" goes to the first, and the list by the
   * button reads top to bottom.
   */
  const ORDER: (keyof JoiningAnswers)[] = [
    'firstName', 'lastName', 'phone', 'dob', 'maritalStatus', 'anniversary',
    'visaType', 'visaHasExpiry', 'visaExpiry', 'hasDbs',
    'dbsKind', 'dbsCertificate', 'dbsShareCode', 'dbsSurname', 'dbsIssued', 'dbsWorkforce', 'dbsUpdateService', 'dbsConsent',
    'addressLine1', 'town', 'postcode', 'emergencyName', 'emergencyRelation', 'emergencyPhone',
  ]
  // Only questions on the screen: the expiry ones appear once a status is
  // chosen, and naming a question nobody can see is its own confusion.
  const dbsOnScreen = new Set<keyof JoiningAnswers>(
    answers.hasDbs === true ? dbsAsked(dbsAnswers).map((field) => DBS_JOINING_FIELD[field]) : [],
  )
  const onScreen = (f: keyof JoiningAnswers) =>
    f.startsWith('dbs') ? dbsOnScreen.has(f) : (f !== 'visaHasExpiry' && f !== 'visaExpiry') || !!answers.visaType
  const toFix = ORDER.filter(
    (f) =>
      onScreen(f) &&
      (missing.includes(f) ||
        !!bad[f] ||
        (f === 'phone' && phoneBad) ||
        (f === 'emergencyPhone' && emergencyPhoneBad)),
  )

  /** Bring a question into view and put the cursor in it. */
  const goTo = (field: keyof JoiningAnswers) => {
    const place = document.getElementById(joiningFieldId(field))
    if (!place) return
    // Guarded: jsdom has no scrollIntoView.
    if (typeof place.scrollIntoView === 'function') place.scrollIntoView({ block: 'center', behavior: 'smooth' })
    // The box to type in before any picker beside it (the phone's country).
    const control =
      place.querySelector<HTMLElement>('input') ??
      place.querySelector<HTMLElement>('button, [tabindex]:not([tabindex="-1"])')
    control?.focus({ preventScroll: true })
  }

  async function finish(event: FormEvent) {
    event.preventDefault()
    setTried(true)
    if (blocked) {
      // On a phone the blank is nearly always off the screen; a button
      // that does nothing visible is what left people stuck.
      if (toFix[0]) goTo(toFix[0])
      return
    }
    if (!profile) return

    setSaving(true)
    setError(null)
    setSignedOut(false)
    // Ask for the sign-in first: a lapsed one is refreshed here if it can
    // be, and if it cannot there is no point sending the answers.
    const { data: current } = await supabase.auth.getSession()
    const session =
      current.session ?? (await supabase.auth.refreshSession()).data.session
    if (!session) {
      setSaving(false)
      setSignedOut(true)
      return
    }
    const rows = toProfileRows(answers)
    // The address first, and by itself: it is the household's, through its
    // own function, and a refusal there must not leave the rest half saved
    // with the door still shut and nothing said.
    try {
      await saveAddress(rows.address)
    } catch (err) {
      setSaving(false)
      if ((err as { code?: string } | null)?.code === '42501' && !(await supabase.auth.getSession()).data.session) {
        setSignedOut(true)
        return
      }
      setError(errorText(err, 'Could not save your address.'))
      return
    }
    // The DBS details next, through their own function too (0324), and only
    // when there is something new to say: saving them again is giving
    // permission again, which is theirs to do and not the form's.
    if (answers.hasDbs === true && (!storedDbs || dbsEdited)) {
      try {
        await saveMyDbs(dbsAnswers)
      } catch (err) {
        setSaving(false)
        if ((err as { code?: string } | null)?.code === '42501' && !(await supabase.auth.getSession()).data.session) {
          setSignedOut(true)
          return
        }
        setError(errorText(err, 'Could not save your DBS details.'))
        return
      }
    }
    const [{ error: profileError }, { error: sensitiveError }] = await Promise.all([
      supabase
        .from('profiles')
        .update({ ...rows.profile, onboarded_at: profile.onboarded_at ?? new Date().toISOString() })
        .eq('id', profile.id),
      supabase.from('profile_sensitive').update(rows.sensitive).eq('user_id', profile.id),
    ])
    setSaving(false)

    if (profileError || sensitiveError) {
      const err = profileError ?? sensitiveError
      // Refused as nobody: the sign-in lapsed between the check and the save.
      if ((err as { code?: string } | null)?.code === '42501' && !(await supabase.auth.getSession()).data.session) {
        setSignedOut(true)
        return
      }
      setError(errorText(err, 'Could not save your details.'))
      return
    }
    await refreshProfile()
  }

  return (
    <div className="mx-auto flex min-h-svh w-full max-w-xl flex-col justify-center px-4 py-10">
      <div className="mb-6 flex items-center gap-3">
        <AppMark />
        <span className="font-mono text-label-sm text-on-surface-faint">
          Rehoboth International Ministries
        </span>
      </div>

      <h1 className="text-headline-lg">
        {completing
          ? 'A few details are missing.'
          : profile?.first_name
            ? `Welcome, ${profile.first_name}.`
            : 'Welcome.'}
      </h1>
      <p className="mt-2 text-body-md text-on-surface-variant">
        {completing
          ? 'The church now asks everybody for these, your address and somebody to ring in an emergency among them. What you gave before is filled in — add what is marked below and you are straight back in.'
          : 'A few things before you start — they go straight onto your profile, and you can change any of them later.'}
      </p>
      <RequiredKey className="mt-2" />

      <form onSubmit={finish} className="mt-6 flex flex-col gap-5">
        <section className="rounded-[var(--radius-card)] bg-surface-lowest p-5 hairline">
          <h2 className="font-mono text-label-sm text-on-surface-variant">
            Who you are
          </h2>
          <div className="mt-4 flex flex-col gap-4">
            <div className="flex flex-col gap-4 sm:flex-row sm:gap-3">
              <label id={joiningFieldId('firstName')} className={`min-w-0 flex-1 ${labelClasses}`}>
                <span className="required-mark">First name</span>
                <input
                  value={answers.firstName}
                  onChange={(e) => set('firstName', e.target.value)}
                  onBlur={() => set('firstName', tidyName(answers.firstName))}
                  autoComplete="given-name"
                  {...described('firstName')}
                  className={`${inputClasses} ${redRing('firstName')}`}
                />
                {problem('firstName')}
              </label>
              <label id={joiningFieldId('lastName')} className={`min-w-0 flex-1 ${labelClasses}`}>
                <span className={!answers.singleName ? 'required-mark' : undefined}>Last name</span>
                <input
                  value={answers.lastName}
                  onChange={(e) => set('lastName', e.target.value)}
                  onBlur={() => set('lastName', tidyName(answers.lastName))}
                  autoComplete="family-name"
                  // One name: nothing to type here (0323).
                  disabled={answers.singleName === true}
                  {...described('lastName')}
                  className={`${inputClasses} ${redRing('lastName')} disabled:opacity-50`}
                />
                {problem('lastName')}
              </label>
            </div>
            <OneNameBox
              checked={answers.singleName === true}
              onChange={(one) => setEdits((current) => ({ ...current, singleName: one, ...(one ? { lastName: '' } : {}) }))}
            />
            <div id={joiningFieldId('phone')} className="flex flex-col gap-1.5">
              <PhoneField
                value={answers.phone}
                onChange={(v) => set('phone', v)}
                onStatus={setPhoneStatus}
                showError={tried}
                normalise
                inputClassName={wants('phone') ? 'field-error' : ''}
              />
              {/* A typed number that is wrong is the field's own to say. */}
              {problem('phone')}
            </div>
            <label id={joiningFieldId('dob')} className={labelClasses}>
              <span className="required-mark">Date of birth</span>
              <DateField
                value={answers.dob}
                onChange={(d) => set('dob', d)}
                label="Date of birth"
                // Nobody with an account is younger than this (lib/ownAge): the picker does not offer today.
                max={latestOwnDob()}
                className={`${fieldTriggerClasses} ${wants('dob') ? 'field-error' : ''}`}
              />
              {messageFor('dob') ? problem('dob') : <AgeNote dob={answers.dob} />}
            </label>
          </div>
        </section>

        <section className="rounded-[var(--radius-card)] bg-surface-lowest p-5 hairline">
          <h2 className="font-mono text-label-sm text-on-surface-variant">
            Family
          </h2>
          <div className="mt-4 flex flex-col gap-4">
            <label id={joiningFieldId('maritalStatus')} className={labelClasses}>
              <span className="required-mark">Marital status</span>
              <Select
                value={answers.maritalStatus}
                onChange={(value) => set('maritalStatus', value as JoiningAnswers['maritalStatus'])}
                placeholder="Choose one"
                aria-label="Marital status"
                className={triggerClasses}
                {...described('maritalStatus')}
                options={MARITAL_STATUSES.map((m) => ({ value: m.value, label: m.label }))}
              />
              {problem('maritalStatus')}
            </label>
            {/* Asked of somebody married, and of nobody else: a blank
                anniversary on a single person is not missing information. */}
            {answers.maritalStatus === 'married' && (
              <label id={joiningFieldId('anniversary')} className={labelClasses}>
                <span className="required-mark">Wedding anniversary</span>
                <DateField
                  value={answers.anniversary}
                  onChange={(d) => set('anniversary', d)}
                  label="Wedding anniversary"
                  max={todayIso()}
                  className={`${fieldTriggerClasses} ${wants('anniversary') ? 'field-error' : ''}`}
                />
                {messageFor('anniversary') ? (
                  problem('anniversary')
                ) : (
                  <span className="text-label-sm text-on-surface-faint">
                    Shown on the Dashboard and the Calendar, like your birthday.
                  </span>
                )}
              </label>
            )}
          </div>
        </section>

        <section className="rounded-[var(--radius-card)] bg-surface-lowest p-5 hairline">
          <h2 className="font-mono text-label-sm text-on-surface-variant">
            Right to be here, and DBS
          </h2>
          <p className="mt-1 text-label-md text-on-surface-faint">
            Only you, the Owner, the Admins and a Pastor can see these.
          </p>
          <div className="mt-4 flex flex-col gap-4">
            <label id={joiningFieldId('visaType')} className={labelClasses}>
              <span className="required-mark">Your status in the UK</span>
              <Select
                value={answers.visaType}
                onChange={(value) => set('visaType', value)}
                placeholder="Choose one"
                aria-label="Your status in the UK"
                className={triggerClasses}
                {...described('visaType')}
                options={VISA_TYPES.map((v) => ({ value: v.value, label: v.label }))}
              />
              {problem('visaType')}
            </label>

            {/* A citizen and somebody settled here are not asked: their
                status does not run out, and asking implies it does. */}
            {answers.visaType && !settled && (
              <div id={joiningFieldId('visaHasExpiry')} className={labelClasses}>
                <span className="required-mark">Does it have an expiry date?</span>
                <YesNo
                  label="Does your visa have an expiry date?"
                  invalid={wants('visaHasExpiry')}
                  aria-describedby={described('visaHasExpiry')['aria-describedby']}
                  value={answers.visaHasExpiry}
                  onChange={(next) => set('visaHasExpiry', next)}
                />
                {problem('visaHasExpiry')}
              </div>
            )}

            {answers.visaType && !settled && answers.visaHasExpiry === true && (
              <label id={joiningFieldId('visaExpiry')} className={labelClasses}>
                <span className="required-mark">Expiry date</span>
                <DateField
                  value={answers.visaExpiry}
                  onChange={(d) => set('visaExpiry', d)}
                  label="Visa expiry date"
                  className={`${fieldTriggerClasses} ${redRing('visaExpiry')}`}
                />
                {problem('visaExpiry')}
              </label>
            )}

            {answers.visaType && (
              <VisaNoteField
                value={answers.visaNote}
                onChange={(next) => set('visaNote', next)}
                labelClassName={labelClasses}
              />
            )}

            <div id={joiningFieldId('hasDbs')} className={labelClasses}>
              <span className="required-mark">Do you have a valid DBS check?</span>
              <YesNo
                label="Do you have a valid DBS check?"
                invalid={wants('hasDbs')}
                aria-describedby={described('hasDbs')['aria-describedby']}
                value={answers.hasDbs}
                onChange={(next) => set('hasDbs', next)}
              />
              {problem('hasDbs')}
              <span className="text-label-sm text-on-surface-faint">
                Some teams need one. If you are not sure, answer no — a head will tell you. If you answer yes, you are
                asked for the certificate’s details, so that it can be checked.
              </span>
            </div>

            {/* A yes is the details as well (0324). Not drawn until what
                they gave before has been read. */}
            {answers.hasDbs === true && storedDbs !== undefined && (
              <DbsFields
                value={dbsAnswers}
                onChange={setDbs}
                messageFor={(field) => messageFor(DBS_JOINING_FIELD[field])}
                idFor={(field) => joiningFieldId(DBS_JOINING_FIELD[field])}
                dob={answers.dob}
                inputClassName={inputClasses}
                triggerClassName={fieldTriggerClasses}
              />
            )}
          </div>
        </section>

        <section className="rounded-[var(--radius-card)] bg-surface-lowest p-5 hairline">
          <h2 className="font-mono text-label-sm text-on-surface-variant">
            Where you live
          </h2>
          <p className="mt-1 text-label-md text-on-surface-faint">
            Only you, your family on the app, the Owner and the Admins can see this. A linked spouse shares it.
          </p>
          {home === undefined ? (
            <p className="mt-4 text-body-sm text-on-surface-variant">Loading your address…</p>
          ) : (
            <div className="mt-4 flex flex-col gap-4">
              <label id={joiningFieldId('addressLine1')} className={labelClasses}>
                <span className="required-mark">Address line 1</span>
                <input
                  value={answers.addressLine1}
                  onChange={(e) => set('addressLine1', e.target.value)}
                  maxLength={ADDRESS_LIMITS.line}
                  autoComplete="address-line1"
                  {...described('addressLine1')}
                  className={`${inputClasses} ${redRing('addressLine1')}`}
                />
                {problem('addressLine1')}
              </label>
              <label id={joiningFieldId('addressLine2')} className={labelClasses}>
                <span>
                  Address line 2 <span className="text-on-surface-faint">(optional)</span>
                </span>
                <input
                  value={answers.addressLine2}
                  onChange={(e) => set('addressLine2', e.target.value)}
                  maxLength={ADDRESS_LIMITS.line}
                  autoComplete="address-line2"
                  className={inputClasses}
                />
              </label>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-[1fr_10rem] sm:gap-3">
                <label id={joiningFieldId('town')} className={`min-w-0 ${labelClasses}`}>
                  <span className="required-mark">Town or city</span>
                  <input
                    value={answers.town}
                    onChange={(e) => set('town', e.target.value)}
                    maxLength={ADDRESS_LIMITS.town}
                    autoComplete="address-level2"
                    {...described('town')}
                    className={`${inputClasses} ${redRing('town')}`}
                  />
                  {problem('town')}
                </label>
                <label id={joiningFieldId('postcode')} className={`min-w-0 ${labelClasses}`}>
                  <span className="required-mark">Postcode</span>
                  <input
                    value={answers.postcode}
                    onChange={(e) => set('postcode', e.target.value)}
                    maxLength={ADDRESS_LIMITS.postcode}
                    autoComplete="postal-code"
                    {...described('postcode')}
                    className={`${inputClasses} uppercase ${redRing('postcode')}`}
                  />
                  {problem('postcode')}
                </label>
              </div>
            </div>
          )}
        </section>

        <section className="rounded-[var(--radius-card)] bg-surface-lowest p-5 hairline">
          <h2 className="font-mono text-label-sm text-on-surface-variant">
            In an emergency
          </h2>
          <p className="mt-1 text-label-md text-on-surface-faint">
            Somebody we can ring if something happens to you at church. Only you, the Owner and the Admins can see this.
          </p>
          <div className="mt-4 flex flex-col gap-4">
            <label id={joiningFieldId('emergencyName')} className={labelClasses}>
              <span className="required-mark">Their name</span>
              <input
                value={answers.emergencyName}
                onChange={(e) => set('emergencyName', e.target.value)}
                onBlur={() => set('emergencyName', tidyName(answers.emergencyName))}
                maxLength={EMERGENCY_NAME_LIMIT}
                autoComplete="off"
                {...described('emergencyName')}
                className={`${inputClasses} ${redRing('emergencyName')}`}
              />
              {problem('emergencyName')}
            </label>
            <label id={joiningFieldId('emergencyRelation')} className={labelClasses}>
              <span className="required-mark">Who they are to you</span>
              <Select
                value={answers.emergencyRelation}
                onChange={(value) => set('emergencyRelation', value as JoiningAnswers['emergencyRelation'])}
                placeholder="Choose one"
                aria-label="Who they are to you"
                className={triggerClasses}
                {...described('emergencyRelation')}
                options={emergencyRelationOptions(answers.emergencyRelation)}
              />
              {problem('emergencyRelation')}
            </label>
            <div id={joiningFieldId('emergencyPhone')} className="flex flex-col gap-1.5">
              <PhoneField
                required
                label="Their phone number"
                countryLabel="Country code of their number"
                autoComplete="off"
                value={answers.emergencyPhone}
                onChange={(v) => set('emergencyPhone', v)}
                onStatus={setEmergencyPhoneStatus}
                showError={tried}
                inputClassName={wants('emergencyPhone') ? 'field-error' : ''}
              />
              {problem('emergencyPhone')}
            </div>
          </div>
        </section>

        {/* What is left, by name, each a way back to it — not a count
            that leaves them hunting up the page for red. */}
        {tried && toFix.length > 0 && (
          <div
            role="alert"
            className="rounded-[var(--radius-chip)] bg-error-container px-3 py-2.5 text-body-sm text-on-error-container"
          >
            <p className="font-medium">
              {toFix.length === 1
                ? 'One thing still needs your attention:'
                : `${toFix.length} things still need your attention:`}
            </p>
            <ul className="mt-1.5 flex flex-col gap-1">
              {toFix.map((f) => (
                <li key={f}>
                  <button type="button" onClick={() => goTo(f)} className="text-left underline underline-offset-2">
                    {MISSING_TEXT[f].label}
                    {missing.includes(f) ? '' : ' — check what you entered'}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
        {signedOut && (
          <div
            role="alert"
            className="rounded-[var(--radius-chip)] bg-error-container px-3 py-2.5 text-body-sm text-on-error-container"
          >
            <p className="font-medium">You’ve been signed out on this phone.</p>
            <p className="mt-1">
              Nothing was saved. Sign in again with your email and password, and you’ll come back to
              this form to finish.
            </p>
            <button
              type="button"
              onClick={() => void signOut()}
              className="mt-2 rounded-full bg-primary px-4 py-2 text-label-md font-semibold text-on-primary"
            >
              Sign in again
            </button>
          </div>
        )}
        {error && (
          <p className="rounded-[var(--radius-chip)] bg-error-container px-3 py-2 text-body-sm text-on-error-container">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={saving}
          className="rounded-full bg-primary px-5 py-3 text-body-md font-semibold text-on-primary hover:opacity-90 disabled:opacity-60"
        >
          {saving ? 'Saving…' : completing ? 'Save and carry on' : 'Finish and go in'}
        </button>
      </form>
    </div>
  )
}
