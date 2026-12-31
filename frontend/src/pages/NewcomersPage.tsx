import { useId, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Chevron } from '../components/Collapsible'
import { DateField } from '../components/DateTimeFields'
import { ListSearch } from '../components/ListSearch'
import { NewcomerFormCard } from '../components/NewcomerFormCard'
import { NewcomerImportSheet, NewcomerSheet } from '../components/NewcomerSheets'
import { Refused } from '../components/PutRight'
import { QrCode } from '../components/QrCode'
import { QueryState } from '../components/QueryState'
import { RecentlyDeleted } from '../components/RecentlyDeleted'
import { Select } from '../components/Select'
import { ChevronLeftIcon, ChevronRightIcon } from '../components/icons'
import { ActionButton, ActionLink, Field, FieldGroup, Overlay, PageHeader, Pill, Tile } from '../components/Surface'
import { humanError } from '../lib/humanError'
import { todayIso } from '../lib/monthGrid'
import {
  AGE_GROUPS,
  FRIEND,
  NEWCOMERS_KEY,
  NEWCOMER_FORM_KEY,
  NO_FILTER,
  OTHER,
  choiceLabel,
  consentWord,
  contactWords,
  dayOrToday,
  daysEitherSide,
  exportFileName,
  fetchFormPass,
  fetchFormSettings,
  fetchNewcomerDays,
  fetchNewcomers,
  fetchNewcomersOn,
  filterNewcomers,
  formAddress,
  fullName,
  heardLabel,
  heardOnList,
  newcomersSheet,
  phoneWords,
  removeNewcomer,
  showPhone,
  sourceWords,
  visitWords,
  yesNo,
  type Newcomer,
  type NewcomerFilter,
} from '../lib/newcomers'
import { notRead } from '../lib/notRead'
import { READER_LOCALE } from '../lib/readerLocale'
import { RECYCLE_BIN_KEY, deletedWithUndo } from '../lib/recycleBin'
import { showToast } from '../lib/toast'
import { useCopied } from '../lib/useCopied'
import { useErrorText } from '../lib/useErrorText'
import { useListSearch } from '../lib/useListSearch'
import { usePageAccess } from '../lib/usePageAccess'
import { usePermissions } from '../lib/usePermissions'
import { writeWorkbook } from '../lib/writeWorkbook'

/**
 * Newcomers (0460): somebody new to the church registers on a phone handed
 * to them, and the church keeps the list.
 *
 * The Owner, 30 December 2026: "volunteers press the button NEW COMERS
 * REGISTRATION and then they'll be taken to a page which opens in another
 * new browser. And then they hand it over to the new comers." Two pages,
 * drawn as tabs for whoever may open both: this one starts the form, and
 * the list is for whoever may see it ("only people given access to the 2nd
 * tab should only be able to see that tab").
 *
 * Every right is read from `can()`, so a preview shows what the previewed
 * standing would see.
 */
