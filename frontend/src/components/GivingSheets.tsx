import { useMemo, useState } from 'react'
import { ActionButton, Field, SegmentedControl, inputClasses } from './Surface'
import { FormSheet as Sheet } from './FormSheet'
import { useSaving } from '../lib/useSaving'
import { DateField } from './DateTimeFields'
import { Select } from './Select'
import { Switch } from './SettingRows'
import { useConfirmAction } from './ConfirmAction'
import { showToast } from '../lib/toast'
import { parsePounds, poundsText, pounds } from '../lib/money'
import {
  COMMON_FUNDS,
  DECLARATION_HOWS,
  GIFT_METHODS,
  HOW_LABEL,
  METHOD_LABEL,
  cancelDeclaration,
  declareFor,
  giverName,
  guessColumns,
  importLines,
  isoDay,
  parseCsv,
  giverIn,
  referenceToRemake,
  remakeReference,
  removeGift,
  removeGiver,
  saveGift,
  saveGiver,
  statementLines,
  type Declaration,
  type DeclarationHow,
  type Gift,
  type GiftMethod,
  type Giver,
  type ImportResult,
} from '../lib/givingRecords'

const today = () => isoDay(new Date())

const giverOptions = (givers: Giver[]) => [
  { value: '', label: 'Nobody yet' },
  ...givers.map((v) => ({ value: v.id, label: `${v.last_name}, ${v.first_name}`, hint: v.reference })),
]

/** A gift, typed in or changed: who, how much, when, how, what for, and whether Gift Aid may be claimed. */
export function GiftSheet({ gift, givers, funds, onClose, onSaved }: { gift: Gift | null; givers: Giver[]; funds: string[]; onClose: () => void; onSaved: () => void }) {
  const [giver, setGiver] = useState(gift?.giver_id ?? '')
  const [amount, setAmount] = useState(poundsText(gift?.amount_pence))
  const [on, setOn] = useState(gift?.given_on ?? today())
  const [method, setMethod] = useState<GiftMethod>(gift?.method ?? 'cash')
  const [fund, setFund] = useState(gift?.fund ?? 'Offering')
  const [aidable, setAidable] = useState(gift?.aidable ?? true)
  const [note, setNote] = useState(gift?.note ?? '')
  const { busy, error, setError, run } = useSaving('The gift could not be saved.')
  const { ask, dialog } = useConfirmAction()
  const claimed = !!gift?.claim_id
  const fundChoices = useMemo(() => [...new Set([...COMMON_FUNDS, ...funds])], [funds])

  const save = () => {
    const pence = parsePounds(amount)
    if (!pence) return setError('Say how much was given, in pounds and pence.')
    if (!on) return setError('Say which day it was given.')
    void run(() => saveGift({ id: gift?.id ?? null, giver: giver || null, pence, on, method, fund, aidable, note }), onSaved)
  }

  return (
    <Sheet
      title={gift ? 'The gift' : 'Add a gift'}
      onClose={onClose}
      onSubmit={save}
      busy={busy}
      submitLabel={gift ? 'Save the changes' : 'Add the gift'}
      error={error}
      extra={
        gift && !claimed ? (
          <ActionButton
            tone="ghost"
            size="sm"
            className="ml-auto"
            disabled={busy}
            onClick={() =>
              ask({
                title: `Remove this gift of ${pounds(gift.amount_pence)}?`,
                body: 'It is taken off the records. A gift that came from a bank statement comes back if the same statement is brought in again.',
                confirmLabel: 'Remove it',
                onConfirm: () => void run(() => removeGift(gift.id), onSaved),
              })
            }
          >
            Remove
          </ActionButton>
        ) : undefined
      }
    >
      {claimed && (
        <p className="rounded-[var(--radius-chip)] bg-raised px-3 py-2 text-body-sm text-on-surface-variant">
          This gift is in a Gift Aid claim. Undo the claim under Gift Aid to change it.
        </p>
      )}
      {gift?.bank_text && <p className="text-body-sm text-on-surface-variant">On the statement: {gift.bank_text}</p>}
      <Field label="From">
        <Select aria-label="From" value={giver} onChange={setGiver} options={giverOptions(givers)} search disabled={claimed} />
      </Field>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Amount (£)">
          <input className={inputClasses} inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="20.00" disabled={claimed} />
        </Field>
        <Field label="Given on">
          <DateField value={on} onChange={setOn} max={today()} aria-label="Given on" disabled={claimed} />
        </Field>
      </div>
      <Field label="How it came">
        <Select aria-label="How it came" value={method} onChange={(m) => setMethod(m as GiftMethod)} options={GIFT_METHODS.map((m) => ({ value: m, label: METHOD_LABEL[m] }))} disabled={claimed} />
      </Field>
      <Field label="What it was for">
        <input className={inputClasses} list="gift-funds" value={fund} maxLength={40} onChange={(e) => setFund(e.target.value)} disabled={claimed} />
        <datalist id="gift-funds">
          {fundChoices.map((f) => (
            <option key={f} value={f} />
          ))}
        </datalist>
      </Field>
      <Switch checked={aidable} onChange={claimed ? () => undefined : setAidable} label="Gift Aid may be claimed on it" />
      <p className="-mt-2 text-label-sm text-on-surface-faint">Off for a ticket, a raffle, a company’s money, or money collected for somebody else.</p>
      <Field label="Note">
        <input className={inputClasses} value={note} maxLength={300} onChange={(e) => setNote(e.target.value)} />
      </Field>
      {dialog}
    </Sheet>
  )
}

