import { useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { ActionButton, SectionTile, inputClasses } from './Surface'
import { Switch } from './SettingRows'
import { CLAIM_CATEGORIES_KEY, EXPENSE_CLAIMS_KEY, addClaimCategory, changeClaimCategory, fetchClaimCategories, type ClaimCategory } from '../lib/expenses'
import { useErrorText } from '../lib/useErrorText'

/**
 * The church's expense claim categories (0352), for whoever decides claims:
 * the Pastor asked to tell gifts, an honorarium and remuneration apart.
 * Each says whether a receipt is expected — an honorarium has none, so it
 * is approved without one. And whether it pays for somebody's time, so
 * its raiser accepts the tax declaration (0355): Honorarium and
 * Remuneration out of the box. A category is hidden, never deleted, so
 * every claim keeps the one it was given.
 */
export function ClaimCategoriesCard() {
  const errorText = useErrorText()
  const queryClient = useQueryClient()
  const categories = useQuery({ queryKey: CLAIM_CATEGORIES_KEY, queryFn: fetchClaimCategories })
  const [name, setName] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const list = categories.data ?? []
  const shown = list.filter((c) => !c.hidden).length

  const act = async (work: () => Promise<void>, failed: string) => {
    setBusy(true)
    setError(null)
    try {
      await work()
      // The claims carry their category's name and whether it expects a receipt.
      await Promise.all([queryClient.invalidateQueries({ queryKey: CLAIM_CATEGORIES_KEY }), queryClient.invalidateQueries({ queryKey: EXPENSE_CLAIMS_KEY })])
    } catch (err) {
      setError(errorText(err, failed))
    } finally {
      setBusy(false)
    }
  }

  const add = () => {
    const tidy = name.trim()
    if (!tidy) {
      setError('Write the name of the category first.')
      return
    }
    if (list.some((c) => c.name.trim().toLowerCase() === tidy.toLowerCase())) {
      setError(`There is already a category called ${tidy}.`)
      return
    }
    void act(async () => {
      await addClaimCategory(tidy, true, Math.max(0, ...list.map((c) => c.position)) + 1)
      setName('')
    }, 'The category could not be added.')
  }

  return (
    <SectionTile
      title="Categories"
      hint={`${shown} in use. What kind of claim each is, whether it comes with a receipt, and whether it pays somebody (the tax declaration).`}
      collapsible
      defaultOpen={false}
    >
      <ul className="mt-3 flex flex-col divide-y divide-outline-variant">
        {list.map((c) => (
          <CategoryRow key={c.id} category={c} busy={busy} onChange={(patch, failed) => void act(() => changeClaimCategory(c.id, patch), failed)} />
        ))}
      </ul>
      <form
        className="mt-4 flex flex-wrap items-end gap-2"
        onSubmit={(e) => {
          e.preventDefault()
          add()
        }}
      >
        <label className="flex min-w-0 flex-1 flex-col gap-2">
          <span className="text-label-md text-on-surface-variant">A new category</span>
          <input className={inputClasses} value={name} maxLength={40} onChange={(e) => setName(e.target.value)} placeholder="Like: Youth work" />
        </label>
        <ActionButton type="submit" tone="quiet" disabled={busy}>
          Add
        </ActionButton>
      </form>
      {error && (
        <p role="alert" className="mt-3 rounded-[var(--radius-chip)] bg-error-container px-3 py-2 text-body-sm text-on-error-container">
          {error}
        </p>
      )}
    </SectionTile>
  )
}

function CategoryRow({
  category,
  busy,
  onChange,
}: {
  category: ClaimCategory
  busy: boolean
  onChange: (patch: Partial<Pick<ClaimCategory, 'name' | 'receipt_expected' | 'tax_declaration' | 'hidden'>>, failed: string) => void
}) {
  const [name, setName] = useState(category.name)
  return (
    <li className="flex flex-wrap items-center gap-x-4 gap-y-2 py-3">
      <input
        className={`${inputClasses} min-w-0 flex-1 basis-48 py-2 ${category.hidden ? 'text-on-surface-variant' : ''}`}
        value={name}
        maxLength={40}
        aria-label={`Name of ${category.name}`}
        onChange={(e) => setName(e.target.value)}
        onBlur={() => {
          const tidy = name.trim()
          if (!tidy) setName(category.name)
          else if (tidy !== category.name) onChange({ name: tidy }, 'The category could not be renamed.')
        }}
      />
      <span className="flex items-center gap-2 text-body-sm text-on-surface-variant">
        Receipt expected
        <Switch
          checked={category.receipt_expected}
          onChange={(on) => onChange({ receipt_expected: on }, 'That could not be changed.')}
          label={`A receipt is expected for ${category.name}`}
        />
      </span>
      <span className="flex items-center gap-2 text-body-sm text-on-surface-variant">
        Tax declaration
        <Switch
          checked={category.tax_declaration}
          onChange={(on) => onChange({ tax_declaration: on }, 'That could not be changed.')}
          label={`${category.name} pays somebody, so the tax declaration is needed`}
        />
      </span>
      <ActionButton tone="ghost" size="sm" disabled={busy} onClick={() => onChange({ hidden: !category.hidden }, 'That could not be changed.')}>
        {category.hidden ? 'Show again' : 'Hide'}
      </ActionButton>
      {category.hidden && <span className="w-full text-label-md text-on-surface-faint">Hidden: not offered for new claims. Claims that have it keep it.</span>}
    </li>
  )
}
