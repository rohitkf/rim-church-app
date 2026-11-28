import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'
import { useAppSettings } from '../lib/appSettings'
import { churchClock } from '../lib/clockIn'
import { todayIso } from '../lib/monthGrid'
import { relativeDay } from '../lib/myCallTimes'
import { MY_SESSIONS_KEY, PART_WORDS, byService, fetchMySessions, lengthWords, withWords } from '../lib/mySessions'
import { usePageAccess } from '../lib/usePageAccess'
import { IconBadge, Pill, Tile } from './Surface'
import { MicIcon } from './icons'

/**
 * The sessions this person is on, on their Dashboard (0339).
 *
 * Somebody put down to lead a session found out by opening the running
 * order and reading down it for their name. The Owner asked for it to be
 * here, "so that they are alerted and they know that they should be the
 * one leading for that session", with the note written for them alone
 * under it.
 *
 * Shown from the moment they are put on until the session is over, for
 * every service still to come: there is no "too early" to know. Above the
 * call time, which is the next thing they will want.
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
  const days = byService(query.data ?? [])
  if (days.length === 0) return null

  const today = todayIso()
  const count = days.reduce((n, d) => n + d.sessions.length, 0)
  const planner = canOpen('/service-planner')

  return (
    <section aria-label="Your sessions" data-tour="my-sessions" className={className}>
      <Tile tone="accent" padded={false} className="overflow-hidden px-5 py-5 sm:px-7 sm:py-6">
        <div className="flex items-start gap-3">
          <IconBadge icon={MicIcon} tone="blue" />
          <div className="min-w-0 flex-1">
            <h2 className="text-headline-sm text-on-surface">{count === 1 ? 'Your session' : 'Your sessions'}</h2>
            <p className="mt-0.5 text-body-sm text-on-surface-variant">You are on the running order. This is what you are down for.</p>
          </div>
        </div>

        <ul className="mt-3 divide-y divide-border-subtle">
          {days.map(({ service, sessions }) => (
            <li key={service.id} className="py-3" aria-label={`${relativeDay(service.date, today)}, ${service.service_type}`}>
              <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                <h3 className="min-w-0 break-words text-body-sm text-on-surface-variant">
                  <span className="font-medium text-on-surface">{relativeDay(service.date, today)}</span> · {service.service_type}
                </h3>
                {planner && (
                  <Link to={`/service-planner/${service.id}`} className="tap shrink-0 text-label-md font-medium text-accent-blue-soft">
                    Running order
                  </Link>
                )}
              </div>
              <ul className="mt-1.5 flex flex-col gap-3">
                {sessions.map((s) => {
                  const part = PART_WORDS[s.part]
                  const length = lengthWords(s.minutes)
                  const others = withWords(s)
                  return (
                    <li key={s.assignee_id} className="min-w-0">
                      <div className="flex items-start gap-3">
                        <div className="min-w-0 flex-1">
                          <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-body-md font-medium text-on-surface">
                            <span className="min-w-0 break-words">{s.session_name}</span>
                            {part.tag && <Pill tone={part.tone}>{part.tag}</Pill>}
                          </p>
                          {others && <p className="mt-0.5 break-words text-label-md text-on-surface-variant">{others}</p>}
                        </div>
                        <p className="shrink-0 text-right">
                          <span className="block font-mono text-headline-sm tabular-nums text-on-surface">{churchClock(s.starts_at, settings.timezone)}</span>
                          {length && <span className="block font-mono text-label-md tabular-nums text-on-surface-variant">{length}</span>}
                        </p>
                      </div>
                      {s.note && (
                        <p className="mt-1.5 text-body-sm text-on-surface-variant [overflow-wrap:anywhere]">
                          <span className="font-mono text-label-sm text-accent-teal-soft">Note</span> {s.note}
                        </p>
                      )}
                      {s.my_note && (
                        <div role="note" aria-label={`A note for you about ${s.session_name}`} className="mt-2 rounded-[var(--radius-row)] bg-surface-lowest px-3.5 py-2.5 hairline">
                          <p className="font-mono text-label-sm text-accent-blue-soft">For you</p>
                          <p className="mt-0.5 text-body-sm text-on-surface [overflow-wrap:anywhere]">{s.my_note}</p>
                          <p className="mt-1 text-label-sm text-on-surface-variant">Only you and whoever plans the service can see this.</p>
                        </div>
                      )}
                    </li>
                  )
                })}
              </ul>
            </li>
          ))}
        </ul>
      </Tile>
    </section>
  )
}
