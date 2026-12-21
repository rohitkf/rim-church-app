import { useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { POLLS_KEY } from '../lib/pollAudience'
import { POLL_NOTE_MAX, noteProblem, setPollOptionNote } from '../lib/pollWritten'
import { useErrorText } from '../lib/useErrorText'

/**
 * The box under an option somebody picked, when the option asks for a
 * detail (0409): "What time are you free?". Optional: the pick counts
 * without it. Saved on its own button, so a half-typed note is never sent
 * by a stray tap on the option above it.
 */
export function PollOptionNote({
  optionId,
  label,
  prompt,
  mine,
}: {
  optionId: string
  /** The option's own words, for the box's name. */
  label: string
  /** What the asker wants to know; none is a plain "Add a note". */
  prompt: string | null
  /** This person's saved note, or null. */
  mine: string | null
}) {
  const queryClient = useQueryClient()
  const errorText = useErrorText()
  const [draft, setDraft] = useState<string | null>(null)
  const [problem, setProblem] = useState<string | null>(null)
  const text = draft ?? mine ?? ''
  const changed = text.trim() !== (mine ?? '')
  const asks = prompt?.trim() || 'Add a note'

  const save = useMutation({
    mutationFn: (note: string) => setPollOptionNote(optionId, note),
    onSuccess: () => {
      setDraft(null)
      setProblem(null)
      return queryClient.invalidateQueries({ queryKey: POLLS_KEY })
    },
    onError: (err: unknown) => setProblem(errorText(err, 'Could not save your note.')),
  })

  const send = () => {
    const why = noteProblem(text)
    if (why) setProblem(why)
    else save.mutate(text)
  }

  return (
    <form
      className="mt-1.5 flex flex-col gap-1 px-1"
      onSubmit={(e) => {
        e.preventDefault()
        if (changed) send()
      }}
    >
      <label className="flex flex-col gap-1 text-label-md text-on-surface-variant">
        {asks}
        <span className="flex items-center gap-2">
          <input
            value={text}
            onChange={(e) => {
              setDraft(e.target.value)
              setProblem(null)
            }}
            maxLength={POLL_NOTE_MAX + 50}
            aria-label={`${asks} (${label})`}
            placeholder="Optional"
            className="min-w-0 flex-1 rounded-full hairline bg-transparent px-3 py-2 text-body-sm text-on-surface focus:outline-none focus:ring-2 focus:ring-primary/50"
          />
          <button
            type="submit"
            disabled={!changed || save.isPending}
            className="tap shrink-0 rounded-full hairline px-3.5 py-2 text-body-sm font-medium text-on-surface disabled:opacity-50"
          >
            {save.isPending ? 'Saving…' : mine && !text.trim() ? 'Clear' : mine && !changed ? 'Saved' : 'Save'}
          </button>
        </span>
      </label>
      {problem && (
        <p role="alert" className="text-label-md text-error">
          {problem}
        </p>
      )}
    </form>
  )
}