/** A giver: their name and address as HMRC wants them, how to reach them, and their Gift Aid declaration. */
export function GiverSheet({
  giver,
  declaration,
  onClose,
  onSaved,
}: {
  giver: Giver | null
  declaration: Declaration | null
  onClose: () => void
  onSaved: () => void
}) {
  const [d, setD] = useState({
    title: giver?.title ?? '',
    first: giver?.first_name ?? '',
    last: giver?.last_name ?? '',
    house: giver?.house ?? '',
    postcode: giver?.postcode ?? '',
    address: giver?.address ?? '',
    email: giver?.email ?? '',
    phone: giver?.phone ?? '',
    notes: giver?.notes ?? '',
  })
  const set = (k: keyof typeof d) => (e: { target: { value: string } }) => setD({ ...d, [k]: e.target.value })
  const [declaring, setDeclaring] = useState(false)
  const [madeOn, setMadeOn] = useState(today())
  const [how, setHow] = useState<DeclarationHow>('paper')
  const [past, setPast] = useState(true)
  const { busy, error, setError, run } = useSaving('The giver could not be saved.')
  const { ask, dialog } = useConfirmAction()
  // The reference the saved name would give, where it is not the one they have (0387); and whether
  // the name in the boxes is no longer the saved one, when what it would give is not yet known.
  const remake = giver ? referenceToRemake(giver) : null
  const renaming = !!giver && (d.first.trim() !== giver.first_name || d.last.trim() !== giver.last_name)
  const was = giver?.reference_was ?? []

  const save = () => {
    if (!d.first.trim() || !d.last.trim()) return setError('A giver needs a first and a last name.')
    void run(async () => {
      const id = await saveGiver({ id: giver?.id ?? null, user: giver?.user_id ?? null, ...d })
      if (declaring) await declareFor(id, madeOn, how, past)
    }, onSaved)
  }

  return (
    <Sheet
      title={giver ? giverName(giver) : 'Add a giver'}
      onClose={onClose}
      onSubmit={save}
      busy={busy}
      submitLabel={giver ? 'Save the changes' : 'Add the giver'}
      error={error}
      extra={
        giver && (
          <ActionButton
            tone="ghost"
            size="sm"
            className="ml-auto"
            disabled={busy}
            onClick={() =>
              ask({
                title: `Remove ${giverName(giver)}?`,
                body: 'Only a giver with no gifts on the records can be removed: HMRC wants gifts kept for six years.',
                confirmLabel: 'Remove',
                onConfirm: () => void run(() => removeGiver(giver.id), onSaved),
              })
            }
          >
            Remove
          </ActionButton>
        )
      }
    >
      {giver && (
        <div className="flex flex-col gap-2">
          <p className="text-body-sm text-on-surface-variant">
            Reference <span className="font-mono text-on-surface">{giver.reference}</span>
            {giver.user_id ? ' · a member of the app' : ''}
          </p>
          {/* 0387. Offered only where the name on the record gives a different reference from the one they have. */}
          {remake && !renaming && (
            <div className="flex flex-col items-start gap-2 rounded-[var(--radius-row)] bg-raised px-4 py-3">
              <p className="text-body-sm text-on-surface">
                The name on the record now gives <span className="whitespace-nowrap font-mono">{remake}</span>.
              </p>
              <ActionButton
                tone="quiet"
                size="sm"
                disabled={busy}
                onClick={() =>
                  ask({
                    title: `Remake the reference as ${remake}?`,
                    body: `${giver.reference} still finds ${giverName(giver)} on a bank statement, so a standing order already set up does not need changing. Tell them the new one for transfers from now on.`,
                    confirmLabel: 'Remake it',
                    onConfirm: () =>
                      void run(async () => {
                        const made = await remakeReference(giver.id)
                        showToast(`The reference is now ${made}.`)
                      }, onSaved),
                  })
                }
              >
                Remake the reference
              </ActionButton>
            </div>
          )}
          {renaming && (
            <p className="text-label-md text-on-surface-variant">
              Saving a new name leaves the reference as it is. Open the giver again afterwards to remake it from the new name.
            </p>
          )}
          {was.length > 0 && (
            <p className="break-words text-label-md text-on-surface-faint">
              Had before:{' '}
              {was.map((r, i) => (
                <span key={r}>
                  {/* Each kept whole: a reference broken at its hyphen reads as two things. */}
                  <span className="whitespace-nowrap font-mono">{r}</span>
                  {i < was.length - 1 ? ', ' : ''}
                </span>
              ))}
              . Still matched on a bank statement.
            </p>
          )}
        </div>
      )}
      <div className="grid grid-cols-[5rem_1fr] gap-3">
        <Field label="Title">
          <input className={inputClasses} value={d.title} maxLength={20} onChange={set('title')} placeholder="Mrs" />
        </Field>
        <Field label="First name">
          <input className={inputClasses} value={d.first} maxLength={60} onChange={set('first')} autoComplete="off" />
        </Field>
      </div>
      <Field label="Last name">
        <input className={inputClasses} value={d.last} maxLength={60} onChange={set('last')} autoComplete="off" />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="House name or number">
          <input className={inputClasses} value={d.house} maxLength={60} onChange={set('house')} />
        </Field>
        <Field label="Postcode">
          <input className={inputClasses} value={d.postcode} maxLength={10} onChange={set('postcode')} autoCapitalize="characters" />
        </Field>
      </div>
      <Field label="Rest of the address" hint="Not needed for Gift Aid: HMRC asks only for the house and postcode.">
        <input className={inputClasses} value={d.address} maxLength={300} onChange={set('address')} />
      </Field>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Email">
          <input className={inputClasses} type="email" value={d.email} maxLength={254} onChange={set('email')} />
        </Field>
        <Field label="Phone">
          <input className={inputClasses} type="tel" value={d.phone} maxLength={30} onChange={set('phone')} />
        </Field>
      </div>
      <Field label="Notes">
        <input className={inputClasses} value={d.notes} maxLength={1000} onChange={set('notes')} />
      </Field>

      <section aria-label="Gift Aid declaration" className="flex flex-col gap-3 rounded-[var(--radius-chip)] bg-raised p-4">
        <p className="text-body-md font-semibold text-on-surface">Gift Aid declaration</p>
        {declaration ? (
          <>
            <p className="text-body-sm text-on-surface-variant">
              Made {HOW_LABEL[declaration.how].toLowerCase()} on {declaration.made_on}; covers gifts from {declaration.covers_from}.
            </p>
            <details className="text-body-sm text-on-surface-variant">
              <summary className="cursor-pointer">The words they agreed to</summary>
              <p className="mt-2">{declaration.wording}</p>
            </details>
            <div>
              <ActionButton
                tone="danger-quiet"
                size="sm"
                disabled={busy}
                onClick={() =>
                  ask({
                    title: 'Cancel this declaration from today?',
                    body: 'Gifts from today on are not claimed on. Gifts before today still are.',
                    confirmLabel: 'Cancel it',
                    cancelLabel: 'Keep it',
                    onConfirm: () => void run(() => cancelDeclaration(declaration.id, today()), onSaved),
                  })
                }
              >
                Cancel the declaration
              </ActionButton>
            </div>
          </>
        ) : declaring ? (
          <>
            <SegmentedControl label="How it was made" value={how} onChange={setHow} options={DECLARATION_HOWS.filter((h) => h !== 'app').map((h) => ({ value: h, label: HOW_LABEL[h] }))} />
            <Field label="Made on">
              <DateField value={madeOn} onChange={setMadeOn} max={today()} aria-label="Made on" />
            </Field>
            <Switch checked={past} onChange={setPast} label="Covers the past four years too" />
            <p className="text-label-sm text-on-surface-faint">
              {how === 'spoken'
                ? 'HMRC asks for a written record of a declaration made out loud to be sent to the giver.'
                : 'Keep the signed form: HMRC can ask to see it.'}{' '}
              It is saved with the giver.
            </p>
          </>
        ) : (
          <>
            <p className="text-body-sm text-on-surface-variant">None. A member can make their own on the Giving page; somebody who filled in a form, or said so, is recorded here.</p>
            <div>
              <ActionButton tone="accent-quiet" size="sm" onClick={() => setDeclaring(true)}>
                Record a declaration
              </ActionButton>
            </div>
          </>
        )}
      </section>
      {dialog}
    </Sheet>
  )
}

