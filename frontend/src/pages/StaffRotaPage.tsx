import { useId, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Chevron, useExpanded } from '../components/Collapsible'
import { ActionButton, Field, PageHeader, Pill, SectionTile, Tile } from '../components/Surface'
import { DateField } from '../components/DateTimeFields'
import { FormSheet } from '../components/FormSheet'
import { QueryState } from '../components/QueryState'
import { notRead } from '../lib/notRead'
import { StaffPersonForm } from '../components/StaffPersonForm'
import { StaffShiftEditor } from '../components/StaffShiftEditor'
import { CheckIcon, ChevronLeftIcon, ChevronRightIcon } from '../components/icons'
import { useAppSettings } from '../lib/appSettings'
import { churchToday } from '../lib/callSlots'
import { churchClock } from '../lib/clockIn'
import { addDays, formatRange } from '../lib/dateRange'
import { formatTimeValue } from '../lib/dateTimeFormat'
import { formatDuration } from '../lib/duration'
import { shortServiceDay } from '../lib/sunday'
import { showToast } from '../lib/toast'
import { useErrorText } from '../lib/useErrorText'
import { useNow } from '../lib/useNow'
import { useSaving } from '../lib/useSaving'
import { writeWorkbook } from '../lib/writeWorkbook'
import {
  KIND_LABEL,
  STAFF_ROTA_KEY,
  balanceWords,
  copyLastWeek,
  fetchStaffRota,
  mondayOf,
  setStaffActive,
  signOffWeek,
  staffSheets,
  staffTotals,
  takeSignOffBack,
  weekDays,
  type SignedWeek,
  type StaffMember,
  type StaffShift,
} from '../lib/staffRota'
import { Named } from '../components/Named'

interface Editing {
  person: StaffMember
  day: string
  shift: StaffShift | null
}
/** Something pressed on the page: what to do, what to say when it is done, and when it is not. */
type Press = (job: { run: () => Promise<string>; failed: string }) => void

/**
 * Church Staff Rota (0418): the church's staff, what each is down to work a
 * week at a time, and what they worked, signed off a person at a time. For a
 * Pastor and the Owner out of the box (`staff.manage`); the page's own gate
 * and the tables' policies both ask it, so nothing here asks again.
 */
