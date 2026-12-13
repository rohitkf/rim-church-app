import { type FormEvent, useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { supabase } from '../lib/supabaseClient'
import { SESSION_KINDS_KEY, tidyKindName, type SessionKind } from '../lib/sessionKinds'
import { useDragReorder } from '../lib/useDragReorder'
import { useErrorText } from '../lib/useErrorText'
import { DragHandle } from './DragHandle'
import { NumberDialField } from './NumberDial'
import { CloseIcon } from './icons'

const ALREADY = 'That one is on the list already.'
const isDuplicate = (err: unknown) => (err as { code?: string } | null)?.code === '23505'

/**
 * The church's list of sessions (0402), kept by whoever builds templates:
 * each name with its usual length, in the order the tray shows them.
 * Every change is saved as it is made. Changing or taking one off the list
 * leaves every service and template as it is.
 */
export function SessionKindsEditor({ kinds }: { kinds: SessionKind[] }) {
  const queryClient = useQueryClient()
  const errorText = useErrorText()
  const [error, setError] = useState<string | null>(null)
  const refresh = () => queryClient.invalidateQueries({ queryKey: SESSION_KINDS_KEY })
  const failed = (fallback: string) => (err: unknown) => setError(isDuplicate(err) ? ALREADY : errorText(err, fallback))

  const change = useMutation({
    mutationFn: async ({ id, patch }: { id: string; patch: Partial<Pick<SessionKind, 'name' | 'minutes'>> }) => {
      const { error: e } = await supabase.from('session_kinds').update(patch).eq('id', id)
      if (e) throw e
    },
    onSuccess: () => {
      setError(null)
      return refresh()
    },
    onError: failed('Could not change that session.'),
  })

  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { error: e } = await supabase.from('session_kinds').delete().eq('id', id)
      if (e) throw e
    },
    onSuccess: () => {
      setError(null)
      return refresh()
    },
    onError: failed('Could not take that session off the list.'),
  })

  const reorder = useMutation({
    mutationFn: async (ids: string[]) => {
      for (let i = 0; i < ids.length; i++) {
        const { error: e } = await supabase.from('session_kinds').update({ sort_order: i + 1 }).eq('id', ids[i])
        if (e) throw e
      }
    },
    onSuccess: () => {
      setError(null)
      return refresh()
    },
    onError: failed('Could not put the list in that order.'),
  })

  const { ordered, handleProps, rowProps } = useDragReorder(
    kinds.map((k) => k.id),
    (ids) => reorder.mutate(ids),
  )
  const shown = ordered.map((id) => kinds.find((k) => k.id === id)).filter((k): k is SessionKind => !!k)

  const [newName, setNewName] = useState('')
  const [newMinutes, setNewMinutes] = useState(5)
  const add = useMutation({
    mutationFn: async (name: string) => {
      const next = kinds.reduce((n, k) => Math.max(n, k.sort_order), 0) + 1
      const { error: e } = await supabase.from('session_kinds').insert({ name, minutes: newMinutes, sort_order: next })
      if (e) throw e
    },
    onSuccess: () => {
      setError(null)
      setNewName('')
      setNewMinutes(5)
      return refresh()
    },
    onError: failed('Could not add that session.'),
  })

  function submit(e: FormEvent) {
    e.preventDefault()
    const tidy = tidyKindName(newName)
    if ('error' in tidy) return setError(tidy.error)
    if (kinds.some((k) => k.name.toLowerCase() === tidy.name.toLowerCase())) return setError(ALREADY)
    add.mutate(tidy.name)
  }

  return (
    <section id="session-list" className="mt-8 scroll-mt-24 rounded-[var(--radius-card)] bg-surface-lowest hairline p-4 sm:p-6">
      <h2 className="text-headline-md">Sessions to pick from</h2>
      <p className="mt-1 text-body-sm text-on-surface-variant">
        Offered in the planner and in a template, to tap or drag in. A session that comes more than once in a service is numbered for you: Worship 1, Worship 2. Changes here never change a service already planned.
      </p>

      {shown.length === 0 ? (
        <p className="mt-4 text-body-sm text-on-surface-variant">Nothing on the list yet. Add the sessions your services usually have.</p>
      ) : (
        <ul className="mt-4 flex flex-col gap-2">
          {shown.map((kind) => (
            <li key={kind.id} {...rowProps(kind.id)} className="flex min-w-0 flex-wrap items-center justify-end gap-2 rounded-[var(--radius-chip)]">
              <DragHandle label={kind.name} {...handleProps(kind.id)} />
              <KindName kind={kind} onSave={(name) => change.mutate({ id: kind.id, patch: { name } })} onInvalid={setError} />
              <span className="flex shrink-0 items-center gap-2">
                <NumberDialField
                  value={kind.minutes}
                  onChange={(minutes) => minutes !== kind.minutes && minutes > 0 && change.mutate({ id: kind.id, patch: { minutes } })}
                  min={1}
                  max={180}
                  majorEvery={5}
                  unit="min"
                  className="w-[5.5rem] [&>button]:w-full"
                  label={`Usual length of ${kind.name} in minutes`}
                />
                <button
                  type="button"
                  onClick={() => remove.mutate(kind.id)}
                  disabled={remove.isPending}
                  aria-label={`Take ${kind.name} off the list`}
                  className="tap-square inline-flex shrink-0 items-center justify-center px-1 text-on-surface-faint transition-colors duration-200 hover:text-error disabled:opacity-50"
                >
                  <CloseIcon aria-hidden="true" width={16} height={16} />
                </button>
              </span>
            </li>
          ))}
        </ul>
      )}

      <form onSubmit={submit} className="mt-4 flex flex-wrap items-center justify-end gap-2">
        <input
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
          aria-label="New session’s name"
          placeholder="Gospel Sharing"
          maxLength={60}
          className="min-w-[9rem] flex-1 rounded-full hairline px-3 py-2 text-body-md text-on-surface focus:border-2 focus:border-secondary focus:outline-none"
        />
        <span className="flex shrink-0 items-center gap-2">
          <NumberDialField value={newMinutes} onChange={(m) => setNewMinutes(Math.max(1, m))} min={1} max={180} majorEvery={5} unit="min" className="w-[5.5rem] [&>button]:w-full" label="New session’s usual length in minutes" />
          <button
            type="submit"
            disabled={add.isPending}
            className="rounded-full bg-primary px-4 py-2.5 text-body-sm font-semibold text-on-primary hover:opacity-90 disabled:opacity-50"
          >
            {add.isPending ? 'Adding…' : 'Add to the list'}
          </button>
        </span>
      </form>

      {error && (
        <p role="alert" className="mt-3 rounded-[var(--radius-chip)] bg-error-container px-3 py-2 text-body-sm text-on-error-container">
          {error}
        </p>
      )}
    </section>
  )
}

/** A name on the list, saved when the box is left, put back if it cannot be. */
function KindName({ kind, onSave, onInvalid }: { kind: SessionKind; onSave: (name: string) => void; onInvalid: (why: string) => void }) {
  const [text, setText] = useState(kind.name)
  const [was, setWas] = useState(kind.name)
  // The list changed under the box (somebody else, or this save coming back): show what is kept.
  if (kind.name !== was) {
    setWas(kind.name)
    setText(kind.name)
  }
  return (
    <input
      value={text}
      onChange={(e) => setText(e.target.value)}
      onBlur={() => {
        const tidy = tidyKindName(text)
        if ('error' in tidy) {
          onInvalid(tidy.error)
          setText(kind.name)
        } else if (tidy.name !== kind.name) onSave(tidy.name)
        else setText(kind.name)
      }}
      onKeyDown={(e) => {
        if (e.key === 'Enter') {
          e.preventDefault()
          e.currentTarget.blur()
        }
      }}
      aria-label={`Name of ${kind.name}`}
      maxLength={60}
      className="min-w-[9rem] flex-1 rounded-full hairline px-3 py-2 text-body-md text-on-surface focus:border-2 focus:border-secondary focus:outline-none"
    />
  )
}
