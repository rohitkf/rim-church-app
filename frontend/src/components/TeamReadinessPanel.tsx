import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useState, type ReactNode } from 'react'
import { useAuth } from '../auth/AuthContext'
import { usePermissions } from '../lib/usePermissions'
import { useErrorText } from '../lib/useErrorText'
import {
  READINESS_KEY,
  mayMarkReady,
  servingTeams,
  setTeamReady,
  teamLights,
  type ReadinessRow,
} from '../lib/teamReadiness'
import { ReadyForService, ReadyLight } from './ReadyLight'
import { TeamMark } from './TeamMark'
import { ServiceCountdown } from './ServiceCountdown'
import { READER_LOCALE } from '../lib/readerLocale'
import { Named } from './Named'

type Assignment = { service_id: string; department_id: string; user_id: string; role_label: string }

/** "09:42" or "9:42 AM", in the clock the page is read on, as every other time in the app. */
function clock(iso: string): string {
  return new Date(iso).toLocaleTimeString(READER_LOCALE, { hour: 'numeric', minute: '2-digit' })
}

/**
 * Is each team ready for the service to start? At the top of a service
 * on the Checklists page: one light per team the rota has put on it, red
 * until somebody who runs that team today turns it green — its Team
 * Coordinator, its Head or Assisting Head, or an Admin. The switch is only
 * offered to them, and the database refuses anybody else (0110).
 *
 * Nobody turns one before the team's call time (0122), an Admin included
 * since 0374: the Owner alone is let through, and is told that nobody else
 * is. While any team is still waiting the panel counts down to the first.
 *
 * The Dashboard shows it too, inside a service's own card (`embedded`),
 * with how far each team has got through its checklist beside its light
 * (`progress`): the light is somebody's word that the team is ready, the
 * bar is the work behind the word.
 */