export function NewcomersRegisterPage() {
  const { can } = usePermissions()
  const { canOpen } = usePageAccess()
  const manages = can('newcomers.manage')
  // The form opens in another window, which an installed app does not sign in: it is handed a pass in this person's
  // name instead. Without one (no signal just now) the bare address still opens for a window that is signed in.
  const pass = useQuery({ queryKey: [...NEWCOMER_FORM_KEY, 'pass'], queryFn: fetchFormPass, staleTime: 30 * 60_000, retry: 1 })
  const settings = useQuery({ queryKey: NEWCOMER_FORM_KEY, queryFn: fetchFormSettings })
  const link = settings.data?.link ?? null

  return (
    <div className="max-w-3xl">
      <PageHeader title="Register newcomers" description="Hand your phone to somebody new to the church, so they can register. What they give goes straight to the newcomers list." />
      <div className="flex flex-col gap-6">
        <Tile as="section" aria-label="Start registration" className="flex flex-col gap-4">
          <h2 className="text-headline-sm text-on-surface">On your phone</h2>
          <ol className="flex list-decimal flex-col gap-1.5 pl-5 text-body-md text-on-surface">
            <li>Press Start registration. The form opens in a new window, with nothing of the app round it.</li>
            <li>Hand your phone over. They fill it in and press Register.</li>
            <li>They are welcomed, and hand it back. The form is empty again for the next person.</li>
          </ol>
          <div data-tour="newcomers-start">
            <ActionLink href={formAddress(pass.data)} tone="primary" newTab>
              Start registration
            </ActionLink>
          </div>
          <p className="text-label-md text-on-surface-variant">When you are done, close that window to come back here.</p>
        </Tile>

        {link && <CodeTile address={formAddress(link)} welcome={settings.data?.welcome_text ?? ''} />}
        {!link && manages && settings.data && (
          <p className="text-body-sm text-on-surface-variant">People can also register on their own phones from a QR code. Turn it on below, under What the form says.</p>
        )}

        {manages && <QueryState isLoading={notRead(settings)} error={settings.data ? null : settings.error}>{settings.data && <NewcomerFormCard key={JSON.stringify(settings.data)} settings={settings.data} />}</QueryState>}

        {canOpen('/newcomers-list') ? null : <p className="text-body-sm text-on-surface-variant">Who has registered is on the newcomers list, for whoever looks after it.</p>}
      </div>
    </div>
  )
}

/** The church's QR code, for somebody to fill the form in on their own phone: on the page, and over the whole screen to hold up. */
function CodeTile({ address, welcome }: { address: string; welcome: string }) {
  const [big, setBig] = useState(false)
  const [copied, copy] = useCopied()
  return (
    <Tile as="section" aria-label="QR code" className="flex flex-col gap-4 sm:flex-row sm:items-center">
      <QrCode text={address} label="QR code for the newcomers’ form" className="h-36 w-36 shrink-0 self-center rounded-[var(--radius-chip)]" />
      <div className="flex min-w-0 flex-1 flex-col gap-3">
        <div>
          <h2 className="text-headline-sm text-on-surface">On their own phone</h2>
          <p className="mt-1 text-body-md text-on-surface-variant">Somebody who scans this code gets the same form, with no account. Show it on your screen, or print it for the welcome desk.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton tone="quiet" size="sm" onClick={() => setBig(true)}>
            Show it full screen
          </ActionButton>
          <ActionButton tone="quiet" size="sm" onClick={() => copy(address)}>
            Copy the link
          </ActionButton>
          {copied && (
            <span role="status" className="text-label-md text-on-surface-variant">
              {copied}
            </span>
          )}
        </div>
      </div>
      {big && (
        <Overlay label="QR code for the newcomers’ form" onDismiss={() => setBig(false)}>
          <div className="flex w-full max-w-sm flex-col items-center gap-4 rounded-[var(--radius-card)] bg-surface-lowest p-6 text-center shadow-[inset_0_0_0_1px_var(--color-outline-variant),var(--shadow-lifted)]">
            <h2 className="text-headline-md text-on-surface [overflow-wrap:anywhere]">{welcome || 'Welcome'}</h2>
            <p className="text-body-md text-on-surface-variant">New here? Scan this with your phone’s camera to register.</p>
            <QrCode text={address} label="QR code for the newcomers’ form" className="aspect-square w-full max-w-[18rem] rounded-[var(--radius-chip)]" />
            <ActionButton tone="quiet" onClick={() => setBig(false)}>
              Close
            </ActionButton>
          </div>
        </Overlay>
      )}
    </Tile>
  )
}

