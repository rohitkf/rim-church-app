import { type FormEvent, useId, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { GROUP_NAME_MAX, TEAM_GROUPS_KEY, deleteTeamGroup, fetchTeamGroups, groupOf, saveTeamGroup, type TeamGroup } from '../lib/teamGroups'
import { showToast } from '../lib/toast'
import type { Department } from '../lib/types'
import { useErrorText } from '../lib/useErrorText'
import { useConfirmAction } from './ConfirmAction'
import { ActionButton, Field, inputClasses } from './Surface'

/**
 * The groups teams are kept under (0456), inside Team setup: make one, name
 * it, tick what goes under it. For whoever makes teams.
 */
export function TeamGroupsCard({ departments }: { departments: Department[] }) {
  const queryClient = useQueryClient()
  const errorText = useErrorText()
  const { data: groups = [], error: unread } = useQuery({ queryKey: TEAM_GROUPS_KEY, queryFn: fetchTeamGroups })
  /** The one being changed, or a new one. */
  const [form, setForm] = useState<TeamGroup | 'new' | null>(null)
  const [error, setError] = useState<string | null>(null)
  const { ask, dialog } = useConfirmAction()

  const refresh = () => Promise.all([queryClient.invalidateQueries({ queryKey: TEAM_GROUPS_KEY }), queryClient.invalidateQueries({ queryKey: ['departments'] })])
  const remove = useMutation({
    mutationFn: (group: TeamGroup) => deleteTeamGroup(group.id),
    onSuccess: async (_, group) => {
      setError(null)
      await refresh()
      showToast(`${group.name} deleted. Its teams are kept`)
    },
    onError: (err: unknown) => setError(errorText(err, 'Could not delete that group.')),
  })
  const under = (group: TeamGroup) => departments.filter((d) => d.group_id === group.id).map((d) => d.name)

  return (
    <section aria-labelledby="team-groups" className="mt-6 flex flex-col gap-3 border-t border-outline-variant pt-6">
      <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-3">
        <div className="min-w-0 flex-1 basis-56">
          <h3 id="team-groups" className="text-body-lg font-semibold text-on-surface">
            Groups of teams
          </h3>
          <p className="mt-0.5 text-body-sm text-on-surface-variant">One name with several teams under it. Each team keeps its own people, head, rota and rights.</p>
        </div>
        {!form && (
          <ActionButton tone="quiet" size="sm" glyph="+" onClick={() => setForm('new')}>
            New group
          </ActionButton>
        )}
      </div>
      {(error || unread) && (
        <p role="alert" className="rounded-xl bg-error-container px-3.5 py-2.5 text-body-sm text-on-error-container">
          {error ?? errorText(unread, 'The groups could not be read.')}
        </p>
      )}
      {form === 'new' && <GroupForm departments={departments} groups={groups} onSaved={refresh} onClose={() => setForm(null)} />}
      {groups.length > 0 && (
        <ul className="flex flex-col gap-2">
          {groups.map((group) =>
            form !== 'new' && form?.id === group.id ? (
              <li key={group.id}>
                <GroupForm group={group} departments={departments} groups={groups} onSaved={refresh} onClose={() => setForm(null)} />
              </li>
            ) : (
              <li key={group.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-[var(--radius-row)] bg-raised px-3.5 py-2.5 hairline">
                <div className="min-w-0 flex-1 basis-40">
                  <p className="font-medium text-on-surface [overflow-wrap:anywhere]">{group.name}</p>
                  <p className="text-body-sm text-on-surface-variant [overflow-wrap:anywhere]">{under(group).join(', ') || 'No teams under it yet'}</p>
                </div>
                <span className="flex gap-1">
                  <ActionButton tone="quiet" size="sm" aria-label={`Change ${group.name}`} onClick={() => setForm(group)}>
                    Change
                  </ActionButton>
                  <ActionButton
                    tone="quiet"
                    size="sm"
                    aria-label={`Delete ${group.name}`}
                    disabled={remove.isPending}
                    onClick={() =>
                      ask({
                        title: `Delete the group ${group.name}?`,
                        body: 'Only the name goes. The teams under it stay, with everybody and everything on them.',
                        confirmLabel: 'Delete the group',
                        onConfirm: () => remove.mutate(group),
                      })
                    }
                  >
                    Delete
                  </ActionButton>
                </span>
              </li>
            ),
          )}
        </ul>
      )}
      {dialog}
    </section>
  )
}

function GroupForm({
  group,
  departments,
  groups,
  onSaved,
  onClose,
}: {
  group?: TeamGroup
  departments: Department[]
  groups: TeamGroup[]
  onSaved: () => Promise<unknown>
  onClose: () => void
}) {
  const errorText = useErrorText()
  const errorId = useId()
  const [name, setName] = useState(group?.name ?? '')
  const [ticked, setTicked] = useState(() => new Set(group ? departments.filter((d) => d.group_id === group.id).map((d) => d.id) : []))
  const [error, setError] = useState<string | null>(null)
  const save = useMutation({
    mutationFn: () => saveTeamGroup(group?.id ?? null, name.trim(), [...ticked]),
    onSuccess: async () => {
      await onSaved()
      showToast(group ? 'Group changed' : `${name.trim()} made`)
      onClose()
    },
    onError: (err: unknown) => setError(errorText(err, 'Could not save that group.')),
  })
  const submit = (e: FormEvent) => {
    e.preventDefault()
    setError(name.trim() ? null : 'Give the group a name.')
    if (name.trim()) save.mutate()
  }
  return (
    <form onSubmit={submit} aria-label={group ? `Change ${group.name}` : 'New group'} className="flex flex-col gap-4 rounded-[var(--radius-row)] bg-raised p-4 hairline">
      <Field required label="Group name">
        <input value={name} onChange={(e) => setName(e.target.value)} maxLength={GROUP_NAME_MAX} placeholder="Like: Media" autoFocus aria-describedby={error ? errorId : undefined} aria-invalid={!!error} className={inputClasses} />
      </Field>
      {error && (
        <p id={errorId} role="alert" className="-mt-2 text-body-sm text-error">
          {error}
        </p>
      )}
      <fieldset>
        <legend className="text-body-sm text-on-surface-variant">Teams under it</legend>
        <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
          {departments.map((team) => {
            const elsewhere = groupOf(team, groups)
            return (
              <label key={team.id} className="flex items-center gap-3 rounded-[var(--radius-row)] bg-surface px-3 py-2.5 text-body-sm hairline">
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
                <span className="min-w-0 [overflow-wrap:anywhere]">
                  {team.name}
                  {elsewhere && elsewhere.id !== group?.id && <span className="block text-label-md text-on-surface-variant">Now under {elsewhere.name}. Ticking moves it.</span>}
                </span>
              </label>
            )
          })}
        </div>
      </fieldset>
      <div className="flex flex-wrap gap-2">
        <ActionButton type="submit" disabled={save.isPending}>
          {save.isPending ? 'Saving…' : group ? 'Save' : 'Make the group'}
        </ActionButton>
        <ActionButton tone="quiet" type="button" onClick={onClose}>
          Cancel
        </ActionButton>
      </div>
    </form>
  )
}
