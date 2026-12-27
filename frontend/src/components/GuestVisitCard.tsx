import { useId, useRef, useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { ActionButton, Eyebrow, Tile } from './Surface'
import { useConfirmAction } from './ConfirmAction'
import { MoneySheet, PlanSheet, TalkSheet, VisitSheet } from './GuestPastorSheets'
import { GuestVisitDetails } from './GuestVisitDetails'
import { GuestAnswersSheet } from './GuestAnswersSheet'
import { SignatureMark } from './SignaturePad'
import { ChevronRightIcon } from './icons'
import { pounds } from '../lib/money'
import { showToast } from '../lib/toast'
import { daysWords, deletedWithUndo, useBinDays } from '../lib/recycleBin'
import { useErrorText } from '../lib/useErrorText'
import { answerHeadline, answerSections } from '../lib/guestForm'
import {
  FILE_TYPES,
  FORM_STATE_LABEL,
  MONEY_LABEL,
  addGuestFile,
  claimsFor,
  fileSize,
  formState,
  formUrl,
  lastPlanSend,
  lastSend,
  mergePastors,
  moneyTotal,
  neverWent,
  pastorName,
  removeGuestFile,
  removeMoney,
  removeTalk,
  removeVisit,
  sendVisitLink,
  sendVisitPlan,
  signedGuestFile,
  visitDays,
  visitIsDifferent,
  visitWhen,
  type FormState,
  type GuestMoney,
  type GuestRecord,
  type GuestTalk,
  type GuestVisit,
} from '../lib/guestPastors'
import { copyText } from '../lib/useCopied'

const STATE_TONE: Record<FormState, string> = {
  received: 'bg-accent-green/15 text-accent-green-soft',
  entered: 'bg-accent-blue/15 text-accent-blue-soft',
  waiting: 'bg-accent-orange/15 text-accent-orange-soft',
  not_sent: 'bg-accent-blue/15 text-accent-blue-soft',
  none: 'bg-raised-strong text-on-surface-variant',
}

const shortDay = (iso: string) => new Date(`${iso.slice(0, 10)}T12:00:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })

function Part({ title, aside, children }: { title: string; aside?: ReactNode; children: ReactNode }) {
  return (
    <section aria-label={title} className="flex flex-col gap-3 border-t border-outline-variant pt-4">
      <header className="flex flex-wrap items-center justify-between gap-2">
        <Eyebrow>{title}</Eyebrow>
        {aside}
      </header>
      {children}
    </section>
  )
}

/**
 * One visit of a guest pastor (0366): a line when closed — its days, what
 * for, where its form stands — and opened, everything about it. What they
 * sent on the form is the record of that visit as it was sent; the rest is
 * the church's own, and theirs alone: notes, the services they spoke at,
 * money, files.
 */
export function GuestVisitCard({ record, visit, today, startOpen = false, onChanged }: { record: GuestRecord; visit: GuestVisit; today: string; startOpen?: boolean; onChanged: () => void }) {
  const [open, setOpen] = useState(startOpen)
  const bodyId = useId()
  const state = formState(visit, record.mail, today)
  const when = visitWhen(visit, today)
  return (
    <Tile as="article" className="flex flex-col gap-0 !p-0">
      <h3 className="m-0">
        <button type="button" aria-expanded={open} aria-controls={bodyId} onClick={() => setOpen(!open)} className="flex w-full items-start justify-between gap-3 rounded-[var(--radius-card)] px-5 py-4 text-left">
          <span className="min-w-0">
            <span className="block break-words text-body-lg font-semibold text-on-surface">{visitDays(visit.from_date, visit.to_date)}</span>
            <span className="block break-words text-body-sm text-on-surface-variant">
              {[visit.occasion, !visit.from_date ? 'They are asked for the days' : when === 'now' ? 'Here now' : when === 'coming' ? 'Still to come' : null].filter(Boolean).join(' · ') || 'A visit'}
            </span>
            {/* Under the words, not beside them: beside, on a phone, it squeezed "anniversary" onto two lines. */}
            <span className={`mt-2 inline-block rounded-full px-2.5 py-1 font-mono text-label-sm ${STATE_TONE[state]}`}>{FORM_STATE_LABEL[state]}</span>
          </span>
          <ChevronRightIcon width={18} height={18} className={`mt-1 shrink-0 text-on-surface-variant transition-transform ${open ? 'rotate-90' : ''}`} aria-hidden="true" />
        </button>
      </h3>
      {open && (
        <div id={bodyId} className="flex flex-col gap-4 px-5 pb-5">
          <VisitBody record={record} visit={visit} today={today} state={state} onChanged={onChanged} />
        </div>
      )}
    </Tile>
  )
}

function VisitBody({ record, visit, today, state, onChanged }: { record: GuestRecord; visit: GuestVisit; today: string; state: FormState; onChanged: () => void }) {
  const binDays = useBinDays()
  const errorText = useErrorText()
  const { ask, dialog } = useConfirmAction()
  const [busy, setBusy] = useState(false)
  const [editing, setEditing] = useState(false)
  const [entering, setEntering] = useState(false)
  const [talk, setTalk] = useState<GuestTalk | 'new' | null>(null)
  const [money, setMoney] = useState<GuestMoney | 'new' | null>(null)
  const [planning, setPlanning] = useState(false)
  const picker = useRef<HTMLInputElement>(null)
  const { pastor } = record
  const talks = record.talks.filter((t) => t.visit_id === visit.id)
  const lines = record.money.filter((m) => m.visit_id === visit.id)
  const claims = claimsFor(visit, record.claims)
  const files = record.files.filter((f) => f.visit_id === visit.id)
  const sent = lastSend(visit.id, record.mail)
  const planSent = lastPlanSend(visit.id, record.mail)
  // What their link shows them (0384): the services, as it has them, and what is arranged.
  const talksSeen = talks.map((t) => ({ on: t.on_date, name: t.service_name, topic: t.topic ?? undefined }))
  const somethingArranged = talks.length > 0 || Object.keys(visit.plan ?? {}).length > 0
  const openForChanges = visitWhen(visit, today) !== 'past'
  const link = formUrl(visit.token)

  const act = async (work: () => Promise<unknown>, said: string | null, failed = 'That did not go through.') => {
    setBusy(true)
    try {
      await work()
      if (said) showToast(said)
      onChanged()
    } catch (err) {
      showToast(errorText(err, failed), 'error')
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      {visit.maybe_same_as && (
        <div role="status" className="flex flex-col gap-3 rounded-[var(--radius-chip)] bg-accent-orange/10 p-4">
          <p className="text-body-sm text-on-surface">
            This form gave the same email or phone as <span className="font-semibold">{record.others[visit.maybe_same_as] ?? 'another entry'}</span>, who is also in the directory. Are they
            the same person?
          </p>
          <div className="flex flex-wrap gap-2">
            <ActionButton
              tone="accent-quiet"
              size="sm"
              disabled={busy}
              onClick={() =>
                ask({
                  title: `Merge ${record.others[visit.maybe_same_as!] ?? 'the other entry'} into ${pastorName(pastor)}?`,
                  body: 'Their visits and files come here, and the other entry is removed. This entry keeps its own details and takes any it lacks.',
                  confirmLabel: 'Merge them',
                  onConfirm: () => void act(() => mergePastors(pastor.id, visit.maybe_same_as!), 'The two entries are one now.'),
                })
              }
            >
              Yes, merge them
            </ActionButton>
            <ActionButton tone="quiet" size="sm" disabled={busy} onClick={() => void act(() => visitIsDifferent(visit.id), null)}>
              No, they are different
            </ActionButton>
            <Link to={`/guest-pastors/${visit.maybe_same_as}`} className="self-center text-body-sm text-accent-blue-soft underline underline-offset-2">
              Open the other entry
            </Link>
          </div>
        </div>
      )}

      <Part title="Their form">
        {visit.days_theirs && (
          <p className="rounded-[var(--radius-chip)] bg-raised px-3 py-2 text-body-sm text-on-surface">
            {visit.from_date
              ? 'These days are the ones they gave on the form. If they change them there, the visit follows; “Change the visit” fixes them here.'
              : 'This visit has no days yet: the form asks them when they arrive and leave, and the visit takes those days.'}
          </p>
        )}
        {visit.answers ? (
          <>
            <p className="text-body-sm text-on-surface-variant">
              {answerHeadline(visit.answers) ? `${answerHeadline(visit.answers)}. ` : state === 'entered' ? '' : 'Sent back. '}
              {state === 'entered'
                ? `Filled in by the church${visit.answered_at ? ` on ${shortDay(visit.answered_at)}` : ''}, from what they sent. They have not signed it.`
                : visit.answered_at && `Sent ${shortDay(visit.answered_at)}${visit.submitted_at && visit.submitted_at.slice(0, 16) !== visit.answered_at.slice(0, 16) ? ', changed since first sent' : ''}.`}
            </p>
            <div className="flex flex-col gap-4">
              {answerSections(visit.answers).map((s) => (
                <dl key={s.title} className="grid gap-x-4 gap-y-1 sm:grid-cols-[11rem_minmax(0,1fr)]">
                  <dt className="col-span-full text-label-md font-semibold text-on-surface">{s.title}</dt>
                  {s.rows.map((r) => (
                    <div key={r.label} className="contents">
                      <dt className="text-body-sm text-on-surface-variant">{r.label}</dt>
                      <dd className="m-0 whitespace-pre-line break-words text-body-sm text-on-surface">{r.value}</dd>
                    </div>
                  ))}
                </dl>
              ))}
              {visit.answers.signature && <SignatureMark path={visit.answers.signature} label={`Signed by hand${visit.answers.signed_name ? `: ${visit.answers.signed_name}` : ''}`} />}
            </div>
          </>
        ) : (
          <p className="text-body-sm text-on-surface-variant">
            {state === 'none'
              ? 'No form was filled in for this visit. If you have it on paper, fill it in for them here.'
              : state === 'waiting'
                ? 'They have the link and have not sent the form back yet. If it came on paper instead, fill it in for them.'
                : 'Send them the link below. They fill the form in without an account, and you are told when it comes back. If it came on paper, fill it in for them.'}
          </p>
        )}
        {(!visit.answers || state === 'entered') && (
          <div>
            <ActionButton tone="quiet" size="sm" onClick={() => setEntering(true)}>
              {visit.answers ? 'Change what you entered' : 'Fill it in for them'}
            </ActionButton>
          </div>
        )}
        {openForChanges && (
          <div className="flex flex-col gap-2 rounded-[var(--radius-chip)] bg-raised p-3">
            <p className="break-all font-mono text-label-sm text-on-surface-variant">{link}</p>
            <div className="flex flex-wrap items-center gap-2">
              <ActionButton
                size="sm"
                disabled={busy || !pastor.email}
                title={pastor.email ? undefined : 'Add their email first'}
                onClick={() => void act(async () => showToast((await sendVisitLink(visit.id)) === 'invite' ? `The link is on its way to ${pastor.email}.` : `A reminder is on its way to ${pastor.email}.`), null, 'The email could not be sent.')}
              >
                {sent ? 'Email a reminder' : 'Email them the link'}
              </ActionButton>
              <ActionButton
                tone="quiet"
                size="sm"
                onClick={() =>
                  void copyText(link).then((ok) =>
                    ok ? showToast('The link is copied. Send it to them and nobody else: it is theirs alone.') : showToast('This browser would not copy the link. Email it to them instead.', 'error'),
                  )
                }
              >
                Copy the link
              </ActionButton>
            </div>
            <p className="text-label-sm text-on-surface-faint">
              {!pastor.email && 'No email is written down for them: copy the link and send it yourself, or add their email. '}
              {sent
                ? sent.failed || neverWent(sent)
                  ? `The last email, on ${shortDay(sent.created_at)}, could not be sent to ${sent.email}.`
                  : sent.sent_at
                    ? `Last emailed to ${sent.email} on ${shortDay(sent.sent_at)}.`
                    : `An email to ${sent.email} is on its way.`
                : ''}{' '}
              They can change the form until the visit is over; after that the link stops working.
            </p>
          </div>
        )}
      </Part>

      <Part
        title="What they see of their visit"
        aside={
          <ActionButton tone="ghost" size="sm" onClick={() => setPlanning(true)}>
            {visit.plan ? 'Change' : 'Add'}
          </ActionButton>
        }
      >
        {somethingArranged ? (
          <GuestVisitDetails plan={visit.plan} talks={talksSeen} title="On their link" />
        ) : (
          <p className="text-body-sm text-on-surface-variant">
            Nothing yet. Add where they stay, who to call, travel, meals and anything else planned; the services below show too. They see it on their link.
          </p>
        )}
        {openForChanges && somethingArranged && (
          <div className="flex flex-col gap-2">
            <div>
              <ActionButton
                size="sm"
                tone="quiet"
                disabled={busy || !pastor.email}
                title={pastor.email ? undefined : 'Add their email first'}
                onClick={() => void act(() => sendVisitPlan(visit.id), `The visit’s details are on their way to ${pastor.email}.`, 'The email could not be sent.')}
              >
                {planSent ? 'Email the details again' : 'Email them the details'}
              </ActionButton>
            </div>
            <p className="text-label-sm text-on-surface-faint">
              {!pastor.email && 'No email is written down for them: copy the link above and send it yourself. '}
              {planSent
                ? planSent.failed || neverWent(planSent)
                  ? `The last email of the details, on ${shortDay(planSent.created_at)}, could not be sent to ${planSent.email}.`
                  : planSent.sent_at
                    ? `Details last emailed to ${planSent.email} on ${shortDay(planSent.sent_at)}.`
                    : `An email of the details to ${planSent.email} is on its way.`
                : 'The email writes the details out and links to the same page.'}
            </p>
          </div>
        )}
      </Part>

      <Part
        title="Our notes"
        aside={
          <ActionButton tone="ghost" size="sm" onClick={() => setEditing(true)}>
            {visit.notes ? 'Change' : 'Add'}
          </ActionButton>
        }
      >
        <p className="whitespace-pre-line break-words text-body-sm text-on-surface">{visit.notes ?? <span className="text-on-surface-variant">None yet. The pastor never sees these.</span>}</p>
      </Part>

      <Part
        title="Services they spoke at"
        aside={
          <ActionButton tone="ghost" size="sm" onClick={() => setTalk('new')}>
            Add
          </ActionButton>
        }
      >
        {talks.length === 0 ? (
          <p className="text-body-sm text-on-surface-variant">None written down.</p>
        ) : (
          <ul className="flex flex-col gap-1.5">
            {talks.map((t) => (
              <li key={t.id}>
                <button type="button" onClick={() => setTalk(t)} className="block w-full rounded-[var(--radius-chip)] px-2 py-1.5 text-left text-body-sm hover:bg-raised">
                  <span className="font-medium text-on-surface">
                    {shortDay(t.on_date)} · {t.service_name}
                  </span>
                  {t.topic && <span className="block break-words text-on-surface-variant">{t.topic}</span>}
                </button>
              </li>
            ))}
          </ul>
        )}
      </Part>

      <Part
        title="Money"
        aside={
          <ActionButton tone="ghost" size="sm" onClick={() => setMoney('new')}>
            Add
          </ActionButton>
        }
      >
        {lines.length === 0 && claims.length === 0 ? (
          <p className="text-body-sm text-on-surface-variant">
            Nothing written down.{' '}
            {pastor.guest_id ? 'Expense claims raised for them on the guest list show here by themselves.' : 'Link them to the guest list above, and claims raised for them show here by themselves.'}
          </p>
        ) : (
          <ul className="flex flex-col gap-1.5">
            {lines.map((m) => (
              <li key={m.id}>
                <button type="button" onClick={() => setMoney(m)} className="grid w-full grid-cols-[minmax(0,1fr)_auto] gap-3 rounded-[var(--radius-chip)] px-2 py-1.5 text-left text-body-sm hover:bg-raised">
                  <span className="min-w-0">
                    <span className="font-medium text-on-surface">{MONEY_LABEL[m.kind]}</span>
                    <span className="block break-words text-on-surface-variant">{[m.paid_on ? `Paid ${shortDay(m.paid_on)}` : null, m.note].filter(Boolean).join(' · ') || 'No note'}</span>
                  </span>
                  <span className="font-mono tabular text-on-surface">{pounds(m.amount_pence)}</span>
                </button>
              </li>
            ))}
            {claims.map((c) => (
              <li key={c.id}>
                <Link to="/expenses" className="grid grid-cols-[minmax(0,1fr)_auto] gap-3 rounded-[var(--radius-chip)] px-2 py-1.5 text-body-sm hover:bg-raised">
                  <span className="min-w-0">
                    <span className="font-medium text-on-surface">Expense claim {c.number}</span>
                    <span className="block break-words text-on-surface-variant">
                      {c.what_for} · {c.status}
                    </span>
                  </span>
                  <span className="font-mono tabular text-on-surface">{pounds(c.amount_pence)}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
        {lines.length + claims.length > 1 && (
          <p className="text-body-sm text-on-surface">
            In all: <span className="font-mono tabular">{pounds(moneyTotal(record.money, visit.id) + claims.reduce((n, c) => n + c.amount_pence, 0))}</span>
          </p>
        )}
      </Part>

      <Part
        title="Files"
        aside={
          <ActionButton tone="ghost" size="sm" disabled={busy} onClick={() => picker.current?.click()}>
            Add
          </ActionButton>
        }
      >
        <input
          ref={picker}
          type="file"
          multiple
          accept={FILE_TYPES.join(',')}
          className="sr-only"
          aria-label="Add files to this visit"
          onChange={(e) => {
            const chosen = [...(e.target.files ?? [])]
            e.target.value = ''
            if (chosen.length) void act(async () => { for (const f of chosen) await addGuestFile(pastor.id, visit.id, f) }, chosen.length === 1 ? 'The file is added.' : `${chosen.length} files are added.`, 'A file could not be added.')
          }}
        />
        {files.length === 0 ? (
          <p className="text-body-sm text-on-surface-variant">None. A signed form, a flight ticket, a photo from the day: pictures, PDFs and Word documents up to 10 MB.</p>
        ) : (
          <ul className="flex flex-col gap-1.5">
            {files.map((f) => (
              <li key={f.id} className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  className="min-w-0 flex-1 rounded-[var(--radius-chip)] px-2 py-1.5 text-left text-body-sm hover:bg-raised"
                  onClick={() =>
                    void signedGuestFile(f.path).then((url) => {
                      if (url) window.open(url, '_blank', 'noopener')
                      else showToast('That file could not be opened.', 'error')
                    })
                  }
                >
                  <span className="block break-all font-medium text-accent-blue-soft">{f.file_name}</span>
                  <span className="text-on-surface-variant">
                    {fileSize(f.bytes)} · added {shortDay(f.created_at)}
                  </span>
                </button>
                <ActionButton
                  tone="ghost"
                  size="sm"
                  disabled={busy}
                  aria-label={`Remove ${f.file_name}`}
                  onClick={() => ask({ title: `Remove ${f.file_name}?`, body: 'It is deleted for good.', confirmLabel: 'Remove it', onConfirm: () => void act(() => removeGuestFile(f.id), 'The file is removed.') })}
                >
                  Remove
                </ActionButton>
              </li>
            ))}
          </ul>
        )}
      </Part>

      <div className="flex flex-wrap gap-2 border-t border-outline-variant pt-4">
        <ActionButton tone="quiet" size="sm" onClick={() => setEditing(true)}>
          Change the visit
        </ActionButton>
        <ActionButton
          tone="ghost"
          size="sm"
          disabled={busy}
          onClick={() =>
            ask({
              title: visit.from_date ? `Remove the visit of ${visitDays(visit.from_date, visit.to_date)}?` : 'Remove this visit?',
              // Into Recently deleted (0373): it used to say "deleted for good", and they were.
              body: `Their form, your notes, the services, the money and the files for this visit go with it, and its link stops working. It can be put back from Recently removed visits, at the foot of this page, for ${daysWords(binDays)}. Then it is gone for good.`,
              confirmLabel: 'Remove the visit',
              onConfirm: () =>
                void act(async () => {
                  await removeVisit(visit.id)
                  deletedWithUndo('The visit is removed.', 'guest_visit', visit.id, async () => onChanged())
                }, null),
            })
          }
        >
          Remove the visit
        </ActionButton>
      </div>

      {editing && (
        <VisitSheet
          pastor={pastor}
          visit={visit}
          onClose={() => setEditing(false)}
          onSaved={() => {
            setEditing(false)
            onChanged()
          }}
        />
      )}
      {entering && (
        <GuestAnswersSheet
          pastor={pastor}
          visit={visit}
          onClose={() => setEntering(false)}
          onSaved={() => {
            setEntering(false)
            showToast('The form is saved on this visit.')
            onChanged()
          }}
        />
      )}
      {talk && (
        <TalkSheet
          visit={visit}
          talk={talk === 'new' ? null : talk}
          onRemove={talk === 'new' ? undefined : () => removeTalk(talk.id)}
          onClose={() => setTalk(null)}
          onSaved={() => {
            setTalk(null)
            onChanged()
          }}
        />
      )}
      {planning && (
        <PlanSheet
          pastor={pastor}
          visit={visit}
          onClose={() => setPlanning(false)}
          onSaved={() => {
            setPlanning(false)
            showToast('Saved. They see it on their link.')
            onChanged()
          }}
        />
      )}
      {money && (
        <MoneySheet
          visit={visit}
          money={money === 'new' ? null : money}
          onRemove={money === 'new' ? undefined : () => removeMoney(money.id)}
          onClose={() => setMoney(null)}
          onSaved={() => {
            setMoney(null)
            onChanged()
          }}
        />
      )}
      {dialog}
    </>
  )
}
