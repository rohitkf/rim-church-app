import { type FormEvent, type ReactNode, useId, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { Receipt } from './ExpenseClaimCard'
import { FileButton } from './FileButton'
import { PurchaseFilePick } from './PurchaseFiles'
import { PutRight, Reason, Refused } from './PutRight'
import { QueryState } from './QueryState'
import { RequestTile } from './RequestTile'
import { ShareLink } from './ShareLink'
import { ActionButton, ActionLink, Field, FieldGroup, Steps, inputClasses } from './Surface'
import { useConfirmAction } from './ConfirmAction'
import { RECEIPT_ACCEPT, STATUS_LABEL, parsePounds } from '../lib/expenses'
import { namesList } from '../lib/familyLinks'
import { STEP_LABEL, type PurchaseStep } from '../lib/purchaseRequest'
import {
  MOST_POUNDS,
  PURCHASES_KEY,
  answerPurchase,
  approvePurchase,
  askAboutPurchase,
  attachPurchaseFile,
  checkPurchase,
  declinePurchase,
  deletePurchase,
  fetchPurchasePeople,
  hasPurchaseFile,
  markPurchaseBought,
  mayAnswer,
  pounds,
  purchaseBy,
  purchaseButtons,
  purchaseFileUrl,
  purchaseFilesOf,
  purchaseProgress,
  purchaseTotal,
  putInInventory,
  sendBackChoices,
  type Purchase,
  type PurchaseFileKind,
  type PurchasePerson,
  type PurchaseViewer,
  type SendBackTo,
} from '../lib/purchases'
import { READER_LOCALE } from '../lib/readerLocale'
import { purchaseLink } from '../lib/shareLink'
import { showToast } from '../lib/toast'
import { useErrorText } from '../lib/useErrorText'
import { usePurchaseFiles } from '../lib/usePurchaseFiles'
import { usePutRight, type Fault } from '../lib/usePutRight'
import { Named } from './Named'

const CHIP: Record<PurchaseStep, string> = {
  head: 'bg-accent-orange/15 text-accent-orange-soft',
  second: 'bg-accent-orange/15 text-accent-orange-soft',
  buying: 'bg-accent-blue/15 text-accent-blue-soft',
  bought: 'bg-accent-green/15 text-accent-green-soft',
  declined: 'bg-accent-red/15 text-accent-red-soft',
}

const EVENT_WORD: Record<string, string> = {
  sent: 'Sent',
  edited: 'Changed',
  head_approved: 'Price checked',
  approved: 'Approved',
  declined: 'Sent back',
  back_head: 'Sent back to the Team Head',
  back_second: 'Sent back to the Secondary Approvers',
  bought: 'Bought',
  file_added: 'File added',
  asked: 'Asked',
  answered: 'Answered',
  message: 'Wrote',
  in_inventory: 'Put in the inventory',
  not_inventory: 'Left out of the inventory',
  claimed: 'Claimed back',
  emailed: 'Emailed',
  email_failed: 'The email did not go to',
}

/** What was said about it, back and forth (0420): shown on the card itself, not only in its history. */
const SAID: Record<string, string> = { asked: 'asked', answered: 'answered', message: 'wrote', back_head: 'sent it back to the Team Head', back_second: 'sent it back to the Secondary Approvers' }

const FILES: { kind: PurchaseFileKind; label: string }[] = [
  { kind: 'detail', label: 'Pictures and quotes' },
  { kind: 'price_check', label: 'Proof of the price' },
  { kind: 'receipt', label: 'Receipt' },
]

const date = (iso: string) => new Date(iso).toLocaleDateString(READER_LOCALE, { day: 'numeric', month: 'short', year: 'numeric' })
const when = (iso: string) => new Date(iso).toLocaleString(READER_LOCALE, { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })

/** A shop's page, by its own name. Whatever is not a web address is only words: a link runs what it is given. */
function ShopLink({ url }: { url: string }) {
  if (!/^https?:\/\//i.test(url)) return <>{url}</>
  return (
    <a href={url} target="_blank" rel="noopener noreferrer" className="break-all text-accent-blue-soft underline underline-offset-2">
      {URL.canParse(url) ? new URL(url).hostname.replace(/^www\./, '') : url} <span aria-hidden="true">↗</span>
      <span className="sr-only">(opens in a new tab)</span>
    </a>
  )
}

/** The page a link goes to, after its shop: what tells two from one shop apart. */
const pageOf = (url: string) => {
  if (!URL.canParse(url)) return ''
  const { pathname, search } = new URL(url)
  return pathname === '/' ? search : pathname
}

function Fact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="text-label-md text-on-surface-variant">{label}</dt>
      <dd className="whitespace-pre-line text-body-md text-on-surface [overflow-wrap:anywhere]">{children}</dd>
    </div>
  )
}

