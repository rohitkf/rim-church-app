import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'
import { useAppSettings } from '../lib/appSettings'
import { MY_CLOCK_IN_KEY, churchClock, clockInPhase, fetchMyClockIn } from '../lib/clockIn'
import {
  TEAM_ARRIVALS_KEY,
  arrivalWords,
  cardShows,
  choicesWith,
  clockInSize,
  fetchTeamArrivals,
  orderPeople,
  sayOnMyWay,
  teamsFor,
  type ArrivalTeam,
  type Say,
} from '../lib/onMyWay'
import { estimateFromHere, estimateWords, type Estimate } from '../lib/onMyWayEstimate'
import { useErrorText } from '../lib/useErrorText'
import { useMyTeams } from '../lib/useMyTeams'
import { useNow } from '../lib/useNow'
import { usePageAccess } from '../lib/usePageAccess'
import { ClockInPanel } from './ClockInPanel'
import { useConfirmAction } from './ConfirmAction'
import { ActionButton, IconBadge, Pill, Tile } from './Surface'
import { TeamMark } from './TeamMark'
import { MapPinIcon, UsersIcon } from './icons'
import { DashboardFold, FoldHandle } from './DashboardFold'
import { Named } from './Named'

/**
 * Who is here, and who is on the way (0337, lib/onMyWay).
 *
 * On a service day, from a couple of hours before a team is called: that
 * team, name by name, as here, about when, can't make it, or no word. And
 * for somebody due in who has not clocked in, the way to say which they
 * are — a number of minutes, worked out from where their phone is if they
 * ask for that, or chosen. The number is what is kept; where they are is
 * read once to work it out, and is not.
 *
 * Clock in is inside it (29 November 2026): the other answer to the same
 * question, sized by what the person has said (lib/onMyWay `clockInSize`)
 * — beside On my way before a word, small under "about 07:41", big when
 * they are likely at the door. When the card is not showing, Clock in is
 * drawn on its own, as it always was.
 */