export function StaffRotaPage() {
  const timeZone = useAppSettings().timezone
  const errorText = useErrorText()
  const queryClient = useQueryClient()
  const today = churchToday(new Date(useNow()), timeZone)
  const thisWeek = mondayOf(today)
  // Null is this week, so a page left open over Sunday night moves on with it.
  const [chosen, setChosen] = useState<string | null>(null)
  const week = chosen ?? thisWeek
  const [editing, setEditing] = useState<Editing | null>(null)
  const [form, setForm] = useState<{ person: StaffMember | null } | null>(null)
  const [exporting, setExporting] = useState(false)
  // Shut until pressed, and open still when another week is looked at.
  const { isExpanded, toggle } = useExpanded()

  const query = useQuery({ queryKey: [...STAFF_ROTA_KEY, week], queryFn: () => fetchStaffRota(week, addDays(week, 6)) })
  const { staff, shifts, signed } = query.data ?? { staff: [], shifts: [], signed: [] }
  // Somebody off the list still has the weeks they were here for.
  const shown = staff.filter((m) => m.active || shifts.some((s) => s.staff_id === m.id))
  const left = staff.filter((m) => !m.active)

  const refresh = () => queryClient.invalidateQueries({ queryKey: STAFF_ROTA_KEY })
  const act = useMutation({
    mutationFn: (job: Parameters<Press>[0]) => job.run(),
    onSuccess: (said) => void showToast(said),
    onError: (err, job) => void showToast(errorText(err, job.failed), 'error', 6000),
    // Refused or not: what was on the page may be what was out of date.
    onSettled: refresh,
  })
  const saved = (said: string) => {
    setEditing(null)
    setForm(null)
    showToast(said)
    void refresh()
  }

  return (
    <div className="w-full max-w-[1200px]">
      <PageHeader title="Church Staff Rota" description="When the church’s staff are down to work, what they worked, and their holidays and sick days." />

      <div className="mb-5 flex flex-wrap items-center gap-2">
        <ActionButton glyph="+" onClick={() => setForm({ person: null })}>
          Add somebody
        </ActionButton>
        {staff.length > 0 && (
          <>
            <ActionButton
              tone="quiet"
              disabled={act.isPending}
              onClick={() =>
                act.mutate({
                  run: async () => {
                    const n = await copyLastWeek(week)
                    return n === 0 ? 'Nothing to copy: no plan the week before, or everybody has something down already.' : `${n} ${n === 1 ? 'day' : 'days'} copied from the week before.`
                  },
                  failed: 'The plan could not be copied.',
                })
              }
            >
              Copy last week’s plan
            </ActionButton>
            <ActionButton tone="quiet" onClick={() => setExporting(true)}>
              Export
            </ActionButton>
          </>
        )}
      </div>

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <ActionButton tone="quiet" size="sm" aria-label="The week before" onClick={() => setChosen(addDays(week, -7))} glyph={<ChevronLeftIcon width={16} height={16} />}>
            {''}
          </ActionButton>
          <h2 className="text-headline-sm text-on-surface" aria-live="polite">
            {week === thisWeek && 'This week, '}
            {formatRange(week, addDays(week, 6), today)}
          </h2>
          <ActionButton tone="quiet" size="sm" aria-label="The week after" onClick={() => setChosen(addDays(week, 7))} glyph={<ChevronRightIcon width={16} height={16} />}>
            {''}
          </ActionButton>
        </div>
        {week !== thisWeek && (
          <ActionButton tone="ghost" size="sm" onClick={() => setChosen(null)}>
            This week
          </ActionButton>
        )}
      </div>

      <QueryState isLoading={notRead(query)} error={query.error}>
        <div className="flex flex-col gap-5">
          {shown.length === 0 ? (
            <Tile>
              <p className="text-body-md text-on-surface">Nobody is on the staff list yet.</p>
              <p className="mt-1 text-body-sm text-on-surface-variant">Add somebody from the app, or write their name in. Then press a day to plan it.</p>
            </Tile>
          ) : (
            <ul aria-label="Church staff" className="flex flex-col gap-4">
              {shown.map((m) => (
                <PersonWeek
                  // Another week is another time sheet: nothing said of the last one stays on it.
                  key={`${m.id} ${week}`}
                  person={m}
                  open={isExpanded(m.id)}
                  onToggle={() => toggle(m.id)}
                  week={week}
                  today={today}
                  timeZone={timeZone}
                  shifts={shifts.filter((s) => s.staff_id === m.id)}
                  signed={signed.find((w) => w.staff_id === m.id && w.week === week) ?? null}
                  busy={act.isPending}
                  press={act.mutate}
                  onDay={(day, shift) => setEditing({ person: m, day, shift })}
                  onDetails={() => setForm({ person: m })}
                />
              ))}
            </ul>
          )}

          {left.length > 0 && (
            <SectionTile title="No longer on the list" collapsible defaultOpen={false} hint={`${left.length} ${left.length === 1 ? 'person' : 'people'}. Their hours are kept.`}>
              <ul className="flex flex-col divide-y divide-border-subtle">
                {left.map((m) => (
                  <li key={m.id} className="flex flex-wrap items-center justify-between gap-3 py-2.5">
                    <span className="min-w-0 text-body-md text-on-surface [overflow-wrap:anywhere]"><Named text={m.name} /></span>
                    <ActionButton
                      tone="quiet"
                      size="sm"
                      aria-label={`Put ${m.name} back on the list`}
                      disabled={act.isPending}
                      onClick={() => act.mutate({ run: () => setStaffActive(m.id, true).then(() => 'Back on the list'), failed: 'They could not be put back.' })}
                    >
                      Put back
                    </ActionButton>
                  </li>
                ))}
              </ul>
            </SectionTile>
          )}
        </div>
      </QueryState>

      {editing && (
        <StaffShiftEditor
          key={editing.shift?.id ?? 'new'}
          {...editing}
          others={shifts.filter((s) => s.staff_id === editing.person.id && s.day === editing.day && s.id !== editing.shift?.id)}
          onClose={() => setEditing(null)}
          onSaved={saved}
          onAnother={() => setEditing({ ...editing, shift: null })}
        />
      )}
      {form && <StaffPersonForm person={form.person} everybody={staff} onClose={() => setForm(null)} onSaved={saved} />}
      {exporting && <ExportForm week={week} onClose={() => setExporting(false)} />}
    </div>
  )
}

const hoursText = (starts: string, ends: string) => `${formatTimeValue(starts)} to ${formatTimeValue(ends)}`

