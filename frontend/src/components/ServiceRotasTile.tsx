import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Eyebrow, Tile } from './Surface'
import { fetchDepartments } from '../lib/queries'
import { roleWords, setServiceRotaTeams, SERVICE_ROTAS_KEY, type ServiceRotas } from '../lib/serviceRotas'
import { useErrorText } from '../lib/useErrorText'
import { serviceTeams } from '../lib/teamKind'
import { Named } from './Named'

/**
 * The teams' rotas a service shows under its running order (0406).
 *
 * Read by everybody who reads the running order, Preview included: a
 * team's name, then its groups, and who is on each role. Whoever plans the
 * service chooses the teams here, and a service in a repeat can hand the
 * same choice to the later ones. Nothing at all shows for somebody who may
 * not choose when none are chosen.
 */
export function ServiceRotasTile({
  serviceId,
  rotas,
  canChoose,
  inRepeat,
}: {
  serviceId: string
  rotas: ServiceRotas
  canChoose: boolean
  inRepeat: boolean
}) {
  const queryClient = useQueryClient()
  const errorText = useErrorText()
  const [choosing, setChoosing] = useState(false)
  const [ticked, setTicked] = useState<Set<string>>(new Set())
  const [later, setLater] = useState(false)
  const [said, setSaid] = useState<{ ok: boolean; text: string } | null>(null)
  const teamsQuery = useQuery({ queryKey: ['departments'], queryFn: fetchDepartments, select: serviceTeams, enabled: canChoose && choosing })

  const save = useMutation({
    mutationFn: () => {
      // Teams already shown keep their place; newly ticked ones go after them, as the list has them.
      const kept = rotas.chosen.filter((id) => ticked.has(id))
      const added = (teamsQuery.data ?? []).map((t) => t.id).filter((id) => ticked.has(id) && !kept.includes(id))
      return setServiceRotaTeams(serviceId, [...kept, ...added], later)
    },
    onSuccess: (services) => {
      setChoosing(false)
      setSaid(services > 1 ? { ok: true, text: `Saved for this service and the next ${services - 1} in the repeat.` } : null)
      return queryClient.invalidateQueries({ queryKey: SERVICE_ROTAS_KEY })
    },
    onError: (err: unknown) => setSaid({ ok: false, text: errorText(err, 'Could not save which rotas show.') }),
  })

  if (!canChoose && rotas.teams.length === 0) return null

  const open = () => {
    setTicked(new Set(rotas.chosen))
    setLater(false)
    setSaid(null)
    setChoosing(true)
  }

  return (
    <Tile className="mt-4" aria-label="Team rotas">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Eyebrow>Team rotas</Eyebrow>
        {canChoose && !choosing && (
          <button type="button" onClick={open} className="tap rounded-full hairline px-4 py-2 text-body-sm font-medium text-on-surface">
            {rotas.teams.length === 0 ? 'Choose teams' : 'Change teams'}
          </button>
        )}
      </div>

      {rotas.teams.length === 0 && !choosing && (
        <p className="mt-2 text-body-sm text-on-surface-variant">
          Show a team’s rota for this service here, for everyone who reads the running order, and on the export.
        </p>
      )}

      {choosing && (
        <form
          className="mt-3 flex flex-col gap-3"
          onSubmit={(e) => {
            e.preventDefault()
            save.mutate()
          }}
        >
          <fieldset>
            <legend className="text-body-sm text-on-surface-variant">Which teams’ rotas show here</legend>
            {teamsQuery.isPending ? (
              <p className="mt-2 text-body-sm text-on-surface-variant">Loading the teams…</p>
            ) : (
              <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
                {(teamsQuery.data ?? []).map((team) => (
                  <label key={team.id} className="flex items-center gap-3 rounded-[var(--radius-row)] bg-raised px-3 py-2.5 hairline text-body-sm">
                    <input
                      type="checkbox"
                      checked={ticked.has(team.id)}
                      onChange={(e) =>
                        setTicked((was) => {
                          const next = new Set(was)
                          if (e.target.checked) next.add(team.id)
                          else next.delete(team.id)
                          return next
                        })
                      }
                    />
                    <span className="min-w-0 break-words">{team.name}</span>
                  </label>
                ))}
              </div>
            )}
          </fieldset>
          {inRepeat && (
            <label className="flex items-center gap-3 text-body-sm">
              <input type="checkbox" checked={later} onChange={(e) => setLater(e.target.checked)} />
              Also for the later services in this repeat
            </label>
          )}
          <div className="flex flex-wrap gap-2">
            <button
              type="submit"
              disabled={save.isPending || teamsQuery.isPending}
              className="rounded-full bg-primary px-4 py-2.5 text-body-sm font-semibold text-on-primary hover:opacity-90 disabled:opacity-50"
            >
              {save.isPending ? 'Saving…' : 'Save'}
            </button>
            <button type="button" onClick={() => setChoosing(false)} className="tap rounded-full hairline px-4 py-2.5 text-body-sm font-medium">
              Cancel
            </button>
          </div>
        </form>
      )}

      {said && (
        <p
          className={`mt-3 rounded-sm px-3 py-2 text-body-sm ${said.ok ? 'bg-secondary/10 text-accent-blue-soft' : 'bg-error-container text-on-error-container'}`}
        >
          {said.text}
        </p>
      )}

      {rotas.teams.length > 0 && (
        <div className="mt-3 flex flex-col divide-y divide-outline-variant">
          {rotas.teams.map((team) => {
            const filled = team.lines.filter((line) => line.people.length > 0)
            return (
              <section key={team.id} aria-label={`${team.name} rota`} className="py-3 first:pt-0 last:pb-0">
                <h3 className="flex items-center gap-2 text-body-md font-semibold">
                  <span
                    aria-hidden="true"
                    className="h-2.5 w-2.5 shrink-0 rounded-full bg-outline"
                    style={team.color ? { background: team.color } : undefined}
                  />
                  {team.name}
                </h3>
                {filled.length === 0 ? (
                  <p className="mt-1.5 text-body-sm text-on-surface-variant">Nobody on the rota for this service yet.</p>
                ) : (
                  <dl className="mt-2 grid grid-cols-1 gap-x-4 gap-y-2 sm:grid-cols-[minmax(8rem,12rem)_1fr]">
                    {filled.map((line, i) => (
                      <div key={`${line.group ?? 'none'}-${i}`} className="contents">
                        <dt className="text-label-md text-on-surface-variant sm:pt-0.5">{line.group ?? `Also on ${team.name}`}</dt>
                        <dd className="flex flex-col gap-1 max-sm:mb-1">
                          {line.people.map((person, k) => (
                            <span key={k} className="flex flex-wrap gap-x-2 text-body-sm">
                              <span className="font-medium text-on-surface"><Named text={person.name} /></span>
                              {roleWords(person) && <span className="text-on-surface-variant">{roleWords(person)}</span>}
                            </span>
                          ))}
                        </dd>
                      </div>
                    ))}
                  </dl>
                )}
              </section>
            )
          })}
        </div>
      )}
    </Tile>
  )
}
