import { useEffect, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { CheckIcon, MailIcon } from './icons'
import { RequestTile } from './RequestTile'
import { ShareLink } from './ShareLink'
import { ActionButton, Steps, inputClasses } from './Surface'
import { ClaimStandIn } from './ClaimStandIn'
import { FileButton } from './FileButton'
import { Select, selectPillClasses } from './Select'
import {
  CLAIMS_EMAILED_KEY,
  RECEIPT_ACCEPT,
  categoryOptions,
  claimItems,
  claimProgress,
  claimReceipts,
  paymentProofs,
  claimNeedsTaxDeclaration,
  hasItemList,
  itemFiles,
  itemLabel,
  itemWaitsForReceipt,
  receiptExpected,
  type ClaimItem,
  taxDeclarationLines,
  taxDeclarationText,
  waitsForReceipt,
  type ClaimCategory,
  STATUS_LABEL,
  STATUS_TONE,
  fetchClaimsEmailed,
  receiptsEmailed,
  formatPounds,
  owedToGuest,
  PAID_BY_CARD,
  claimStatusUrl,
  receiptUrl,
  showSortCode,
  stepsFor,
  type ClaimStep,
  type ClaimViewer,
  type ExpenseClaim,
  type StepButton,
  shortFileName,
} from '../lib/expenses'
import { useErrorText } from '../lib/useErrorText'
import { daysWords, useBinDays } from '../lib/recycleBin'
import { useConfirmAction } from './ConfirmAction'
import { READER_LOCALE } from '../lib/readerLocale'
import { useCopied } from '../lib/useCopied'
import { claimLink } from '../lib/shareLink'
import { showToast } from '../lib/toast'
import { Named } from './Named'

const CHIP: Record<(typeof STATUS_TONE)[keyof typeof STATUS_TONE], string> = {
  blue: 'bg-accent-blue/15 text-accent-blue-soft',
  orange: 'bg-accent-orange/15 text-accent-orange-soft',
  green: 'bg-accent-green/15 text-accent-green-soft',
  red: 'bg-accent-red/15 text-accent-red-soft',
  grey: 'bg-raised-strong text-on-surface-variant',
}

const EVENT_WORD: Record<string, string> = {
  raised: 'Raised',
  edited: 'Changed',
  file_added: 'Receipt added',
  checked: 'Checked',
  first_approved: 'Approved for the team',
  // Its note names the team (0421).
  category_approved: 'Approved for its category',
  proof_added: 'Proof of payment added',
  stand_in_asked: 'Said the Head is not available',
  stand_in_set: 'Chose who stands in',
  stand_in_declined: 'Left it with the Head',
  asked: 'Asked',
  answered: 'Answered',
  approved: 'Approved',
  rejected: 'Not approved',
  paid: 'Paid',
  closed: 'Closed',
  bank_wiped: 'Bank details wiped',
  emailed: 'Emailed',
  email_failed: 'The email did not go to',
}

const NOTE_PROMPT: Partial<Record<ClaimStep, string>> = {
  ask: 'What would you like to know?',
  reject: 'Why is it not approved?',
  pay: 'A payment reference, if you like',
  answer: 'Your answer',
}

const date = (iso: string) => new Date(iso.length === 10 ? `${iso}T12:00:00` : iso).toLocaleDateString(READER_LOCALE, { day: 'numeric', month: 'short', year: 'numeric' })
const when = (iso: string) =>
  new Date(iso).toLocaleString(READER_LOCALE, { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })

/** A receipt: a picture shown small, a PDF as its name; either opens in full. `link` is where the file is kept, when it is not a claim's. */
export function Receipt({ path, name, mime, urlOf = receiptUrl }: { path: string; name: string; mime: string; urlOf?: (path: string) => Promise<string> }) {
  const [link, setLink] = useState<{ url: string; at: number } | null>(null)
  const image = mime.startsWith('image/')
  useEffect(() => {
    if (!image) return
    let live = true
    urlOf(path).then((url) => live && setLink({ url, at: Date.now() }), () => {})
    return () => {
      live = false
    }
  }, [path, image, urlOf])
  const open = async () => {
    // The picture's own link dies five minutes after the page was opened: past four, a fresh one is asked for.
    try {
      window.open(link && Date.now() - link.at < 240_000 ? link.url : await urlOf(path), '_blank', 'noopener')
    } catch {
      showToast('That receipt could not be opened. Check your signal and try again.', 'error')
    }
  }
  return image ? (
    <button
      type="button"
      onClick={() => void open()}
      className="h-20 w-20 shrink-0 overflow-hidden rounded-[var(--radius-chip)] bg-raised hairline"
      aria-label={`Open ${name}`}
    >
      {link && <img src={link.url} alt="" className="h-full w-full object-cover" />}
    </button>
  ) : (
    <button
      type="button"
      onClick={() => void open()}
      className="flex min-h-20 w-44 max-w-full shrink-0 flex-col items-start justify-center gap-1 rounded-[var(--radius-chip)] bg-raised px-3 py-2 text-left hairline"
      aria-label={`Open ${name}`}
    >
      <span className="font-mono text-label-sm text-on-surface-faint">PDF</span>
      <span className="break-words text-body-sm text-on-surface">{shortFileName(name)}</span>
    </button>
  )
}

/**
 * One claim, with what this person may do to it as buttons on its face
 * (0343). The Pastor sees the one that moves it on first — Approve on a
 * waiting claim, Close on a paid one — so a morning's claims are a tap
 * each. Words are asked for only where they are needed: a question, a
 * reason to reject, an answer.
 */
export function ExpenseClaimCard({
  claim,
  viewer,
  sees,
  onStep,
  onAnswer,
  onAddReceipts,
  onReason,
  onItemReason,
  onItemCategory,
  onDeclare,
  categories = [],
  onCategory,
  onEdit,
  onDelete,
  onEmailMe,
  onDownloadPdf,
  onPreviewPdf,
  onProof,
  onStandIn,
  named = false,
  visit,
}: {
  claim: ExpenseClaim
  /** The one a link names (`?claim=`): opened. */
  named?: boolean
  /** The link that was followed (lib/useNamed). */
  visit?: string | null
  viewer: ClaimViewer
  /** Whoever deals with claims: the raiser is shown, and the bank details can be. */
  sees: boolean
  /** `proof` is what shows it was paid (0416), with Mark paid only. */
  onStep: (step: Exclude<ClaimStep, 'answer'>, note: string | null, proof: File[]) => Promise<void>
  onAnswer: (note: string) => Promise<void>
  /** Receipts onto the claim, or onto one of its items (0403). */
  onAddReceipts: (files: File[], itemId?: string | null) => Promise<void>
  /** Why there is no receipt, said or changed by whoever raised it (0351); null takes it off. */
  onReason: (reason: string | null) => Promise<void>
  /** The same, for one item of a claim of several (0403). */
  onItemReason?: (itemId: string, reason: string | null) => Promise<void>
  /** An item's category, for whoever deals with the claim (0403). */
  onItemCategory?: (itemId: string, categoryId: string | null) => Promise<void>
  /** Accept the tax declaration on a claim that pays somebody (0355): whoever raised it, before it is approved. */
  onDeclare?: (words: string) => Promise<void>
  /** The church's categories (0352), and putting the claim under one — for whoever deals with it. */
  categories?: ClaimCategory[]
  onCategory?: (categoryId: string | null) => Promise<void>
  onEdit?: () => void
  /** Remove the claim for good, for whoever may (0348). Asked first. */
  onDelete?: () => Promise<void>
  /** The claim and all its receipts to the viewer's own addresses (0350); only for somebody who has listed some. */
  onEmailMe?: () => Promise<void>
  /** Download the claim as a PDF (0360); not while previewing a role, which would get the real person's copy. */
  onDownloadPdf?: () => Promise<void>
  /** Look at the PDF in the app first (0361); offered where Download PDF is. */
  onPreviewPdf?: () => void
  /** Proof of payment onto a claim already paid (0416), for whoever deals with claims. */
  onProof?: (files: File[]) => Promise<void>
  /** Say the Team Head is not available, or choose who stands in (0416). */
  onStandIn?: { ask: (reason: string, suggested: string | null) => Promise<void>; set: (who: string | null) => Promise<void> }
}) {
  const binDays = useBinDays()
  const errorText = useErrorText()
  const { ask, dialog } = useConfirmAction()
  const [writing, setWriting] = useState<StepButton | null>(null)
  const [note, setNote] = useState('')
  const [proof, setProof] = useState<File[]>([])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [bankShown, setBankShown] = useState(false)
  const [reasoning, setReasoning] = useState(false)
  const steps = stepsFor(claim, viewer)
  const question = claim.status === 'question' ? [...claim.events].reverse().find((e) => e.kind === 'asked') : undefined
  // Nobody is owed what the church card paid (0413).
  const forSomebody = !claim.church_card && claim.owed_to !== claim.raised_by
  const mine = claim.raised_by === viewer.me
  const open = !['rejected', 'closed'].includes(claim.status)
  // Until its first approval, whoever raised it can still say why there is no receipt (0351, 0416).
  const reasonOpen = mine && (claim.status === 'raised' || (claim.status === 'question' && claim.held_status === 'raised'))
  // The team's Head waits on a receipt as the accounts do, while the claim is theirs to approve first (0416).
  const office = viewer.handles || viewer.decides
  const deals = office || !!claim.stage?.first_mine
  const receipts = claimReceipts(claim)
  const proofs = paymentProofs(claim)
  const progress = claimProgress(claim)
  const raiser = sees || !mine ? claim.raised_by_name : 'You'
  const kept = claim.status === 'paid' || claim.status === 'closed'
  const withdraw = mine && !kept && claim.status !== 'approved' && claim.status !== 'rejected'
  const own = claim.raised_by === viewer.me || claim.owed_to === viewer.me
  const refiles = !!onCategory && office && (!own || viewer.isOwner) && claim.status !== 'closed' && claim.status !== 'rejected' && categories.length > 0
  const expectsReceipt = receiptExpected(claim)
  // Set out item by item (0403): more than one, or a journey. One thing bought reads as the claim itself.
  const listed = hasItemList(claim)
  // The receipts that are for no one item: every receipt of a claim of one.
  const claimFiles = listed ? receipts.filter((f) => !f.item_id || !claimItems(claim).some((i) => i.id === f.item_id)) : receipts
  // A claim that pays somebody waits for its raiser to accept the tax declaration (0355).
  const undeclared = !claim.tax_declared_at && claimNeedsTaxDeclaration(claim) && ['raised', 'checked', 'question'].includes(claim.status)
  const [declaring, setDeclaring] = useState(false)

  const run = async (button: StepButton, words: string | null) => {
    setBusy(true)
    setError(null)
    try {
      if (button.step === 'answer') await onAnswer(words ?? '')
      else await onStep(button.step, words, button.step === 'pay' ? proof : [])
      setWriting(null)
      setProof([])
      setNote('')
    } catch (err) {
      setError(errorText(err, 'That did not go through.'))
    } finally {
      setBusy(false)
    }
  }

  const press = (button: StepButton) => {
    if (button.note === 'none') void run(button, null)
    else {
      setWriting(button)
      setProof([])
      setNote('')
    }
  }

  const add = async (list: File[], itemId: string | null = null) => {
    if (!list.length) return
    setBusy(true)
    setError(null)
    try {
      await onAddReceipts(list, itemId)
    } catch (err) {
      setError(errorText(err, 'The receipt could not be added.'))
    } finally {
      setBusy(false)
    }
  }

  const saveReason = async (words: string | null) => {
    setBusy(true)
    setError(null)
    try {
      await onReason(words)
      setReasoning(false)
      setNote('')
    } catch (err) {
      setError(errorText(err, 'The reason could not be saved.'))
    } finally {
      setBusy(false)
    }
  }

  const declare = async (words: string) => {
    setBusy(true)
    setError(null)
    try {
      await onDeclare!(words)
      setDeclaring(false)
    } catch (err) {
      setError(errorText(err, 'The declaration could not be saved.'))
    } finally {
      setBusy(false)
    }
  }

  // Who has the receipts in their inbox (0349): one answer for every card on the page.
  const emailedQuery = useQuery({ queryKey: CLAIMS_EMAILED_KEY, queryFn: fetchClaimsEmailed, staleTime: 30_000 })
  const emailed = emailedQuery.data ? receiptsEmailed(receipts.length, emailedQuery.data.filter((r) => r.claim_id === claim.id), viewer.me) : null

  // What only its raiser can do comes before who it waits for: shut, the claim must still say so.
  const wanted = !mine
    ? null
    : claim.status === 'question'
      ? 'Waiting for your answer'
      : reasonOpen && waitsForReceipt(claim)
        ? 'Waiting for your receipt'
        : undeclared
          ? 'Waiting for your tax declaration'
          : null

  return (
    <RequestTile
      name={`Claim ${claim.number}`}
      amount={formatPounds(claim.amount_pence)}
      who={raiser}
      steps={progress.steps}
      status={wanted ?? progress.status}
      alert={claim.status === 'rejected' ? 'stopped' : wanted || claim.status === 'question' ? 'question' : undefined}
      tone={claim.status === 'question' && mine ? 'warning' : 'plain'}
      brief={<ClaimBrief claim={claim} />}
      defaultOpen={named}
      visit={visit}
    >
      <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
        <p className="min-w-0 font-mono text-label-sm text-on-surface-faint">
          Claim {claim.number} · {date(claim.created_at)}
        </p>
        <span className={`shrink-0 rounded-full px-2.5 py-1 font-mono text-label-sm ${CHIP[STATUS_TONE[claim.status]]}`}>{STATUS_LABEL[claim.status]}</span>
      </div>

      <Steps steps={progress.steps} caption={progress.caption} label={`Where claim ${claim.number} has got to`} />

      {/* Only its number goes with the link: what it was for, and for whom, is for the people who can open it. */}
      <ShareLink
        name={`Share claim ${claim.number}`}
        title={`Expense claim ${claim.number}`}
        text={`Expense claim ${claim.number}`}
        url={claimLink(claim.id)}
        copied="Link copied. It opens this claim for anybody who can already see it, once they are signed in."
        linkLabel="Link to this claim"
      />

      <div className="flex flex-col gap-1">
        {!listed && <p className="whitespace-pre-line break-words text-body-md text-on-surface">{claim.what_for}</p>}
        <p className="text-body-sm text-on-surface-variant">
          <Named text={raiser} />
          {forSomebody && (
            <>
              {' '}
              for <Named text={claim.owed_to_name} />
              {owedToGuest(claim) && ' (a guest)'}
            </>
          )}
          {claim.church_card && <> · {claim.self_sponsored ? 'self sponsored' : 'church card'}</>}
          {!listed && claim.category && <> · {claim.category.name}</>}
          {claim.team_name && <> · {claim.team_name}</>}
          {!listed && <> · spent {date(claim.spent_on)}</>}
        </p>
        {claim.purchase_id && claim.purchase && (
          <Link to={`/purchases?request=${claim.purchase_id}`} className="tap w-fit text-label-md text-accent-blue-soft hover:underline">
            For purchase request {claim.purchase.number}
          </Link>
        )}
        {owedToGuest(claim) && (mine || office) && <GuestUpdates claim={claim} canChange={!!onEdit} />}
        {owedToGuest(claim) && (mine || deals) && <GuestConfirmed claim={claim} />}
      </div>

      {listed && (
        <ItemList
          claim={claim}
          mine={mine}
          reasonOpen={reasonOpen}
          canAdd={open && (mine || sees)}
          refiles={refiles && !!onItemCategory}
          categories={categories}
          busy={busy}
          deals={deals}
          onAdd={(files, itemId) => void add(files, itemId)}
          onReason={onItemReason}
          onCategory={onItemCategory}
          onError={(err, fallback) => setError(errorText(err, fallback))}
          setBusy={setBusy}
        />
      )}

      {claimFiles.length > 0 && (
        <div className="flex flex-wrap gap-2" aria-label={listed ? 'Receipts for the whole claim' : 'Receipts'}>
          {claimFiles.map((f) => (
            <Receipt key={f.id} path={f.path} name={f.file_name} mime={f.mime} />
          ))}
        </div>
      )}
      {(emailed || onEmailMe || onDownloadPdf) && (
        <div className={`flex flex-wrap items-start gap-x-3 gap-y-1 text-body-sm ${claimFiles.length ? '-mt-2' : ''}`}>
          {emailed && (
            <p className={`flex min-w-0 items-start gap-1.5 ${emailed.complete ? 'text-on-surface-variant' : 'text-on-surface-faint'}`}>
              {emailed.complete ? (
                <CheckIcon aria-hidden="true" width={16} height={16} className="mt-0.5 shrink-0 text-accent-green-soft" />
              ) : (
                <MailIcon aria-hidden="true" width={16} height={16} className="mt-0.5 shrink-0" />
              )}
              <span className="min-w-0">{emailed.text}</span>
            </p>
          )}
          {onEmailMe && (
            <button
              type="button"
              className="tap text-label-md text-accent-blue-soft hover:underline disabled:opacity-60"
              disabled={busy}
              onClick={() => {
                setBusy(true)
                setError(null)
                onEmailMe()
                  .catch((err: unknown) => setError(errorText(err, 'It could not be emailed.')))
                  .finally(() => setBusy(false))
              }}
            >
              Email it to me
            </button>
          )}
          {onPreviewPdf && (
            <button type="button" className="tap text-label-md text-accent-blue-soft hover:underline disabled:opacity-60" disabled={busy} onClick={onPreviewPdf}>
              Preview PDF
            </button>
          )}
          {onDownloadPdf && (
            <button
              type="button"
              className="tap text-label-md text-accent-blue-soft hover:underline disabled:opacity-60"
              disabled={busy}
              onClick={() => {
                setBusy(true)
                setError(null)
                onDownloadPdf()
                  .catch((err: unknown) => setError(errorText(err, 'The PDF could not be made. Try again in a moment.')))
                  .finally(() => setBusy(false))
              }}
            >
              Download PDF
            </button>
          )}
        </div>
      )}

      {proofs.length > 0 && (
        <div>
          <p className="mb-2 text-label-md text-on-surface-variant">Proof of payment</p>
          <div className="flex flex-wrap gap-2">
            {proofs.map((f) => (
              <Receipt key={f.id} path={f.path} name={f.file_name} mime={f.mime} />
            ))}
          </div>
        </div>
      )}

      {!listed &&
        receipts.length === 0 &&
        expectsReceipt &&
        (claim.no_receipt_reason ? (
          <p className="text-body-sm text-on-surface-variant">
            <span className="font-medium text-on-surface">No receipt:</span> {claim.no_receipt_reason}
          </p>
        ) : (
          waitsForReceipt(claim) &&
          (reasonOpen || (deals && !mine && (claim.status === 'raised' || claim.status === 'checked'))) && (
            <p className="rounded-[var(--radius-chip)] bg-accent-orange/10 px-3 py-2 text-body-sm text-on-surface">
              {reasonOpen
                ? 'No receipt yet. Add one, or say why there isn’t one: it can’t be approved without.'
                : `No receipt, and no reason given. It can be approved once ${claim.raised_by_name} adds one or says why.`}
            </p>
          )
        ))}

      {/* Its raiser's word that it is true (0404); a claim from before that has none. */}
      {claim.certified_at && claim.certification && (
        <details className="text-body-sm text-on-surface-variant">
          <summary className="tap cursor-pointer">
            Confirmed true by <Named text={claim.certified_by_name ?? claim.raised_by_name} />, {new Date(claim.certified_at).toLocaleDateString(READER_LOCALE, { day: 'numeric', month: 'short', year: 'numeric' })}
          </summary>
          <p className="mt-2 rounded-[var(--radius-chip)] bg-raised px-3 py-2 text-on-surface">{claim.certification}</p>
        </details>
      )}
      {claim.tax_declared_at ? (
        <details className="text-body-sm text-on-surface-variant">
          <summary className="tap cursor-pointer">
            Tax declaration accepted by <Named text={claim.tax_declared_by_name ?? claim.raised_by_name} />, {new Date(claim.tax_declared_at).toLocaleDateString(READER_LOCALE, { day: 'numeric', month: 'short', year: 'numeric' })}
          </summary>
          <p className="mt-2 whitespace-pre-line rounded-[var(--radius-chip)] bg-raised px-3 py-2 text-on-surface">{claim.tax_declaration}</p>
        </details>
      ) : (
        undeclared &&
        (mine || deals) &&
        (declaring && mine && onDeclare ? (
          <DeclarePanel payee={claim.church_card ? PAID_BY_CARD : forSomebody ? claim.owed_to_name : null} busy={busy} onAccept={(words) => void declare(words)} onCancel={() => setDeclaring(false)} />
        ) : (
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2 rounded-[var(--radius-chip)] bg-accent-orange/10 px-3 py-2 text-body-sm text-on-surface">
            <p className="min-w-0 flex-1 basis-60">
              {mine
                ? 'This claim pays somebody, so the tax declaration is needed: it can’t be approved without.'
                : `Waiting for ${claim.raised_by_name} to accept the tax declaration. It can be approved after.`}
            </p>
            {mine && onDeclare && (
              <ActionButton tone="quiet" size="sm" disabled={busy} onClick={() => setDeclaring(true)}>
                Read and accept it
              </ActionButton>
            )}
          </div>
        ))
      )}

      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-body-sm text-on-surface-variant">
        {claim.church_card ? (
          <span>{claim.self_sponsored ? 'Self sponsored' : 'Paid with the church card'}: nothing to pay back.</span>
        ) : !sees && !mine ? (
          <span>The bank details are only for whoever pays it.</span>
        ) : (
          <span>
            Pay into {claim.account_name}
            {bankShown && claim.sort_code && claim.account_number ? (
              <span className="font-mono text-on-surface">
                {' '}
                · {showSortCode(claim.sort_code)} · {claim.account_number}
              </span>
            ) : (
              <span className="font-mono"> ••••{claim.account_last4}</span>
            )}
          </span>
        )}
        {claim.sort_code && (sees || mine) && (
          <button type="button" className="tap text-label-md text-accent-blue-soft hover:underline" onClick={() => setBankShown((s) => !s)}>
            {bankShown ? 'Hide' : 'Show the bank details'}
          </button>
        )}
        {claim.bank_wiped_at && (sees || mine) && <span>Sort code and account number wiped.</span>}
      </div>

      {claim.status === 'rejected' && claim.reject_reason && (
        <p className="rounded-[var(--radius-chip)] bg-accent-red/10 px-3 py-2 text-body-sm text-on-surface">
          <span className="font-medium">Not approved:</span> {claim.reject_reason}
        </p>
      )}
      {question && (
        <p className="rounded-[var(--radius-chip)] bg-accent-orange/10 px-3 py-2 text-body-sm text-on-surface">
          <span className="font-medium"><Named text={question.by_name ?? 'Somebody'} /> asks:</span> {question.note}
        </p>
      )}

      {onStandIn && <ClaimStandIn claim={claim} viewer={viewer} onAsk={onStandIn.ask} onSet={onStandIn.set} />}

      {writing ? (
        <div className="flex flex-col gap-2">
          <textarea
            autoFocus
            className={`${inputClasses} min-h-20 py-2.5`}
            value={note}
            maxLength={1000}
            onChange={(e) => setNote(e.target.value)}
            placeholder={NOTE_PROMPT[writing.step]}
            aria-label={NOTE_PROMPT[writing.step] ?? writing.label}
          />
          {writing.step === 'pay' && (
            <div className="flex flex-col gap-1">
              <FileButton
                accept={RECEIPT_ACCEPT}
                multiple
                onFiles={(f) => setProof((now) => [...now, ...f])}
                label="Add proof of payment"
                chosen={proof.length ? proof.map((f) => f.name).join(', ') : null}
                disabled={busy}
              />
              <p className="text-label-md text-on-surface-variant">Like a screenshot of the transfer. The final approvers and whoever raised it are emailed the claim and this. The Heads who approved it are emailed that it is paid, without the bank details.</p>
            </div>
          )}
          <div className="flex flex-wrap gap-2">
            <ActionButton
              tone={writing.tone}
              disabled={busy || (writing.note === 'required' && !note.trim())}
              onClick={() => void run(writing, note.trim() || null)}
            >
              {writing.step === 'ask' ? 'Send the question' : writing.step === 'answer' ? 'Send the answer' : writing.label}
            </ActionButton>
            <ActionButton tone="quiet" disabled={busy} onClick={() => setWriting(null)}>
              Cancel
            </ActionButton>
          </div>
        </div>
      ) : reasoning ? (
        <div className="flex flex-col gap-2">
          <textarea
            autoFocus
            className={`${inputClasses} min-h-16 py-2.5`}
            value={note}
            maxLength={500}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Like: paid cash at a market stall"
            aria-label="Why there is no receipt"
          />
          <div className="flex flex-wrap gap-2">
            <ActionButton disabled={busy || !note.trim()} onClick={() => void saveReason(note.trim())}>
              Save the reason
            </ActionButton>
            <ActionButton tone="quiet" disabled={busy} onClick={() => setReasoning(false)}>
              Cancel
            </ActionButton>
          </div>
        </div>
      ) : (
        <>
          {/* What moves the claim on, first and full size; then what looks after it, smaller, with removing it at the far end. */}
          {steps.length > 0 && (
            // On a phone each button stretches to fill its row, so three or four steps make
            // full rows instead of a ragged edge.
            <div className="flex flex-wrap gap-2 max-sm:[&>button]:grow">
              {steps.map((s) => (
                <ActionButton key={s.step} tone={s.tone === 'danger' ? 'danger-quiet' : s.tone} disabled={busy} onClick={() => press(s)}>
                  {s.label}
                </ActionButton>
              ))}
            </div>
          )}
          {((open && (mine || sees)) || onEdit || onDelete || refiles || (reasonOpen && receipts.length === 0 && expectsReceipt)) && (
            <div className="flex flex-wrap items-center gap-2">
              {open && (mine || sees) && (
                <FileButton accept={RECEIPT_ACCEPT} multiple onFiles={(f) => void add(f)} label={listed ? 'Add a receipt for the claim' : 'Add a receipt'} disabled={busy} />
              )}
              {onProof && claim.status === 'paid' && !claim.church_card && office && (!own || viewer.isOwner) && (
                <FileButton
                  accept={RECEIPT_ACCEPT}
                  onFile={(f) => {
                    if (!f) return
                    setBusy(true)
                    setError(null)
                    onProof([f])
                      .catch((err: unknown) => setError(errorText(err, 'The proof could not be added.')))
                      .finally(() => setBusy(false))
                  }}
                  label="Add proof of payment"
                  disabled={busy}
                />
              )}
              {refiles && !listed && (
                <Select
                  value={claim.category_id ?? ''}
                  onChange={(v) => {
                    setBusy(true)
                    setError(null)
                    onCategory!(v || null)
                      .catch((err: unknown) => setError(errorText(err, 'The category could not be changed.')))
                      .finally(() => setBusy(false))
                  }}
                  options={categoryOptions(categories, claim.category_id)}
                  placeholder="Choose a category"
                  aria-label="Category"
                  className={selectPillClasses}
                  disabled={busy}
                />
              )}
              {!listed && reasonOpen && receipts.length === 0 && expectsReceipt && (
                <ActionButton
                  tone="quiet"
                  size="sm"
                  disabled={busy}
                  onClick={() => {
                    setNote(claim.no_receipt_reason ?? '')
                    setReasoning(true)
                  }}
                >
                  {claim.no_receipt_reason ? 'Change the reason' : 'Say why there’s no receipt'}
                </ActionButton>
              )}
              {onEdit && (
                <ActionButton tone="quiet" size="sm" disabled={busy} onClick={onEdit}>
                  Change
                </ActionButton>
              )}
              {onDelete && (
                <ActionButton
                  tone="ghost"
                  size="sm"
                  className="ml-auto"
                  disabled={busy}
                  onClick={() =>
                    ask({
                      title: `${withdraw ? 'Withdraw' : 'Delete'} claim ${claim.number}?`,
                      body: kept
                        ? `Claim ${claim.number} was paid: it is the church’s record of ${formatPounds(claim.amount_pence)} paid out. It goes to Recently deleted, with its ${claim.files.length === 1 ? 'receipt' : 'receipts'} and its history, for ${daysWords(binDays)} — put it back from there if it was a mistake — and then it is gone for good. Export first if the accounts need it.`
                        : `The claim for ${formatPounds(claim.amount_pence)} goes to Recently deleted, with its ${claim.files.length === 1 ? 'receipt' : 'receipts'} and its history: it can be put back from there for ${daysWords(binDays)}, then it is gone for good${
                            withdraw ? '.' : `. ${claim.raised_by_name} is told. Export first if the church’s accounts need a record of it.`
                          }${emailed && !emailed.complete ? ' Nobody has every receipt by email yet: save them before then if they are needed.' : ''}`,
                      confirmLabel: withdraw ? 'Withdraw the claim' : 'Delete the claim',
                      onConfirm: () => {
                        setBusy(true)
                        setError(null)
                        onDelete()
                          .catch((err: unknown) => setError(errorText(err, 'The claim could not be removed.')))
                          .finally(() => setBusy(false))
                      },
                    })
                  }
                >
                  {withdraw ? 'Withdraw' : 'Delete'}
                </ActionButton>
              )}
            </div>
          )}
        </>
      )}

      {error && (
        <p role="alert" className="rounded-[var(--radius-chip)] bg-error-container px-3 py-2 text-body-sm text-on-error-container">
          {error}
        </p>
      )}

      <details className="group text-body-sm">
        <summary className="tap w-fit cursor-pointer text-label-md text-on-surface-variant hover:text-on-surface">History</summary>
        <ol className="mt-2 flex flex-col gap-1.5 border-l border-outline-variant pl-3">
          {claim.events.map((e) => (
            <li key={e.id} className="text-on-surface-variant">
              <span className="text-on-surface">{EVENT_WORD[e.kind] ?? e.kind}</span>
              {e.by_name && <> by <Named text={e.by_name} /></>} · <span className="font-mono text-label-sm">{when(e.at)}</span>
              {e.note && e.kind !== 'file_added' && e.kind !== 'proof_added' && <p className="whitespace-pre-line break-words text-on-surface">{e.note}</p>}
              {e.note && (e.kind === 'file_added' || e.kind === 'proof_added') && <> · {e.note}</>}
            </li>
          ))}
        </ol>
      </details>
      {dialog}
    </RequestTile>
  )
}

/**
 * A claim's items, one row each (0403): what it was, its date, category
 * and amount; a journey's route and how its amount was reached; and each
 * item's own receipts — or, for one still wanting it, what its raiser can
 * do about that, and what whoever deals with it is waiting for.
 */
/** How many of a claim's items its shut tile names. */
const BRIEF_ITEMS = 3

/** What a shut claim is for (the Owner, 29 December 2026): its first items and what each cost, then who, where and when. */
function ClaimBrief({ claim }: { claim: ExpenseClaim }) {
  const items = claimItems(claim)
  const more = items.length - BRIEF_ITEMS
  const lone = items.length === 1
  return (
    <span className="flex min-w-0 flex-col gap-0.5">
      {items.slice(0, BRIEF_ITEMS).map((item, n) => (
        <span key={item.id || n} className="flex items-baseline justify-between gap-3 text-body-md font-medium text-on-surface">
          <span className={`min-w-0 [overflow-wrap:anywhere] ${lone ? 'line-clamp-2' : 'line-clamp-1'}`}>
            {item.kind === 'journey' && <span className="font-normal text-on-surface-variant">Mileage · </span>}
            {itemLabel(item)}
          </span>
          {/* One item's is the claim's own, beside its number already. */}
          {!lone && <span className="shrink-0 font-mono text-label-md font-normal tabular text-on-surface-variant">{formatPounds(item.amount_pence)}</span>}
        </span>
      ))}
      {more > 0 && (
        <span className="text-body-sm text-on-surface-variant">
          and {more} more {more === 1 ? 'item' : 'items'}
        </span>
      )}
      <span className="text-body-sm text-on-surface-variant [overflow-wrap:anywhere]">
        {[
          !claim.church_card && claim.owed_to !== claim.raised_by && `for ${claim.owed_to_name}`,
          claim.church_card && (claim.self_sponsored ? 'self sponsored' : 'church card'),
          lone && items[0].category?.name,
          claim.team_name,
          date(claim.created_at),
        ]
          .filter(Boolean)
          .join(' · ')}
      </span>
    </span>
  )
}

function ItemList({
  claim,
  mine,
  reasonOpen,
  canAdd,
  refiles,
  categories,
  busy,
  deals,
  onAdd,
  onReason,
  onCategory,
  onError,
  setBusy,
}: {
  claim: ExpenseClaim
  mine: boolean
  reasonOpen: boolean
  canAdd: boolean
  refiles: boolean
  categories: ClaimCategory[]
  busy: boolean
  deals: boolean
  onAdd: (files: File[], itemId: string) => void
  onReason?: (itemId: string, reason: string | null) => Promise<void>
  onCategory?: (itemId: string, categoryId: string | null) => Promise<void>
  onError: (err: unknown, fallback: string) => void
  setBusy: (busy: boolean) => void
}) {
  const [reasoning, setReasoning] = useState<string | null>(null)
  const [words, setWords] = useState('')
  const items = claimItems(claim)
  const run = (work: Promise<void>, fallback: string, then?: () => void) => {
    setBusy(true)
    work
      .then(() => then?.())
      .catch((err: unknown) => onError(err, fallback))
      .finally(() => setBusy(false))
  }
  return (
    <ol aria-label="Items" className="flex flex-col divide-y divide-outline-variant rounded-[var(--radius-row)] border border-outline-variant">
      {items.map((item: ClaimItem, n) => {
        const journey = item.kind === 'journey'
        const files = itemFiles(claim, item)
        const waits = itemWaitsForReceipt(claim, item)
        const expects = item.category?.receipt_expected ?? true
        return (
          <li key={item.id || n} className="flex flex-col gap-2 px-3.5 py-3">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="break-words text-body-md text-on-surface">
                  <span className="font-mono text-label-sm text-on-surface-faint">{n + 1}</span>{' '}
                  {journey && <span className="text-on-surface-variant">Mileage · </span>}
                  {itemLabel(item)}
                </p>
                <p className="text-body-sm text-on-surface-variant">
                  {date(item.spent_on)}
                  {item.category && <> · {item.category.name}</>}
                  {item.team_name && item.team_name !== claim.team_name && <> · {item.team_name}</>}
                </p>
                {journey && (
                  <p className="text-body-sm text-on-surface-variant">
                    {item.what_for}
                    {item.rate_note && <span className="block font-mono text-label-sm text-on-surface-faint">{item.rate_note}</span>}
                  </p>
                )}
              </div>
              <span className="shrink-0 font-mono text-body-md tabular text-on-surface">{formatPounds(item.amount_pence)}</span>
            </div>
            {files.length > 0 && (
              <div className="flex flex-wrap gap-2" aria-label={`Receipts for item ${n + 1}`}>
                {files.map((f) => (
                  <Receipt key={f.id} path={f.path} name={f.file_name} mime={f.mime} />
                ))}
              </div>
            )}
            {!journey && files.length === 0 && expects && item.no_receipt_reason && (
              <p className="text-body-sm text-on-surface-variant">
                <span className="font-medium text-on-surface">No receipt:</span> {item.no_receipt_reason}
              </p>
            )}
            {waits && (reasonOpen || (deals && !mine && (claim.status === 'raised' || claim.status === 'checked'))) && (
              <p className="rounded-[var(--radius-chip)] bg-accent-orange/10 px-3 py-2 text-body-sm text-on-surface">
                {reasonOpen ? 'No receipt yet. Add one, or say why there isn’t one.' : `No receipt, and no reason given, for item ${n + 1}.`}
              </p>
            )}
            {reasoning === item.id ? (
              <div className="flex flex-col gap-2">
                <textarea
                  autoFocus
                  className={`${inputClasses} min-h-16 py-2.5`}
                  value={words}
                  maxLength={500}
                  onChange={(e) => setWords(e.target.value)}
                  placeholder="Like: paid cash at a market stall"
                  aria-label={`Why there is no receipt for item ${n + 1}`}
                />
                <div className="flex flex-wrap gap-2">
                  <ActionButton
                    size="sm"
                    disabled={busy || !words.trim()}
                    onClick={() => run(onReason!(item.id, words.trim()), 'The reason could not be saved.', () => setReasoning(null))}
                  >
                    Save the reason
                  </ActionButton>
                  <ActionButton tone="quiet" size="sm" disabled={busy} onClick={() => setReasoning(null)}>
                    Cancel
                  </ActionButton>
                </div>
              </div>
            ) : (
              (!journey && item.id && ((canAdd && mine) || (reasonOpen && expects && files.length === 0 && onReason) || (refiles && onCategory))) && (
                <div className="flex flex-wrap items-center gap-2">
                  {canAdd && mine && (
                    <FileButton accept={RECEIPT_ACCEPT} multiple onFiles={(f) => onAdd(f, item.id)} label={`Add a receipt for item ${n + 1}`} disabled={busy} />
                  )}
                  {reasonOpen && expects && files.length === 0 && onReason && (
                    <ActionButton
                      tone="quiet"
                      size="sm"
                      disabled={busy}
                      onClick={() => {
                        setWords(item.no_receipt_reason ?? '')
                        setReasoning(item.id)
                      }}
                    >
                      {item.no_receipt_reason ? 'Change the reason' : 'Say why there’s no receipt'}
                    </ActionButton>
                  )}
                  {refiles && onCategory && (
                    <Select
                      value={item.category_id ?? ''}
                      onChange={(v) => run(onCategory(item.id, v || null), 'The category could not be changed.')}
                      options={categoryOptions(categories, item.category_id)}
                      placeholder="Choose a category"
                      aria-label={`Category of item ${n + 1}`}
                      className={selectPillClasses}
                      disabled={busy}
                    />
                  )}
                </div>
              )
            )}
            {journey && item.id && refiles && onCategory && (
              <Select
                value={item.category_id ?? ''}
                onChange={(v) => run(onCategory(item.id, v || null), 'The category could not be changed.')}
                options={categoryOptions(categories, item.category_id)}
                placeholder="Choose a category"
                aria-label={`Category of item ${n + 1}`}
                className={`${selectPillClasses} self-start`}
                disabled={busy}
              />
            )}
          </li>
        )
      })}
      <li className="flex items-baseline justify-between gap-3 px-3.5 py-2.5 text-body-md text-on-surface">
        <span className="font-medium">Total</span>
        <span className="font-mono tabular font-medium">{formatPounds(claim.amount_pence)}</span>
      </li>
    </ol>
  )
}

/** The tax declaration to read and accept, on a claim raised without it (0355). */
function DeclarePanel({ payee, busy, onAccept, onCancel }: { payee: string | null; busy: boolean; onAccept: (words: string) => void; onCancel: () => void }) {
  const [agreed, setAgreed] = useState(false)
  const { opening, points } = taxDeclarationLines(payee)
  return (
    <section aria-label="Tax declaration" className="rounded-[var(--radius-row)] bg-raised p-4">
      <p className="text-body-lg font-semibold text-on-surface">Tax declaration</p>
      <p className="mt-2 text-body-sm text-on-surface">{opening}</p>
      <ul className="mt-1 list-disc space-y-1 pl-5 text-body-sm text-on-surface">
        {points.map((p) => (
          <li key={p}>{p}</li>
        ))}
      </ul>
      <label className="mt-4 flex items-start gap-3 text-body-md text-on-surface">
        <input type="checkbox" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} className="mt-0.5 h-5 w-5 shrink-0 accent-[var(--color-primary)]" />
        <span>{payee ? `${payee} agrees, and I accept this declaration` : 'I accept this declaration'}</span>
      </label>
      <div className="mt-3 flex flex-wrap gap-2">
        <ActionButton size="sm" disabled={busy || !agreed} onClick={() => onAccept(taxDeclarationText(payee))}>
          Accept
        </ActionButton>
        <ActionButton tone="quiet" size="sm" disabled={busy} onClick={onCancel}>
          Cancel
        </ActionButton>
      </div>
    </section>
  )
}

