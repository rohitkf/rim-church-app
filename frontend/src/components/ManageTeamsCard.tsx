import { type FormEvent, useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { supabase } from '../lib/supabaseClient'
import { useErrorText } from '../lib/useErrorText'
import { usePermissions } from '../lib/usePermissions'
import type { Department } from '../lib/types'
import { TEAM_KINDS, serviceTeams, type TeamKind } from '../lib/teamKind'
import { ActionButton, Field, SectionTile, SegmentedControl, inputClasses } from './Surface'
import { Select } from './Select'
import { FinalApproversCard } from './FinalApproversCard'
import { TeamGroupsCard } from './TeamGroupsCard'

interface ManageTeamsCardProps {
  departments: Department[]
  /** A team was made: the page shows the kind it is, so it is seen. */
  onMade?: (kind: TeamKind) => void
}

/**
 * The two Admin decisions that are about the set of teams rather than any
 * one team: adding a team, and which team gives the final checklist
 * sign-off. Everything that belongs to a single team — its colour, name and
 * removal — lives on that team's own card.
 */
export function ManageTeamsCard({ departments, onMade }: ManageTeamsCardProps) {
  // Choosing the Sign-off team changes two teams at once, so it takes
  // changing any team — "Everywhere" for team.edit.
  const canChooseSignOff = usePermissions().can('team.edit')
  const errorText = useErrorText()
  const queryClient = useQueryClient()
  const [newName, setNewName] = useState('')
  const [kind, setKind] = useState<TeamKind>('service')
  const [error, setError] = useState<string | null>(null)

  const refresh = () => {
    setError(null)
    queryClient.invalidateQueries({ queryKey: ['departments'] })
  }

  const createTeam = useMutation({
    mutationFn: async (name: string) => {
      const { error } = await supabase.from('departments').insert({ name, kind })
      if (error) throw error
    },
    onSuccess: () => {
      setNewName('')
      refresh()
      onMade?.(kind)
    },
    onError: (err: unknown) => setError(errorText(err, 'Could not create that team.')),
  })

  // Exactly one team holds the sign-off, so setting it clears the previous
  // holder first (a partial unique index enforces the same rule in the DB).
  const setSignOffTeam = useMutation({
    mutationFn: async (id: string) => {
      const { error: clearError } = await supabase
        .from('departments')
        .update({ is_service_flow: false })
        .eq('is_service_flow', true)
      if (clearError) throw clearError
      if (!id) return
      const { error } = await supabase.from('departments').update({ is_service_flow: true }).eq('id', id)
      if (error) throw error
    },
    onSuccess: refresh,
    onError: (err: unknown) => setError(errorText(err, 'Could not set the sign-off team.')),
  })

  const signOffTeam = departments.find((d) => d.is_service_flow)

  function handleCreate(e: FormEvent) {
    e.preventDefault()
    if (!newName.trim()) return
    createTeam.mutate(newName.trim())
  }

  return (
    // Shut until it is wanted (the Owner, 29 December 2026): most visits are to find a team, not to make one.
    <SectionTile
      title="Team setup"
      hint={canChooseSignOff ? 'New teams, groups of teams, and who signs checklists off' : 'New teams, and groups of teams'}
      className="mt-2"
      collapsible
      defaultOpen={false}
    >
      <p className="mb-4 text-body-sm text-on-surface-variant">Each team’s colour, name, kind and removal are on its card.</p>
      {error && (
        <p className="mb-4 rounded-xl bg-error-container px-3.5 py-2.5 text-body-sm text-on-error-container">
          {error}
        </p>
      )}

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        {/* The button goes under the name before the name is squeezed to "e.g. Se" on a small phone. */}
        <form onSubmit={handleCreate} className="flex flex-wrap items-end gap-x-2 gap-y-3">
          <Field required label="New team" className="min-w-[11rem] flex-1">
            <input
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="Like: Welcome Team"
              className={inputClasses}
            />
          </Field>
          <div className="flex w-full flex-col gap-1.5 sm:order-last">
            <SegmentedControl
              label="What kind of team"
              value={kind}
              onChange={setKind}
              options={[
                { value: 'service', label: 'Service team' },
                { value: 'church', label: 'Church team' },
              ]}
            />
            <p className="text-label-md text-on-surface-variant">{TEAM_KINDS.find((k) => k.value === kind)?.does}</p>
          </div>
          <ActionButton type="submit" disabled={createTeam.isPending} glyph="+">
            {createTeam.isPending ? 'Creating' : 'Create'}
          </ActionButton>
        </form>

        {canChooseSignOff && (
        <Field
          label="Team that signs checklists off"
          hint="The Service Flow Coordinator team: after a member ticks an item and their head verifies it, this team gives the last signature. Until one is chosen, only Admins and the people named below can."
        >
          <Select
            value={signOffTeam?.id ?? ''}
            onChange={(id) => setSignOffTeam.mutate(id)}
            disabled={setSignOffTeam.isPending}
            options={[
              { value: '', label: 'No team chosen' },
              ...serviceTeams(departments).map((d) => ({ value: d.id, label: d.name })),
            ]}
          />
        </Field>
        )}
      </div>

      <TeamGroupsCard departments={departments} />

      {/* Naming people beside that team is the same decision, and the same right (0412). */}
      {canChooseSignOff && <FinalApproversCard />}
    </SectionTile>
  )
}