/** One person's week: a row of seven days where there is room, a card with a line a day where there is not. */
function PersonWeek({
  person,
  open,
  onToggle,
  week,
  today,
  timeZone,
  shifts,
  signed,
  busy,
  press,
  onDay,
  onDetails,
}: {
  person: StaffMember
  /** The week's days under their name; shut, a line says what is down. */
  open: boolean
  onToggle: () => void
  week: string
  today: string
  timeZone: string
  shifts: StaffShift[]
  signed: SignedWeek | null
  busy: boolean
  press: Press
  onDay: (day: string, shift: StaffShift | null) => void
  onDetails: () => void
}) {
  const summaryId = useId()
  const [tried, setTried] = useState(false)
  const totals = staffTotals(shifts)
  const balance = shifts.length > 0 ? balanceWords(totals, person.weekly_hours) : 'Nothing down yet'
  // What is still to be filled in, of the days that have come: a day ahead is not waiting for anybody.
  const toFill = totals.toFill.filter((s) => s.day <= today).length
  const signedOn = signed && churchToday(new Date(signed.approved_at), timeZone)

  return (
    <Tile as="li" aria-label={person.name} padded={false} className="p-4 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
        <h3 className="flex min-w-0 flex-1">
          <button
            type="button"
            aria-expanded={open}
            aria-label={`${person.name}’s week`}
            // The label is read out in place of what is inside, so what the shut card says is given as its description.
            aria-describedby={open ? undefined : summaryId}
            onClick={onToggle}
            className="tap -m-2 flex min-w-0 flex-1 items-start gap-3 rounded-[var(--radius-row)] p-2 text-left"
          >
            <span className="mt-0.5 text-body-lg"><Chevron open={open} /></span>
            <span className="min-w-0 flex-1">
              <span className="block text-body-lg font-semibold text-on-surface [overflow-wrap:anywhere]"><Named text={person.name} /></span>
              {person.job_title && <span className="block text-body-sm text-on-surface-variant [overflow-wrap:anywhere]">{person.job_title}</span>}
              {!person.active && <span className="block text-body-sm text-on-surface-variant">No longer on the list</span>}
              {!open && (
                <span id={summaryId} className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-body-sm text-on-surface-variant">
                  <span>{shifts.length === 0 ? 'Nothing down yet' : `${formatDuration(totals.planned)} planned, ${formatDuration(totals.worked)} worked`}</span>
                  {signed ? <Pill tone="green">Signed off</Pill> : toFill > 0 && <Pill tone="orange">{`${toFill} to fill in`}</Pill>}
                </span>
              )}
            </span>
          </button>
        </h3>
        <ActionButton tone="ghost" size="sm" aria-label={`${person.name}’s details`} onClick={onDetails}>
          Details
        </ActionButton>
      </div>

      {open && (
        <>
          <div className="@container mt-3">
            <ol className="grid gap-2 @4xl:grid-cols-7">
              {weekDays(week).map((day) => {
                const down = shifts.filter((s) => s.day === day)
                return (
                  <li key={day} className="flex min-w-0 items-start gap-3 rounded-[var(--radius-row)] bg-raised px-3 py-2.5 @4xl:flex-col @4xl:gap-2 @4xl:px-2">
                    <p className={`w-20 shrink-0 pt-2 text-label-md @4xl:w-auto @4xl:px-1 @4xl:pt-0 ${day === today ? 'font-semibold text-on-surface' : 'text-on-surface-variant'}`}>
                      {shortServiceDay(day)}
                      {day === today && <span className="block">Today</span>}
                    </p>
                    <div className="flex w-full min-w-0 flex-1 flex-col gap-1.5">
                      {down.map((s) => {
                        const look = 'w-full rounded-[var(--radius-chip)] bg-surface-lowest px-2.5 py-2 text-left hairline'
                        // Read out by whose it is and which day: the heading above is not part of a button's name.
                        const words = <DayWords shift={s} due={day <= today} />
                        return signed ? (
                          <div key={s.id} className={look}>
                            {words}
                          </div>
                        ) : (
                          <button key={s.id} type="button" className={`tap ${look} hover:bg-raised-strong`} onClick={() => onDay(day, s)}>
                            <span className="sr-only">{`${person.name}, ${shortServiceDay(day)}: `}</span>
                            {words}
                          </button>
                        )
                      })}
                      {down.length === 0 &&
                        (signed ? (
                          <p className="px-2.5 py-2 text-body-sm text-on-surface-variant">Nothing down</p>
                        ) : (
                          <button
                            type="button"
                            aria-label={`Plan ${person.name}, ${shortServiceDay(day)}`}
                            className="tap w-full rounded-[var(--radius-chip)] border border-dashed border-outline-variant px-2.5 py-2 text-left text-body-sm text-on-surface-variant hover:bg-raised-strong hover:text-on-surface"
                            onClick={() => onDay(day, null)}
                          >
                            + Plan
                          </button>
                        ))}
                    </div>
                  </li>
                )
              })}
            </ol>
          </div>

          <dl aria-label={`${person.name}’s hours`} className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-body-sm">
            {(
              [
                ['Planned', formatDuration(totals.planned)],
                ['Worked', formatDuration(totals.worked)],
                ['Contracted', person.weekly_hours === null ? 'Not set' : formatDuration(person.weekly_hours * 60)],
              ] as const
            ).map(([label, value]) => (
              <div key={label} className="flex gap-1.5">
                <dt className="text-on-surface-variant">{label}</dt>
                <dd className="font-semibold tabular-nums text-on-surface">{value}</dd>
              </div>
            ))}
          </dl>
          {balance && <p className="mt-1 text-body-sm text-on-surface-variant">{balance}</p>}

          {signed ? (
            <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-2">
              <Pill tone="green">
                <CheckIcon width={12} height={12} aria-hidden="true" />
                Signed off
              </Pill>
              <p className="min-w-0 text-body-sm text-on-surface-variant [overflow-wrap:anywhere]">
                {signed.approved_name && <Named text={`By ${signed.approved_name}, `} />}
                {shortServiceDay(signedOn!)} at {formatTimeValue(churchClock(signed.approved_at, timeZone))}
              </p>
              <ActionButton
                tone="quiet"
                size="sm"
                disabled={busy}
                aria-label={`Take the sign-off back for ${person.name}`}
                onClick={() => press({ run: () => takeSignOffBack(person.id, week).then(() => 'Sign-off taken back. The week can be changed.'), failed: 'The sign-off could not be taken back.' })}
              >
                Take the sign-off back
              </ActionButton>
            </div>
          ) : (
            shifts.length > 0 && (
              <div className="mt-4 flex flex-col items-start gap-2">
                {tried && totals.toFill.length > 0 && (
                  <p role="alert" className="rounded-[var(--radius-chip)] bg-error-container px-3.5 py-3 text-body-sm text-on-error-container">
                    Fill in what was worked first: {[...new Set(totals.toFill.map((s) => shortServiceDay(s.day)))].join('; ')}.
                  </p>
                )}
                <ActionButton
                  tone="success-quiet"
                  size="sm"
                  disabled={busy}
                  aria-label={`Sign off the week for ${person.name}`}
                  onClick={() => {
                    setTried(true)
                    if (totals.toFill.length > 0) return
                    press({
                      run: () => signOffWeek(person.id, week).then(() => 'Week signed off'),
                      failed: 'The week could not be signed off. Check that every work day says what was worked, then try again.',
                    })
                  }}
                >
                  Sign off the week
                </ActionButton>
              </div>
            )
          )}
        </>
      )}
    </Tile>
  )
}