/**
 * One purchase request (0417): where it has got to and who it goes to, everything said about it, and what whoever it
 * waits on does next.
 */
export function PurchaseRequestCard({
  request,
  viewer,
  open = false,
  visit,
  onChanged,
  onEdit,
}: {
  request: Purchase
  viewer: PurchaseViewer
  /** Opened to start with: the one a link names. */
  open?: boolean
  /** The link that was followed (lib/useNamed). */
  visit?: string | null
  /** Something was done to it: read it again. */
  onChanged: () => Promise<unknown>
  onEdit: () => void
}) {
  const errorText = useErrorText()
  const { ask, dialog } = useConfirmAction()
  const [opened, setPanel] = useState<Panel | null>(null)
  // The button of the panel just closed, which the keyboard goes back to.
  const [back, setBack] = useState<Panel | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const buttons = purchaseButtons(request, viewer)
  // Somebody else can move it on while a panel is open: then the panel goes, and why it was refused is said.
  const panel = opened && buttons.includes(opened) ? opened : null
  const progress = purchaseProgress(request, request.stage)
  const backTo = sendBackChoices(request)
  const step = request.step ?? 'head'
  const said = request.events.filter((e) => e.kind in SAID)
  const question = request.question_at ? said.findLast((e) => e.kind === 'asked') : undefined
  const answering = !!question && mayAnswer(request, viewer)
  const checker = request.head_at ? purchaseBy(request, 'head_approved') : null
  const approver = request.second_at ? purchaseBy(request, 'approved') : null
  const claim = request.stage?.claim
  const buyer = request.bought_at ? purchaseBy(request, 'bought') : null

  /** Whatever it came to, the request is read again; every button waits until it has been. */
  const run = async (work: () => Promise<void>, done: string, failed: string) => {
    setBusy(true)
    setError(null)
    try {
      await work()
      setPanel(null)
      showToast(done)
    } catch (err) {
      setError(errorText(err, failed))
    } finally {
      await onChanged().catch(() => undefined)
      setBusy(false)
    }
  }

  const close = () => {
    setBack(panel)
    setPanel(null)
    setError(null)
  }

  return (
    <RequestTile
      name={`Purchase request ${request.number}`}
      amount={pounds(request.paid_total ?? request.head_total ?? purchaseTotal(request))}
      who={purchaseBy(request, 'sent') ?? request.department?.name ?? ''}
      steps={progress.steps}
      status={answering ? 'Waiting for your answer' : progress.status}
      alert={request.step === 'declined' ? 'stopped' : question ? 'question' : undefined}
      brief={
        <span className="flex min-w-0 flex-col gap-0.5">
          <span className="text-body-md font-medium text-on-surface [overflow-wrap:anywhere]">
            {request.item_name}
            {request.quantity > 1 && <span className="font-mono text-label-md text-on-surface-variant"> × {request.quantity}</span>}
          </span>
          <span className="text-body-sm text-on-surface-variant [overflow-wrap:anywhere]">
            {[request.department?.name, request.submitted_at && date(request.submitted_at), request.self_sponsored && 'self sponsored'].filter(Boolean).join(' · ')}
          </span>
          {request.reason && <span className="line-clamp-2 text-body-sm text-on-surface-variant [overflow-wrap:anywhere]">{request.reason}</span>}
        </span>
      }
      defaultOpen={open}
      visit={visit}
    >
      <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-2">
        <div className="min-w-0 flex-1 basis-52">
          <h3 className="text-body-lg font-semibold text-on-surface [overflow-wrap:anywhere]">
            {request.item_name}
            {request.quantity > 1 && <span className="font-mono text-label-lg text-on-surface-variant"> × {request.quantity}</span>}
          </h3>
          <p className="mt-0.5 text-body-sm text-on-surface-variant [overflow-wrap:anywhere]">
            Request {request.number}
            {request.department && <> · {request.department.name}</>}
            {purchaseBy(request, 'sent') && <> · {purchaseBy(request, 'sent')}</>}
            {request.submitted_at && <> · {date(request.submitted_at)}</>}
            {request.self_sponsored && <> · self sponsored</>}
          </p>
        </div>
        <span className={`shrink-0 rounded-full px-2.5 py-1 font-mono text-label-sm ${CHIP[step]}`}>{STEP_LABEL[step]}</span>
      </div>

      <Steps steps={progress.steps} caption={progress.caption} label={`Where purchase request ${request.number} has got to`} />

      <ShareLink
        name={`Share purchase request ${request.number}`}
        title={`Purchase request ${request.number}`}
        text={`Purchase request ${request.number}: ${request.item_name}`}
        url={purchaseLink(request.id)}
        copied="Link copied. It opens this request for anybody who can already see it, once they are signed in."
        linkLabel="Link to this request"
      />

      {request.step === 'declined' && request.decision_note && (
        <div className="rounded-[var(--radius-chip)] bg-error-container px-3.5 py-3 text-body-sm text-on-error-container">
          <p className="font-semibold">Why it was sent back</p>
          <p className="mt-0.5 whitespace-pre-line [overflow-wrap:anywhere]">{request.decision_note}</p>
        </div>
      )}

      {said.length > 0 && (
        <section aria-label={`Messages about purchase request ${request.number}`} className="flex flex-col gap-2">
          {said.map((e) => (
            <div key={e.id} className={`rounded-[var(--radius-chip)] px-3.5 py-3 text-body-sm ${e === question ? 'bg-accent-orange/10' : 'bg-raised'}`}>
              <p className="text-on-surface-variant [overflow-wrap:anywhere]">
                <span className="font-semibold text-on-surface"><Named text={e.by_name ?? 'Somebody'} /></span> {SAID[e.kind]}
                {!!e.to_names?.length && !e.kind.startsWith('back_') && <Named text={` ${e.kind === 'message' ? 'to ' : ''}${namesList(e.to_names)}`} />} · <span className="font-mono text-label-sm">{when(e.at)}</span>
              </p>
              <p className="mt-0.5 whitespace-pre-line text-on-surface [overflow-wrap:anywhere]">{e.note}</p>
            </div>
          ))}
        </section>
      )}

      <p className="text-body-md text-on-surface">
        <span className="font-semibold">{pounds(request.paid_total ?? request.head_total ?? purchaseTotal(request))}</span>{' '}
        <span className="text-on-surface-variant">
          {request.paid_total !== null ? 'paid' : request.head_total !== null ? 'in all, price checked' : 'expected in all'}
        </span>
      </p>

      <div className="text-body-sm">
        <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
          <Fact label="Specification">{request.specs}</Fact>
          <Fact label="Why it is needed">{request.reason}</Fact>
          <Fact label="Who will be responsible">{request.responsible_name && <Named text={request.responsible_name} />}</Fact>
          <Fact label="Where it will be kept">{request.location}</Fact>
          <Fact label="Insurance or protection">{request.insurance}</Fact>
          <Fact label="Expected price">
            {pounds(Number(request.estimated_cost ?? 0))}
            {request.quantity > 1 && ` each, ${pounds(purchaseTotal(request))} in all`}
          </Fact>
          {request.self_sponsored && <Fact label="Who is paying">Self sponsored by {purchaseBy(request, 'sent') ?? 'whoever asked for it'}: nothing for the church to pay.</Fact>}
          <Fact label="Where to buy it">
            {request.supplier}
            {request.supplier && request.product_url && ', '}
            {request.product_url && <ShopLink url={request.product_url} />}
          </Fact>
          {!!request.other_links?.length && (
            <div className="min-w-0 sm:col-span-2">
              <dt className="text-label-md text-on-surface-variant">Other links to look at</dt>
              <dd>
                <ul className="mt-1 grid gap-x-6 gap-y-2 sm:grid-cols-2">
                  {request.other_links.map((l) => (
                    <li key={l} className="min-w-0 text-body-md">
                      <ShopLink url={l} />
                      <span className="block truncate text-label-sm text-on-surface-variant">{pageOf(l)}</span>
                    </li>
                  ))}
                </ul>
              </dd>
            </div>
          )}
          {request.head_at && (
            <Fact label="Best and cheapest place">
              {request.head_url ? <ShopLink url={request.head_url} /> : request.supplier}
              {request.head_note && `\n${request.head_note}`}
              {checker && `\nChecked by ${checker}`}
            </Fact>
          )}
          {request.second_at && (
            <Fact label="Approved by">
              {approver} on {date(request.second_at)}
              {request.second_note && `\n${request.second_note}`}
            </Fact>
          )}
          {request.bought_at && (
            <Fact label="Bought by">
              {buyer} on {date(request.bought_at)}
              {request.bought_note && `\n${request.bought_note}`}
            </Fact>
          )}
          {claim && (
            <Fact label="Claimed back">
              {claim.opens ? (
                <Link to={`/expenses?claim=${claim.id}`} className="text-accent-blue-soft underline underline-offset-2">
                  Expense claim {claim.number}
                </Link>
              ) : (
                `Expense claim ${claim.number}`
              )}
              {claim.by && <Named text={` by ${claim.by}`} />}
              {`\n${STATUS_LABEL[claim.status]}`}
            </Fact>
          )}
        </dl>
        {FILES.map(({ kind, label }) => {
          const files = purchaseFilesOf(request, kind)
          return (
            files.length > 0 && (
              <div key={kind} className="mt-4">
                <p className="text-label-md text-on-surface-variant">{label}</p>
                <div className="mt-1.5 flex flex-wrap gap-2">
                  {files.map((f) => (
                    <Receipt key={f.id} path={f.path} name={f.file_name} mime={f.mime} urlOf={purchaseFileUrl} />
                  ))}
                </div>
              </div>
            )
          )
        })}
      </div>

      {panel === 'check' && (
        <CheckPanel
          request={request}
          busy={busy}
          error={error}
          onCancel={close}
          onSend={(send) => void run(send, 'Approved. It goes to the Secondary Approvers.', 'That was not saved. Try again.')}
        />
      )}
      {panel === 'buy' && (
        <BuyPanel request={request} busy={busy} error={error} onCancel={close} onSend={(send) => void run(send, 'Marked bought. Everybody who had a part in it is told.', 'That was not saved. Try again.')} />
      )}
      {panel === 'decline' && (
        <NotePanel
          title="Send it back"
          label="Why it is sent back"
          hint={backTo.length > 1 ? 'Everybody who had a part in it is told, with this.' : 'Whoever asked reads this, and can change it and send it again.'}
          backTo={backTo}
          missing="Say why it is sent back."
          button="Send back"
          danger
          busy={busy}
          error={error}
          onCancel={close}
          onSend={(why, _, to) => void run(() => declinePurchase(request.id, why, to), 'Sent back', 'It was not sent back. Try again.')}
        />
      )}

      {panel === 'ask' && (
        <NotePanel
          title="Ask a question"
          label="What would you like to know?"
          hint="Whoever you choose is told and emailed, and can answer it."
          people={{ requestId: request.id, usual: (p) => p.asked }}
          missing="Write the question."
          button="Send the question"
          busy={busy}
          error={error}
          onCancel={close}
          onSend={(note, to) => void run(() => askAboutPurchase(request.id, note, to), 'Question sent', 'The question was not sent. Try again.')}
        />
      )}
      {panel === 'answer' && (
        <NotePanel
          title={answering ? 'Answer the question' : 'Write a message'}
          label={answering ? 'Your answer' : 'Your message'}
          hint={answering ? 'Whoever asked is told and emailed.' : 'Whoever you choose is told and emailed.'}
          people={answering ? undefined : { requestId: request.id, usual: (p) => p.has_it }}
          missing={answering ? 'Write your answer.' : 'Write your message.'}
          button={answering ? 'Send the answer' : 'Send the message'}
          busy={busy}
          error={error}
          onCancel={close}
          onSend={(note, to) => void run(() => answerPurchase(request.id, note, answering ? null : to), answering ? 'Answer sent' : 'Message sent', 'It was not sent. Try again.')}
        />
      )}

      {!panel && (
        <>
          <Refused text={error} />
          {buttons.includes('claim') && <p className="text-body-sm text-on-surface-variant">Paid with your own money and not the church card? Claim it back: the receipt and the amount go with it.</p>}
          {buttons.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {buttons.includes('check') && (
                <ActionButton autoFocus={back === 'check'} disabled={busy} onClick={() => setPanel('check')}>
                  Check the price
                </ActionButton>
              )}
              {buttons.includes('approve') && (
                <ActionButton
                  disabled={busy}
                  onClick={() => void run(() => approvePurchase(request.id), 'Approved. It goes to the Purchasing Team.', 'It was not approved. Try again.')}
                >
                  Approve
                </ActionButton>
              )}
              {buttons.includes('buy') && (
                <ActionButton autoFocus={back === 'buy'} disabled={busy} onClick={() => setPanel('buy')}>
                  Mark bought
                </ActionButton>
              )}
              {buttons.includes('answer') && (
                <ActionButton autoFocus={back === 'answer'} tone={answering ? 'primary' : 'quiet'} disabled={busy} onClick={() => setPanel('answer')}>
                  {answering ? 'Answer' : 'Write a message'}
                </ActionButton>
              )}
              {buttons.includes('ask') && (
                <ActionButton autoFocus={back === 'ask'} tone="quiet" disabled={busy} onClick={() => setPanel('ask')}>
                  Ask a question
                </ActionButton>
              )}
              {buttons.includes('inventory') && (
                <ActionButton
                  disabled={busy}
                  onClick={() => void run(() => putInInventory(request), 'It is in the inventory', 'It did not go in the inventory. Try again.')}
                >
                  Put it in the inventory
                </ActionButton>
              )}
              {buttons.includes('claim') && (
                <ActionLink as={Link} to={`/expenses?purchase=${request.id}`} tone="quiet">
                  Claim the money back
                </ActionLink>
              )}
              {buttons.includes('edit') && (
                <ActionButton tone={request.step === 'declined' ? 'primary' : 'quiet'} disabled={busy} onClick={onEdit}>
                  {request.step === 'declined' ? 'Change and send again' : 'Change'}
                </ActionButton>
              )}
              {buttons.includes('decline') && (
                <ActionButton autoFocus={back === 'decline'} tone="danger-quiet" disabled={busy} onClick={() => setPanel('decline')}>
                  Send back
                </ActionButton>
              )}
              {buttons.includes('receipt') && (
                <FileButton
                  accept={RECEIPT_ACCEPT}
                  label="Add a receipt"
                  disabled={busy}
                  onFile={(file) => file && void run(() => attachPurchaseFile(request.id, file, 'receipt'), 'Receipt added', 'The receipt could not be added. Try again.')}
                />
              )}
              {buttons.includes('delete') && (
                <ActionButton
                  tone="ghost"
                  disabled={busy}
                  onClick={() =>
                    ask({
                      title: `Delete purchase request ${request.number}?`,
                      body: 'It goes for good, with its files and its history.',
                      confirmLabel: 'Delete',
                      onConfirm: () => void run(() => deletePurchase(request.id), 'Purchase request deleted', 'It was not deleted. Try again.'),
                    })
                  }
                >
                  Delete
                </ActionButton>
              )}
            </div>
          )}
        </>
      )}

      <details className="text-body-sm">
        <summary className="tap w-fit cursor-pointer text-label-md text-on-surface-variant hover:text-on-surface">History</summary>
        <ol className="mt-2 flex flex-col gap-1.5 border-l border-outline-variant pl-3">
          {request.events.map((e) => (
            <li key={e.id} className="text-on-surface-variant [overflow-wrap:anywhere]">
              <span className="text-on-surface">{EVENT_WORD[e.kind] ?? e.kind}</span>
              {e.by_name && <> by <Named text={e.by_name} /></>}
              {!!e.to_names?.length && <> to <Named text={namesList(e.to_names)} /></>} · <span className="font-mono text-label-sm">{when(e.at)}</span>
              {e.note && <p className="whitespace-pre-line text-on-surface">{e.note}</p>}
            </li>
          ))}
        </ol>
      </details>
      {dialog}
    </RequestTile>
  )
}

