import { useId, useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { ActionButton, SectionTile, inputClasses } from './Surface'
import { SaveBar } from './SettingRows'
import { AudienceEditor } from './AudienceEditor'
import { GrantEffects } from './GrantEffects'
import { CALL_ASSIGNABLE_KEY, CALL_CATEGORIES_KEY, CALL_REQUESTS_KEY, addCallCategory, changeCallCategory, fetchCallCategories } from '../lib/callRequests'
import { fetchDepartments } from '../lib/queries'
import { useErrorText } from '../lib/useErrorText'
import { useGrantList } from '../lib/useGrantList'
import { usePermissions } from '../lib/usePermissions'

/**
 * Settings › Call Requests (0383), for whoever oversees calls.
 *
 * Two things. The categories somebody chooses from when they ask for a
 * call: each a name, with Edit beside it; hidden, never deleted, so a
 * request keeps the one it was given. And who a call can be handed to
 * besides the Pastors and the Admins: people and teams by name, each a
 * grant of "Make the calls they are handed" — they see only the requests
 * handed to them.
 */
export function CallSettingsCard() {
  const { can } = usePermissions()
  if (!can('calls.oversee') && !can('app.permissions')) return null
  return (
    <div className="flex flex-col gap-4">
      <p className="px-1 text-body-sm text-on-surface-variant">
        People ask the Pastor to call them on the Call Requests page. Whoever oversees calls hands each request to somebody, reads their report, and closes it.
      </p>
      {/* Whoever holds Permissions alone may say who helps, but not change these. */}
      {can('calls.oversee') && <CategoriesTile />}
      <HelpersTile />
    </div>
  )
}

/** The church's categories for a call request. */
function CategoriesTile() {
  const errorText = useErrorText()
  const queryClient = useQueryClient()
  const categories = useQuery({ queryKey: CALL_CATEGORIES_KEY, queryFn: fetchCallCategories })
  /** Which category is open: its id, 'new' for one being added, or none. */
  const [open, setOpen] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const list = categories.data ?? []
  const shown = list.filter((c) => !c.hidden)
  const hidden = list.filter((c) => c.hidden)

  const act = async (work: () => Promise<void>, failed: string): Promise<boolean> => {
    setBusy(true)
    setError(null)
    try {
      await work()
      // The requests carry their category's name.
      await queryClient.invalidateQueries({ queryKey: CALL_REQUESTS_KEY })
      return true
    } catch (err) {
      setError(errorText(err, failed))
      return false
    } finally {
      setBusy(false)
    }
  }

  /** A name nobody else has, or why not. */
  const nameProblem = (name: string, id: string | null): string | null => {
    const tidy = name.trim()
    if (!tidy) return 'Give the category a name.'
    if (list.some((c) => c.id !== id && c.name.trim().toLowerCase() === tidy.toLowerCase())) return `There is already a category called ${tidy}.`
    return null
  }

  return (
    <SectionTile title="Categories" hint={`What a call can be about: ${shown.length} to choose from. Whoever asks for a call picks one.`}>
      <ul className="mt-3 flex flex-col gap-2">
        {shown.map((c) =>
          open === c.id ? (
            <li key={c.id}>
              <NameEditor
                start={c.name}
                busy={busy}
                problemOf={(name) => nameProblem(name, c.id)}
                onSave={async (name) => {
                  if (await act(() => changeCallCategory(c.id, { name: name.trim() }), 'The category could not be saved.')) setOpen(null)
                }}
                onCancel={() => setOpen(null)}
                onHide={async () => {
                  if (await act(() => changeCallCategory(c.id, { hidden: true }), 'That could not be changed.')) setOpen(null)
                }}
              />
            </li>
          ) : (
            <li key={c.id} className="flex items-center gap-3 rounded-[var(--radius-row)] bg-raised px-4 py-3">
              <p className="min-w-0 flex-1 break-words text-body-md font-medium text-on-surface">{c.name}</p>
              <ActionButton tone="quiet" size="sm" disabled={busy || open !== null} onClick={() => setOpen(c.id)} aria-label={`Edit ${c.name}`}>
                Edit
              </ActionButton>
            </li>
          ),
        )}
        {open === 'new' && (
          <li>
            <NameEditor
              start=""
              isNew
              busy={busy}
              problemOf={(name) => nameProblem(name, null)}
              onSave={async (name) => {
                if (await act(() => addCallCategory(name, Math.max(0, ...list.map((c) => c.position)) + 1), 'The category could not be added.')) setOpen(null)
              }}
              onCancel={() => setOpen(null)}
            />
          </li>
        )}
      </ul>

      {open === null && (
        <ActionButton tone="quiet" className="mt-3" disabled={busy} onClick={() => setOpen('new')}>
          Add a category
        </ActionButton>
      )}

      {hidden.length > 0 && (
        <details className="mt-4 rounded-[var(--radius-row)] px-1">
          <summary className="tap cursor-pointer py-2 text-label-md font-medium text-on-surface-variant">Hidden ({hidden.length})</summary>
          <p className="mb-2 text-body-sm text-on-surface-variant">Not offered for new requests. The requests that have one keep it.</p>
          <ul className="flex flex-col divide-y divide-outline-variant">
            {hidden.map((c) => (
              <li key={c.id} className="flex items-center gap-3 py-2">
                <span className="min-w-0 flex-1 break-words text-body-md text-on-surface-variant">{c.name}</span>
                <ActionButton tone="ghost" size="sm" disabled={busy} onClick={() => void act(() => changeCallCategory(c.id, { hidden: false }), 'That could not be changed.')}>
                  Show again
                </ActionButton>
              </li>
            ))}
          </ul>
        </details>
      )}

      {error && (
        <p role="alert" className="mt-3 rounded-[var(--radius-chip)] bg-error-container px-3 py-2 text-body-sm text-on-error-container">
          {error}
        </p>
      )}
    </SectionTile>
  )
}

/** One category open: its name. Nothing is kept until Save. */
function NameEditor({
  start,
  isNew = false,
  busy,
  problemOf,
  onSave,
  onCancel,
  onHide,
}: {
  start: string
  isNew?: boolean
  busy: boolean
  problemOf: (name: string) => string | null
  onSave: (name: string) => Promise<void>
  onCancel: () => void
  onHide?: () => Promise<void>
}) {
  const ids = useId()
  const [name, setName] = useState(start)
  const [tried, setTried] = useState(false)
  const problem = tried ? problemOf(name) : null
  return (
    <form
      className="flex flex-col gap-4 rounded-[var(--radius-row)] bg-raised p-4"
      aria-label={isNew ? 'A new category' : `Edit ${start}`}
      onSubmit={(e) => {
        e.preventDefault()
        setTried(true)
        if (!problemOf(name)) void onSave(name)
      }}
    >
      <label className="flex flex-col gap-2">
        <span className="required-mark text-label-md text-on-surface-variant">Name</span>
        <input
          className={`${inputClasses} ${problem ? 'field-error' : ''}`}
          value={name}
          maxLength={40}
          autoFocus
          placeholder="Like: A visit at home"
          onChange={(e) => setName(e.target.value)}
          aria-invalid={problem ? true : undefined}
          aria-describedby={problem ? `${ids}-name` : undefined}
        />
      </label>
      {problem && (
        <p id={`${ids}-name`} className="-mt-2 text-label-md font-medium text-accent-red-soft">
          {problem}
        </p>
      )}
      <div className="flex flex-wrap items-center gap-2">
        <ActionButton type="submit" size="sm" disabled={busy}>
          {isNew ? 'Add it' : 'Save'}
        </ActionButton>
        <ActionButton tone="quiet" size="sm" disabled={busy} onClick={onCancel}>
          Cancel
        </ActionButton>
        {onHide && (
          <ActionButton tone="ghost" size="sm" className="ml-auto" disabled={busy} onClick={() => void onHide()}>
            Hide from new requests
          </ActionButton>
        )}
      </div>
    </form>
  )
}

/** Who a call can be handed to, besides the Pastors and the Admins: people and teams, by name. */
function HelpersTile() {
  const queryClient = useQueryClient()
  const helpers = useGrantList('calls.help')
  const teamsQuery = useQuery({ queryKey: ['departments'], queryFn: fetchDepartments })
  const allTeams = (teamsQuery.data ?? []).map((d) => ({ id: d.id, name: d.name }))
  return (
    <>
      <SectionTile
        title="Who a call can be handed to"
        hint="Pastors and Admins can be, out of the box. Add anybody else here: they see only the requests handed to them, ring, and write a report."
      >
        <AudienceEditor
          label="Who else a call can be handed to"
          teams={helpers.working.teams}
          people={helpers.working.people}
          allTeams={allTeams}
          withPeople
          editable
          empty="Nobody else: the Pastors and the Admins."
          onChange={helpers.set}
        />
        <p className="mt-2 px-1 text-label-sm text-on-surface-faint">
          A team means everybody on it, its Head and its Assisting Heads. A report is read only by whoever wrote it and whoever oversees calls.
        </p>
      </SectionTile>
      <GrantEffects changes={helpers.changes} />
      <SaveBar
        changed={helpers.changed}
        saving={helpers.saving}
        saved={!helpers.changed && helpers.saved}
        error={helpers.error ?? null}
        onSave={() => {
          void helpers
            .save()
            .then(() => queryClient.invalidateQueries({ queryKey: CALL_ASSIGNABLE_KEY }))
            .catch(() => {})
        }}
        label="Save"
      />
    </>
  )
}
