import { useId, useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { ActionButton, SectionTile, inputClasses } from './Surface'
import { Switch } from './SettingRows'
import { CLAIM_CATEGORIES_KEY, EXPENSE_CLAIMS_KEY, addClaimCategory, changeClaimCategory, fetchClaimCategories } from '../lib/expenses'
import { useErrorText } from '../lib/useErrorText'

/** What a category is, as the editor holds it. */
interface CategoryDraft {
  name: string
  receipt_expected: boolean
  tax_declaration: boolean
}

const NEW: CategoryDraft = { name: '', receipt_expected: true, tax_declaration: false }

/**
 * The church's expense claim categories (0352), for whoever decides claims:
 * the Pastor asked to tell gifts, an honorarium and remuneration apart.
 *
 * Read first, changed second: each category is a line that says in plain
 * words what it asks of a claim — a receipt or none, the tax declaration
 * or not (0355) — with Edit beside it. Editing opens the one category, its
 * two questions each explained, and nothing changes until Save. Hidden
 * categories are set apart below, each with Show again; a category is
 * hidden, never deleted, so every claim keeps the one it was given.
 */
export function ClaimCategoriesCard() {
  const errorText = useErrorText()
  const queryClient = useQueryClient()
  const categories = useQuery({ queryKey: CLAIM_CATEGORIES_KEY, queryFn: fetchClaimCategories })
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
      // The claims carry their category's name and what it asks of them.
      await Promise.all([queryClient.invalidateQueries({ queryKey: CLAIM_CATEGORIES_KEY }), queryClient.invalidateQueries({ queryKey: EXPENSE_CLAIMS_KEY })])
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
    <SectionTile
      title="Categories"
      hint={`The kinds of spending a claim can be: ${shown.length} to choose from. Whoever raises a claim picks one.`}
      collapsible
      defaultOpen={false}
    >
      <ul className="mt-3 flex flex-col gap-2">
        {shown.map((c) =>
          open === c.id ? (
            <li key={c.id}>
              <CategoryEditor
                start={c}
                busy={busy}
                problemOf={(name) => nameProblem(name, c.id)}
                onSave={async (d) => {
                  if (await act(() => changeClaimCategory(c.id, { ...d, name: d.name.trim() }), 'The category could not be saved.')) setOpen(null)
                }}
                onCancel={() => setOpen(null)}
                onHide={async () => {
                  if (await act(() => changeClaimCategory(c.id, { hidden: true }), 'That could not be changed.')) setOpen(null)
                }}
              />
            </li>
          ) : (
            <li key={c.id} className="flex items-center gap-3 rounded-[var(--radius-row)] bg-raised px-4 py-3">
              <div className="min-w-0 flex-1">
                <p className="break-words text-body-md font-medium text-on-surface">{c.name}</p>
                <p className="mt-1 flex flex-wrap gap-1.5">
                  <Tag tone={c.receipt_expected ? 'plain' : 'green'}>{c.receipt_expected ? 'Receipt needed' : 'No receipt needed'}</Tag>
                  {c.tax_declaration && <Tag tone="orange">Tax declaration</Tag>}
                </p>
              </div>
              <ActionButton tone="quiet" size="sm" disabled={busy || open !== null} onClick={() => setOpen(c.id)} aria-label={`Edit ${c.name}`}>
                Edit
              </ActionButton>
            </li>
          ),
        )}
        {open === 'new' && (
          <li>
            <CategoryEditor
              start={NEW}
              isNew
              busy={busy}
              problemOf={(name) => nameProblem(name, null)}
              onSave={async (d) => {
                const done = await act(
                  () => addClaimCategory(d.name.trim(), d.receipt_expected, Math.max(0, ...list.map((c) => c.position)) + 1, d.tax_declaration),
                  'The category could not be added.',
                )
                if (done) setOpen(null)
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
          <p className="mb-2 text-body-sm text-on-surface-variant">Not offered for new claims. The claims that have one keep it.</p>
          <ul className="flex flex-col divide-y divide-outline-variant">
            {hidden.map((c) => (
              <li key={c.id} className="flex items-center gap-3 py-2">
                <span className="min-w-0 flex-1 break-words text-body-md text-on-surface-variant">{c.name}</span>
                <ActionButton tone="ghost" size="sm" disabled={busy} onClick={() => void act(() => changeClaimCategory(c.id, { hidden: false }), 'That could not be changed.')}>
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

function Tag({ tone, children }: { tone: 'plain' | 'green' | 'orange'; children: string }) {
  const look = { plain: 'bg-surface-lowest text-on-surface-variant hairline', green: 'bg-accent-green/15 text-accent-green-soft', orange: 'bg-accent-orange/15 text-on-surface' }[tone]
  return <span className={`rounded-full px-2.5 py-0.5 text-label-sm ${look}`}>{children}</span>
}

/** One category open: its name, and its two questions, each said in full. Nothing is kept until Save. */
function CategoryEditor({
  start,
  isNew = false,
  busy,
  problemOf,
  onSave,
  onCancel,
  onHide,
}: {
  start: CategoryDraft
  isNew?: boolean
  busy: boolean
  problemOf: (name: string) => string | null
  onSave: (d: CategoryDraft) => Promise<void>
  onCancel: () => void
  onHide?: () => Promise<void>
}) {
  const ids = useId()
  const [d, setD] = useState<CategoryDraft>({ name: start.name, receipt_expected: start.receipt_expected, tax_declaration: start.tax_declaration })
  const [tried, setTried] = useState(false)
  const problem = tried ? problemOf(d.name) : null
  return (
    <form
      className="flex flex-col gap-4 rounded-[var(--radius-row)] bg-raised p-4"
      aria-label={isNew ? 'A new category' : `Edit ${start.name}`}
      onSubmit={(e) => {
        e.preventDefault()
        setTried(true)
        if (!problemOf(d.name)) void onSave(d)
      }}
    >
      <label className="flex flex-col gap-2">
        <span className="required-mark text-label-md text-on-surface-variant">Name</span>
        <input
          className={`${inputClasses} ${problem ? 'field-error' : ''}`}
          value={d.name}
          maxLength={40}
          autoFocus
          placeholder="Like: Youth work"
          onChange={(e) => setD({ ...d, name: e.target.value })}
          aria-invalid={problem ? true : undefined}
          aria-describedby={problem ? `${ids}-name` : undefined}
        />
      </label>
      {problem && (
        <p id={`${ids}-name`} className="-mt-2 text-label-md font-medium text-accent-red-soft">
          {problem}
        </p>
      )}
      <Question
        title="Needs a receipt"
        explain="A claim under it can’t be approved without a receipt, or a reason there isn’t one. Turn off for payments with no receipt, like an honorarium."
        on={d.receipt_expected}
        onChange={(on) => setD({ ...d, receipt_expected: on })}
      />
      <Question
        title="Pays somebody for their time"
        explain="Asks for the tax declaration: whoever is paid is not employed by the church and looks after their own tax. On for an honorarium or remuneration."
        on={d.tax_declaration}
        onChange={(on) => setD({ ...d, tax_declaration: on })}
      />
      <div className="flex flex-wrap items-center gap-2">
        <ActionButton type="submit" size="sm" disabled={busy}>
          {isNew ? 'Add it' : 'Save'}
        </ActionButton>
        <ActionButton tone="quiet" size="sm" disabled={busy} onClick={onCancel}>
          Cancel
        </ActionButton>
        {onHide && (
          <ActionButton tone="ghost" size="sm" className="ml-auto" disabled={busy} onClick={() => void onHide()}>
            Hide from new claims
          </ActionButton>
        )}
      </div>
    </form>
  )
}

/** A yes-or-no about a category, with what it means under it. */
function Question({ title, explain, on, onChange }: { title: string; explain: string; on: boolean; onChange: (on: boolean) => void }) {
  return (
    <div className="flex items-start gap-3">
      <div className="min-w-0 flex-1">
        <p className="text-body-md font-medium text-on-surface">{title}</p>
        <p className="text-body-sm text-on-surface-variant">{explain}</p>
      </div>
      <Switch checked={on} onChange={onChange} label={title} />
    </div>
  )
}