type Panel = 'check' | 'buy' | 'decline' | 'ask' | 'answer'

interface PanelProps {
  request: Purchase
  busy: boolean
  error: string | null
  onCancel: () => void
  /** What to do once the form is right; the card does it, once. */
  onSend: (work: () => Promise<void>) => void
}

function PanelButtons({ busy, label, danger = false, onCancel }: { busy: boolean; label: string; danger?: boolean; onCancel: () => void }) {
  return (
    <div className="flex flex-wrap gap-2">
      <ActionButton type="submit" tone={danger ? 'danger' : 'primary'} disabled={busy}>
        {busy ? 'Sending…' : label}
      </ActionButton>
      <ActionButton tone="quiet" disabled={busy} onClick={onCancel}>
        Cancel
      </ActionButton>
    </div>
  )
}

const PANEL = 'flex flex-col gap-4 rounded-[var(--radius-row)] bg-raised p-4'

/** The Head's part: what it comes to, where, why that is the best and cheapest place, and proof of it. */
function CheckPanel({ request, busy, error, onCancel, onSend }: PanelProps) {
  const [total, setTotal] = useState(purchaseTotal(request).toFixed(2))
  const [url, setUrl] = useState(request.product_url ?? '')
  const [note, setNote] = useState('')
  const paper = usePurchaseFiles()
  const pence = parsePounds(total, MOST_POUNDS)
  const link = url.trim()
  const faults: Fault<'total' | 'url' | 'note' | 'proof'>[] = []
  if (pence === null) faults.push({ spot: 'total', text: 'Give the total price you found, like 149.99.' })
  if (link && !/^https?:\/\//i.test(link)) faults.push({ spot: 'url', text: 'A link starts with https://' })
  else if (!link && !request.supplier) faults.push({ spot: 'url', text: 'Give the link to buy it from.' })
  if (note.trim().length < 10) faults.push({ spot: 'note', text: 'Say why this is the best and cheapest place to buy it.' })
  if (!paper.files.length && !paper.sent && !hasPurchaseFile(request, 'price_check')) faults.push({ spot: 'proof', text: 'Add proof of the price: a screenshot of the prices you compared, or a quote.' })
  const form = usePutRight(faults)
  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (!form.check() || pence === null) return
    onSend(async () => {
      await paper.send(request.id, 'price_check')
      await checkPurchase(request, pence / 100, link || null, note.trim())
    })
  }
  return (
    <form aria-label="Check the price" noValidate onSubmit={submit} className={PANEL}>
      <div ref={form.at('total')} className="flex flex-col gap-2">
        <Field required label="Total price, with delivery, in pounds">
          <input autoFocus inputMode="decimal" value={total} onChange={(e) => setTotal(e.target.value)} className={`${inputClasses} ${form.of('total') ? 'field-error' : ''}`} {...form.marked('total')} />
        </Field>
        <Reason id={form.reasonId('total')} text={form.of('total')} />
      </div>
      <div ref={form.at('url')} className="flex flex-col gap-2">
        <Field required={!request.supplier} label="Link to buy it from" hint={request.supplier ? `Leave it empty to buy from ${request.supplier}.` : undefined}>
          <input type="url" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://" className={`${inputClasses} ${form.of('url') ? 'field-error' : ''}`} {...form.marked('url')} />
        </Field>
        <Reason id={form.reasonId('url')} text={form.of('url')} />
      </div>
      <div ref={form.at('note')} className="flex flex-col gap-2">
        <Field required label="Why this is the best and cheapest place">
          <textarea
            value={note}
            maxLength={2000}
            rows={3}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Compared three shops. This one is £30 less, with free delivery."
            className={`${inputClasses} resize-y ${form.of('note') ? 'field-error' : ''}`}
            {...form.marked('note')}
          />
        </Field>
        <Reason id={form.reasonId('note')} text={form.of('note')} />
      </div>
      <div ref={form.at('proof')} className="flex flex-col gap-2">
        <FieldGroup required label="Proof of the price">
          <PurchaseFilePick files={paper.files} onChange={paper.setFiles} label="Add a screenshot or a quote" disabled={busy} />
        </FieldGroup>
        <Reason id={form.reasonId('proof')} text={form.of('proof')} />
      </div>
      <PutRight title="Not approved yet" faults={form.faults} onGo={form.goTo} />
      <Refused text={error} />
      <PanelButtons busy={busy} label="Approve" onCancel={onCancel} />
    </form>
  )
}

