import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'
import { useAppSettings, useDisplay } from '../lib/appSettings'
import { churchClock } from '../lib/clockIn'
import type { SessionsColour } from '../lib/display'
import { useServiceDay } from '../lib/useServiceDay'
import { relativeDay } from '../lib/myCallTimes'
import { MY_SESSIONS_KEY, fetchMySessions, groupByService, lengthWords, saysOf, withWords, type ShownSession } from '../lib/mySessions'
import { usePageAccess } from '../lib/usePageAccess'
import { IconBadge, Tile, type BadgeTone } from './Surface'
import { MicIcon } from './icons'
import { DashboardFold, FoldHandle } from './DashboardFold'

const SAYS_TONE = { blue: 'text-accent-blue-soft', orange: 'text-accent-orange-soft', indigo: 'text-accent-indigo-soft', teal: 'text-accent-teal-soft' } as const

/**
 * The colour the church chose for the card (Settings › Page by Page ›
 * Dashboard). `accent` sets the one variable the tile's own tint and each
 * service's heading both read; Plain sets none and is the neutral tile.
 * Written out in full: Tailwind only makes the classes it can read here.
 */
const LOOKS: Record<SessionsColour, { accent: string; badge: BadgeTone }> = {
  blue: { accent: '[--tile-accent:var(--color-accent-blue)]', badge: 'blue' },
  indigo: { accent: '[--tile-accent:var(--color-accent-indigo)]', badge: 'indigo' },
  teal: { accent: '[--tile-accent:var(--color-accent-teal)]', badge: 'teal' },
  green: { accent: '[--tile-accent:var(--color-accent-green)]', badge: 'green' },
  orange: { accent: '[--tile-accent:var(--color-accent-orange)]', badge: 'orange' },
  plain: { accent: '', badge: 'neutral' },
}

/**
 * The sessions this person is on, at the very top of their Dashboard
 * (0339, 0340).
 *
 * Somebody put down to lead a session found out by opening the running
 * order and reading down it for their name. The Owner asked for it to be
 * here, "so that they are alerted and they know that they should be the
 * one leading for that session", and then: "at very top, in a clean and
 * easy to understand manner", "not based on things like if they're in a
 * team or not".
 *
 * It is said service by service: "If person is assigned for multiple
 * sessions or services in a day, group by this leading thing based on
 * services. Make it distinguishable". So each service is a block of its
 * own, headed by its day and its name on a band of the card's colour,
 * with that person's sessions in it under one another: what they are on
 * it as, the session, its time. The day and the service are said once,
 * not on every row.
 *
 * Under a session, what they should do, if whoever plans the service
 * wrote that for them, or the service's template says it for whoever
 * takes that session (0341). With neither, there is no box.
 *
 * It asks nothing about teams or pages: the database answers for whoever
 * is signed in. Shown from the moment they are put on until the session
 * is over.
 *
 * Only the sessions the planner put them on: the rota no longer decides
 * who is on a session (0401), so a band member is not listed here for a
 * session they were not put on.
 */
