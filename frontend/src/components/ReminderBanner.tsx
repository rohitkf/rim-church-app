import { useId, useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { supabase } from '../lib/supabaseClient'
import { useAuth } from '../auth/AuthContext'
import { usePermissions } from '../lib/usePermissions'
import { useErrorText } from '../lib/useErrorText'
import { showToast } from '../lib/toast'
import { ActionButton, IconBadge, Pill } from './Surface'
import { Chevron } from './Collapsible'
import { BellIcon } from './icons'
import { REMINDERS_KEY, fetchOpenRequests, readWaitingOpen, remindersByPage, toReminders, writeWaitingOpen, type Reminder } from '../lib/reminders'
import { Named } from './Named'
import { ClockInRequests } from './ClockInRequests'
import { FamilyRequests } from './FamilyCard'
import { defaultNavLabel, useNavNames } from '../lib/navNames'

export type ReminderTone = 'accent' | 'warning' | 'neutral'

const TONE: Record<ReminderTone, string> = {
  accent:
    'bg-[color-mix(in_oklab,var(--color-accent-blue)_9%,var(--color-surface-lowest))] shadow-[inset_0_0_0_1px_color-mix(in_oklab,var(--color-accent-blue)_26%,transparent)]',
  warning:
    'bg-[color-mix(in_oklab,var(--color-accent-orange)_9%,var(--color-surface-lowest))] shadow-[inset_0_0_0_1px_color-mix(in_oklab,var(--color-accent-orange)_26%,transparent)]',
  neutral: 'bg-surface-lowest hairline',
}

/**
 * One thing somebody has been asked to do, kept in sight until it is done.
 *
 * Reusable on purpose: it takes the words and, if there is one, the place
 * to go, and nothing about what kind of request it is. A poll, an
 * availability answer, a mention, or anything added later all look the
 * same here — what they say and where they lead is lib/reminders.ts.
 */
export function ReminderBanner({
  eyebrow,
  title,
  detail,
  day,
  teams = [],
  href,
  actionLabel = 'Open',
  tone = 'accent',
  onOpen,
  children,
}: {
  eyebrow: string
  title: string
  detail?: string
  /** The day it is about. Drawn as the strongest thing after the title: it is what tells two asks apart. */
  day?: string
  /** The teams it is asked for, each a tag in the banner's own colour. */
  teams?: string[]
  /** Where the button goes; without one the banner only informs. */
  href?: string
  actionLabel?: string
  tone?: ReminderTone
  /** Runs as the link is followed — for a request that is done by opening it. */
  onOpen?: () => void
  /** More buttons, after the link. */
  children?: ReactNode
}) {
  return (
    <div
      role="note"
      className={`flex flex-wrap items-center gap-3 rounded-[var(--radius-row)] px-4 py-3 ${TONE[tone]}`}
    >
      {/* The button goes under the words only where it would leave them no room. */}
      <div className="min-w-0 flex-1 basis-40">
        <p className="text-label-sm font-medium text-on-surface-variant">{eyebrow}</p>
        <p className="mt-0.5 line-clamp-2 break-words text-body-sm font-medium text-on-surface"><Named text={title} /></p>
        {(day || teams.length > 0) && (
          <p className="mt-1.5 flex flex-wrap items-center gap-1.5">
            {day && <Pill tone="solid">{day}</Pill>}
            {teams.length > 0 && <span className="text-label-sm text-on-surface-variant">for</span>}
            {teams.map((t) => (
              <Pill key={t} tone={tone === 'warning' ? 'orange' : tone === 'accent' ? 'blue' : 'neutral'}>
                {t}
              </Pill>
            ))}
          </p>
        )}
        {detail && <p className="mt-1.5 text-label-sm text-on-surface-variant"><Named text={detail} /></p>}
      </div>
      {(href || children) && (
        <div className="flex flex-wrap items-center gap-2">
          {href && (
            <Link
              to={href}
              onClick={onOpen}
              className="tap inline-flex shrink-0 items-center justify-center rounded-full bg-primary px-4 py-2 text-label-md font-semibold text-on-primary hover:opacity-90"
            >
              {actionLabel}
            </Link>
          )}
          {children}
        </div>
      )}
    </div>
  )
}

/** What is answered where it stands: the kind's own list, with its own buttons, in place of a line that leads to it.
    Those lines are drawn if the list cannot be read. */
const PANELS: Record<string, (lines: ReactNode) => ReactNode> = {
  clock_in_request: (lines) => <ClockInRequests otherwise={lines} />,
  family_request: (lines) => <FamilyRequests otherwise={lines} />,
}

/**
 * The dashboard's reminders: everything waiting on the signed-in person,
 * soonest due first. Nothing at all when nothing is waiting. Not one of the
 * tiles (the Owner, 26 December 2026: "properly visible"): it starts open,
 * and shut it is a red bar saying how many and the first of them (28
 * December 2026: "when collapsed, have it with a red accent suggesting
 * urgency"). Shut stays shut on this device until it is opened.
 *
 * With more than one page's worth waiting, each page has its own heading.
 */
export function DashboardReminders({ className = '' }: { className?: string }) {
  const { session, viewAs, ledDepartmentIds, isAdmin } = useAuth()
  const names = useNavNames()
  const { can } = usePermissions()
  const myId = session?.user.id
  const queryClient = useQueryClient()
  const errorText = useErrorText()
  /** The reminder being answered from here, until it has been. */
  const [answering, setAnswering] = useState<string | null>(null)
  const [open, setOpen] = useState(readWaitingOpen)
  const listId = useId()
  const query = useQuery({
    queryKey: [...REMINDERS_KEY, myId],
    queryFn: fetchOpenRequests,
    enabled: !!myId,
    refetchInterval: 60_000,
  })
  // "Closes in 3 hours" as of the last fetch, which is every minute.
  const reminders = toReminders(query.data ?? [], query.dataUpdatedAt).filter(
    (r) => !viewAs || !r.takes || (r.takes === 'leads' ? ledDepartmentIds.length > 0 : r.takes === 'admin' ? isAdmin : can(r.takes, { anyTeam: true })),
  )
  if (reminders.length === 0) return null

  // Some requests are done once looked at, a mention among them: the same
  // as opening it from the bell, which marks it read.
  const markRead = (type: string, refId: string | null) => {
    if (!refId || !myId) return
    void supabase
      .from('notifications')
      .update({ read_boolean: true })
      .eq('user_id', myId)
      .eq('type', type)
      .eq('reference_id', refId)
      .then(() => {
        void queryClient.invalidateQueries({ queryKey: REMINDERS_KEY })
        void queryClient.invalidateQueries({ queryKey: ['notifications'] })
      })
  }

  const answer = async (r: Reminder, a: NonNullable<Reminder['answers']>[number]) => {
    if (!r.refId) return
    setAnswering(r.key)
    try {
      await a.run(r.refId)
      showToast(a.said)
      // Its button goes with it: the keyboard is put somewhere that stays.
      document.getElementById('waiting-on-you')?.focus()
    } catch (err) {
      showToast(errorText(err, 'That was not saved. Try again.'), 'error', 6000)
    } finally {
      await queryClient.invalidateQueries({ queryKey: REMINDERS_KEY })
      setAnswering(null)
    }
  }

  const pages = remindersByPage(reminders)

  const line = (r: Reminder) => (
    <li key={r.key}>
      <ReminderBanner
        eyebrow={r.eyebrow}
        title={r.title}
        detail={r.detail}
        day={r.day}
        teams={r.teams}
        href={r.href}
        actionLabel={r.actionLabel}
        tone={r.tone}
        onOpen={r.readsOnOpen ? () => markRead(r.readsOnOpen!, r.refId) : undefined}
      >
        {r.answers?.map((a) => (
          <ActionButton key={a.label} tone="quiet" disabled={answering === r.key} onClick={() => void answer(r, a)}>
            {a.label}
          </ActionButton>
        ))}
      </ReminderBanner>
    </li>
  )

  return (
    <section aria-labelledby="waiting-on-you" className={className}>
      <div
        className={`relative flex items-center gap-3 rounded-[var(--radius-row)] ${
          open
            ? 'mb-3'
            : 'bg-[color-mix(in_oklab,var(--color-accent-red)_10%,var(--color-surface-lowest))] px-4 py-3 shadow-[inset_0_0_0_1px_color-mix(in_oklab,var(--color-accent-red)_38%,transparent)]'
        }`}
      >
        <IconBadge icon={BellIcon} tone={open ? 'blue' : 'red'} size="sm" />
        <div className="min-w-0 flex-1">
          <h2 id="waiting-on-you" tabIndex={-1} className="outline-none text-headline-sm text-on-surface">
            {/* The whole bar is the button's. */}
            <button
              type="button"
              aria-expanded={open}
              aria-controls={open ? listId : undefined}
              aria-describedby={open ? undefined : `${listId}-first`}
              onClick={() => {
                writeWaitingOpen(!open)
                setOpen(!open)
              }}
              className="tap text-left after:absolute after:inset-0 after:rounded-[var(--radius-row)] after:content-['']"
            >
              Waiting on you
            </button>
          </h2>
          {!open && (
            <p id={`${listId}-first`} className="line-clamp-2 text-body-sm text-on-surface [overflow-wrap:anywhere]">
              <span className="font-semibold text-accent-red-soft">{reminders.length === 1 ? '1 thing' : `${reminders.length} things`}</span>
              {reminders.length === 1 ? ': ' : ', first: '}
              {reminders[0].title}
            </p>
          )}
        </div>
        <span className="text-body-lg">
          <Chevron open={open} />
        </span>
      </div>
      {open && (
        <div id={listId} className="flex flex-col gap-5">
          {pages.map(({ page, items }) => {
            const name = names[page] ?? defaultNavLabel(page) ?? 'Other'
            const kinds = [...new Set(items.map((r) => r.kind))]
            return (
              <div key={page} role={pages.length > 1 ? 'group' : undefined} aria-label={pages.length > 1 ? name : undefined}>
                {pages.length > 1 && (
                  <h3 className="mb-2 flex items-baseline gap-2 text-body-md font-semibold text-on-surface">
                    {name}
                    <span className="font-mono text-label-sm tabular-nums text-on-surface-variant">{items.length}</span>
                  </h3>
                )}
                <ul className="flex flex-col gap-2">
                  {kinds.filter((k) => PANELS[k]).map((k) => <li key={k}>{PANELS[k](<ul className="flex flex-col gap-2">{items.filter((r) => r.kind === k).map(line)}</ul>)}</li>)}
                  {items.filter((r) => !PANELS[r.kind]).map(line)}
                </ul>
              </div>
            )
          })}
        </div>
      )}
    </section>
  )
}
