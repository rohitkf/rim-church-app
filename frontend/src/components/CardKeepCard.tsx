import { useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { useConfirmAction } from './ConfirmAction'
import { Refused } from './PutRight'
import { Select } from './Select'
import { ActionButton, FieldGroup, SectionTile } from './Surface'
import { SETTINGS_KEY, updateSettings } from '../lib/appSettings'
import { KEEP_CHOICES, cardTime, keptWords, linesPast, type CardEvent } from '../lib/churchCard'
import { showToast } from '../lib/toast'
import { usePermissions } from '../lib/usePermissions'
import { useSaving } from '../lib/useSaving'

const EVER = 'ever'

/**
 * How long the card's record is kept (0448). Whoever keeps the tracker reads it here; only the Owner changes it, in the
 * database too, so nobody who had the card can shorten the record of it. It starts at for ever.
 */
export function CardKeepCard({ months, events, timeZone }: { months: number | null; events: CardEvent[]; timeZone: string }) {
  const { can, holder } = usePermissions()
  const queryClient = useQueryClient()
  const { ask, dialog } = useConfirmAction()
  const saving = useSaving('It could not be saved. Try again.')
  const [chosen, setChosen] = useState<string | null>(null)
  if (!can('card.manage')) return null

  const now = months === null ? EVER : String(months)
  const value = chosen ?? now
  const wanted = value === EVER ? null : Number(value)
  const save = () =>
    void saving.run(
      async () => {
        await updateSettings({ church_card_keep_months: wanted })
        await queryClient.invalidateQueries({ queryKey: SETTINGS_KEY })
      },
      () => {
        setChosen(null)
        showToast('Saved')
      },
    )
  const press = () => {
    const going = linesPast(events, wanted)
    if (going.length === 0) return save()
    const newest = going.reduce((a, b) => (Date.parse(a.at) > Date.parse(b.at) ? a : b))
    ask({
      title: `Keep the record for ${keptWords(wanted)}?`,
      body: `${going.length === 1 ? 'One line, from' : `${going.length} lines, up to`} ${cardTime(newest.at, timeZone)}, will be deleted tonight. They cannot be brought back.`,
      confirmLabel: 'Keep it that long',
      onConfirm: save,
    })
  }

  return (
    <SectionTile title="How long the record is kept" hint={months === null ? 'For ever. Nothing is deleted.' : `For ${keptWords(months)}. Older lines are deleted each night.`} collapsible defaultOpen={false}>
      <div className="flex flex-col gap-4">
        <p className="text-body-sm text-on-surface-variant">Whoever had the card when the kept time starts always stays in the record. Expense claims are not touched.</p>
        {holder.owner ? (
          <>
            <FieldGroup label="Keep it for" className="max-w-xs">
              <Select
                value={value}
                onChange={setChosen}
                // One set some other way is still shown for what it is.
                options={[{ value: EVER, label: 'For ever' }, ...[...new Set([...KEEP_CHOICES, ...(months === null ? [] : [months])])].sort((a, b) => a - b).map((m) => ({ value: String(m), label: keptWords(m) }))]}
                aria-label="How long the record is kept"
              />
            </FieldGroup>
            <p className="text-body-sm text-on-surface-variant">Only you can change this. Charities usually keep money records for at least six years.</p>
            <Refused text={saving.error} />
            <ActionButton className="self-start" disabled={saving.busy || value === now} onClick={press}>
              {saving.busy ? 'Saving…' : 'Save'}
            </ActionButton>
          </>
        ) : (
          <p className="text-body-sm text-on-surface-variant">Only the Owner can change this.</p>
        )}
      </div>
      {dialog}
    </SectionTile>
  )
}