export function OnMyWayCard({ className = '' }: { className?: string }) {
  const { session, viewAs } = useAuth()
  const myId = session?.user.id
  const settings = useAppSettings()
  const { teamIds } = useMyTeams()
  const { canOpen } = usePageAccess()
  const queryClient = useQueryClient()
  const errorText = useErrorText()
  const now = useNow(15_000)
  const { ask, dialog } = useConfirmAction()

  const query = useQuery({
    queryKey: [...TEAM_ARRIVALS_KEY, myId],
    queryFn: fetchTeamArrivals,
    enabled: !!myId && settings.clock_in_on_my_way,
    // Somebody arriving, or saying they are late, is news within the half-minute.
    refetchInterval: 30_000,
    refetchOnWindowFocus: true,
  })
  const data = query.data
  // The same answer the Clock in button reads (one request between them): whether it can be pressed now.
  const clockQuery = useQuery({
    queryKey: [...MY_CLOCK_IN_KEY, myId],
    queryFn: fetchMyClockIn,
    enabled: !!myId,
    refetchInterval: 60_000,
    refetchOnWindowFocus: true,
  })
  // Your own teams. Every team is the On my way page's (0338), a link away for whoever may open it.
  const teams = teamsFor(data, { seesAll: false, teamIds, previewing: !!viewAs })

  const [choosing, setChoosing] = useState(false)
  const [minutes, setMinutes] = useState<number | null>(null)
  const [estimate, setEstimate] = useState<Estimate | null>(null)
  const [finding, setFinding] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const say = useMutation({
    mutationFn: (what: Say) => sayOnMyWay(what),
    onSuccess: async () => {
      setError(null)
      setChoosing(false)
      setEstimate(null)
      setMinutes(null)
      await queryClient.invalidateQueries({ queryKey: TEAM_ARRIVALS_KEY })
    },
    onError: (err: unknown) => setError(errorText(err, 'Could not tell your team. Try again.')),
  })

  // Not drawn until it is known whether Clock in goes inside it, so the button does not jump.
  if (query.isLoading) return null
  // Clock in on its own is never folded: it is the one thing to press on arrival. Across the
  // Dashboard's grid when it is in one.
  if (!data || !cardShows(data, teams, now)) return <ClockInPanel className={`col-span-full ${className}`} />

  const clock = (iso: string) => churchClock(iso, settings.timezone)
  // Theirs to say: due in today, and not in yet.
  const mayPressOnMyWay = data.due && !data.clocked
  const estimated = estimate?.at === 'away' ? estimate.minutes : null
  const clockOpen = clockInPhase(clockQuery.data, now) === 'open' && !!clockQuery.data?.place_set
  const size = clockInSize(data, now)
  // Nothing said yet, Clock in open: the two side by side, or Clock in first once the call time has come.
  const paired = mayPressOnMyWay && clockOpen && !choosing && !data.word && size === 'paired'
  const late = mayPressOnMyWay && clockOpen && !choosing && !data.word && size === 'big'

  async function workItOut() {
    setFinding(true)
    const found = await estimateFromHere()
    setFinding(false)
    setEstimate(found)
    if (found.at === 'away') setMinutes(found.minutes)
  }

  function cantMakeIt() {
    ask({
      title: 'Tell your team you can’t make it?',
      body: 'Your team sees it beside your name, and its Head is told straight away. You can change it if you can come after all.',
      confirmLabel: 'Tell them',
      cancelLabel: 'Not now',
      onConfirm: () => say.mutate({ word: 'not_coming' }),
    })
  }

  // When you clocked in, under your own name, all day (the Owner: "I don't see when i clocked in anymore").
  // Yours only: when anybody else arrived stays the Clock In page's.
  const mine = clockQuery.data?.clocked_at
  const myLine = mine
    ? `Clocked in at ${clock(mine)}${clockQuery.data?.method === 'added' ? ' · added by an Admin' : clockQuery.data?.method === 'request' ? ' · by request' : ''}`
    : null

  const here = teams.reduce((n, t) => n + t.people.filter((p) => p.state === 'here').length, 0)
  const expected = teams.reduce((n, t) => n + t.people.length, 0)

  // Folded on the Dashboard it says the count; it opens by itself when it needs you:
  // Clock in open and you not in, or due today and nothing said to your team yet.
  const clockNeeded = clockOpen && !mine
  const sayNeeded = mayPressOnMyWay && !data.word
  const summary = clockNeeded
    ? `Clock in is open · ${here} of ${expected} in`
    : sayNeeded
      ? `${here} of ${expected} in · tell your team when you’ll be there`
      : myLine ?? `${here} of ${expected} in so far`

  return (
    <DashboardFold title="Who is here" summary={summary} icon={UsersIcon} attention={clockNeeded || sayNeeded} tour="clock-in">
    <section aria-label="Who is here" data-tour="on-my-way" className={className}>
      <Tile padded={false} className="overflow-hidden px-5 py-5 sm:px-7 sm:py-6">
        <div className="flex items-start gap-3">
          <FoldHandle>
            <IconBadge icon={UsersIcon} tone="blue" />
          </FoldHandle>
          <div className="min-w-0 flex-1">
            <h2 className="text-headline-sm text-on-surface">Who is here</h2>
            <p className="mt-0.5 text-body-sm text-on-surface-variant">
              {here} of {expected} in so far
            </p>
          </div>
          {canOpen('/on-my-way') && (
            <Link to="/on-my-way" className="tap shrink-0 text-label-md font-medium text-accent-blue-soft">
              Every team
            </Link>
          )}
        </div>

        {late || paired ? (
          <>
        <ClockInPanel
          inCard
          className="mt-4"
          size={paired ? 'paired' : size === 'big' && !choosing ? 'big' : mayPressOnMyWay ? 'small' : 'big'}
          beside={
            paired ? (
              <button
                type="button"
                onClick={() => setChoosing(true)}
                className="tap flex h-full w-full min-w-0 flex-col items-center justify-center gap-0.5 rounded-[var(--radius-row)] bg-[color-mix(in_oklab,var(--color-accent-blue)_18%,transparent)] px-3 py-3 text-center text-accent-blue-soft hairline"
              >
                <span className="text-body-md font-semibold">On my way</span>
                <span className="text-label-sm opacity-90">Tell your team</span>
              </button>
            ) : undefined
          }
        />
        {paired && (
          <div className="mt-2 flex justify-center">
            <ActionButton size="sm" tone="ghost" onClick={() => cantMakeIt()}>
              Can’t make it
            </ActionButton>
          </div>
        )}
        {paired && error && (
          <p role="alert" className="mt-2 text-center text-label-md text-error">
            {error}
          </p>
        )}
        {mayPressOnMyWay && !paired && (
          <div className="mt-4 rounded-[var(--radius-row)] bg-surface-container px-4 py-3">
            {!choosing ? (
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <p role="status" className="min-w-0 text-body-sm text-on-surface">
                  {data.word === 'coming' && data.eta_at ? (
                    <>
                      You told your team: about <span className="font-mono tabular-nums">{clock(data.eta_at)}</span>.
                    </>
                  ) : data.word === 'not_coming' ? (
                    'You told your team you can’t make it.'
                  ) : late ? (
                    'Running late? Tell your team.'
                  ) : (
                    'Not there yet? Tell your team when you will be.'
                  )}
                </p>
                <div className="flex shrink-0 flex-wrap gap-2">
                  {data.word ? (
                    <ActionButton size="sm" tone="quiet" onClick={() => setChoosing(true)}>
                      Change
                    </ActionButton>
                  ) : (
                    <>
                      <ActionButton size="sm" tone="accent-quiet" onClick={() => setChoosing(true)}>
                        On my way
                      </ActionButton>
                      <ActionButton size="sm" tone="quiet" onClick={() => cantMakeIt()}>
                        Can’t make it
                      </ActionButton>
                    </>
                  )}
                </div>
              </div>
            ) : (
              <div>
                <p id="on-my-way-how-long" className="text-body-sm font-medium text-on-surface">
                  How long will you be?
                </p>
                <div role="radiogroup" aria-labelledby="on-my-way-how-long" className="mt-2 flex flex-wrap gap-2">
                  {choicesWith(estimated).map((choice) => {
                    const on = minutes === choice
                    return (
                      <button
                        key={choice}
                        type="button"
                        role="radio"
                        aria-checked={on}
                        onClick={() => setMinutes(choice)}
                        className={`tap rounded-full px-3.5 py-1.5 font-mono text-label-md tabular-nums transition-colors ${
                          on ? 'bg-primary text-on-primary' : 'bg-raised-strong text-on-surface hairline-strong'
                        }`}
                      >
                        {choice} min
                      </button>
                    )
                  })}
                </div>
                <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1.5">
                  <ActionButton size="sm" tone="quiet" onClick={() => void workItOut()} disabled={finding}>
                    <MapPinIcon className="size-4" />
                    {finding ? 'Finding you…' : 'Work it out from where I am'}
                  </ActionButton>
                  <p className="min-w-0 text-label-md text-on-surface-variant" role="status">
                    {estimate ? estimateWords(estimate) : 'Where you are is used once to work it out, and is not kept.'}
                  </p>
                </div>
                {minutes !== null && (
                  <p className="mt-3 text-body-sm text-on-surface">
                    Your team will see: about{' '}
                    <span className="font-mono tabular-nums">{clock(new Date(now + minutes * 60_000).toISOString())}</span>.
                  </p>
                )}
                <div className="mt-3 flex flex-wrap gap-2">
                  <ActionButton
                    size="sm"
                    tone="primary"
                    disabled={minutes === null || say.isPending}
                    onClick={() => minutes !== null && say.mutate({ word: 'coming', minutes, how: minutes === estimated ? 'estimate' : 'chosen' })}
                  >
                    Tell my team
                  </ActionButton>
                  {data.word !== 'not_coming' && (
                    <ActionButton size="sm" tone="quiet" disabled={say.isPending} onClick={() => cantMakeIt()}>
                      Can’t make it
                    </ActionButton>
                  )}
                  <ActionButton
                    size="sm"
                    tone="ghost"
                    onClick={() => {
                      setChoosing(false)
                      setEstimate(null)
                      setMinutes(null)
                      setError(null)
                    }}
                  >
                    Cancel
                  </ActionButton>
                </div>
              </div>
            )}
            {error && (
              <p role="alert" className="mt-2 text-label-md text-error">
                {error}
              </p>
            )}
          </div>
        )}

          </>
        ) : (
          <>
        {mayPressOnMyWay && !paired && (
          <div className="mt-4 rounded-[var(--radius-row)] bg-surface-container px-4 py-3">
            {!choosing ? (
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <p role="status" className="min-w-0 text-body-sm text-on-surface">
                  {data.word === 'coming' && data.eta_at ? (
                    <>
                      You told your team: about <span className="font-mono tabular-nums">{clock(data.eta_at)}</span>.
                    </>
                  ) : data.word === 'not_coming' ? (
                    'You told your team you can’t make it.'
                  ) : late ? (
                    'Running late? Tell your team.'
                  ) : (
                    'Not there yet? Tell your team when you will be.'
                  )}
                </p>
                <div className="flex shrink-0 flex-wrap gap-2">
                  {data.word ? (
                    <ActionButton size="sm" tone="quiet" onClick={() => setChoosing(true)}>
                      Change
                    </ActionButton>
                  ) : (
                    <>
                      <ActionButton size="sm" tone="accent-quiet" onClick={() => setChoosing(true)}>
                        On my way
                      </ActionButton>
                      <ActionButton size="sm" tone="quiet" onClick={() => cantMakeIt()}>
                        Can’t make it
                      </ActionButton>
                    </>
                  )}
                </div>
              </div>
            ) : (
              <div>
                <p id="on-my-way-how-long" className="text-body-sm font-medium text-on-surface">
                  How long will you be?
                </p>
                <div role="radiogroup" aria-labelledby="on-my-way-how-long" className="mt-2 flex flex-wrap gap-2">
                  {choicesWith(estimated).map((choice) => {
                    const on = minutes === choice
                    return (
                      <button
                        key={choice}
                        type="button"
                        role="radio"
                        aria-checked={on}
                        onClick={() => setMinutes(choice)}
                        className={`tap rounded-full px-3.5 py-1.5 font-mono text-label-md tabular-nums transition-colors ${
                          on ? 'bg-primary text-on-primary' : 'bg-raised-strong text-on-surface hairline-strong'
                        }`}
                      >
                        {choice} min
                      </button>
                    )
                  })}
                </div>
                <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1.5">
                  <ActionButton size="sm" tone="quiet" onClick={() => void workItOut()} disabled={finding}>
                    <MapPinIcon className="size-4" />
                    {finding ? 'Finding you…' : 'Work it out from where I am'}
                  </ActionButton>
                  <p className="min-w-0 text-label-md text-on-surface-variant" role="status">
                    {estimate ? estimateWords(estimate) : 'Where you are is used once to work it out, and is not kept.'}
                  </p>
                </div>
                {minutes !== null && (
                  <p className="mt-3 text-body-sm text-on-surface">
                    Your team will see: about{' '}
                    <span className="font-mono tabular-nums">{clock(new Date(now + minutes * 60_000).toISOString())}</span>.
                  </p>
                )}
                <div className="mt-3 flex flex-wrap gap-2">
                  <ActionButton
                    size="sm"
                    tone="primary"
                    disabled={minutes === null || say.isPending}
                    onClick={() => minutes !== null && say.mutate({ word: 'coming', minutes, how: minutes === estimated ? 'estimate' : 'chosen' })}
                  >
                    Tell my team
                  </ActionButton>
                  {data.word !== 'not_coming' && (
                    <ActionButton size="sm" tone="quiet" disabled={say.isPending} onClick={() => cantMakeIt()}>
                      Can’t make it
                    </ActionButton>
                  )}
                  <ActionButton
                    size="sm"
                    tone="ghost"
                    onClick={() => {
                      setChoosing(false)
                      setEstimate(null)
                      setMinutes(null)
                      setError(null)
                    }}
                  >
                    Cancel
                  </ActionButton>
                </div>
              </div>
            )}
            {error && (
              <p role="alert" className="mt-2 text-label-md text-error">
                {error}
              </p>
            )}
          </div>
        )}

        <ClockInPanel
          inCard
          className="mt-4"
          size={paired ? 'paired' : size === 'big' && !choosing ? 'big' : mayPressOnMyWay ? 'small' : 'big'}
          beside={
            paired ? (
              <button
                type="button"
                onClick={() => setChoosing(true)}
                className="tap flex h-full w-full min-w-0 flex-col items-center justify-center gap-0.5 rounded-[var(--radius-row)] bg-[color-mix(in_oklab,var(--color-accent-blue)_18%,transparent)] px-3 py-3 text-center text-accent-blue-soft hairline"
              >
                <span className="text-body-md font-semibold">On my way</span>
                <span className="text-label-sm opacity-90">Tell your team</span>
              </button>
            ) : undefined
          }
        />
          </>
        )}

        <ul className="mt-3 divide-y divide-border-subtle">
          {teams.map((team) => (
            <TeamRows
              key={team.id}
              team={team}
              myId={myId}
              now={now}
              clock={clock}
              shut={false}
              myLine={myLine}
            />
          ))}
        </ul>
      </Tile>
      {dialog}
    </section>
    </DashboardFold>
  )
}