export function MySessionsCard({ className = '' }: { className?: string }) {
  const { session } = useAuth()
  const myId = session?.user.id
  const settings = useAppSettings()
  const shown = useDisplay().sessions
  const look = LOOKS[shown.colour]
  // What the church chose to say about each session (Settings › Page by Page › Dashboard).
  const show = shown.show
  const { canOpen } = usePageAccess()

  const query = useQuery({
    queryKey: [...MY_SESSIONS_KEY, myId],
    queryFn: fetchMySessions,
    enabled: !!myId,
    refetchOnWindowFocus: true,
  })
  const sessions: ShownSession[] = query.data ?? []
  // The service's day: a service running past midnight is still today's until it is over (lib/useServiceDay).
  // Asked only once there is a session to date.
  const today = useServiceDay(sessions.length > 0)
  if (sessions.length === 0) return null

  const planner = show.link && canOpen('/service-planner')
  const services = groupByService(sessions)
  const coloured = look.accent !== ''

  // Folded on the Dashboard: the first of them, and how many more.
  const first = services[0]
  const summary = `${first.sessions[0].session_name}, ${relativeDay(first.service.date, today)}${sessions.length > 1 ? ` · ${sessions.length - 1} more` : ''}`

  return (
    <DashboardFold title={sessions.length === 1 ? 'Your session' : 'Your sessions'} summary={summary} icon={MicIcon} tour="my-sessions">
    <section aria-label="Your sessions" data-tour="my-sessions" className={className}>
      <Tile tone={coloured ? 'accent' : 'plain'} padded={false} className={`overflow-hidden px-4 py-5 sm:px-6 sm:py-6 ${look.accent}`}>
        <div className="flex items-center gap-3 px-1">
          <FoldHandle>
            <IconBadge icon={MicIcon} tone={look.badge} />
          </FoldHandle>
          <h2 className="min-w-0 flex-1 text-headline-sm text-on-surface">{sessions.length === 1 ? 'Your session' : 'Your sessions'}</h2>
        </div>

        <ul className="mt-4 flex flex-col gap-4">
          {services.map(({ service, sessions: mine }) => {
            const day = relativeDay(service.date, today)
            return (
              <li key={service.id} className="min-w-0">
                <section aria-label={`${service.service_type}, ${day}`} className="overflow-hidden rounded-[var(--radius-row)] bg-surface-lowest hairline">
                  {/* The service, said once: its day, its name, how many of its sessions are theirs. */}
                  <div className={`px-4 py-3 ${coloured ? 'bg-[color-mix(in_oklab,var(--tile-accent)_18%,var(--color-surface-lowest))]' : 'bg-surface-container'}`}>
                    <p className="font-mono text-label-md text-on-surface">
                      {day}
                      {mine.length > 1 && <span className="whitespace-nowrap text-on-surface-variant"> · {mine.length} sessions</span>}
                    </p>
                    <h3 className="mt-0.5 break-words text-headline-sm text-on-surface">{service.service_type}</h3>
                  </div>

                  <ul className="divide-y divide-border-subtle">
                    {mine.map((s) => {
                      const part = saysOf(s)
                      const others = show.others ? withWords(s) : null
                      const length = show.length ? lengthWords(s.minutes) : null
                      const detail = [length, others].filter(Boolean)
                      return (
                        <li key={s.assignee_id} aria-label={`${part.says} ${s.session_name}`} className="min-w-0 px-4 py-3.5">
                          <div className="flex items-start gap-3">
                            <div className="min-w-0 flex-1">
                              <p className={`font-mono text-label-md ${SAYS_TONE[part.tone]}`}>{part.says}</p>
                              <p className="mt-0.5 break-words text-headline-sm text-on-surface">{s.session_name}</p>
                            </div>
                            <p className="shrink-0 font-mono text-headline-sm tabular-nums text-on-surface">{churchClock(s.starts_at, settings.timezone)}</p>
                          </div>
                          {detail.length > 0 && (
                            <p className="mt-0.5 break-words text-label-md text-on-surface-variant">
                              {/* The length stays in one piece: "1 hr" on one line and "30 min" on the next reads as two things. */}
                              {detail.map((d, i) => (
                                <span key={d}>
                                  {i > 0 && ' · '}
                                  <span className={i === 0 && length ? 'whitespace-nowrap' : undefined}>{d}</span>
                                </span>
                              ))}
                            </p>
                          )}

                          {show.whatToDo && s.my_note && (
                            <div role="note" aria-label={`What to do in ${s.session_name}`} className="mt-3 rounded-[var(--radius-chip)] bg-surface-container px-3.5 py-3">
                              <p className="font-mono text-label-sm text-accent-blue-soft">What to do</p>
                              <p className="mt-1 whitespace-pre-line text-body-md text-on-surface [overflow-wrap:anywhere]">{s.my_note}</p>
                              <p className="mt-2 text-label-sm text-on-surface-variant">
                                {s.my_note_from === 'template'
                                  ? 'For whoever takes this session, from the service’s template.'
                                  : 'Only you and whoever plans the service can see this.'}
                              </p>
                            </div>
                          )}
                          {/* The session's own note (0316), as the running order labels it, its lines kept. */}
                          {show.note && s.note && (
                            <div role="note" aria-label={`Note on ${s.session_name}`} className="mt-2.5 min-w-0">
                              <p className="font-mono text-label-sm text-accent-teal-soft">
                                Note <span className="text-on-surface-faint">· for everyone on the running order</span>
                              </p>
                              <p className="mt-0.5 whitespace-pre-line text-body-sm text-on-surface [overflow-wrap:anywhere]">{s.note}</p>
                            </div>
                          )}
                        </li>
                      )
                    })}
                  </ul>
                  {planner && (
                    <div className="border-t border-border-subtle px-4 py-1">
                      <Link
                        to={`/service-planner/${service.id}`}
                        aria-label={`Open the running order of ${service.service_type}, ${day}`}
                        className="tap inline-flex items-center text-label-md font-medium text-accent-blue-soft"
                      >
                        Open the running order
                      </Link>
                    </div>
                  )}
                </section>
              </li>
            )
          })}
        </ul>
      </Tile>
    </section>
    </DashboardFold>
  )
}