/** A day in words. `due` is a day that has come: a shift on it with nothing worked is waiting for somebody. */
function DayWords({ shift: s, due }: { shift: StaffShift; due: boolean }) {
  return (
    <span className="flex min-w-0 flex-col items-start gap-1 text-body-sm">
      {s.kind === 'work' && s.starts && s.ends ? (
        <>
          <span className="font-medium text-on-surface">{hoursText(s.starts, s.ends)}</span>
          {s.break_minutes > 0 && <span className="text-label-md text-on-surface-variant">{formatDuration(s.break_minutes)} break</span>}
          {s.worked_starts && s.worked_ends ? (
            <span className="text-label-md text-accent-green-soft">
              <CheckIcon width={12} height={12} aria-hidden="true" className="mr-1 inline" />
              Worked {hoursText(s.worked_starts, s.worked_ends)}
              {(s.worked_break ?? 0) > 0 && `, ${formatDuration(s.worked_break ?? 0)} break`}
            </span>
          ) : (
            due && <Pill tone="orange">To fill in</Pill>
          )}
        </>
      ) : (
        <Pill tone={s.kind === 'holiday' ? 'blue' : s.kind === 'sick' ? 'red' : 'neutral'}>{KIND_LABEL[s.kind]}</Pill>
      )}
      {s.note && <span className="text-label-md text-on-surface-variant [overflow-wrap:anywhere]">{s.note}</span>}
    </span>
  )
}

/** The time sheets from one day to another, as a spreadsheet. */
function ExportForm({ week, onClose }: { week: string; onClose: () => void }) {
  const [from, setFrom] = useState(week)
  const [to, setTo] = useState(addDays(week, 6))
  const { busy, error, setError, run } = useSaving('The spreadsheet could not be made.')
  return (
    <FormSheet
      title="Export the time sheets"
      onClose={onClose}
      busy={busy}
      submitLabel="Export"
      error={error}
      onSubmit={() => {
        if (to < from) return setError('The last day has to be on or after the first.')
        void run(async () => writeWorkbook(staffSheets(await fetchStaffRota(from, to)), `staff-time-sheets-${from}-to-${to}.xlsx`), onClose)
      }}
    >
      <p className="text-body-sm text-on-surface-variant">A row for each day of each person, and a sheet of totals.</p>
      <div className="grid gap-3 min-[400px]:grid-cols-2">
        <Field required label="First day">
          <DateField value={from} onChange={setFrom} label="First day" aria-label="First day" />
        </Field>
        <Field required label="Last day">
          <DateField value={to} onChange={setTo} label="Last day" aria-label="Last day" />
        </Field>
      </div>
    </FormSheet>
  )
}