/** One team, name by name, as the Dashboard and the On my way page both draw it. */
export function TeamRows({
  team,
  myId,
  now,
  clock,
  shut,
  onToggle,
  myLine = null,
}: {
  team: ArrivalTeam
  myId: string | undefined
  now: number
  clock: (iso: string) => string
  shut: boolean
  onToggle?: () => void
  /** Said under your own name, once you are in: when you clocked in. */
  myLine?: string | null
}) {
  const here = team.people.filter((p) => p.state === 'here').length
  const coming = team.people.filter((p) => p.state === 'coming').length
  const listId = `arrivals-${team.id}`
  return (
    <li className="min-w-0 py-3">
      {/* The name on a line of its own: beside the counts, on a phone, it was left a column one letter wide. */}
      <div className="flex items-start gap-2.5">
        <TeamMark color={team.color} className="mt-1" />
        <div className="min-w-0 flex-1">
          <h3 className="break-words text-body-md font-medium text-on-surface">{team.name}</h3>
          <p className="font-mono text-label-md tabular-nums text-on-surface-variant">
            called {clock(team.call_at)} · {here} of {team.people.length} here{coming > 0 ? ` · ${coming} on the way` : ''}
          </p>
        </div>
        {onToggle && (
          <ActionButton size="sm" tone="ghost" onClick={onToggle} aria-expanded={!shut} aria-controls={listId} aria-label={`${shut ? 'Show' : 'Hide'} ${team.name}`}>
            {shut ? 'Show' : 'Hide'}
          </ActionButton>
        )}
      </div>
      {!shut && (
        <ul id={listId} aria-label={`${team.name}: who is here`} className="mt-1.5 pl-[1.375rem]">
          {orderPeople(team.people).map((person) => {
            const words = arrivalWords(person, now, team.call_at, clock)
            const name = `${person.first_name} ${person.last_name}`.trim() || 'Somebody'
            return (
              <li key={person.id} className={`flex min-w-0 items-center gap-2.5 py-1.5 ${person.state === 'here' ? 'text-on-surface-variant' : 'text-on-surface'}`}>
                <span className="min-w-0 flex-1">
                  <span className="block break-words text-body-sm">
                    <Named text={name} />
                    {person.id === myId && <span className="text-on-surface-faint"> (you)</span>}
                  </span>
                  {/* Under the name, not beside the tag: three things on one line left a name two words tall on a phone. */}
                  {person.id === myId && person.state === 'here' && myLine ? (
                    <span className="block font-mono text-label-md tabular-nums text-on-surface-faint">{myLine}</span>
                  ) : (
                    words.detail && <span className="block text-label-md text-on-surface-faint">{words.detail}</span>
                  )}
                </span>
                <Pill tone={words.tone}>{words.label}</Pill>
              </li>
            )
          })}
        </ul>
      )}
    </li>
  )
}