/** The Purchasing Team's part: the receipt, what was paid, and why if it was more than was approved. */
function BuyPanel({ request, busy, error, onCancel, onSend }: PanelProps) {
  const [paid, setPaid] = useState(request.head_total?.toFixed(2) ?? '')
  const [note, setNote] = useState('')
  const paper = usePurchaseFiles()
  const pence = parsePounds(paid, MOST_POUNDS)
  const over = pence !== null && request.head_total !== null && pence > Math.round(request.head_total * 100)
  const faults: Fault<'paid' | 'receipt' | 'note'>[] = []
  if (pence === null) faults.push({ spot: 'paid', text: 'Say what was paid, like 149.99.' })
  if (!paper.files.length && !paper.sent && !hasPurchaseFile(request, 'receipt')) faults.push({ spot: 'receipt', text: 'Add the receipt.' })
  if (over && !note.trim()) faults.push({ spot: 'note', text: `That is more than the ${pounds(request.head_total ?? 0)} approved. Say why.` })
  const form = usePutRight(faults)
  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (!form.check() || pence === null) return
    onSend(async () => {
      await paper.send(request.id, 'receipt')
      await markPurchaseBought(request.id, pence / 100, note.trim() || null)
    })
  }
  return (
    <form aria-label="Mark it bought" noValidate onSubmit={submit} className={PANEL}>
      <div ref={form.at('paid')} className="flex flex-col gap-2">
        <Field required label="What was paid in all, in pounds">
          <input autoFocus inputMode="decimal" value={paid} onChange={(e) => setPaid(e.target.value)} className={`${inputClasses} ${form.of('paid') ? 'field-error' : ''}`} {...form.marked('paid')} />
        </Field>
        <Reason id={form.reasonId('paid')} text={form.of('paid')} />
      </div>
      <div ref={form.at('receipt')} className="flex flex-col gap-2">
        <FieldGroup required label="Receipt">
          <PurchaseFilePick files={paper.files} onChange={paper.setFiles} label="Add the receipt" disabled={busy} />
        </FieldGroup>
        <Reason id={form.reasonId('receipt')} text={form.of('receipt')} />
      </div>
      <div ref={form.at('note')} className="flex flex-col gap-2">
        <Field required={over} label={over ? 'Why it cost more' : 'Note'}>
          <textarea value={note} maxLength={1000} rows={2} onChange={(e) => setNote(e.target.value)} className={`${inputClasses} resize-y ${form.of('note') ? 'field-error' : ''}`} {...form.marked('note')} />
        </Field>
        <Reason id={form.reasonId('note')} text={form.of('note')} />
      </div>
      <PutRight title="Not marked bought yet" faults={form.faults} onGo={form.goTo} />
      <Refused text={error} />
      <PanelButtons busy={busy} label="Mark bought" onCancel={onCancel} />
    </form>
  )
}

