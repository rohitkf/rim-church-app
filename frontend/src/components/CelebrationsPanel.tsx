import { useCallback, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { z } from 'zod'
import { supabase } from '../lib/supabaseClient'
import { celebrationDate, fetchBirthDates } from '../lib/birthDates'
import { useAuth } from '../auth/AuthContext'
import { usePermissions } from '../lib/usePermissions'
import { FloatingCelebration } from './FloatingCelebration'
import { WishBurst } from './WishBurst'
import { ActionButton } from './Surface'
import { WISHES_KEY, fetchWishesToday, mayWish, sendWish, wishCountWords, wishesFor, type WishRow } from '../lib/wishes'
import { SectionPanel } from './SectionPanel'
import { DashboardFold, FoldHandle } from './DashboardFold'
import { CakeIcon, HeartIcon } from './icons'
import { todayIso } from '../lib/monthGrid'
import { celebrationDays, celebrationWeeks, upcomingCelebrations, weekRange, whenLabel, type Occasion } from '../lib/celebrations'
import type { Celebrations } from '../lib/display'
import { usePageAccess } from '../lib/usePageAccess'
import { fetchServices } from '../lib/queries'
import { READER_LOCALE } from '../lib/readerLocale'
import { Named } from './Named'

const personSchema = z.object({
  id: z.string(),
  first_name: z.string(),
  last_name: z.string(),
  dob: z.string().nullable(),
  anniversary: z.string().nullable().optional(),
})

/** Everyone's dates, as the Events page reads them. */
async function fetchPeople() {
  const { data, error } = await supabase.from('profiles').select('id, first_name, last_name, anniversary')
  if (error) throw error
  // The day of everybody's birthday, the year only where it is yours to
  // know (birth_dates, 0256): profiles.dob is closed (0257).
  const dates = await fetchBirthDates()
  return z
    .array(personSchema.omit({ dob: true }))
    .parse(data)
    .map((p) => ({ ...p, dob: celebrationDate(dates.get(p.id)) }))
}

/**
 * Who is married to whom (0152), so a couple's anniversary is one line
 * with both names — the same call, and the same cache, as the Events page.
 * Without it each person's anniversary is drawn on its own.
 */
async function fetchCouples() {
  const { data, error } = await supabase.rpc('married_couples')
  if (error) return []
  return z.array(z.object({ a: z.string(), b: z.string() })).parse(data ?? [])
}

const KIND = {
  birthday: { label: 'Birthday', icon: CakeIcon, chip: 'bg-status-member/15 text-accent-indigo-soft' },
  anniversary: { label: 'Anniversary', icon: HeartIcon, chip: 'bg-status-head/15 text-accent-blue-soft' },
} as const

function formatDay(iso: string) {
  const [y, m, d] = iso.split('-').map(Number)
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString(READER_LOCALE, {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    timeZone: 'UTC',
  })
}

function OccasionRow({
  occasion,
  isMe,
  ages,
  seesAges,
  wishes,
  canWish,
  wishing,
  onWish,
  dayOnly = false,
}: {
  occasion: Occasion
  /** Under a week's heading, a day more than a week off says only its date: the heading says the rest. */
  dayOnly?: boolean
  isMe: boolean
  ages: boolean
  /** Whether this viewer may see how old somebody is turning. */
  seesAges: boolean
  /** Today's wishes for it (0342): how many, and whether you did. */
  wishes: { count: number; mine: boolean }
  /** On the day, and not yours. */
  canWish: boolean
  wishing: boolean
  onWish: () => void
}) {
  const kind = KIND[occasion.kind]
  const today = occasion.daysAway === 0
  const counted = today ? wishCountWords(wishes.count, isMe) : null
  const whom = occasion.couple ? occasion.couple.names.join(' and ') : occasion.name

  const wishLine = today && (canWish || counted)
  /*
   * Three columns that hold however narrow the phone: the icon, the person,
   * and when, flush to the right. On the day, wishing them goes on a line of
   * its own under their name, starting where the name does.
   *
   * It was one row of two ends that wrapped. On a phone the right end fell
   * to a second line by itself and started at neither the icon nor the
   * name; "Wished" began inside an unfilled button's padding; and "Today"
   * over the date ended a third of the way short of the card's edge. The
   * Owner sent the screenshot: "Fix these kinda of broken alignments".
   */
  return (
    <li
      className={`grid grid-cols-[auto_minmax(0,1fr)_auto] items-start gap-x-3 gap-y-2 rounded-[var(--radius-chip)] px-2 py-2.5 ${
        today ? 'bg-secondary/10' : ''
      }`}
    >
      <kind.icon aria-hidden="true" width={18} height={18} className="mt-0.5 shrink-0 text-on-surface-faint" />
      <span className="flex min-w-0 flex-col gap-1">
        <span className="break-words text-body-sm text-on-surface">
          <Named text={occasion.name} />
          {isMe && <span className="ml-2 font-mono text-label-sm text-accent-blue-soft">You</span>}
        </span>
        <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <span className={`rounded-full px-1.5 py-0.5 font-mono text-label-sm ${kind.chip}`}>{kind.label}</span>
          {ages && occasion.years !== null && (occasion.kind !== 'birthday' || seesAges) && (
            <span className="text-label-sm text-on-surface-variant">
              {occasion.kind === 'birthday'
                ? `Turns ${occasion.years}`
                : `${occasion.years} ${occasion.years === 1 ? 'year' : 'years'}`}
            </span>
          )}
        </span>
      </span>
      <span className="flex flex-col items-end text-right">
        {!(dayOnly && occasion.daysAway >= 7) && (
          <span className={`font-mono text-label-sm ${today ? 'text-accent-blue-soft' : 'text-on-surface'}`}>
            {whenLabel(occasion.daysAway)}
          </span>
        )}
        <span className="whitespace-nowrap font-mono text-label-sm text-on-surface-variant">{formatDay(occasion.nextIso)}</span>
      </span>

      {/* On the day: wish them, once, and how many have. Never who: they are told that alone. */}
      {wishLine && (
        <span className="col-span-2 col-start-2 flex flex-wrap items-center gap-x-3 gap-y-1">
          {canWish &&
            (wishes.mine ? (
              // Said, not offered: no fill, so no padding either, or "Wished" starts inside an
              // empty box and not under the name.
              <button
                type="button"
                disabled
                aria-label={`You wished ${whom}`}
                className="text-label-md font-semibold text-on-surface-variant"
              >
                Wished ✓
              </button>
            ) : (
              <ActionButton
                size="sm"
                tone="quiet"
                disabled={wishing}
                onClick={onWish}
                aria-label={`Wish ${whom} a happy ${occasion.kind === 'birthday' ? 'birthday' : 'anniversary'}`}
              >
                {occasion.kind === 'birthday' ? 'Wish 🎂' : 'Wish ❣️'}
              </ActionButton>
            ))}
          {counted && <span className="font-mono text-label-sm text-on-surface-variant">{counted}</span>}
        </span>
      )}
    </li>
  )
}

/**
 * Birthdays and wedding anniversaries coming up, on the Dashboard where
 * everybody passes anyway — a list nobody navigates to is a list nobody
 * reads, and missing somebody's birthday is the whole failure mode.
 *
 * How many weeks it shows, what it lists and how much of it, and whether it
 * gives ages, are the church's (Settings › Page by Page › Dashboard). Like the day's events
 * above it, it is not there at all when there is nothing to say.
 */
export function CelebrationsPanel({ settings, className = '' }: { settings: Celebrations; className?: string }) {
  const { session } = useAuth()
  // How old somebody is turning is for whoever the church lets see ages
  // (people.ages, 0258), whatever the display setting says — and a preview
  // follows it, though the dates under it are still the previewer's.
  const { can } = usePermissions()
  const seesAges = can('people.ages')
  const { canOpen } = usePageAccess()
  const today = todayIso()

  const peopleQuery = useQuery({ queryKey: ['celebration-people'], queryFn: fetchPeople })
  const couplesQuery = useQuery({ queryKey: ['married-couples'], queryFn: fetchCouples })
  const servicesQuery = useQuery({ queryKey: ['services'], queryFn: fetchServices })

  /*
   * This week's, not next week's: up to the day before the next service
   * day after today. A birthday on next Sunday belongs to that Sunday's
   * week and shows from that Sunday, rather than sitting here all week
   * beside this one. That is one week; the church may ask for more
   * (`weeks`), and each one after the first is seven days on.
   */
  const nextServiceDay = useMemo(
    () =>
      (servicesQuery.data ?? [])
        .map((s) => s.date)
        .filter((d) => d > today)
        .sort()[0] ?? null,
    [servicesQuery.data, today],
  )
  const untilNext = nextServiceDay ? Math.round((Date.parse(nextServiceDay) - Date.parse(today)) / 86_400_000) - 1 : null
  const days = celebrationDays(settings.weeks, untilNext)

  const occasions = useMemo(
    () =>
      upcomingCelebrations(peopleQuery.data ?? [], today, days, couplesQuery.data ?? []).filter(
        (o) => (o.kind === 'birthday' ? settings.birthdays : settings.anniversaries),
      ),
    [peopleQuery.data, couplesQuery.data, today, days, settings.birthdays, settings.anniversaries],
  )

  const myId = session?.user.id
  const queryClient = useQueryClient()
  // Today's wishes (0342), asked only when something here is today.
  const anyToday = occasions.some((o) => o.daysAway === 0)
  const wishesQuery = useQuery({ queryKey: WISHES_KEY, queryFn: fetchWishesToday, enabled: anyToday && !!myId })
  const wishRows: WishRow[] = wishesQuery.data ?? []
  const [burst, setBurst] = useState<Occasion['kind'] | null>(null)
  const endBurst = useCallback(() => setBurst(null), [])
  const wish = useMutation({
    mutationFn: (o: Occasion) => sendWish(o.kind, o.personId),
    onMutate: (o) => {
      // Said at once, and the page fills: the database answers the count after.
      setBurst(o.kind)
      queryClient.setQueryData<WishRow[]>(WISHES_KEY, (rows = []) => {
        const them = o.couple ? [...o.couple.ids] : [o.personId]
        const at = rows.findIndex((r) => r.kind === o.kind && (r.people ?? []).some((id) => them.includes(id)))
        if (at < 0) return [...rows, { kind: o.kind, people: them, count: 1, mine: true }]
        return rows.map((r, i) => (i === at ? { ...r, count: r.mine ? r.count : r.count + 1, mine: true } : r))
      })
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: WISHES_KEY }),
  })

  if (occasions.length === 0) return null
  const shown = occasions.slice(0, settings.limit)
  const more = occasions.length - shown.length
  const title =
    settings.birthdays && settings.anniversaries
      ? 'Celebrations'
      : settings.birthdays
        ? 'Birthdays'
        : 'Anniversaries'
  /*
   * More than a week ahead, a week at a time, each under its own heading
   * (the Owner, 13 December 2026: "if it's multiple weeks, then group by
   * week instead of showing everything at one go and saying 2 weeks").
   */
  const byWeek = settings.weeks >= 2
  const weeks = byWeek ? celebrationWeeks(shown, today, untilNext, settings.weeks) : [{ label: '', from: today, to: today, items: shown }]

  // A card each, so each rises with its own: balloons and cakes in one, hearts in the other.
  const kindsOf = (items: Occasion[]) =>
    (['birthday', 'anniversary'] as const)
      .map((kind) => ({ kind, items: items.filter((o) => o.kind === kind) }))
      .filter((g) => g.items.length > 0)

  // Folded on the Dashboard: whoever's day it is today, or who is next and when.
  const onTheDay = occasions.filter((o) => o.daysAway === 0)
  const lead = onTheDay.length > 0 ? onTheDay : occasions.slice(0, 1)
  const leadWords = onTheDay.length > 0 ? `${lead.map((o) => o.name).join(' and ')} today` : `${lead[0].name}, ${whenLabel(lead[0].daysAway).toLowerCase()}`
  const others = occasions.length - lead.length
  const summary = `${leadWords}${others > 0 ? ` · ${others} more` : ''}`

  return (
    <DashboardFold title={title} summary={summary} icon={CakeIcon}>
    <SectionPanel
      title={title}
      icon={CakeIcon}
      iconWrap={(badge) => <FoldHandle>{badge}</FoldHandle>}
      className={className}
      aside={
        // Weeks say it under their own headings.
        byWeek ? undefined : (
          <span className="font-mono text-label-sm text-on-surface-variant">{settings.weeks === 0 ? 'Today' : 'This week'}</span>
        )
      }
    >
      <div className={`flex flex-col ${byWeek ? 'gap-5' : 'gap-3'}`}>
        {weeks.map((week) => {
          const groups = kindsOf(week.items)
          return (
            <div key={week.from} className="flex flex-col gap-3">
              {byWeek && (
                <h3 className="flex flex-wrap items-baseline justify-between gap-x-3 border-b border-outline-variant pb-1.5">
                  <span className="text-label-md font-semibold text-on-surface">{week.label}</span>
                  <span className="font-mono text-label-sm text-on-surface-variant">{weekRange(week.from, week.to)}</span>
                </h3>
              )}
        {groups.map(({ kind, items }) => {
          const label = kind === 'birthday' ? 'Birthdays' : 'Anniversaries'
          // What rises behind a card stops once you have wished everybody in it today.
          const toWish = items.filter((o) => mayWish(o, myId))
          const allWished = toWish.length > 0 && toWish.every((o) => wishesFor(o, wishRows).mine)
          const rises = settings.float && !allWished
          return (
            <section
              key={kind}
              aria-label={byWeek ? `${label}, ${week.label.toLowerCase()}` : label}
              // Not a card of its own: a box in a box in the panel, each with its own edge and its own
              // gap, was the third frame round one name. It only holds what rises behind its rows.
              // Out into the panel's padding by as much as a row is padded (it clips, so the list inside
              // cannot reach past it), so a row's icon is under the panel's own and the day's tint
              // reaches past both edges evenly.
              className="relative isolate -mx-2 overflow-hidden rounded-[var(--radius-row)]"
            >
              {rises && <FloatingCelebration birthdays={kind === 'birthday'} anniversaries={kind === 'anniversary'} />}
              {groups.length > 1 && (
                <p className="flex items-center gap-2 px-2 font-mono text-label-sm text-on-surface-variant">
                  {kind === 'birthday' ? (
                    <CakeIcon aria-hidden="true" width={13} height={13} />
                  ) : (
                    <HeartIcon aria-hidden="true" width={13} height={13} />
                  )}
                  {label}
                </p>
              )}
              <ul aria-label={byWeek ? `${label}, ${week.label.toLowerCase()}` : label} className={`flex flex-col ${groups.length > 1 ? 'mt-1' : ''}`}>
                {items.map((o) => (
                  <OccasionRow
                    key={o.id}
                    occasion={o}
                    isMe={!!myId && (o.personId === myId || !!o.couple?.ids.includes(myId))}
                    ages={settings.ages}
                    seesAges={seesAges}
                    wishes={wishesFor(o, wishRows)}
                    canWish={mayWish(o, myId)}
                    wishing={wish.isPending}
                    onWish={() => wish.mutate(o)}
                    dayOnly={byWeek}
                  />
                ))}
              </ul>
            </section>
          )
        })}
            </div>
          )
        })}
      </div>
      {more > 0 &&
        (canOpen('/events') ? (
          <Link to="/events" className="mt-2 inline-block text-label-md text-accent-blue-soft hover:underline">
            +{more} more on the Calendar
          </Link>
        ) : (
          <p className="mt-2 font-mono text-label-sm text-on-surface-variant">+{more} more</p>
        ))}
      {burst && <WishBurst kind={burst} onDone={endBurst} />}
    </SectionPanel>
    </DashboardFold>
  )
}