/**
 * Whether the guest has checked their details and the declaration from
 * their link (0360). It is said, not waited on: paying it does not need it.
 */
function GuestConfirmed({ claim }: { claim: ExpenseClaim }) {
  if (claim.payee_confirmed_at === undefined) return null
  if (claim.payee_confirmed_at) {
    return (
      <p className="flex items-start gap-1.5 text-body-sm text-on-surface-variant">
        <CheckIcon aria-hidden="true" width={16} height={16} className="mt-0.5 shrink-0 text-accent-green-soft" />
        <span>
          <Named text={claim.owed_to_name} /> confirmed their details,{' '}
          {new Date(claim.payee_confirmed_at).toLocaleDateString(READER_LOCALE, { day: 'numeric', month: 'short', year: 'numeric' })}
        </span>
      </p>
    )
  }
  if (claim.status === 'rejected' || claim.status === 'closed' || claim.status === 'paid') return null
  return <p className="text-body-sm text-on-surface-faint"><Named text={claim.owed_to_name} /> hasn’t confirmed their details yet. It isn’t needed to pay it.</p>
}

/**
 * How a guest hears about their claim (0358): the address they are emailed
 * at, and their status link to pass on by hand — or, with no address, that
 * they are not told, and where to add one.
 */
function GuestUpdates({ claim, canChange }: { claim: ExpenseClaim; canChange: boolean }) {
  const [copied, copy] = useCopied()
  if (!claim.payee_email) {
    return (
      <p className="text-body-sm text-on-surface-faint">
        {claim.owed_to_name} isn’t emailed about it: no email was given.{canChange && ' Add one with Change.'}
      </p>
    )
  }
  return (
    <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-body-sm text-on-surface-variant">
      <span className="min-w-0 break-all">Updates are emailed to {claim.payee_email}</span>
      {claim.status_token && (
        <button
          type="button"
          className="tap font-medium text-primary underline-offset-2 hover:underline"
          onClick={() => copy(claimStatusUrl(claim.status_token!))}
        >
          {copied ?? 'Copy their status link'}
        </button>
      )}
    </p>
  )
}