const longDay = (iso: string) => new Date(`${iso}T12:00:00`).toLocaleDateString(READER_LOCALE, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })
const shortDay = (iso: string) => new Date(`${iso}T12:00:00`).toLocaleDateString(READER_LOCALE, { day: 'numeric', month: 'short', year: 'numeric' })
/** When in the day they registered, where the row was made as they did: one brought in from a file was made when the file was. */
const timeOf = (n: Newcomer) => (n.source === 'import' ? '' : new Date(n.created_at).toLocaleTimeString(READER_LOCALE, { hour: 'numeric', minute: '2-digit' }))
const moment = (iso: string) => new Date(iso).toLocaleString(READER_LOCALE, { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' })

const people = (n: number) => `${n.toLocaleString()} ${n === 1 ? 'person' : 'people'}`

/**
 * The newcomers of one day (0461), for whoever is given that and no more. The Owner, 30 December 2026: "another tab
 * where people given access can see the list of the new comers registered that day (can move the dates as well)".
 *
 * It opens on today. The arrows go to the nearest day somebody registered on, since most days nobody does; any day
 * can be chosen. The day is on the address, so a page opened again is where it was left. Nothing here is searched or
 * exported, and whoever holds only this tab is not sent what anybody asked prayer for (the database leaves it out).
 * Whoever keeps the list can change or remove somebody from here as well.
 */
export function NewcomersDayPage() {
  const { can } = usePermissions()
  const queryClient = useQueryClient()
  const manages = can('newcomers.manage')
  const [today] = useState(() => todayIso())
  const [params, setParams] = useSearchParams()
  const day = dayOrToday(params.get('day'), today)
  const go = (next: string) => setParams(next === today ? {} : { day: next }, { replace: true })
  const days = useQuery({ queryKey: [...NEWCOMERS_KEY, 'days'], queryFn: fetchNewcomerDays })
  const list = useQuery({ queryKey: [...NEWCOMERS_KEY, 'day', day], queryFn: () => fetchNewcomersOn(day) })
  const settings = useQuery({ queryKey: NEWCOMER_FORM_KEY, queryFn: fetchFormSettings, enabled: manages })
  const [editing, setEditing] = useState<Newcomer | null>(null)
  const { earlier, later } = daysEitherSide(days.data ?? [], day)
  const here = list.data ?? []
  const refresh = () => Promise.all([queryClient.invalidateQueries({ queryKey: NEWCOMERS_KEY }), queryClient.invalidateQueries({ queryKey: RECYCLE_BIN_KEY })])

  return (
    <div className="max-w-3xl">
      <PageHeader title="Newcomers by day" description="Who registered as new to the church on one day. It opens on today." />
      <div className="flex flex-col gap-6">
        <div className="flex flex-col gap-2">
          <FieldGroup label="Day">
            <DateField value={day} onChange={(next) => next && go(next)} label="Day" max={today} />
          </FieldGroup>
          {/* Under the day, not either side of it: three across leave a phone too little room for the date. */}
          <div className="flex flex-wrap items-center gap-2">
            <ActionButton
              tone="quiet"
              size="sm"
              disabled={!earlier}
              glyph={<ChevronLeftIcon width={16} height={16} aria-hidden="true" />}
              aria-label={earlier ? `Earlier: ${longDay(earlier.day)}, ${people(earlier.people)}` : 'Nobody registered on an earlier day'}
              onClick={() => earlier && go(earlier.day)}
            >
              Earlier
            </ActionButton>
            <ActionButton
              tone="quiet"
              size="sm"
              disabled={!later}
              glyph={<ChevronRightIcon width={16} height={16} aria-hidden="true" />}
              aria-label={later ? `Later: ${longDay(later.day)}, ${people(later.people)}` : 'Nobody registered on a later day'}
              onClick={() => later && go(later.day)}
            >
              Later
            </ActionButton>
            {day !== today && (
              <ActionButton tone="ghost" size="sm" className="ml-auto" onClick={() => go(today)}>
                Back to today
              </ActionButton>
            )}
          </div>
          <p className="text-label-md text-on-surface-variant">Earlier and Later go to the nearest day somebody registered on.</p>
        </div>

        <QueryState isLoading={notRead(list)} error={list.data ? null : list.error}>
          <div className="flex flex-col gap-3">
            <p role="status" className="text-body-md text-on-surface" data-tour="newcomers-day-count">
              {here.length > 0 ? (
                <>
                  <span className="font-semibold">{people(here.length)}</span> registered on {longDay(day)}
                </>
              ) : (
                <>Nobody registered on {longDay(day)}</>
              )}
              {day === today && <span className="text-on-surface-variant"> · today</span>}
            </p>
            {here.length === 0 ? (
              <Tile>
                <p className="text-body-md text-on-surface-variant">{day === today ? 'They show here as soon as somebody does.' : 'Choose another day, or use the arrows.'}</p>
                {earlier && (
                  <ActionButton tone="quiet" size="sm" className="mt-4" onClick={() => go(earlier.day)}>
                    Go to {shortDay(earlier.day)}: {people(earlier.people)}
                  </ActionButton>
                )}
              </Tile>
            ) : (
              <Tile as="section" aria-label={`Newcomers on ${longDay(day)}`} padded={false}>
                <ul className="divide-y divide-outline-variant">
                  {here.map((n) => (
                    <PersonRow
                      key={n.id}
                      person={n}
                      aside={timeOf(n)}
                      onEdit={manages ? () => setEditing(n) : undefined}
                      onRemove={
                        manages
                          ? async () => {
                              await removeNewcomer(n.id)
                              await refresh()
                              deletedWithUndo(`${fullName(n)} removed from the list`, 'newcomer', n.id, refresh)
                            }
                          : undefined
                      }
                    />
                  ))}
                </ul>
              </Tile>
            )}
          </div>
        </QueryState>
      </div>
      {editing && <NewcomerSheet key={editing.id} person={editing} choices={settings.data?.heard_from ?? []} onClose={() => setEditing(null)} onSaved={refresh} />}
    </div>
  )
}

/** How many of the list are drawn at once: the rest are a press away, and a search looks through all of them. */
const PAGE = 50

/** Everybody who has registered, for whoever may see the list: found, read, exported, and kept by whoever may keep it. */
export function NewcomersListPage() {
  const { can } = usePermissions()
  const { canOpen } = usePageAccess()
  const queryClient = useQueryClient()
  const manages = can('newcomers.manage')
  const list = useQuery({ queryKey: NEWCOMERS_KEY, queryFn: fetchNewcomers })
  // What the form offers, for the sheet that adds or changes somebody: only whoever keeps the list may read it.
  const settings = useQuery({ queryKey: NEWCOMER_FORM_KEY, queryFn: fetchFormSettings, enabled: manages })
  const all = useMemo(() => list.data ?? [], [list.data])
  const [filter, setFilter] = useState<NewcomerFilter>(NO_FILTER)
  const [shown, setShown] = useState(PAGE)
  const [sheet, setSheet] = useState<Newcomer | 'new' | 'import' | null>(null)
  const filtered = useMemo(() => filterNewcomers(all, filter), [all, filter])
  const search = useListSearch(filtered, (n) => [
    { text: fullName(n), weight: 3 },
    { text: `${phoneWords(n.phone)} ${phoneWords(n.phone_2)} ${n.email ?? ''}`, weight: 2 },
    { text: `${n.referrer ?? ''} ${n.location ?? ''} ${n.heard_from ?? ''} ${n.other_details ?? ''}`, weight: 1 },
  ])
  const filtering = filter.from !== '' || filter.to !== '' || filter.heard !== ''
  const heard = heardOnList(all)
  // The first of this month, as the page was opened.
  const [monthStart] = useState(() => `${new Date().toLocaleDateString('en-CA').slice(0, 8)}01`)
  const thisMonth = all.filter((n) => n.registered_on >= monthStart).length
  const refresh = () => Promise.all([queryClient.invalidateQueries({ queryKey: NEWCOMERS_KEY }), queryClient.invalidateQueries({ queryKey: RECYCLE_BIN_KEY })])
  const change = (patch: Partial<NewcomerFilter>) => {
    setFilter((was) => ({ ...was, ...patch }))
    setShown(PAGE)
  }

  return (
    <div className="max-w-3xl">
      <PageHeader
        title="Newcomers list"
        description="Everybody who has registered as new to the church."
        action={manages ? <ActionButton onClick={() => setSheet('new')}>Add somebody</ActionButton> : undefined}
      />
      <QueryState isLoading={notRead(list)} error={list.data ? null : list.error}>
        <div className="flex flex-col gap-6">
          {all.length === 0 ? (
            <Tile>
              <p className="text-body-md text-on-surface">Nobody has registered yet.</p>
              <p className="mt-1 text-body-sm text-on-surface-variant">
                {canOpen('/newcomers') ? (
                  <>
                    Start the form from{' '}
                    <Link to="/newcomers" className="text-accent-blue-soft underline underline-offset-2">
                      Register
                    </Link>
                    {manages ? ', or bring in a file of the people you already have.' : '.'}
                  </>
                ) : (
                  'They show here as soon as somebody does.'
                )}
              </p>
              {manages && (
                <ActionButton tone="quiet" size="sm" className="mt-4" onClick={() => setSheet('import')}>
                  Import a file
                </ActionButton>
              )}
            </Tile>
          ) : (
            <>
              <div className="flex flex-col gap-3">
                <p className="text-body-md text-on-surface" data-tour="newcomers-count">
                  <span className="font-semibold">{all.length.toLocaleString()}</span> {all.length === 1 ? 'person' : 'people'} in all
                  <span className="text-on-surface-variant"> · {thisMonth.toLocaleString()} this month</span>
                </p>
                <ListSearch search={search} people label="Find a newcomer" placeholder="Find by name, phone, email or who invited them" noun={['person', 'people']} />
                <div className="grid gap-3 sm:grid-cols-3">
                  <FieldGroup label="Registered from">
                    <DateField value={filter.from} onChange={(from) => change({ from })} label="Registered from" placeholder="Any day" clearable max={filter.to || undefined} />
                  </FieldGroup>
                  <FieldGroup label="Up to">
                    <DateField value={filter.to} onChange={(to) => change({ to })} label="Registered up to" placeholder="Any day" clearable min={filter.from || undefined} />
                  </FieldGroup>
                  <Field label="How they heard">
                    <Select
                      value={filter.heard}
                      onChange={(value) => change({ heard: value })}
                      options={[{ value: '', label: 'Any way' }, ...heard.map((h) => ({ value: h, label: heardLabel(h) })), ...(all.some((n) => !n.heard_from) ? [{ value: 'none', label: 'Not said' }] : [])]}
                      placeholder="Any way"
                    />
                  </Field>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <ActionButton
                    tone="quiet"
                    size="sm"
                    onClick={() =>
                      void writeWorkbook([newcomersSheet(search.shown)], exportFileName()).catch((err: unknown) => showToast(humanError(err, 'The spreadsheet could not be made. Try again.', false), 'error', 6000))
                    }
                  >
                    Export to Excel
                  </ActionButton>
                  {manages && (
                    <ActionButton tone="quiet" size="sm" onClick={() => setSheet('import')}>
                      Import a file
                    </ActionButton>
                  )}
                  {filtering && (
                    <ActionButton tone="ghost" size="sm" onClick={() => change(NO_FILTER)}>
                      Clear the filters
                    </ActionButton>
                  )}
                  {(filtering || search.searching) && (
                    <span role="status" className="text-label-md text-on-surface-variant">
                      {search.shown.length.toLocaleString()} of {all.length.toLocaleString()} shown. Export gives these.
                    </span>
                  )}
                </div>
              </div>

              {search.shown.length === 0 ? (
                <Tile>
                  <p className="text-body-md text-on-surface-variant">{search.searching ? 'Nobody matches that.' : 'Nobody registered in those days, that way.'}</p>
                </Tile>
              ) : (
                <Tile as="section" aria-label="Newcomers" padded={false}>
                  <ul className="divide-y divide-outline-variant">
                    {search.shown.slice(0, shown).map((n) => (
                      <PersonRow
                        key={n.id}
                        person={n}
                        aside={shortDay(n.registered_on)}
                        onEdit={manages ? () => setSheet(n) : undefined}
                        onRemove={
                          manages
                            ? async () => {
                                await removeNewcomer(n.id)
                                await refresh()
                                deletedWithUndo(`${fullName(n)} removed from the list`, 'newcomer', n.id, refresh)
                              }
                            : undefined
                        }
                      />
                    ))}
                  </ul>
                  {search.shown.length > shown && (
                    <div className="border-t border-outline-variant p-3 text-center">
                      <ActionButton tone="quiet" size="sm" onClick={() => setShown(shown + PAGE)}>
                        Show {Math.min(PAGE, search.shown.length - shown)} more
                      </ActionButton>
                      <p className="mt-1.5 text-label-sm text-on-surface-faint">
                        {shown.toLocaleString()} of {search.shown.length.toLocaleString()} shown
                      </p>
                    </div>
                  )}
                </Tile>
              )}
            </>
          )}
          {manages && <RecentlyDeleted kind="newcomer" noun="person" plural="people" onPutBack={refresh} />}
        </div>
      </QueryState>

      {sheet === 'import' && <NewcomerImportSheet onList={all} known={[...(settings.data?.heard_from ?? []), ...heard]} onClose={() => setSheet(null)} onDone={refresh} />}
      {sheet !== null && sheet !== 'import' && (
        <NewcomerSheet key={sheet === 'new' ? 'new' : sheet.id} person={sheet === 'new' ? null : sheet} choices={settings.data?.heard_from ?? []} onClose={() => setSheet(null)} onSaved={refresh} />
      )}
    </div>
  )
}

function Fact({ label, wide = false, children }: { label: string; wide?: boolean; children: React.ReactNode }) {
  return (
    <div className={`min-w-0 ${wide ? 'sm:col-span-2' : ''}`}>
      <dt className="text-label-md text-on-surface-variant">{label}</dt>
      <dd className="whitespace-pre-line text-body-md text-on-surface [overflow-wrap:anywhere]">{children}</dd>
    </div>
  )
}

/** One person on the list: their name, number and day while shut, and everything they gave a press away. */
function PersonRow({ person: n, aside, onEdit, onRemove }: { person: Newcomer; /** Beside the name while shut: the day on the list, the time of day on a day's own page. */ aside: string; onEdit?: () => void; onRemove?: () => Promise<void> }) {
  const errorText = useErrorText()
  const id = useId()
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const [refused, setRefused] = useState<string | null>(null)
  const heard = n.heard_from ? [heardLabel(n.heard_from), n.heard_from === FRIEND ? n.referrer : n.heard_from === OTHER ? n.other_details : null].filter(Boolean).join(': ') : ''
  return (
    <li>
      <button type="button" aria-expanded={open} aria-controls={open ? id : undefined} onClick={() => setOpen(!open)} className="tap flex w-full items-start gap-3 px-4 py-3 text-left sm:px-5">
        <span className="min-w-0 flex-1">
          <span className="block text-body-md font-medium text-on-surface [overflow-wrap:anywhere]">{fullName(n)}</span>
          <span className="block text-body-sm text-on-surface-variant [overflow-wrap:anywhere]">
            {showPhone(n.phone)}
            {n.heard_from && <> · {heardLabel(n.heard_from)}</>}
          </span>
        </span>
        {aside && <span className="shrink-0 pt-0.5 font-mono text-label-sm tabular text-on-surface-variant">{aside}</span>}
        <span className="pt-0.5 text-body-lg">
          <Chevron open={open} />
        </span>
      </button>
      {open && (
        <div id={id} className="flex flex-col gap-4 px-4 pb-4 sm:px-5">
          <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
            <Fact label="Phone">
              <a href={`tel:${n.phone.replace(/[^0-9+]/g, '')}`} className="text-accent-blue-soft underline underline-offset-2">
                {showPhone(n.phone)}
              </a>
            </Fact>
            {n.phone_2 && (
              <Fact label="Second phone">
                <a href={`tel:${n.phone_2.replace(/[^0-9+]/g, '')}`} className="text-accent-blue-soft underline underline-offset-2">
                  {showPhone(n.phone_2)}
                </a>
              </Fact>
            )}
            <Fact label="Email">
              {n.email ? (
                <a href={`mailto:${n.email}`} className="text-accent-blue-soft underline underline-offset-2">
                  {n.email}
                </a>
              ) : (
                'Not given'
              )}
            </Fact>
            <Fact label="Registered">{longDay(n.registered_on)}</Fact>
            <Fact label="How they heard about us">{heard || 'Not said'}</Fact>
            <Fact label="Where they come from">{n.location || 'Not said'}</Fact>
            <Fact label="A member of another church">{yesNo(n.other_church) || 'Not said'}</Fact>
            {/* The answers of 0464, where they gave them: most of the list is from before the form asked. */}
            {visitWords(n) && <Fact label="First visit">{visitWords(n)}</Fact>}
            {n.age_group && <Fact label="Age group">{choiceLabel(AGE_GROUPS, n.age_group)}</Fact>}
            {yesNo(n.with_children ?? null) && <Fact label="Came with children">{yesNo(n.with_children ?? null)}</Fact>}
            {contactWords(n) && (
              <Fact label="May be contacted">
                {n.contact_ok ? contactWords(n) : <Pill tone="orange">No</Pill>}
              </Fact>
            )}
            <Fact label="Photo consent">
              <Pill tone={n.photo_consent === null ? 'neutral' : n.photo_consent ? 'green' : 'orange'}>{consentWord(n.photo_consent)}</Pill>
              {n.consent_at && <span className="ml-2 text-body-sm text-on-surface-variant">{moment(n.consent_at)}</span>}
            </Fact>
            <Fact label="How they registered">{sourceWords(n)}</Fact>
            {n.prayer_request && (
              <Fact label="Prayer request" wide>
                {n.prayer_request}
              </Fact>
            )}
          </dl>
          {n.consent_text && n.photo_consent !== null && (
            <details className="text-body-sm text-on-surface-variant">
              <summary className="tap w-fit cursor-pointer text-label-md hover:text-on-surface">The consent wording they were shown</summary>
              <p className="mt-2 whitespace-pre-line rounded-[var(--radius-chip)] bg-raised px-3 py-2 text-on-surface [overflow-wrap:anywhere]">{n.consent_text}</p>
            </details>
          )}
          <Refused text={refused} />
          {(onEdit || onRemove) && (
            <div className="flex flex-wrap items-center gap-2">
              {onEdit && (
                <ActionButton tone="quiet" size="sm" disabled={busy} onClick={onEdit}>
                  Change
                </ActionButton>
              )}
              {onRemove && (
                <ActionButton
                  tone="ghost"
                  size="sm"
                  className="ml-auto"
                  disabled={busy}
                  onClick={() => {
                    setBusy(true)
                    setRefused(null)
                    onRemove()
                      .catch((err: unknown) => setRefused(errorText(err, 'They could not be removed. Try again.')))
                      .finally(() => setBusy(false))
                  }}
                >
                  Remove
                </ActionButton>
              )}
            </div>
          )}
        </div>
      )}
    </li>
  )
}