/**
 * Bringing in a bank statement: a CSV file from online banking. The columns
 * are guessed from its heading row and can be changed; only money in is
 * kept, and a line brought in before is left out.
 */
export function StatementSheet({ givers, onClose, onDone }: { givers: Giver[]; onClose: () => void; onDone: (r: ImportResult) => void }) {
  const [rows, setRows] = useState<string[][] | null>(null)
  const [fileName, setFileName] = useState('')
  const [cols, setCols] = useState<{ date: string; amount: string; text: string[] }>({ date: '', amount: '', text: [] })
  const [method, setMethod] = useState<GiftMethod>('bank')
  const [fund, setFund] = useState('General')
  const { busy, error, setError, run } = useSaving('The statement could not be brought in.')

  const header = rows?.[0] ?? []
  const choose = header.map((h, i) => ({ value: String(i), label: h.trim() || `Column ${i + 1}` }))
  const read = useMemo(() => {
    if (!rows || cols.date === '' || cols.amount === '') return null
    return statementLines(rows.slice(1), { date: Number(cols.date), amount: Number(cols.amount), text: cols.text.map(Number) })
  }, [rows, cols])
  const matched = read ? read.lines.filter((l) => giverIn(l.text, givers) !== null).length : 0

  const open = async (file: File) => {
    setError(null)
    if (file.size > 5_000_000) return setError('That file is larger than a statement would be. Choose the CSV from online banking.')
    const parsed = parseCsv(await file.text())
    if (parsed.length < 2) return setError('There is nothing in that file to bring in. Choose a CSV with a heading row and the lines under it.')
    const g = guessColumns(parsed[0])
    setRows(parsed)
    setFileName(file.name)
    setCols({ date: g.date === null ? '' : String(g.date), amount: g.amount === null ? '' : String(g.amount), text: g.text.map(String) })
  }

  const save = () => {
    if (!read || read.lines.length === 0) return setError('No money in was found. Check which column holds the date and which the money paid in.')
    void run(async () => onDone(await importLines(read.lines, method, fund)), () => undefined)
  }

  return (
    <Sheet title="Bring in a bank statement" onClose={onClose} onSubmit={save} busy={busy} submitLabel={read ? `Bring in ${read.lines.length} gifts` : 'Bring in'} error={error}>
      <p className="text-body-sm text-on-surface-variant">
        Download the statement from online banking as a CSV file and choose it here. Each line of money in becomes a gift. A line with a giver’s reference on it (RIM-FRANCIS-0042) is put
        with that giver; the rest wait to be matched by hand. A line brought in before is left out, so statements that overlap can be brought in whole.
      </p>
      <Field label="Statement file (CSV)">
        <input
          type="file"
          accept=".csv,text/csv"
          className="text-body-sm text-on-surface-variant file:mr-3 file:rounded-[var(--radius-chip)] file:border-0 file:bg-raised file:px-3 file:py-2 file:text-on-surface"
          onChange={(e) => {
            const f = e.target.files?.[0]
            if (f) void open(f)
          }}
        />
      </Field>
      {rows && (
        <>
          <p className="text-body-sm text-on-surface-variant">
            {fileName}: {rows.length - 1} lines.
          </p>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="The date">
              <Select aria-label="The date" value={cols.date} onChange={(v) => setCols({ ...cols, date: v })} options={choose} placeholder="Choose a column" />
            </Field>
            <Field label="Money paid in">
              <Select aria-label="Money paid in" value={cols.amount} onChange={(v) => setCols({ ...cols, amount: v })} options={choose} placeholder="Choose a column" />
            </Field>
          </div>
          <Field label="The bank’s words for the line" hint="Where the reference is: description, reference, payee. Choose as many as hold it.">
            <div className="flex flex-wrap gap-2">
              {choose.map((c) => {
                const on = cols.text.includes(c.value)
                return (
                  <button
                    key={c.value}
                    type="button"
                    aria-pressed={on}
                    onClick={() => setCols({ ...cols, text: on ? cols.text.filter((t) => t !== c.value) : [...cols.text, c.value] })}
                    className={`rounded-full px-3 py-1.5 text-label-md ${on ? 'bg-primary text-on-primary' : 'bg-raised text-on-surface-variant'}`}
                  >
                    {c.label}
                  </button>
                )
              })}
            </div>
          </Field>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="How they came">
              <Select aria-label="How they came" value={method} onChange={(m) => setMethod(m as GiftMethod)} options={GIFT_METHODS.map((m) => ({ value: m, label: METHOD_LABEL[m] }))} />
            </Field>
            <Field label="What for">
              <input className={inputClasses} value={fund} maxLength={40} onChange={(e) => setFund(e.target.value)} />
            </Field>
          </div>
          {read && (
            <p className="rounded-[var(--radius-chip)] bg-raised px-3 py-2 text-body-sm text-on-surface">
              {read.lines.length} lines of money in, {pounds(read.lines.reduce((n, l) => n + l.pence, 0))} in all; {matched} with a giver’s reference.
              {read.left > 0 && ` ${read.left} left out: money going out, or not a line.`}
            </p>
          )}
        </>
      )}
    </Sheet>
  )
}

/** Marking a claim sent to HMRC: the day, and HMRC's reference for it. */
export function ClaimSentSheet({ number, onClose, onSave }: { number: number; onClose: () => void; onSave: (on: string, reference: string) => Promise<unknown> }) {
  const [on, setOn] = useState(today())
  const [reference, setReference] = useState('')
  const { busy, error, run } = useSaving('The claim could not be marked sent.')
  return (
    <Sheet title={`Claim ${number} sent to HMRC`} onClose={onClose} onSubmit={() => void run(() => onSave(on, reference), onClose)} busy={busy} submitLabel="Mark it sent" error={error}>
      <p className="text-body-sm text-on-surface-variant">Once it is marked sent it stays: its gifts cannot be changed or claimed again.</p>
      <Field label="Sent on">
        <DateField value={on} onChange={setOn} max={today()} aria-label="Sent on" />
      </Field>
      <Field label="HMRC’s reference" hint="The submission reference Charities Online gave, if you have it.">
        <input className={inputClasses} value={reference} maxLength={40} onChange={(e) => setReference(e.target.value)} />
      </Field>
    </Sheet>
  )
}
