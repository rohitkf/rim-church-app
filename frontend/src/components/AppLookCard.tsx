import { useEffect, useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useAuth } from '../auth/AuthContext'
import { LOOKS, type Look } from '../lib/looks'
import { CHURCH_LOOK_KEY, chooseLook, saveChurchLook, tryLook, useLookChoices } from '../lib/useLooks'
import { useErrorText } from '../lib/useErrorText'
import { showToast } from '../lib/toast'
import { CheckIcon } from './icons'
import { SaveBar } from './SettingRows'
import { SectionTile } from './Surface'

/**
 * Settings › App Look (0414): how the app is drawn for everybody. The
 * Owner's alone, and the database refuses anybody else.
 *
 * Tapping a look wears it, on this screen only, so it is chosen by using
 * the app in it. Leaving without saving puts the church's own back.
 */
export function AppLookCard() {
  const { isSuperAdmin } = useAuth()
  const { look } = useLookChoices()
  const queryClient = useQueryClient()
  const errorText = useErrorText()
  const [picked, setPicked] = useState<Look | null>(null)
  const draft = picked ?? look

  useEffect(() => {
    tryLook(picked)
    return () => tryLook(null)
  }, [picked])

  const save = useMutation({
    mutationFn: saveChurchLook,
    onSuccess: (_d, saved) => {
      chooseLook('look', saved)
      setPicked(null)
      showToast('Saved. Everybody’s app changes as they next open it.')
      return queryClient.invalidateQueries({ queryKey: CHURCH_LOOK_KEY })
    },
  })

  if (!isSuperAdmin) return null

  return (
    <div className="flex flex-col gap-4">
      <SectionTile
        title="Choose a look"
        hint="Tap one to try it on your own screen. It is everybody’s once you save it. Light or dark, a colour and a season stay each person’s own."
      >
        <div role="radiogroup" aria-label="App look" className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {LOOKS.map((l) => {
            const on = l.value === draft
            return (
              <button
                key={l.value}
                type="button"
                role="radio"
                aria-checked={on}
                aria-label={l.label}
                aria-describedby={`look-${l.value}`}
                onClick={() => setPicked(l.value === look ? null : l.value)}
                className={`flex flex-col gap-3 rounded-[var(--radius-panel)] p-3 text-left transition-shadow duration-200 ${
                  on ? 'shadow-[inset_0_0_0_2px_var(--color-primary)]' : 'hairline'
                }`}
              >
                <span className="look-sample w-full" data-sample={l.value} aria-hidden="true">
                  <span>
                    <i className="w-2/5" />
                    <i className="w-4/5" />
                    <i className="w-3/5" />
                    <span>
                      <b />
                      <b />
                    </span>
                  </span>
                </span>
                <span className="flex items-start gap-2 px-1 pb-1">
                  <span className="min-w-0 flex-1">
                    <span className="block text-body-md font-medium text-on-surface">
                      {l.label}
                      {l.value === look && <span className="ml-2 text-label-sm font-normal text-on-surface-variant">In use</span>}
                    </span>
                    <span id={`look-${l.value}`} className="mt-0.5 block text-body-sm text-on-surface-variant">
                      {l.blurb}
                    </span>
                  </span>
                  {on && <CheckIcon width={18} height={18} aria-hidden="true" className="mt-0.5 shrink-0 text-accent-blue-soft" />}
                </span>
              </button>
            )
          })}
        </div>
      </SectionTile>
      <SaveBar
        changed={draft !== look}
        saving={save.isPending}
        saved={save.isSuccess}
        error={save.isError ? errorText(save.error, 'The look was not saved.') : null}
        onSave={() => save.mutate(draft)}
        label="Save for everybody"
      />
    </div>
  )
}
