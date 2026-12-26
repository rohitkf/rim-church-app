import { useEffect, useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useAuth } from '../auth/AuthContext'
import type { Look } from '../lib/looks'
import { CHURCH_LOOK_KEY, chooseLook, saveChurchLook, tryLook, useLookChoices } from '../lib/useLooks'
import { useErrorText } from '../lib/useErrorText'
import { showToast } from '../lib/toast'
import { LookChoice } from './LookChoice'
import { SaveBar } from './SettingRows'
import { SectionTile } from './Surface'

/**
 * Settings › App Look (0414): how the app is drawn for everybody. The
 * Owner's alone, and the database refuses anybody else.
 *
 * It is what a person sees until they choose a look of their own (0419).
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
        hint="Tap one to try it on your own screen. It is everybody’s once you save it, except for somebody who chose their own in Appearance. Colour stays each person’s own, so most people see it in the season’s."
      >
        <LookChoice<never> label="App look" value={draft} onChange={setPicked} inUse={look} />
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
