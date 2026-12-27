import { useMemo, useState } from 'react'
import { ActionButton, SegmentedControl, Tile } from './Surface'
import { SearchField } from './SearchField'
import { GiverSheet } from './GivingSheets'
import { downloadFile } from '../lib/downloadFile'
import { matchScore } from '../lib/searchMatch'
import {
  DECLARATION_SHEET_HEADINGS,
  DECLARATION_STATE_LABEL,
  HOW_LABEL,
  dayWords,
  declarationRows,
  declarationSheetRows,
  giverName,
  isoDay,
  lastChecked,
  openDeclaration,
  toCsv,
  undeclaredGivers,
  type DeclarationState,
  type Giver,
  type GivingBook,
} from '../lib/givingRecords'

type View = 'declared' | 'todo' | 'cancelled' | 'none'

const STATE_TONE: Record<DeclarationState, string> = {
  in_force: 'bg-accent-green/15 text-accent-green-soft',
  record_to_send: 'bg-accent-orange/15 text-accent-orange-soft',
  check_due: 'bg-accent-orange/15 text-accent-orange-soft',
  cancelled: 'bg-raised-strong text-on-surface-variant',
}
const Chip = ({ className, children }: { className: string; children: string }) => (
  <span className={`shrink-0 rounded-full px-2.5 py-1 font-mono text-label-sm ${className}`}>{children}</span>
)
const count = (n: number, one: string, many: string) => (n === 1 ? `1 ${one}` : `${n} ${many}`)
const EMPTY: Record<View, string> = {
  declared: 'Nobody has made a Gift Aid declaration yet. A member makes one on their Giving page; for anybody else, open them under Givers and record it there.',
  todo: 'Nothing to do: no written record is waiting to be sent, and no declaration is due its check.',
  cancelled: 'No declaration has been cancelled.',
  none: 'Everybody on the records has a declaration.',
}

/**
 * Who has made a Gift Aid declaration (the Owner, 10 December 2026: "can
 * we see who all gave declaration for gift aid ? Maybe in the giving
 * records ?"). The Givers tab said it a giver at a time, with a mark; here
 * is the whole list: who declared, when and how, what it covers, and
 * where it stands — in force, waiting on its written record, due its
 * check, or cancelled — and beside it who has none. A row opens the
 * giver's record, where everything about a declaration is done.
 *
 * Not narrowed by the tax year above: a declaration runs until it is
 * cancelled, whatever year is being looked at.
 */