export function TeamReadinessPanel({
  serviceId,
  finished,
  assignments,
  departments,
  rows,
  windowFor,
  progress,
  progressOf = null,
  embedded = false,
  inset = false,
  countdown = true,
  action,
}: {
  serviceId: string
  finished: boolean
  assignments: Assignment[]
  departments: { id: string; name: string; color: string | null }[]
  rows: ReadinessRow[]
  /**
   * When each team may say it is ready: its call time on the day (0122),
   * the same window as its checklist. Left out, the switch is never held.
   * `early` is the Owner, let through before it (0374).
   */
  windowFor?: (departmentId: string) => { open: boolean; clock: string; opensAt?: string; early?: boolean }
  /**
   * How far each team is through its checklist, 0–100 (lib/readiness), by
   * team id. Given, every team gets a bar and the number; a team with no
   * checklist to do says so. Left out, there are no bars.
   */
  progress?: Map<string, { pct: number | null }>
  /** Which part of the list `progress` counts, in words, when it is not all of it (countedWords). */
  progressOf?: string | null
  /** Inside another card: no card of its own. */
  embedded?: boolean
  /** Inside a service's card (Checklists): a panel of its own, a step lighter than the card. */
  inset?: boolean
  /** Off where the page already says when the lights open (Checklists says it once, for the reminder too). */
  countdown?: boolean
  /** Something for the heading's end — a way to the Checklists page. */
  action?: ReactNode
}) {
  const { session, previewCoordinates } = useAuth()
  const { can } = usePermissions()
  const myId = session?.user.id
  const queryClient = useQueryClient()
  const errorText = useErrorText()
  const [error, setError] = useState<string | null>(null)

  const toggle = useMutation({
    mutationFn: (v: { departmentId: string; ready: boolean }) =>
      setTeamReady(serviceId, v.departmentId, v.ready),
    onSuccess: () => {
      setError(null)
      queryClient.invalidateQueries({ queryKey: READINESS_KEY })
    },
    onError: (err: unknown) => setError(errorText(err, 'Could not change that team’s light.')),
  })

  const teams = servingTeams(serviceId, assignments)
  if (teams.length === 0) return null
  const { lights, allReady } = teamLights(serviceId, teams, rows)
  const deptById = new Map(departments.map((d) => [d.id, d]))
  const readyCount = lights.filter((l) => l.ready).length
  // The first call time still to come among these teams: what the countdown runs to.
  const waiting = finished
    ? []
    : lights.flatMap((l) => {
        const g = windowFor?.(l.departmentId)
        return g && g.opensAt && (!g.open || g.early) ? [g] : []
      })
  const firstToOpen = waiting.reduce<(typeof waiting)[number] | null>((first, g) => (first === null || g.opensAt! < first.opensAt! ? g : first), null)

  const body = (
    <>
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <span className="font-mono text-label-sm text-on-surface-variant">
          Ready for service?
        </span>
        <span className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
          <span className="font-mono text-label-sm text-on-surface-faint">
            {readyCount}/{lights.length} teams ready
          </span>
          {action}
        </span>
      </div>
      {allReady && (
        <div className="mt-3">
          <ReadyForService />
        </div>
      )}
      {/* When the lights start answering, for whoever is waiting — and for the Owner, whom they
          do not make wait: the Owner asked how anybody would know (4 December 2026). */}
      {countdown && firstToOpen && (
        <p className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 rounded-[var(--radius-chip)] bg-surface-container px-3 py-2 text-body-sm text-on-surface-variant">
          <span className="min-w-0">
            {firstToOpen.early
              ? `Open to you now, as the Owner. Everybody else waits for a team’s call time: the first is ${firstToOpen.clock}.`
              : `A team’s light opens at its call time: the first is ${firstToOpen.clock}.`}
          </span>
          <ServiceCountdown
            startsAt={firstToOpen.opensAt!}
            label="until then"
            fallback={<span className="font-mono text-label-sm text-on-surface-faint">opens at {firstToOpen.clock}</span>}
          />
        </p>
      )}
      <ul className="mt-3 flex flex-col gap-2">
        {lights.map((light) => {
          const dept = deptById.get(light.departmentId)
          const name = dept?.name ?? 'A team'
          const may =
            !finished &&
            mayMarkReady({
              can,
              myId,
              serviceId,
              departmentId: light.departmentId,
              assignments,
              previewCoordinates,
            })
          // Shown but held until the team's call time — the switch is there
          // to see, and says when it will answer.
          const gate = windowFor?.(light.departmentId)
          // A finished service's lights are a record; nothing is opening.
          const held = !finished && !!gate && !gate.open
          return (
            <li
              key={light.departmentId}
              className="flex flex-wrap items-center gap-3 rounded-[var(--radius-chip)] bg-surface-container px-3.5 py-2.5"
            >
              <ReadyLight ready={light.ready} />
              <TeamMark color={dept?.color ?? null} />
              <span className="min-w-0 flex-1">
                <span className="block text-body-sm font-medium text-on-surface">{name}</span>
                <span className="block text-label-md text-on-surface-variant">
                  <Named text={light.ready
                    ? `Ready${light.by ? ` · marked by ${light.by}` : ''}${light.at ? `, ${clock(light.at)}` : ''}`
                    : light.by
                      ? `Not ready · ${light.by} turned it back${light.at ? `, ${clock(light.at)}` : ''}`
                      : held
                        ? `Opens at ${gate!.clock}, the team’s call time`
                        : 'Not ready yet'} />
                </span>
                {progress && <ChecklistProgress name={name} pct={progress.get(light.departmentId)?.pct ?? null} of={progressOf} />}
              </span>
              {may && (
                <button
                  type="button"
                  role="switch"
                  aria-checked={light.ready}
                  aria-label={`${name} ready for service`}
                  disabled={held || toggle.isPending}
                  onClick={() => toggle.mutate({ departmentId: light.departmentId, ready: !light.ready })}
                  // No `tap`: it holds a control 44 tall on a touch screen, and this
                  // one is 32, so it would be drawn as a fat oval. Every button
                  // already reaches 44 there with an unseen square (index.css).
                  className={`relative inline-flex h-8 w-14 shrink-0 items-center rounded-full transition-colors duration-200 disabled:opacity-60 ${
                    // Off is the system's grey, as every switch in the app is.
                    light.ready ? 'bg-accent-green' : 'bg-switch-off'
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className={`inline-block h-6 w-6 rounded-full bg-white shadow transition-transform duration-300 ${
                      light.ready ? 'translate-x-7' : 'translate-x-1'
                    }`}
                  />
                </button>
              )}
            </li>
          )
        })}
      </ul>
      {error && (
        <p role="alert" className="mt-3 rounded-[var(--radius-chip)] bg-error-container px-3 py-2 text-body-sm text-on-error-container">
          {error}
        </p>
      )}
    </>
  )

  // Inside another card it has no card of its own, and is not where the
  // tour points: that is the one on the Checklists page.
  if (embedded) {
    return (
      <div aria-label="Ready for service" role="region">
        {body}
      </div>
    )
  }
  return (
    <div
      aria-label="Ready for service"
      role="region"
      data-tour="ready-light"
      className={`mt-4 p-5 hairline ${inset ? 'rounded-[var(--radius-panel)] bg-raised' : 'rounded-[var(--radius-card)] bg-surface-lowest'}`}
    >
      {body}
    </div>
  )
}

/**
 * How far a team is through its checklist: a bar and the number.
 *
 * The number is lib/readiness's: a tick is a third of an item, the Head's
 * check another, the sign-off the last — so 100% is every line signed
 * off, not every line ticked. Green only then.
 */
function ChecklistProgress({ name, pct, of }: { name: string; pct: number | null; of: string | null }) {
  if (pct === null) {
    return <span className="mt-1.5 block text-label-md text-on-surface-faint">{of ? `Nothing to do ${of}` : 'No checklist for this service'}</span>
  }
  const shown = Math.max(0, Math.min(100, Math.round(pct)))
  return (
    <span className="mt-2 flex items-center gap-2.5">
      <span
        role="progressbar"
        aria-label={`${name} checklist`}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={shown}
        aria-valuetext={`${shown}% of the checklist done${of ? `, ${of}` : ''}`}
        className="h-1.5 min-w-0 flex-1 overflow-hidden rounded-full bg-raised-strong"
      >
        <span
          className={`block h-full rounded-full transition-[width] duration-300 ease-[var(--ease-glide)] ${shown === 100 ? 'bg-accent-green' : 'bg-accent-blue'}`}
          style={{ width: `${shown}%` }}
        />
      </span>
      <span className="w-10 shrink-0 text-right font-mono text-label-sm tabular text-on-surface-variant">{shown}%</span>
    </span>
  )
}
