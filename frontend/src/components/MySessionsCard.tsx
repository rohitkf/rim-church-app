import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'
import { useAppSettings } from '../lib/appSettings'
import { churchClock } from '../lib/clockIn'
import { todayIso } from '../lib/monthGrid'
import { relativeDay } from '../lib/myCallTimes'
import { MY_SESSIONS_KEY, PART_WORDS, fetchMySessions, lengthWords, withWords } from '../lib/mySessions'
import { usePageAccess } from '../lib/usePageAccess'
import { IconBadge, Tile } from './Surface'
import { MicIcon } from './icons'

const SAYS_TONE = { blue: 'text-accent-blue-soft', orange: 'text-accent-orange-soft', indigo: 'text-accent-indigo-soft' } as const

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
 * So each session is said as a sentence would say it: you are leading
 * this, on this day at this time, in this service. Under it, what they
 * should do, if whoever plans the service wrote that for them, or the
 * service's template says it for whoever takes that session (0341). With
 * neither, there is no box.
 *
 * It asks nothing about teams or pages: the database answers for whoever
 * is signed in. Shown from the moment they are put on until the session
 * is over.
 */
export function MySessionsCard({ className = '' }: { className?: string }) {
  const { session } = useAuth()
  const myId = session?.user.id
  const settings = useAppSettings()
  const { canOpen } = usePageAccess()

  const query = useQuery({
    queryKey: [...MY_SESSIONS_KEY, myId],
    queryFn: fetchMySessions,
    enabled: !!myId,
    refetchOnWindowFocus: true,
  })
  const sessions = [...(query.data ?? [])].sort((a, b) => Date.parse(a.starts_at) - Date.parse(b.starts_at))
  if (sessions.length === 0) return null

  const today = todayIso()
  const planner = canOpen('/service-planner')

  return (
    <section aria-label="Your sessions" data-tour="my-sessions" className={className}>
      <Tile tone="accent" padded={false} className="overflow-hidden px-4 py-5 sm:px-6 sm:py-6">
        <div className="flex items-center gap-3 px-1">
          <IconBadge icon={MicIcon} tone="blue" />
          <h2 className="min-w-0 flex-1 text-headline-sm text-on-surface">{sessions.length === 1 ? 'Your session' : 'Your sessions'}</h2>
        </div>

        <ul className="mt-4 flex flex-col gap-3">
          {sessions.map((s) => {
            const part = PART_WORDS[s.part]
            const length = lengthWords(s.minutes)
            const others = withWords(s)
            const day = relativeDay(s.service.date, today)
            return (
              <li key={s.assignee_id} aria-label={`${part.says} ${s.session_name}`} className="min-w-0 rounded-[var(--radius-row)] bg-surface-lowest px-4 py-3.5 hairline">
                <p className={`font-mono text-label-md ${SAYS_TONE[part.tone]}`}>{part.says}</p>
                <div className="mt-0.5 flex items-start gap-3">
                  <h3 className="min-w-0 flex-1 break-words text-headline-sm text-on-surface">{s.session_name}</h3>
                  <p className="shrink-0 font-mono text-headline-sm tabular-nums text-on-surface">{churchClock(s.starts_at, settings.timezone)}</p>
                </div>
                <p className="mt-1 break-words text-body-sm text-on-surface-variant">
                  <span className="font-medium text-on-surface">{day}</span> · {s.service.service_type}
                  {/* The length stays in one piece: "1 hr" on one line and "30 min" on the next reads as two things. */}
                  {length && (
                    <>
                      {' · '}
                      <span className="whitespace-nowrap">{length}</span>
                    </>
                  )}
                </p>
                {others && <p className="mt-0.5 break-words text-label-md text-on-surface-variant">{others}</p>}

                {s.my_note && (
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
                {s.note && (
                  <p className="mt-2.5 text-body-sm text-on-surface-variant [overflow-wrap:anywhere]">
                    <span className="font-mono text-label-sm text-accent-teal-soft">Note for everyone</span> {s.note}
                  </p>
                )}
                {planner && (
                  <Link to={`/service-planner/${s.service.id}`} className="tap mt-2 inline-block text-label-md font-medium text-accent-blue-soft">
                    Open the running order
                  </Link>
                )}
              </li>
            )
          })}
        </ul>
      </Tile>
    </section>
  )
}