interface NotePanelProps {
  title: string
  label: string
  hint: string
  /** Said when nothing was written. */
  missing: string
  button: string
  danger?: boolean
  busy: boolean
  error: string | null
  onCancel: () => void
  /** Who it may go to, and who it goes to unless somebody else is chosen. */
  people?: { requestId: string; usual: (p: PurchasePerson) => boolean }
  /** Where it may be sent back to. With only one there is nothing to choose. */
  backTo?: ReturnType<typeof sendBackChoices>
  onSend: (note: string, people: string[], backTo: SendBackTo) => void
}

const CHOICE = 'flex cursor-pointer items-start gap-3 rounded-[var(--radius-chip)] px-3 py-2.5 hairline'

/** A few words to somebody: a question, an answer, or why it is sent back. */
function NotePanel({ title, label, hint, missing, button, danger = false, busy, error, people, backTo = [], onCancel, onSend }: NotePanelProps) {
  const [why, setWhy] = useState('')
  const [picked, setPicked] = useState<string[] | null>(null)
  const [back, setBack] = useState<SendBackTo>('asked')
  const group = useId()
  const query = useQuery({ queryKey: [...PURCHASES_KEY, 'people', people?.requestId], queryFn: () => fetchPurchasePeople(people?.requestId ?? ''), enabled: !!people })
  const all = query.data ?? []
  // Somebody who can no longer open it goes from the list, and from what was chosen.
  const chosen = all.filter((p) => (picked ? picked.includes(p.id) : people?.usual(p))).map((p) => p.id)
  const faults: Fault<'who' | 'why'>[] = []
  if (people && !chosen.length) faults.push({ spot: 'who', text: 'Choose who it goes to.' })
  if (!why.trim()) faults.push({ spot: 'why', text: missing })
  const form = usePutRight(faults)
  return (
    <form
      aria-label={title}
      noValidate
      className={PANEL}
      onSubmit={(e) => {
        e.preventDefault()
        if (form.check()) onSend(why.trim(), chosen, back)
      }}
    >
      {people && (
        <div ref={form.at('who')} className="flex flex-col gap-2">
          <FieldGroup required label="Who it goes to">
            <QueryState isLoading={query.isLoading} error={query.error} isEmpty={all.length === 0} emptyMessage="Nobody else can open this request yet.">
              {all.map((p) => (
                <label key={p.id} className={CHOICE}>
                  <input
                    type="checkbox"
                    checked={chosen.includes(p.id)}
                    onChange={(e) => setPicked(e.target.checked ? [...chosen, p.id] : chosen.filter((id) => id !== p.id))}
                    className="mt-0.5 h-5 w-5 shrink-0 accent-[var(--color-primary)]"
                    {...form.marked('who')}
                  />
                  <span className="min-w-0">
                    <span className="block text-body-md text-on-surface [overflow-wrap:anywhere]"><Named text={p.name} /></span>
                    <span className="block text-label-md text-on-surface-variant">{p.part}</span>
                  </span>
                </label>
              ))}
            </QueryState>
          </FieldGroup>
          <Reason id={form.reasonId('who')} text={form.of('who')} />
        </div>
      )}
      {backTo.length > 1 && (
        <div role="radiogroup" aria-label="Who it goes back to" className="flex flex-col gap-2">
          <p className="text-label-md text-on-surface-variant">Who it goes back to</p>
          {backTo.map((c) => (
            <label key={c.to} className={CHOICE}>
              <input type="radio" name={group} checked={back === c.to} onChange={() => setBack(c.to)} className="mt-0.5 h-5 w-5 shrink-0 accent-[var(--color-primary)]" />
              <span className="min-w-0">
                <span className="block text-body-md text-on-surface">{c.label}</span>
                <span className="block text-label-md text-on-surface-variant [overflow-wrap:anywhere]">{c.hint}</span>
              </span>
            </label>
          ))}
        </div>
      )}
      <div ref={form.at('why')} className="flex flex-col gap-2">
        <Field required label={label} hint={hint}>
          <textarea autoFocus value={why} maxLength={1000} rows={3} onChange={(e) => setWhy(e.target.value)} className={`${inputClasses} resize-y ${form.of('why') ? 'field-error' : ''}`} {...form.marked('why')} />
        </Field>
        <Reason id={form.reasonId('why')} text={form.of('why')} />
      </div>
      <Refused text={error} />
      <PanelButtons busy={busy} danger={danger} label={button} onCancel={onCancel} />
    </form>
  )
}
