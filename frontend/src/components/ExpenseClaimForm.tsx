import { useId, useMemo, useRef, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { ActionButton, Field, FieldGroup, RequiredKey, inputClasses } from './Surface'
import { FileButton } from './FileButton'
import { Select } from './Select'
import { DateField } from './DateTimeFields'
import { fetchDepartments, fetchMembersForDepartments } from '../lib/queries'
import { guestLabel, pickable, useGuests } from '../lib/guests'
import { useAppSettings } from '../lib/appSettings'
import {
  RECEIPTS_ON_RAISE,
  PAID_BY_CARD,
  CLAIM_CATEGORIES_KEY,
  RECEIPT_ACCEPT,
  VEHICLES,
  categoryOptions,
  certificationText,
  claimItems,
  editSendsBack,
  fetchClaimRoute,
  fetchClaimCategories,
  formatPounds,
  itemFiles,
  journeyPrice,
  looksLikeEmail,
  mileageRates,
  milesWords,
  parseMiles,
  parsePounds,
  needsTaxDeclaration,
  receiptKind,
  showSortCode,
  taxDeclarationLines,
  taxDeclarationText,
  tidyAccountNumber,
  tidySortCode,
  type ClaimCategory,
  type ClaimDraft,
  type ClaimFile,
  type ClaimStart,
  type ExpenseClaim,
  type ItemDraft,
  type Vehicle,
  routeLine,
} from '../lib/expenses'
import { nextSortCode } from '../lib/sortCode'
import { useErrorText } from '../lib/useErrorText'

const today = () => new Date().toLocaleDateString('en-CA')
/** How a guest is told from an account in the one list of who can be owed. */
const GUEST = 'guest:'
/** The choice in "Who is owed" for what the church's own card paid (0413). */
const CARD = 'church-card'
/** And for what whoever paid does not want back (0434). Neither owes anybody, so both drop the bank details. */
const SELF = 'self-sponsored'
const NOTHING_OWED = [
  { value: CARD, label: 'Church card' },
  { value: SELF, label: 'Self sponsored' },
]
const nothingOwedHint = (owed: string) =>
  owed === SELF ? 'You paid for it and don’t want it back, so no bank details are needed.' : 'The church has paid already, so nobody is owed and no bank details are needed.'
/** As many items as the database takes on one claim (0403). */
const MAX_ITEMS = 20
/** Receipts sent with one claim, all its items together: the database keeps room for the accounts' own (0403). */
const MAX_FILES = 25

/** A field of the claim, or of one of its items (`<item key>:<field>`). */
type Spot = string

/** One item as it is being written (0403). */
interface ItemState {
  key: string
  id: string | null
  kind: 'spend' | 'journey'
  amount: string
  spentOn: string
  whatFor: string
  categoryId: string
  /** '' for the claim's team. */
  departmentId: string
  reason: string
  files: File[]
  /** Its receipts already on the claim, when changing one. */
  kept: ClaimFile[]
  fromPlace: string
  toPlace: string
  miles: string
  returnTrip: boolean
  vehicle: Vehicle
  passengers: number
}

let keys = 0
const newKey = () => `item-${++keys}`

/** A journey starts under the church's travel category, when it has one. */
const travelCategory = (categories: ClaimCategory[]) =>
  categories.find((k) => !k.hidden && /travel|mileage|transport/i.test(k.name))?.id ?? ''

function blankItem(kind: 'spend' | 'journey', categoryId = ''): ItemState {
  return {
    key: newKey(),
    id: null,
    kind,
    amount: '',
    spentOn: today(),
    whatFor: '',
    categoryId,
    departmentId: '',
    reason: '',
    files: [],
    kept: [],
    fromPlace: '',
    toPlace: '',
    miles: '',
    returnTrip: false,
    vehicle: 'car',
    passengers: 0,
  }
}

function itemsOf(editing: ExpenseClaim | undefined, from?: ClaimStart): ItemState[] {
  if (from) return [{ ...blankItem('spend'), amount: from.pounds.toFixed(2), spentOn: from.spentOn, whatFor: from.whatFor.slice(0, 500), files: from.files.slice(0, RECEIPTS_ON_RAISE) }]
  if (!editing) return [blankItem('spend')]
  return claimItems(editing).map((i) => ({
    key: newKey(),
    id: i.id || null,
    kind: i.kind,
    amount: i.kind === 'spend' ? (i.amount_pence / 100).toFixed(2) : '',
    spentOn: i.spent_on,
    whatFor: i.what_for,
    categoryId: i.category_id ?? '',
    departmentId: i.department_id && i.department_id !== editing.department_id ? i.department_id : '',
    reason: i.no_receipt_reason ?? '',
    files: [],
    kept: itemFiles(editing, i),
    fromPlace: i.from_place ?? '',
    toPlace: i.to_place ?? '',
    miles: i.miles !== null ? milesWords(i.miles) : '',
    returnTrip: i.return_trip,
    vehicle: i.vehicle ?? 'car',
    passengers: i.passengers,
  }))
}

/**
 * Raising a claim, or changing one still waiting (0343).
 *
 * Everything the accounts need to pay it in one go: what it was for, item
 * by item, and where to send it — so nobody has to come back and ask. One
 * thing bought reads as the form always has; "Add another item" and "Add a
 * journey" make it a list (0403), each item with its own date, category,
 * team, amount and receipts. A journey is priced by the mile at the
 * church's rates (HMRC's out of the box), and needs no receipt.
 *
 * A Head may claim for somebody on their team who spent the money; that
 * person is told at each step. With no receipt, it asks why (0351): each
 * thing bought needs one or the other before it is approved. A claim that
 * pays somebody — a guest, or an honorarium — is not sent until the tax
 * declaration is accepted (0355). What the church's own card paid is owed to
 * nobody (0413): chosen under "Who is owed", and then no account is asked for.
 *
 * Pressed with something missing, it says every problem by name, rings
 * each field with its reason under it, and goes to the first (AGENTS §5).
 */
export function ExpenseClaimForm({
  myId,
  myTeamIds,
  anyTeam,
  editing,
  from,
  onDone,
  onCancel,
  submit,
  guestEmails = {},
}: {
  myId: string
  /** The teams this person is on, heads or leads. */
  myTeamIds: string[]
  /** Whoever deals with claims may claim for any team. */
  anyTeam: boolean
  editing?: ExpenseClaim
  /** Filled in to start with, from what was bought (0427). */
  from?: ClaimStart
  onDone: () => void
  onCancel: () => void
  /** The claim, and the receipts to put on each of its items, in the items' order. */
  submit: (draft: ClaimDraft, files: File[][]) => Promise<void>
  /** The address each guest was last emailed at (0358), offered again when they are chosen. */
  guestEmails?: Record<string, string>
}) {
  const errorText = useErrorText()
  const ids = useId()
  const rates = mileageRates(useAppSettings())
  const [team, setTeam] = useState(editing?.department_id ?? from?.team.id ?? (myTeamIds.length === 1 ? myTeamIds[0] : ''))
  // Whose it is as kept, for changing a claim: its raiser's, unless it is owed to somebody else.
  const owedAsKept = editing?.owed_to && editing.owed_to !== myId ? editing.owed_to : 'me'
  const [owed, setOwed] = useState(editing?.self_sponsored ? SELF : editing?.church_card ? CARD : owedAsKept)
  const self = owed === SELF
  const card = owed === CARD || self
  const [items, setItems] = useState<ItemState[]>(() => itemsOf(editing, from))
  const [accountName, setAccountName] = useState(editing?.account_name ?? '')
  const [sortCode, setSortCode] = useState(editing?.sort_code ? showSortCode(editing.sort_code) : '')
  const [accountNumber, setAccountNumber] = useState(editing?.account_number ?? '')
  const [declared, setDeclared] = useState(false)
  // Its raiser's word that it is true (0404): ticked each time it is sent or changed.
  const [certified, setCertified] = useState(false)
  // A guest's email, optional (0358): they are emailed where the claim stands, with a link to look it up.
  const [payeeEmail, setPayeeEmail] = useState(editing?.payee_email ?? '')
  const [fileNote, setFileNote] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [tried, setTried] = useState(false)
  const [busy, setBusy] = useState(false)
  const spots = useRef<Record<Spot, HTMLDivElement | null>>({})

  const departments = useQuery({ queryKey: ['departments'], queryFn: fetchDepartments })
  // The church's categories (0352): gifts, honorarium, travel… Each says whether a receipt is expected.
  const categories = useQuery({ queryKey: CLAIM_CATEGORIES_KEY, queryFn: fetchClaimCategories })
  const categoryList = (keep: string) => categoryOptions(categories.data ?? [], keep || null)
  const hasCategories = categoryOptions(categories.data ?? []).length > 0
  const categoryOf = (id: string) => (categories.data ?? []).find((c) => c.id === id)
  const teamOptions = useMemo(
    () =>
      // What was bought for a team is claimed for that team, by whoever paid.
      from
        ? [{ value: from.team.id, label: from.team.name }]
        : (departments.data ?? [])
            .filter((d) => anyTeam || myTeamIds.includes(d.id))
            .map((d) => ({ value: d.id, label: d.name })),
    [departments.data, anyTeam, myTeamIds, from],
  )
  const members = useQuery({
    queryKey: ['expense-claim-members', team],
    queryFn: () => fetchMembersForDepartments([team]),
    enabled: !!team && !editing,
  })
  // The guest list (0346): a visiting worship leader or preacher has no account to be owed through.
  const guestRoll = useGuests()
  const owedGuest = owed.startsWith(GUEST) ? owed.slice(GUEST.length) : null
  // Who it will go to, said before it is sent (0416): a category may have approvers of its own who are asked first (0421).
  const chosen = [...new Set(items.map((i) => i.categoryId).filter(Boolean))].sort()
  const route = useQuery({
    queryKey: ['expense-claim-route', team, owed, chosen],
    queryFn: () => fetchClaimRoute(team, owed === 'me' || card || owedGuest ? null : owed, chosen),
    // Another category asked about: the last answer stays until the new one is in.
    placeholderData: (was, asked) => (asked?.queryKey[1] === team ? was : undefined),
    enabled: !!team && !editing,
  })
  // A Team Head sends their own: they could not approve one that pays them.
  const notOwed = route.data?.not_owed
  const owedOptions = useMemo(() => {
    const team = (members.data ?? [])
      .filter((m) => m.user_id !== myId && m.profiles && !notOwed?.includes(m.user_id))
      .map((m) => ({ value: m.user_id, label: `${m.profiles!.first_name} ${m.profiles!.last_name}`.trim() }))
      .sort((a, b) => a.label.localeCompare(b.label))
    const guests = pickable(guestRoll.data ?? [])
      .map((g) => ({ value: `${GUEST}${g.id}`, label: guestLabel(g) }))
      .sort((a, b) => a.label.localeCompare(b.label))
    return [
      { value: 'me', label: 'Me' },
      ...NOTHING_OWED,
      ...(team.length ? [{ label: 'On the team', options: team }] : []),
      ...(guests.length ? [{ label: 'Guests', options: guests }] : []),
    ]
  }, [members.data, myId, guestRoll.data, notOwed])
  const owedCount = (members.data?.length ?? 0) + (guestRoll.data?.length ?? 0)
  // Who is paid, by name, for the declaration's words: null when it is the raiser.
  const owedGuestRow = owedGuest ? (guestRoll.data ?? []).find((g) => g.id === owedGuest) : undefined
  const owedMember = !owedGuest && !card && owed !== 'me' ? (members.data ?? []).find((m) => m.user_id === owed)?.profiles : undefined
  const payee = card
    ? null
    : editing
      ? editing.owed_guest || (editing.owed_to && editing.owed_to !== myId)
        ? editing.owed_to_name
        : null
      : owedGuestRow
        ? guestLabel(owedGuestRow)
        : owedMember
          ? `${owedMember.first_name} ${owedMember.last_name}`.trim()
          : null
  const forGuest = editing ? !!editing.owed_guest : !!owedGuest
  // A guest is paid, or an item's category pays for somebody's time (0355); once accepted on a claim, it is not asked again.
  const payingCategory = items.map((i) => categoryOf(i.categoryId)).find((k) => k?.tax_declaration)
  const declaring = needsTaxDeclaration({ owedGuest: forGuest ? 'guest' : null, category: payingCategory }) && !editing?.tax_declared_at
  // Paid by card, whoever was paid for their time has no name on the claim.
  const declares = card ? PAID_BY_CARD : payee
  const declaration = taxDeclarationLines(declares)

  // What each item reads as, and what it comes to.
  const read = items.map((item) => {
    const journey = item.kind === 'journey'
    const miles = journey ? parseMiles(item.miles) : null
    const whole = miles !== null ? Math.round(miles * (item.returnTrip ? 2 : 1) * 10) / 10 : null
    const price = whole !== null ? journeyPrice(rates, item.vehicle, whole, item.vehicle === 'car' ? item.passengers : 0) : null
    const pence = journey ? (price?.pence ?? null) : parsePounds(item.amount)
    // Nothing on it, nor being sent with it, where its category expects a receipt: then it says why (0351, 0352).
    const noReceipt = !journey && item.kept.length === 0 && item.files.length === 0 && (categoryOf(item.categoryId)?.receipt_expected ?? true)
    return { miles, whole, price, pence, noReceipt }
  })
  const total = read.reduce((sum, r) => sum + (r.pence ?? 0), 0)
  const listed = items.length > 1 || items.some((i) => i.kind === 'journey')
  const fileCount = items.reduce((n, i) => n + i.files.length, 0)
  const sort = tidySortCode(sortCode)
  const account = tidyAccountNumber(accountNumber)
  const sendsBack = !!editing && editSendsBack(editing)

  /** An item's own field, named for its place on the list when there is a list. */
  const named = (label: string, n: number) => (listed ? `${label}, item ${n + 1}` : label)
  const say = (n: number, words: string) => (listed ? `Item ${n + 1}: ${words.charAt(0).toLowerCase()}${words.slice(1)}` : words)

  const problems: { spot: Spot; text: string }[] = []
  // Somebody on a team says which (0416): its Head approves it first.
  if (!editing && !team && !anyTeam && teamOptions.length > 0) problems.push({ spot: 'team', text: 'Choose the team it was for: its Head approves it first.' })
  else if (!editing && owed !== 'me' && !card && !owedGuest && !team) problems.push({ spot: 'team', text: 'Choose the team, to claim for somebody on it.' })
  items.forEach((item, n) => {
    const r = read[n]
    const at = (field: string) => `${item.key}:${field}`
    // Nothing else about it matters: it has to come off (0413).
    if (card && item.kind === 'journey') {
      problems.push({ spot: at('from'), text: say(n, `A journey is paid back by the mile, so it can’t go on a ${self ? 'self sponsored' : 'church card'} claim. Take it off, and send it as a claim of its own.`) })
      return
    }
    if (hasCategories && !item.categoryId) problems.push({ spot: at('category'), text: say(n, 'Choose what kind of claim it is.') })
    if (item.kind === 'spend') {
      if (!r.pence) problems.push({ spot: at('amount'), text: say(n, item.amount.trim() ? 'That is not an amount the app can read: write it like 12.50, up to £100,000.' : 'The amount is missing.') })
    } else {
      if (!item.fromPlace.trim()) problems.push({ spot: at('from'), text: say(n, 'Say where the journey started.') })
      if (!item.toPlace.trim()) problems.push({ spot: at('to'), text: say(n, 'Say where the journey went.') })
      if (r.miles === null) problems.push({ spot: at('miles'), text: say(n, item.miles.trim() ? 'Give the miles one way as a number, like 12 or 12.5, up to 1,000.' : 'The miles are missing.') })
    }
    if (!item.spentOn) problems.push({ spot: at('spentOn'), text: say(n, 'The date is missing.') })
    else if (item.spentOn > today()) problems.push({ spot: at('spentOn'), text: say(n, 'The date cannot be in the future.') })
    if (!item.whatFor.trim()) problems.push({ spot: at('whatFor'), text: say(n, item.kind === 'journey' ? 'Say what the journey was for.' : 'Say what it was for.') })
    if (r.noReceipt && !item.reason.trim()) problems.push({ spot: at('reason'), text: say(n, 'There is no receipt: add one, or say why there isn’t one.') })
  })
  if (total > 10_000_000) problems.push({ spot: `${items[items.length - 1].key}:amount`, text: 'A claim comes to £100,000 at most: send the rest as another claim.' })
  if (fileCount > MAX_FILES) problems.push({ spot: `${items[0].key}:files`, text: `Send up to ${MAX_FILES} receipts with one claim: add the rest from the claim once it is sent.` })
  // Where to pay it, only when somebody is owed it (0413).
  if (!card) {
    if (!accountName.trim()) problems.push({ spot: 'accountName', text: 'The name on the account to pay into is missing.' })
    if (!sort) problems.push({ spot: 'sortCode', text: sortCode.trim() ? 'A sort code is six digits, like 12-34-56.' : 'The sort code is missing.' })
    if (!account) problems.push({ spot: 'accountNumber', text: accountNumber.trim() ? 'An account number is eight digits.' : 'The account number is missing.' })
  }
  if (forGuest && payeeEmail.trim() && !looksLikeEmail(payeeEmail)) problems.push({ spot: 'payeeEmail', text: 'That email address doesn’t look right: like name@example.com.' })
  if (declaring && !declared) problems.push({ spot: 'declaration', text: 'Accept the tax declaration: whoever is paid looks after their own tax.' })
  if (!certified) problems.push({ spot: 'certify', text: 'Tick to confirm the claim is true.' })

  const of = (spot: Spot) => (tried ? (problems.find((p) => p.spot === spot) ?? null) : null)
  const errorId = (spot: Spot) => `${ids}-${spot.replace(/[^a-z0-9-]/gi, '-')}-error`
  const marked = (spot: Spot) => (of(spot) ? { 'aria-invalid': true as const, 'aria-describedby': errorId(spot) } : {})
  const ring = (spot: Spot) => (of(spot) ? 'field-error' : '')
  // The reason sits outside the field's <label>: inside it, it would become part of the field's name.
  const under = (spot: Spot) => {
    const p = of(spot)
    return p ? (
      <p id={errorId(spot)} className="text-label-md font-medium text-accent-red-soft">
        {p.text}
      </p>
    ) : null
  }
  const at = (spot: Spot) => (el: HTMLDivElement | null) => void (spots.current[spot] = el)
  const goTo = (spot: Spot) => {
    const box = spots.current[spot]
    box?.querySelector<HTMLElement>('input:not([type=file]), textarea, button')?.focus({ preventScroll: true })
    box?.scrollIntoView?.({ block: 'center', behavior: 'smooth' })
  }

  const change = (key: string, patch: Partial<ItemState>) => setItems((now) => now.map((i) => (i.key === key ? { ...i, ...patch } : i)))
  const add = (kind: 'spend' | 'journey') => {
    const item = blankItem(kind, kind === 'journey' ? travelCategory(categories.data ?? []) : '')
    setItems((now) => [...now, item])
    // To the new item's first field, once it is drawn.
    requestAnimationFrame(() => goTo(`${item.key}:${kind === 'journey' ? 'from' : hasCategories ? 'category' : 'amount'}`))
  }
  const remove = (key: string) => setItems((now) => (now.length > 1 ? now.filter((i) => i.key !== key) : now))
  const pick = (key: string, list: File[]) => {
    const taken = list.filter((f) => receiptKind(f))
    const refused = list.filter((f) => !receiptKind(f))
    setItems((now) => now.map((i) => (i.key === key ? { ...i, files: [...i.files, ...taken].slice(0, RECEIPTS_ON_RAISE) } : i)))
    setFileNote(refused.length ? `${refused.map((f) => f.name).join(', ')}: only photos, screenshots and PDFs.` : null)
  }

  const send = async () => {
    setTried(true)
    if (problems.length > 0) {
      goTo(problems[0].spot)
      return
    }
    setBusy(true)
    setError(null)
    try {
      const drafts: ItemDraft[] = items.map((item, n) => ({
        id: item.id,
        kind: item.kind,
        spentOn: item.spentOn,
        whatFor: item.whatFor.trim(),
        categoryId: item.categoryId || null,
        departmentId: item.departmentId || null,
        ...(item.kind === 'spend'
          ? { amountPence: read[n].pence!, noReceiptReason: read[n].noReceipt ? item.reason.trim() : null }
          : {
              fromPlace: item.fromPlace.trim(),
              toPlace: item.toPlace.trim(),
              miles: read[n].miles!,
              returnTrip: item.returnTrip,
              vehicle: item.vehicle,
              passengers: item.vehicle === 'car' ? item.passengers : 0,
            }),
      }))
      await submit(
        {
          departmentId: team || null,
          owedTo: owed === 'me' || card || owedGuest ? null : owed,
          owedGuest,
          churchCard: card,
          selfSponsored: self,
          items: drafts,
          accountName: card ? '' : accountName.trim(),
          sortCode: card ? '' : sort!,
          accountNumber: card ? '' : account!,
          taxDeclaration: declaring ? taxDeclarationText(declares) : null,
          payeeEmail: forGuest ? payeeEmail.trim() || null : null,
          certification: certificationText(payee, undefined, card, self),
          purchaseId: from?.purchaseId ?? null,
        },
        items.map((i) => i.files),
      )
      onDone()
    } catch (err) {
      setError(errorText(err, 'The claim could not be sent.'))
    } finally {
      setBusy(false)
    }
  }

  /** One item's fields: on their own for a claim of one thing bought, in a box of their own on a list. */
  const itemFields = (item: ItemState, n: number) => {
    const r = read[n]
    const spot = (field: string) => `${item.key}:${field}`
    const category = categoryOf(item.categoryId)
    const journey = item.kind === 'journey'
    const fields = (
      <>
        {hasCategories && (
          <div ref={at(spot('category'))} className="flex flex-col gap-2">
            <Field
              required
              label="Category"
              hint={
                category && !category.receipt_expected && !journey
                  ? 'No receipt is expected for this kind of claim.'
                  : listed
                    ? undefined
                    : 'What kind of claim it is, so the accounts can sort the church’s spending.'
              }
            >
              <Select
                value={item.categoryId}
                onChange={(v) => change(item.key, { categoryId: v })}
                options={categoryList(item.categoryId)}
                placeholder="Choose the category"
                aria-label={named('Category', n)}
                {...marked(spot('category'))}
              />
            </Field>
            {under(spot('category'))}
          </div>
        )}
        {journey ? (
          <>
            <div className="grid gap-4 sm:grid-cols-2">
              <div ref={at(spot('from'))} className="flex flex-col gap-2">
                <Field required label="From">
                  <input
                    className={`${inputClasses} ${ring(spot('from'))}`}
                    value={item.fromPlace}
                    maxLength={120}
                    onChange={(e) => change(item.key, { fromPlace: e.target.value })}
                    placeholder="Home"
                    aria-label={named('From', n)}
                    {...marked(spot('from'))}
                  />
                </Field>
                {under(spot('from'))}
              </div>
              <div ref={at(spot('to'))} className="flex flex-col gap-2">
                <Field required label="To">
                  <input
                    className={`${inputClasses} ${ring(spot('to'))}`}
                    value={item.toPlace}
                    maxLength={120}
                    onChange={(e) => change(item.key, { toPlace: e.target.value })}
                    placeholder="The church"
                    aria-label={named('To', n)}
                    {...marked(spot('to'))}
                  />
                </Field>
                {under(spot('to'))}
              </div>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div ref={at(spot('miles'))} className="flex flex-col gap-2">
                <Field required label="Miles, one way">
                  <input
                    className={`${inputClasses} ${ring(spot('miles'))}`}
                    inputMode="decimal"
                    autoComplete="off"
                    value={item.miles}
                    onChange={(e) => change(item.key, { miles: e.target.value })}
                    placeholder="12"
                    aria-label={named('Miles, one way', n)}
                    {...marked(spot('miles'))}
                  />
                </Field>
                <label className="flex items-center gap-3 text-body-md text-on-surface">
                  <input
                    type="checkbox"
                    checked={item.returnTrip}
                    onChange={(e) => change(item.key, { returnTrip: e.target.checked })}
                    className="h-5 w-5 shrink-0 accent-[var(--color-primary)]"
                  />
                  <span>{named('There and back', n)}</span>
                </label>
                {under(spot('miles'))}
              </div>
              <div ref={at(spot('spentOn'))} className="flex flex-col gap-2">
                <Field required label="Date">
                  <DateField value={item.spentOn} onChange={(v) => change(item.key, { spentOn: v })} max={today()} clearable={false} aria-label={named('Date', n)} />
                </Field>
                {under(spot('spentOn'))}
              </div>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Vehicle">
                <Select
                  value={item.vehicle}
                  onChange={(v) => change(item.key, { vehicle: v as Vehicle, passengers: v === 'car' ? item.passengers : 0 })}
                  options={VEHICLES}
                  aria-label={named('Vehicle', n)}
                />
              </Field>
              {item.vehicle === 'car' && (
                <Field label="Passengers" hint="On church business with you.">
                  <Select
                    value={String(item.passengers)}
                    onChange={(v) => change(item.key, { passengers: Number(v) })}
                    options={Array.from({ length: 9 }, (_, i) => ({ value: String(i), label: i === 0 ? 'None' : String(i) }))}
                    aria-label={named('Passengers', n)}
                  />
                </Field>
              )}
            </div>
            <div ref={at(spot('whatFor'))} className="flex flex-col gap-2">
              <Field required label="What it was for">
                <textarea
                  className={`${inputClasses} min-h-16 py-2.5 ${ring(spot('whatFor'))}`}
                  value={item.whatFor}
                  maxLength={500}
                  onChange={(e) => change(item.key, { whatFor: e.target.value })}
                  placeholder="Collecting the PA from the hire shop"
                  aria-label={named('What the journey was for', n)}
                  {...marked(spot('whatFor'))}
                />
              </Field>
              {under(spot('whatFor'))}
            </div>
            <p className="rounded-[var(--radius-chip)] bg-raised px-3 py-2 text-body-sm text-on-surface" aria-live="polite">
              {r.price && r.whole !== null ? (
                <>
                  <span className="font-mono tabular font-medium">{formatPounds(r.price.pence)}</span> · <span>{r.price.note}</span>
                </>
              ) : (
                <>
                  Paid at {item.vehicle === 'car' ? `${rates.car}p a mile` : `${item.vehicle === 'motorcycle' ? rates.motorcycle : rates.bicycle}p a mile`}
                  {item.vehicle === 'car' && rates.passenger > 0 ? `, and ${rates.passenger}p a mile for each passenger` : ''}.
                </>
              )}
              {item.vehicle === 'car' && (
                <span className="block text-label-md text-on-surface-variant">
                  After {milesWords(rates.carAfterMiles)} miles in a tax year it is {rates.carAfter}p a mile: the app works that out when it is sent. No receipt needed.
                </span>
              )}
            </p>
          </>
        ) : (
          <>
            <div className="grid gap-4 sm:grid-cols-2">
              <div ref={at(spot('amount'))} className="flex flex-col gap-2">
                <Field required label="Amount" hint={r.pence ? formatPounds(r.pence) : 'In pounds, like 12.50'}>
                  <input
                    className={`${inputClasses} ${ring(spot('amount'))}`}
                    inputMode="decimal"
                    autoComplete="off"
                    value={item.amount}
                    onChange={(e) => change(item.key, { amount: e.target.value })}
                    onBlur={() => r.pence && change(item.key, { amount: (r.pence / 100).toFixed(2) })}
                    placeholder="£0.00"
                    aria-label={named('Amount', n)}
                    {...marked(spot('amount'))}
                  />
                </Field>
                {under(spot('amount'))}
              </div>
              <div ref={at(spot('spentOn'))} className="flex flex-col gap-2">
                <Field required label="Spent on">
                  <DateField value={item.spentOn} onChange={(v) => change(item.key, { spentOn: v })} max={today()} clearable={false} aria-label={named('Spent on', n)} />
                </Field>
                {under(spot('spentOn'))}
              </div>
            </div>
            <div ref={at(spot('whatFor'))} className="flex flex-col gap-2">
              <Field required label="What it was for">
                <textarea
                  className={`${inputClasses} ${listed ? 'min-h-16' : 'min-h-20'} py-2.5 ${ring(spot('whatFor'))}`}
                  value={item.whatFor}
                  maxLength={500}
                  onChange={(e) => change(item.key, { whatFor: e.target.value })}
                  placeholder="Two HDMI cables for the projector, from Argos"
                  aria-label={named('What it was for', n)}
                  {...marked(spot('whatFor'))}
                />
              </Field>
              {under(spot('whatFor'))}
            </div>
          </>
        )}
        {listed && teamOptions.length > 1 && (
          <Field label="Team" hint={item.departmentId ? undefined : 'The claim’s, unless it was for another.'}>
            <Select
              value={item.departmentId}
              onChange={(v) => change(item.key, { departmentId: v })}
              options={[{ value: '', label: 'Same as the claim' }, ...teamOptions]}
              aria-label={named('Team', n)}
            />
          </Field>
        )}
        {!journey && (
          // A group, not a <label>: a label round these buttons would press the first of them.
          <div ref={at(spot('files'))} data-tour={n === 0 ? 'claim-receipts' : undefined}>
            <FieldGroup label={listed ? `Receipts for item ${n + 1}` : 'Receipts or screenshots'}>
              {(item.kept.length > 0 || item.files.length > 0) && (
                <ul className="flex flex-wrap gap-2">
                  {item.kept.map((f) => (
                    <li key={f.id} className="flex max-w-full items-center rounded-full bg-raised px-3 py-1 text-body-sm text-on-surface-variant">
                      <span className="min-w-0 truncate">{f.file_name}</span>
                    </li>
                  ))}
                  {item.files.map((f, i) => (
                    <li key={`${f.name}-${i}`} className="flex max-w-full items-center gap-1 rounded-full bg-raised py-1 pl-3 pr-1 text-body-sm text-on-surface">
                      <span className="min-w-0 truncate">{f.name}</span>
                      <button
                        type="button"
                        className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-on-surface-variant hover:bg-raised-strong"
                        aria-label={`Take off ${f.name}`}
                        onClick={() => change(item.key, { files: item.files.filter((_, j) => j !== i) })}
                      >
                        ×
                      </button>
                    </li>
                  ))}
                </ul>
              )}
              {item.files.length < RECEIPTS_ON_RAISE && (
                <FileButton
                  accept={RECEIPT_ACCEPT}
                  multiple
                  onFiles={(list) => pick(item.key, list)}
                  label={item.files.length || item.kept.length ? 'Add another' : listed ? `Add a receipt for item ${n + 1}` : 'Add a receipt'}
                />
              )}
              {!listed && (
                <span className="text-label-sm text-on-surface-faint">
                  Up to {RECEIPTS_ON_RAISE}: photos, screenshots or PDFs. Photos are made smaller before they are sent.
                </span>
              )}
              {under(spot('files'))}
            </FieldGroup>
          </div>
        )}
        {r.noReceipt && (
          <div ref={at(spot('reason'))} className="flex flex-col gap-2">
            <Field
              required
              label="Why there is no receipt"
              hint={listed ? 'Like: paid cash at a market stall.' : 'A claim needs a receipt, or a reason there isn’t one, before it can be approved. Like: paid cash at a market stall.'}
            >
              <textarea
                className={`${inputClasses} min-h-16 py-2.5 ${ring(spot('reason'))}`}
                value={item.reason}
                maxLength={500}
                onChange={(e) => change(item.key, { reason: e.target.value })}
                aria-label={named('Why there is no receipt', n)}
                {...marked(spot('reason'))}
              />
            </Field>
            {under(spot('reason'))}
          </div>
        )}
      </>
    )
    if (!listed) return <div key={item.key} className="flex flex-col gap-4">{fields}</div>
    return (
      <section
        key={item.key}
        aria-label={`Item ${n + 1}`}
        className="flex flex-col gap-4 rounded-[var(--radius-row)] border border-outline-variant p-4"
      >
        <div className="flex items-baseline justify-between gap-3">
          <h3 className="text-body-lg font-semibold text-on-surface">
            Item {n + 1}
            <span className="font-normal text-on-surface-variant"> · {journey ? 'A journey' : 'Something bought'}</span>
          </h3>
          {items.length > 1 && (
            <button
              type="button"
              className="tap shrink-0 text-label-md text-on-surface-variant hover:text-on-surface disabled:opacity-60"
              aria-label={`Take off item ${n + 1}`}
              disabled={busy}
              onClick={() => remove(item.key)}
            >
              Take off
            </button>
          )}
        </div>
        {fields}
      </section>
    )
  }

  return (
    <form
      className="flex flex-col gap-4"
      noValidate
      onSubmit={(e) => {
        e.preventDefault()
        void send()
      }}
    >
      <RequiredKey />
      {from && (
        <p className="text-body-md text-on-surface-variant">
          Filled in from what was bought. Check it, and say where to pay you.
          {from.missed > 0 && <span className="text-on-surface"> {from.missed === 1 ? 'A receipt' : `${from.missed} receipts`} could not be copied: add {from.missed === 1 ? 'it' : 'them'} below.</span>}
        </p>
      )}
      {!editing && (
        <div data-tour="claim-owed" className="grid gap-4 sm:grid-cols-2">
          <div ref={at('team')} className="flex flex-col gap-2">
            <Field required={(!anyTeam && teamOptions.length > 0) || (owed !== 'me' && !card && !owedGuest)} label="Team">
              <Select
                value={team}
                onChange={(v) => {
                  setTeam(v)
                  // Somebody on the last team is not on this one; a guest is on neither, and stays.
                  if (!owedGuest && !card) setOwed('me')
                }}
                options={teamOptions}
                placeholder={teamOptions.length ? 'Choose the team' : 'No team'}
                aria-label="Team"
                {...marked('team')}
              />
            </Field>
            {under('team')}
            {route.data && (
              <p className="text-label-md text-on-surface-variant">
                {routeLine(route.data)}
              </p>
            )}
          </div>
          <Field
            label="Who is owed"
            hint={
              owed === 'me'
                ? 'You spent it and want it back. Or choose the church card, self sponsored, somebody on the team, or a guest.'
                : card
                  ? nothingOwedHint(owed)
                  : owedGuest
                    ? 'A guest has no account: you are told at each step, to pass it on.'
                    : 'They are told at each step.'
            }
          >
            <Select
              value={owed}
              onChange={(v) => {
                setOwed(v)
                // The address this guest was last emailed at, if the field is empty.
                const guest = v.startsWith(GUEST) ? v.slice(GUEST.length) : null
                if (guest && !payeeEmail.trim() && guestEmails[guest]) setPayeeEmail(guestEmails[guest])
              }}
              options={owedOptions}
              aria-label="Who is owed"
              search={owedCount > 8}
            />
          </Field>
        </div>
      )}
      {/* Changing one: whether it was the church card or self sponsored after all, or somebody's own money. A guest's stays theirs. */}
      {editing && !editing.owed_guest && (
        <Field label="Who is owed" hint={card ? nothingOwedHint(owed) : undefined}>
          <Select
            value={owed}
            onChange={setOwed}
            options={[{ value: owedAsKept, label: owedAsKept === 'me' ? 'Me' : editing.owed_to_name }, ...NOTHING_OWED]}
            aria-label="Who is owed"
          />
        </Field>
      )}
      {forGuest && (
        <div ref={at('payeeEmail')} className="flex flex-col gap-2">
          <Field
            label="Their email (optional)"
            hint="They are emailed when it is sent, approved and paid, with a link to see where it stands. They don’t need an account."
          >
            <input
              className={`${inputClasses} ${ring('payeeEmail')}`}
              type="email"
              inputMode="email"
              autoComplete="off"
              value={payeeEmail}
              maxLength={254}
              onChange={(e) => setPayeeEmail(e.target.value)}
              placeholder="name@example.com"
              aria-label="Their email (optional)"
              {...marked('payeeEmail')}
            />
          </Field>
          {under('payeeEmail')}
        </div>
      )}

      {/* One wrapper, spaced as the form is, so the guide can point at the items as a whole. */}
      <div data-tour="claim-items" className="flex flex-col gap-4">
        {items.map(itemFields)}
      </div>
      {fileNote && <p className="text-label-md font-medium text-accent-red-soft">{fileNote}</p>}

      {/* More than one thing on one claim, or a journey by the mile (0403). */}
      {items.length < MAX_ITEMS && (
        <div data-tour="claim-add" className="flex flex-wrap items-center gap-2">
          <ActionButton tone="quiet" size="sm" disabled={busy} onClick={() => add('spend')}>
            Add another item
          </ActionButton>
          {!card && (
            <ActionButton tone="quiet" size="sm" disabled={busy} onClick={() => add('journey')}>
              Add a journey
            </ActionButton>
          )}
        </div>
      )}
      {listed && (
        <p className="flex items-baseline justify-between gap-3 border-t border-outline-variant pt-3 text-body-lg text-on-surface">
          <span className="font-semibold">Total</span>
          <span className="font-mono tabular font-semibold">{formatPounds(total)}</span>
        </p>
      )}

      {!card && (
        <fieldset data-tour="claim-bank" className="flex flex-col gap-4">
          <legend className="mb-2 text-label-md text-on-surface">Pay it into</legend>
          <div ref={at('accountName')} className="flex flex-col gap-2">
            <Field required label="Name on the account">
              <input
                className={`${inputClasses} ${ring('accountName')}`}
                autoComplete="name"
                value={accountName}
                maxLength={70}
                onChange={(e) => setAccountName(e.target.value)}
                aria-label="Name on the account"
                {...marked('accountName')}
              />
            </Field>
            {under('accountName')}
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div ref={at('sortCode')} className="flex flex-col gap-2">
              <Field required label="Sort code">
                <input
                  className={`${inputClasses} ${ring('sortCode')}`}
                  inputMode="numeric"
                  autoComplete="off"
                  value={sortCode}
                  onChange={(e) => {
                    const raw = e.target.value
                    setSortCode((prev) => nextSortCode(prev, raw))
                  }}
                  placeholder="12-34-56"
                  aria-label="Sort code"
                  {...marked('sortCode')}
                />
              </Field>
              {under('sortCode')}
            </div>
            <div ref={at('accountNumber')} className="flex flex-col gap-2">
              <Field required label="Account number">
                <input
                  className={`${inputClasses} ${ring('accountNumber')}`}
                  inputMode="numeric"
                  autoComplete="off"
                  value={accountNumber}
                  maxLength={9}
                  onChange={(e) => setAccountNumber(e.target.value)}
                  onBlur={() => account && setAccountNumber(account)}
                  placeholder="12345678"
                  aria-label="Account number"
                  {...marked('accountNumber')}
                />
              </Field>
              {under('accountNumber')}
            </div>
          </div>
          <p className="text-body-sm text-on-surface-variant">
            Seen only by you and whoever deals with claims. The sort code and account number are wiped 30 days after it is paid or turned down.
          </p>
        </fieldset>
      )}
      {declaring && (
        <div ref={at('declaration')} className="flex flex-col gap-2">
          <section aria-labelledby={`${ids}-tax`} className={`rounded-[var(--radius-row)] bg-raised p-4 ${ring('declaration')}`}>
            <h3 id={`${ids}-tax`} className="text-body-lg font-semibold text-on-surface">
              Tax declaration
            </h3>
            <p className="mt-1 text-body-sm text-on-surface-variant">
              {forGuest
                ? 'A guest is being paid, so they look after their own tax. They have no account here: show them these words, and tick once they agree.'
                : card
                  ? `${payingCategory?.name ?? 'This'} pays for somebody’s time, so they look after their own tax. Show whoever was paid these words, and tick once they agree.`
                  : payee
                    ? `${payingCategory?.name ?? 'This'} pays for somebody’s time, so they look after their own tax. Show ${payee} these words, and tick once they agree.`
                    : `${payingCategory?.name ?? 'This'} pays for your time, so you look after your own tax.`}
            </p>
            <p className="mt-3 text-body-sm text-on-surface">{declaration.opening}</p>
            <ul className="mt-1 list-disc space-y-1 pl-5 text-body-sm text-on-surface">
              {declaration.points.map((p) => (
                <li key={p}>{p}</li>
              ))}
            </ul>
            <label className="mt-4 flex items-start gap-3 text-body-md text-on-surface">
              <input
                type="checkbox"
                checked={declared}
                onChange={(e) => setDeclared(e.target.checked)}
                className="mt-0.5 h-5 w-5 shrink-0 accent-[var(--color-primary)]"
                {...marked('declaration')}
              />
              <span className="required-mark">{declares ? `${declares} agrees, and I accept this declaration` : 'I accept this declaration'}</span>
            </label>
          </section>
          {under('declaration')}
        </div>
      )}
      {/* The raiser's word that it is true, as a paper form's claimant signs it (0404). */}
      <div ref={at('certify')} data-tour="claim-confirm" className="flex flex-col gap-2">
        <label className={`flex items-start gap-3 rounded-[var(--radius-row)] bg-raised p-4 text-body-md text-on-surface ${ring('certify')}`}>
          <input
            type="checkbox"
            checked={certified}
            onChange={(e) => setCertified(e.target.checked)}
            className="mt-0.5 h-5 w-5 shrink-0 accent-[var(--color-primary)]"
            {...marked('certify')}
          />
          <span className="required-mark">{certificationText(payee, undefined, card, self)}</span>
        </label>
        {under('certify')}
      </div>
      {sendsBack && (
        <p className="rounded-[var(--radius-chip)] bg-accent-orange/10 px-3 py-2 text-body-sm text-on-surface">
          It was {editing!.held_status === 'approved' ? 'approved' : 'checked'} before the question. Saving a change sends it back to wait to be approved again.
        </p>
      )}
      {tried && problems.length > 0 && (
        <div role="alert" aria-label="What to put right" className="rounded-[var(--radius-chip)] bg-error-container px-3.5 py-3 text-body-sm text-on-error-container">
          <p className="font-semibold">{editing ? 'Not saved yet:' : 'Not sent yet:'}</p>
          <ul className="mt-1 list-disc space-y-0.5 pl-5">
            {problems.map((p) => (
              <li key={`${p.spot}-${p.text}`}>
                {/* A block, so a reason that runs to two lines keeps its bullet on the first. */}
                <button type="button" onClick={() => goTo(p.spot)} className="block text-left font-medium underline underline-offset-2">
                  {p.text}
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
      {error && (
        <p role="alert" className="rounded-[var(--radius-chip)] bg-error-container px-3 py-2 text-body-sm text-on-error-container">
          {error}
        </p>
      )}
      <div data-tour="claim-send" className="flex flex-wrap gap-2">
        <ActionButton type="submit" disabled={busy}>
          {busy ? (editing ? 'Saving…' : 'Sending…') : editing ? 'Save the changes' : 'Send the claim'}
        </ActionButton>
        <ActionButton tone="quiet" onClick={onCancel} disabled={busy}>
          Cancel
        </ActionButton>
      </div>
    </form>
  )
}
