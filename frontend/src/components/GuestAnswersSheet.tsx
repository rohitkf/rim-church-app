import { useState } from 'react'
import { FormSheet } from './FormSheet'
import { GuestFormFields } from './GuestFormFields'
import type { PhoneStatus } from '../lib/phone'
import { entryProblems, tidyAnswers, type FormProblem, type GuestAnswers } from '../lib/guestForm'
import { pastorName, saveVisitAnswers, type GuestPastor, type GuestVisit } from '../lib/guestPastors'
import { useSaving } from '../lib/useSaving'

/**
 * The church fills a visit's form in for the pastor (0367): one that came
 * back on paper or in a message, or the record of a visit long over. The
 * same questions the pastor is asked, held to less: a paper form comes
 * back half filled, so nothing is required but that something is written.
 *
 * There is no confirmation here. That and the signature are the pastor's
 * to give; where the visit is still to come, their link opens with this
 * filled in, for them to check, sign and send.
 */
export function GuestAnswersSheet({ pastor, visit, onClose, onSaved }: { pastor: GuestPastor; visit: GuestVisit; onClose: () => void; onSaved: () => void }) {
  const [a, setA] = useState<GuestAnswers>(() =>
    visit.answers
      ? { ...visit.answers, accessibility_needed: visit.answers.accessibility_needed ?? !!visit.answers.accessibility }
      : {
          // What the directory already knows of them, so it is not typed twice.
          full_name: pastorName(pastor),
          phone: pastor.phone ?? '',
          more_phones: pastor.more_phones,
          email: pastor.email ?? '',
          home_church: pastor.home_church ?? '',
          place: pastor.place ?? '',
        },
  )
  const [start] = useState(() => a.phone ?? '')
  const [phone, setPhone] = useState<PhoneStatus>('empty')
  const [startOthers] = useState(() => a.more_phones ?? [])
  const [otherPhoneWrong, setOtherPhoneWrong] = useState(false)
  const [tried, setTried] = useState(false)
  const { busy, error, setError, run } = useSaving('The form could not be saved.')

  // Said as it stands now, once a save has been tried: a line goes as soon as it is put right.
  const problems: FormProblem[] = tried ? entryProblems(a, phone === 'invalid', otherPhoneWrong) : []

  const save = () => {
    const found = entryProblems(a, phone === 'invalid', otherPhoneWrong)
    setTried(true)
    if (found.length) {
      setError(found[0].text)
      document.getElementById(`gf-${found[0].spot}`)?.focus()
      return
    }
    void run(() => saveVisitAnswers(visit.id, tidyAnswers(a, 'church')), onSaved)
  }

  return (
    <FormSheet title={visit.answers ? 'Change what you entered' : 'Fill in their form'} onClose={onClose} onSubmit={save} busy={busy} submitLabel="Save the form" error={error}>
      <p className="text-body-sm text-on-surface-variant">
        For a form that came back on paper or in a message. Fill in what they wrote and leave the rest. The confirmation and the signature are theirs to give: while the visit is still to come, their link
        opens with this filled in, for them to check, sign and send.
      </p>
      <GuestFormFields a={a} change={setA} problems={problems} phoneStart={start} phoneWrong={phone === 'invalid'} onPhoneStatus={setPhone} morePhonesStart={startOthers} onMorePhonesWrong={setOtherPhoneWrong} showErrors={tried} voice="church" asksDays={visit.days_theirs} />
    </FormSheet>
  )
}
