import { useMemo, useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { QueryState } from '../components/QueryState'
import { notRead } from '../lib/notRead'
import { ActionButton, Field, PageHeader, Panel, SegmentedControl, Statistic, Tile, FitFigure } from '../components/Surface'
import { SearchField } from '../components/SearchField'
import { Select } from '../components/Select'
import { DateField } from '../components/DateTimeFields'
import { useConfirmAction } from '../components/ConfirmAction'
import { ClaimSentSheet, GiftSheet, GiverSheet, StatementSheet } from '../components/GivingSheets'
import { SmallDonations } from '../components/SmallDonations'
import { GiftAidDeclarations } from '../components/GiftAidDeclarations'
import { ReportsToConfirm } from '../components/GiftReports'
import { pounds } from '../lib/money'
import { showToast } from '../lib/toast'
import { useErrorText } from '../lib/useErrorText'
import { downloadFile } from '../lib/downloadFile'
import { matchScore } from '../lib/searchMatch'
import {
  CHECK_MONTHS_KEEPER,
  GIVING_RECORDS_KEY,
  HMRC_SCHEDULE_HEADINGS,
  METHOD_LABEL,
  STANDING_LABEL,
  checkDue,
  dayWords,
  fetchClaimGifts,
  fetchClaimable,
  fetchGivingBook,
  giftAidOn,
  giverName,
  giverTotals,
  hmrcScheduleRows,
  inForce,
  isoDay,
  makeClaim,
  markClaimSent,
  monthWords,
  openDeclaration,
  recentTaxYears,
  summarise,
  toCsv,
  undoClaim,
  type Gift,
  type GiftAidClaim,
  type GivingBook,
  type Giver,
  type Standing,
  type TaxYear,
} from '../lib/givingRecords'

type Tab = 'overview' | 'gifts' | 'givers' | 'gift-aid' | 'declarations'
const TABS: { value: Tab; label: string }[] = [
  { value: 'overview', label: 'Overview' },
  { value: 'gifts', label: 'Gifts' },
  { value: 'givers', label: 'Givers' },
  { value: 'gift-aid', label: 'Gift Aid' },
  // Who has made one (December 2026): all of them, whatever the tax year.
  { value: 'declarations', label: 'Declarations' },
]

const STANDING_TONE: Record<Standing, string> = {
  claimable: 'bg-accent-green/15 text-accent-green-soft',
  claimed: 'bg-accent-blue/15 text-accent-blue-soft',
  not_aidable: 'bg-raised-strong text-on-surface-variant',
  no_giver: 'bg-accent-orange/15 text-accent-orange-soft',
  no_declaration: 'bg-raised-strong text-on-surface-variant',
  no_written_record: 'bg-accent-orange/15 text-accent-orange-soft',
  no_address: 'bg-accent-orange/15 text-accent-orange-soft',
}

/** Whether what was typed is found in any of these. */
const matches = (query: string, texts: string[]) => matchScore(query, texts.map((text) => ({ text }))) !== null

const Chip = ({ className, children }: { className: string; children: string }) => (
  <span className={`shrink-0 rounded-full px-2.5 py-1 font-mono text-label-sm ${className}`}>{children}</span>
)

/**
 * Giving Records (0364): what was given, by whom, and the Gift Aid on it,
 * for whoever keeps the church's books — a Pastor and an Admin out of the
 * box, and a treasurer the church names. Four tabs, one tax year at a time:
 * the year added up, every gift, every giver, and the claims to HMRC.
 */
export function GivingRecordsPage() {
  const [years] = useState(() => recentTaxYears(isoDay(new Date())))
  const [yearStart, setYearStart] = useState(years[0].start)
  const year = years.find((y) => y.start === yearStart) ?? years[0]
  const [tab, setTab] = useState<Tab>('overview')
  const [standingFilter, setStandingFilter] = useState<Standing | 'all'>('all')
  const qc = useQueryClient()
  const book = useQuery({ queryKey: [...GIVING_RECORDS_KEY, 'book', year.start], queryFn: () => fetchGivingBook(year) })
  const refresh = () => void qc.invalidateQueries({ queryKey: GIVING_RECORDS_KEY })

  return (
    <div>
      <PageHeader
        title="Giving Records"
        description="What was given, by whom, and the Gift Aid the church can claim on it. Only the people who keep the books see this page."
      />
      <div className="mb-6 flex flex-wrap items-end gap-4">
        <Field label="Tax year" className="w-40">
          <Select aria-label="Tax year" value={String(year.start)} onChange={(v) => setYearStart(Number(v))} options={years.map((y) => ({ value: String(y.start), label: y.label }))} />
        </Field>
        {/* Five tabs: three to a row on a phone, on a line of their own there. */}
        <SegmentedControl label="Show" kind="tab" value={tab} onChange={setTab} options={TABS} threeAcross className="min-w-0 flex-1 basis-full sm:basis-0" />
      </div>
      <QueryState isLoading={notRead(book)} error={book.error}>
        {book.data && (
          <>
            {/* 0395. What givers have told the church and nobody has confirmed: above the gifts, where it is dealt with. */}
            {(tab === 'overview' || tab === 'gifts') && <ReportsToConfirm givers={book.data.givers} onChanged={refresh} />}
            {tab === 'overview' && (
              <Overview
                book={book.data}
                year={year}
                onShow={(s) => {
                  setStandingFilter(s)
                  setTab('gifts')
                }}
              />
            )}
            {tab === 'gifts' && <Gifts book={book.data} filter={standingFilter} setFilter={setStandingFilter} onChanged={refresh} />}
            {tab === 'givers' && <Givers book={book.data} year={year} onChanged={refresh} />}
            {tab === 'gift-aid' && <GiftAid key={year.start} book={book.data} year={year} onChanged={refresh} />}
            {tab === 'declarations' && <GiftAidDeclarations book={book.data} onChanged={refresh} />}
          </>
        )}
      </QueryState>
    </div>
  )
}

function Figure({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <Tile className="@container min-w-0">
      <p className="text-label-md text-on-surface-variant">{label}</p>
      <Statistic className="mt-2" value={<FitFigure>{value}</FitFigure>} />
      {sub && <p className="mt-1 text-label-sm text-on-surface-faint">{sub}</p>}
    </Tile>
  )
}

/** A row of a breakdown: its name, its sum, and a bar its share of the largest long. */
function Bars({ rows, label }: { rows: { key: string; name: string; pence: number }[]; label: string }) {
  const most = Math.max(1, ...rows.map((r) => r.pence))
  return (
    <ul aria-label={label} className="flex flex-col gap-2.5">
      {rows.map((r) => (
        <li key={r.key} className="grid grid-cols-[minmax(4.5rem,9rem)_1fr_auto] items-center gap-3 text-body-sm">
          <span className="truncate text-on-surface-variant">{r.name}</span>
          <span className="h-2 overflow-hidden rounded-full bg-raised-strong">
            <span className="block h-full rounded-full bg-primary" style={{ width: `${(r.pence / most) * 100}%` }} />
          </span>
          <span className="font-mono tabular text-on-surface">{pounds(r.pence)}</span>
        </li>
      ))}
    </ul>
  )
}

function Overview({ book, year, onShow }: { book: GivingBook; year: TaxYear; onShow: (s: Standing) => void }) {
  const s = useMemo(() => summarise(book.gifts, book.standings, year), [book, year])
  if (s.count === 0) {
    return (
      <Tile>
        <p className="text-body-md text-on-surface">No gifts are recorded for {year.label} yet.</p>
        <p className="mt-1 text-body-sm text-on-surface-variant">Add them under Gifts: one at a time, or a whole bank statement at once.</p>
      </Tile>
    )
  }
  const counts = (st: Standing) => book.gifts.filter((g) => book.standings[g.id] === st).length
  return (
    <div className="flex flex-col gap-6">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Figure label="Given" value={pounds(s.total)} sub={`${s.count} gifts`} />
        <Figure label="Givers" value={String(s.givers)} sub={s.unmatched ? `${s.unmatched} gifts not matched yet` : 'Every gift matched'} />
        <Figure label="Gift Aid to claim" value={pounds(giftAidOn(s.claimable))} sub={`on ${pounds(s.claimable)}`} />
        <Figure label="Gift Aid claimed" value={pounds(giftAidOn(s.claimed))} sub={`on ${pounds(s.claimed)}`} />
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <Panel title={`Month by month, ${year.label}`}>
          <Bars label="Given each month" rows={s.byMonth.map((m) => ({ key: m.month, name: monthWords(m.month), pence: m.pence }))} />
        </Panel>
        <div className="flex flex-col gap-6">
          <Panel title="What it was for">
            <Bars label="Given to each fund" rows={s.byFund.map((f) => ({ key: f.fund, name: f.fund, pence: f.pence }))} />
          </Panel>
          <Panel title="How it came">
            <Bars label="Given each way" rows={s.byMethod.map((m) => ({ key: m.method, name: METHOD_LABEL[m.method], pence: m.pence }))} />
          </Panel>
        </div>
      </div>
      <Panel title="Still to do">
        <ul className="flex flex-col gap-2 text-body-sm text-on-surface-variant">
          {(['no_giver', 'no_address', 'no_written_record', 'no_declaration'] as Standing[]).map((st) => {
            const n = counts(st)
            if (!n) return null
            return (
              <li key={st} className="flex flex-wrap items-center justify-between gap-2">
                <span>
                  {n} {n === 1 ? 'gift' : 'gifts'}: {STANDING_LABEL[st].toLowerCase()}
                  {st === 'no_declaration' && '. Gift Aid can be claimed once the giver makes a declaration covering it.'}
                  {st === 'no_address' && '. HMRC needs the house and postcode, or the address in full for a home outside the UK.'}
                  {st === 'no_written_record' &&
                    '. The giver made their declaration out loud: send them its written record, then mark it sent on their record under Givers.'}
                </span>
                <ActionButton tone="accent-quiet" size="sm" onClick={() => onShow(st)}>
                  Show them
                </ActionButton>
              </li>
            )
          })}
          {s.smallCash > 0 && (
            <li>
              {pounds(s.smallCash)} in cash gifts of £30 or less has no Gift Aid on it. The Gift Aid Small Donations Scheme lets the church claim on up to £8,000 of
              small donations a year, without declarations: record plate collections under Gift Aid, in Small donations.
            </li>
          )}
          {!counts('no_giver') && !counts('no_address') && !counts('no_written_record') && !counts('no_declaration') && s.smallCash === 0 && (
            <li>Nothing: every gift is matched and accounted for.</li>
          )}
        </ul>
      </Panel>
    </div>
  )
}

function Gifts({ book, filter, setFilter, onChanged }: { book: GivingBook; filter: Standing | 'all'; setFilter: (s: Standing | 'all') => void; onChanged: () => void }) {
  const [query, setQuery] = useState('')
  const [editing, setEditing] = useState<Gift | 'new' | null>(null)
  const [importing, setImporting] = useState(false)
  const givers = useMemo(() => new Map(book.givers.map((v) => [v.id, v])), [book.givers])
  const funds = useMemo(() => [...new Set(book.gifts.map((g) => g.fund))], [book.gifts])
  const shown = book.gifts.filter((g) => {
    if (filter !== 'all' && book.standings[g.id] !== filter) return false
    if (!query.trim()) return true
    const v = g.giver_id ? givers.get(g.giver_id) : undefined
    return matches(query, [v ? giverName(v) : '', v?.reference ?? '', g.fund, g.bank_text ?? '', g.note ?? '', pounds(g.amount_pence)])
  })
  const total = shown.reduce((n, g) => n + g.amount_pence, 0)
  const done = () => {
    setEditing(null)
    onChanged()
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap gap-2">
        <ActionButton glyph="+" onClick={() => setEditing('new')}>
          Add a gift
        </ActionButton>
        <ActionButton tone="quiet" onClick={() => setImporting(true)}>
          Bring in a bank statement
        </ActionButton>
      </div>
      <div className="grid gap-3 sm:grid-cols-[1fr_16rem]">
        <SearchField value={query} onChange={setQuery} label="Search the gifts" placeholder="Search by name, reference, fund…" status={`${shown.length} gifts, ${pounds(total)}`} />
        <Select
          aria-label="Which gifts"
          value={filter}
          onChange={(v) => setFilter(v as Standing | 'all')}
          options={[{ value: 'all', label: 'Every gift' }, ...(Object.keys(STANDING_LABEL) as Standing[]).map((s) => ({ value: s, label: STANDING_LABEL[s] }))]}
        />
      </div>
      {shown.length === 0 ? (
        <Tile>
          <p className="text-body-md text-on-surface">{book.gifts.length ? 'No gift matches that.' : 'No gifts in this tax year yet.'}</p>
        </Tile>
      ) : (
        <ul className="flex flex-col gap-2">
          {shown.map((g) => {
            const v = g.giver_id ? givers.get(g.giver_id) : undefined
            const st = book.standings[g.id]
            return (
              <li key={g.id}>
                <button
                  type="button"
                  onClick={() => setEditing(g)}
                  className="grid w-full grid-cols-[minmax(0,1fr)_auto] items-start gap-x-4 gap-y-1 rounded-[var(--radius-card)] bg-surface-lowest px-4 py-3 text-left hairline hover:bg-raised"
                >
                  <span className="min-w-0">
                    <span className="block break-words text-body-md font-semibold text-on-surface">{v ? giverName(v) : (g.bank_text ?? 'Nobody matched yet')}</span>
                    <span className="block text-body-sm text-on-surface-variant">
                      {dayWords(g.given_on)} · {METHOD_LABEL[g.method]} · {g.fund}
                    </span>
                  </span>
                  <span className="flex flex-col items-end gap-1">
                    <span className="font-mono tabular text-body-md text-on-surface">{pounds(g.amount_pence)}</span>
                    {st && <Chip className={STANDING_TONE[st]}>{STANDING_LABEL[st]}</Chip>}
                  </span>
                </button>
              </li>
            )
          })}
        </ul>
      )}
      {editing && <GiftSheet gift={editing === 'new' ? null : editing} givers={book.givers} funds={funds} onClose={() => setEditing(null)} onSaved={done} />}
      {importing && (
        <StatementSheet
          givers={book.givers}
          onClose={() => setImporting(false)}
          onDone={(r) => {
            setImporting(false)
            onChanged()
            showToast(`${r.added} gifts brought in, ${r.matched} matched to a giver${r.skipped ? `; ${r.skipped} left out (seen before, or not money in)` : ''}.`)
          }}
        />
      )}
    </div>
  )
}

function Givers({ book, year, onChanged }: { book: GivingBook; year: TaxYear; onChanged: () => void }) {
  const [query, setQuery] = useState('')
  const [editing, setEditing] = useState<Giver | 'new' | null>(null)
  const totals = useMemo(() => giverTotals(book.gifts), [book.gifts])
  const [today] = useState(() => isoDay(new Date()))
  const shown = book.givers
    .filter((v) => !query.trim() || matches(query, [giverName(v), v.reference, v.postcode ?? '', v.email ?? '']))
    .sort((a, b) => (totals.get(b.id)?.pence ?? 0) - (totals.get(a.id)?.pence ?? 0) || a.last_name.localeCompare(b.last_name))
  const done = () => {
    setEditing(null)
    onChanged()
  }
  const download = () => {
    const rows = book.givers.map((v) => {
      const t = totals.get(v.id)
      const d = openDeclaration(book.declarations, v.id)
      return [giverName(v), v.reference, t ? pounds(t.pence) : '£0.00', t?.count ?? 0, d ? `Yes, from ${d.covers_from}` : 'No', v.house ?? '', v.postcode ?? '', v.email ?? '', v.phone ?? '']
    })
    const csv = toCsv([['Giver', 'Reference', `Given ${year.label}`, 'Gifts', 'Gift Aid declaration', 'House', 'Postcode', 'Email', 'Phone'], ...rows])
    downloadFile(new TextEncoder().encode(csv), `givers-${year.label}.csv`, 'text/csv')
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap gap-2">
        <ActionButton glyph="+" onClick={() => setEditing('new')}>
          Add a giver
        </ActionButton>
        <ActionButton tone="quiet" onClick={download} disabled={!book.givers.length}>
          Download as a spreadsheet
        </ActionButton>
      </div>
      <p className="text-body-sm text-on-surface-variant">
        Every member has a giving reference on their Giving page to put on a bank transfer; a statement line carrying it is matched to them. Add anybody else who gives here.
      </p>
      <SearchField value={query} onChange={setQuery} label="Search the givers" placeholder="Search by name, reference, postcode…" status={`${shown.length} givers`} />
      {shown.length === 0 ? (
        <Tile>
          <p className="text-body-md text-on-surface">{book.givers.length ? 'Nobody matches that.' : 'Nobody is on the records yet.'}</p>
        </Tile>
      ) : (
        <ul className="flex flex-col gap-2">
          {shown.map((v) => {
            const t = totals.get(v.id)
            const d = openDeclaration(book.declarations, v.id)
            return (
              <li key={v.id}>
                <button
                  type="button"
                  onClick={() => setEditing(v)}
                  className="grid w-full grid-cols-[minmax(0,1fr)_auto] items-start gap-x-4 gap-y-1 rounded-[var(--radius-card)] bg-surface-lowest px-4 py-3 text-left hairline hover:bg-raised"
                >
                  <span className="min-w-0">
                    <span className="block break-words text-body-md font-semibold text-on-surface">{giverName(v)}</span>
                    <span className="block text-body-sm text-on-surface-variant">
                      <span className="font-mono">{v.reference}</span>
                      {t ? ` · ${t.count} ${t.count === 1 ? 'gift' : 'gifts'}, last ${dayWords(t.last)}` : ' · nothing this year'}
                    </span>
                  </span>
                  <span className="flex flex-col items-end gap-1">
                    <span className="font-mono tabular text-body-md text-on-surface">{pounds(t?.pence ?? 0)}</span>
                    {/* 0390. One made out loud counts once its written record has gone; and each is checked every two years. */}
                    {d && !inForce(d) ? (
                      <Chip className="bg-accent-orange/15 text-accent-orange-soft">Record to send</Chip>
                    ) : (
                      <Chip className={d ? 'bg-accent-green/15 text-accent-green-soft' : 'bg-raised-strong text-on-surface-variant'}>{d ? 'Gift Aid' : 'No Gift Aid'}</Chip>
                    )}
                    {d && inForce(d) && checkDue(d, today, CHECK_MONTHS_KEEPER) && <Chip className="bg-accent-orange/15 text-accent-orange-soft">Check due</Chip>}
                  </span>
                </button>
              </li>
            )
          })}
        </ul>
      )}
      {editing && (
        <GiverSheet
          giver={editing === 'new' ? null : editing}
          declaration={editing === 'new' ? null : openDeclaration(book.declarations, editing.id)}
          onClose={() => setEditing(null)}
          onSaved={done}
        />
      )}
    </div>
  )
}

function GiftAid({ book, year, onChanged }: { book: GivingBook; year: TaxYear; onChanged: () => void }) {
  const [today] = useState(() => isoDay(new Date()))
  const [from, setFrom] = useState(year.from)
  const [to, setTo] = useState(year.to < today ? year.to : today)
  const [busy, setBusy] = useState(false)
  const [sending, setSending] = useState<GiftAidClaim | null>(null)
  const errorText = useErrorText()
  const { ask, dialog } = useConfirmAction()
  // Asked of the records and not of the year on screen: the claim takes in every gift between the two days.
  const ready = useQuery({ queryKey: [...GIVING_RECORDS_KEY, 'claimable', from, to], queryFn: () => fetchClaimable(from, to), enabled: !!from && !!to })
  const givers = useMemo(() => new Map(book.givers.map((v) => [v.id, v])), [book.givers])

  const act = async (work: () => Promise<unknown>, said: string) => {
    setBusy(true)
    try {
      await work()
      showToast(said)
      onChanged()
    } catch (err) {
      showToast(errorText(err, 'That did not go through.'), 'error')
    } finally {
      setBusy(false)
    }
  }

  const schedule = async (c: GiftAidClaim) => {
    try {
      const rows = hmrcScheduleRows(await fetchClaimGifts(c.id), givers)
      downloadFile(new TextEncoder().encode(toCsv([[...HMRC_SCHEDULE_HEADINGS], ...rows])), `gift-aid-claim-${c.number}.csv`, 'text/csv')
    } catch (err) {
      showToast(errorText(err, 'The schedule could not be made.'), 'error')
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <Panel title="Make a claim">
        <p className="text-body-sm text-on-surface-variant">
          A claim puts together every gift in the period that Gift Aid can be claimed on, so none is claimed twice. Download its schedule, copy the rows into HMRC’s Gift Aid
          spreadsheet in Charities Online (it takes up to 1,000 rows at a time) and submit it there; then mark the claim sent here. Claims can go back four years from the end
          of the church’s accounting period.
        </p>
        <div className="mt-4 grid gap-3 sm:max-w-md sm:grid-cols-2">
          <Field label="From">
            <DateField value={from} onChange={setFrom} max={to} aria-label="From" />
          </Field>
          <Field label="To">
            <DateField value={to} onChange={setTo} min={from} max={today} aria-label="To" />
          </Field>
        </div>
        <p className="mt-4 text-body-md text-on-surface">
          {ready.error
            ? errorText(ready.error, 'The gifts in this period could not be counted.')
            : !ready.data
              ? 'Counting the gifts in this period…'
              : ready.data.gifts
                ? `${ready.data.gifts} ${ready.data.gifts === 1 ? 'gift' : 'gifts'}, ${pounds(ready.data.pence)}: Gift Aid of ${pounds(giftAidOn(ready.data.pence))}.`
                : 'No gift in this period can be claimed on yet.'}
        </p>
        <div className="mt-3">
          <ActionButton disabled={busy || ready.isFetching || !ready.data?.gifts} onClick={() => void act(() => makeClaim(from, to), 'The claim is made. Download its schedule below.')}>
            Make the claim
          </ActionButton>
        </div>
      </Panel>
      <Panel title="Claims">
        {book.claims.length === 0 ? (
          <p className="text-body-sm text-on-surface-variant">None yet.</p>
        ) : (
          <ul className="flex flex-col gap-3">
            {book.claims.map((c) => (
              <li key={c.id} className="flex flex-col gap-2 rounded-[var(--radius-card)] bg-raised p-4">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <p className="text-body-md font-semibold text-on-surface">
                    Claim {c.number}: {dayWords(c.period_from)} to {dayWords(c.period_to)}
                  </p>
                  <Chip className={c.sent_on ? 'bg-accent-green/15 text-accent-green-soft' : 'bg-accent-orange/15 text-accent-orange-soft'}>{c.sent_on ? 'Sent' : 'Not sent yet'}</Chip>
                </div>
                <p className="text-body-sm text-on-surface-variant">
                  {c.gifts} gifts, {pounds(c.total_pence)}: Gift Aid of {pounds(c.aid_pence)}. Made by {c.made_by_name ?? 'somebody'} on {dayWords(c.made_at.slice(0, 10))}.
                  {c.sent_on && ` Sent ${dayWords(c.sent_on)}${c.hmrc_reference ? `, HMRC reference ${c.hmrc_reference}` : ''}.`}
                </p>
                <div className="flex flex-wrap gap-2">
                  <ActionButton tone="accent-quiet" size="sm" onClick={() => void schedule(c)}>
                    Download HMRC schedule
                  </ActionButton>
                  {!c.sent_on && (
                    <>
                      <ActionButton tone="quiet" size="sm" disabled={busy} onClick={() => setSending(c)}>
                        Mark it sent
                      </ActionButton>
                      <ActionButton
                        tone="ghost"
                        size="sm"
                        disabled={busy}
                        onClick={() =>
                          ask({
                            title: `Undo claim ${c.number}?`,
                            body: 'Its gifts can be claimed again, in another claim.',
                            confirmLabel: 'Undo it',
                            onConfirm: () => void act(() => undoClaim(c.id), `Claim ${c.number} is undone.`),
                          })
                        }
                      >
                        Undo
                      </ActionButton>
                    </>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </Panel>
      {/* 0391. The plate: 25% on cash and contactless gifts of £30 or less, with no declaration. */}
      <SmallDonations year={year} />
      {sending && (
        <ClaimSentSheet
          number={sending.number}
          onClose={() => setSending(null)}
          onSave={async (on, reference) => {
            await markClaimSent(sending.id, on, reference)
            showToast(`Claim ${sending.number} is marked sent.`)
            onChanged()
          }}
        />
      )}
      {dialog}
    </div>
  )
}