export function GiftAidDeclarations({ book, onChanged }: { book: GivingBook; onChanged: () => void }) {
  const [today] = useState(() => isoDay(new Date()))
  const [view, setView] = useState<View>('declared')
  const [query, setQuery] = useState('')
  const [editing, setEditing] = useState<Giver | null>(null)
  const rows = useMemo(() => declarationRows(book, today), [book, today])
  const none = useMemo(() => undeclaredGivers(book), [book])
  const open = rows.filter((r) => r.state !== 'cancelled')
  const todo = open.filter((r) => r.state !== 'in_force')
  const cancelled = rows.filter((r) => r.state === 'cancelled')
  const inForce = open.filter((r) => r.state !== 'record_to_send')
  const listed = view === 'declared' ? open : view === 'todo' ? todo : view === 'cancelled' ? cancelled : []
  const has = (g: Giver) => !query.trim() || matchScore(query, [{ text: giverName(g), weight: 3 }, { text: g.reference }, { text: g.postcode ?? '' }]) !== null
  const shown = listed.filter((r) => has(r.giver))
  const shownNone = none.filter(has)
  const total = view === 'none' ? none.length : listed.length
  const found = view === 'none' ? shownNone.length : shown.length
  const download = () => downloadFile(new TextEncoder().encode(toCsv([DECLARATION_SHEET_HEADINGS, ...declarationSheetRows(rows)])), `gift-aid-declarations-${today}.csv`, 'text/csv')

  return (
    <div className="flex flex-col gap-4">
      <Tile as="section" aria-label="Declarations in sum" className="flex flex-col gap-2">
        <p className="text-body-md text-on-surface">
          {open.length === 0 ? (
            'Nobody has a Gift Aid declaration yet.'
          ) : (
            <>
              <span className="font-semibold">{count(open.length, 'person has', 'people have')} a Gift Aid declaration.</span> {count(inForce.length, 'counts', 'count')} with HMRC today
              {todo.length > 0 && `; ${count(todo.length, 'needs', 'need')} something doing`}.
            </>
          )}
        </p>
        <p className="text-body-sm text-on-surface-variant">
          {none.length === 0 ? 'Every giver on the records has one' : `${count(none.length, 'giver on the records has', 'givers on the records have')} none`}
          {cancelled.length > 0 && `, and ${count(cancelled.length, 'declaration was', 'declarations were')} cancelled`}. A declaration runs until it is cancelled, so this list is the same whichever tax
          year is chosen above.
        </p>
      </Tile>

      <div className="flex flex-wrap items-center gap-2">
        <SegmentedControl
          label="Which declarations"
          kind="tab"
          value={view}
          onChange={setView}
          options={[
            { value: 'declared', label: 'Declared', title: 'Everybody with a declaration now' },
            { value: 'todo', label: 'To do', title: 'A written record to send, or a check that is due' },
            { value: 'cancelled', label: 'Cancelled' },
            { value: 'none', label: 'None', title: 'Givers with no declaration' },
          ]}
          className="min-w-0 flex-1 basis-full sm:basis-0"
        />
        <ActionButton tone="quiet" onClick={download} disabled={rows.length === 0}>
          Download as a spreadsheet
        </ActionButton>
      </div>
      {total > 0 && <SearchField value={query} onChange={setQuery} label="Search this list" placeholder="Search by name, reference, postcode…" status={`${found} of ${total}`} />}

      {found === 0 ? (
        <Tile>
          <p className="text-body-md text-on-surface">{total > 0 ? 'Nobody matches that.' : EMPTY[view]}</p>
        </Tile>
      ) : view === 'none' ? (
        <ul aria-label="Givers with no declaration" className="flex flex-col gap-2">
          {shownNone.map((g) => (
            <li key={g.id}>
              <button
                type="button"
                onClick={() => setEditing(g)}
                className="grid w-full grid-cols-[minmax(0,1fr)_auto] items-start gap-x-4 rounded-[var(--radius-card)] bg-surface-lowest px-4 py-3 text-left hairline hover:bg-raised"
              >
                <span className="min-w-0">
                  <span className="block break-words text-body-md font-semibold text-on-surface">{giverName(g)}</span>
                  <span className="block font-mono text-body-sm text-on-surface-variant">{g.reference}</span>
                </span>
                <Chip className={STATE_TONE.cancelled}>No Gift Aid</Chip>
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <ul aria-label="Declarations" className="flex flex-col gap-2">
          {shown.map(({ declaration: d, giver: g, state }) => (
            <li key={d.id}>
              <button
                type="button"
                onClick={() => setEditing(g)}
                className="grid w-full grid-cols-[minmax(0,1fr)_auto] items-start gap-x-4 gap-y-1 rounded-[var(--radius-card)] bg-surface-lowest px-4 py-3 text-left hairline hover:bg-raised"
              >
                <span className="min-w-0 break-words text-body-md font-semibold text-on-surface">{giverName(g)}</span>
                <Chip className={STATE_TONE[state]}>{DECLARATION_STATE_LABEL[state]}</Chip>
                {/* Under the name and its mark, across the whole card: beside the mark these lines broke after every few words on a phone. */}
                <span className="col-span-2 min-w-0 text-body-sm text-on-surface-variant">
                  <span className="font-mono">{g.reference}</span> · made {dayWords(d.made_on)} · {HOW_LABEL[d.how].toLowerCase()}
                </span>
                <span className="col-span-2 min-w-0 text-body-sm text-on-surface-variant">
                  {d.voided ? 'Covers no gift' : `Covers gifts from ${dayWords(d.covers_from)}`}
                  {d.cancelled_on
                    ? d.voided
                      ? `: cancelled ${dayWords(d.cancelled_on)}, as if it had never been made`
                      : ` to ${dayWords(d.cancelled_on)}, when it was cancelled`
                    : d.how === 'spoken' && !d.written_sent_on
                      ? ' · written record not sent yet'
                      : lastChecked(d) !== d.made_on
                        ? ` · last said to be right ${dayWords(lastChecked(d))}`
                        : ''}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {editing && (
        <GiverSheet
          giver={editing}
          declaration={openDeclaration(book.declarations, editing.id)}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null)
            onChanged()
          }}
        />
      )}
    </div>
  )
}
