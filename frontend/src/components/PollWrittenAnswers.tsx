import { useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Eyebrow, Pill } from './Surface'
import { POLLS_KEY } from '../lib/pollAudience'
import { REMINDERS_KEY } from '../lib/reminders'
import { POLL_ANSWER_MAX, answerProblem, setPollAnswer, type PollWritten } from '../lib/pollWritten'
import { useErrorText } from '../lib/useErrorText'
import { Named } from './Named'

/**
 * A poll answered in the person's own words (0407), on its card: the box to
 * write in while it is open, and the answers for whoever may read them.
 *
 * Who reads them and whose they are is the database's to say (poll_written):
 * `answers` is null for somebody who may not read them, and a name is null
 * where they may not see whose it is.
 */
export function PollWrittenAnswers({
  pollId,
  question,
  written,
  open,
  seenBy,
  anonymous,
  asker,
}: {
  pollId: string
  question: string
  written: PollWritten
  open: boolean
  seenBy: 'asker' | 'everyone'
  anonymous: boolean
  /** Whether this person asked it. */
  asker: boolean
}) {
  const queryClient = useQueryClient()
  const errorText = useErrorText()
  const [draft, setDraft] = useState<string | null>(null)
  const [problem, setProblem] = useState<string | null>(null)
  const text = draft ?? written.mine ?? ''

  const save = useMutation({
    mutationFn: (answer: string) => setPollAnswer(pollId, answer),
    onSuccess: () => {
      setDraft(null)
      setProblem(null)
      void queryClient.invalidateQueries({ queryKey: REMINDERS_KEY })
      return queryClient.invalidateQueries({ queryKey: POLLS_KEY })
    },
    onError: (err: unknown) => setProblem(errorText(err, 'Could not save your answer.')),
  })

  const changed = text.trim() !== (written.mine ?? '')
  const send = () => {
    const why = answerProblem(text)
    if (why) {
      setProblem(why)
      return
    }
    save.mutate(text)
  }

  // Said once, under the box, so nobody writes something private thinking it is, or the other way round.
  const whoReads =
    seenBy === 'everyone'
      ? anonymous
        ? 'Everybody it is for reads the answers, without names.'
        : 'Everybody it is for reads the answers, with names.'
      : anonymous
        ? 'Only whoever asked reads the answers, without names.'
        : 'Only whoever asked reads the answers, with names.'

  return (
    <div className="mt-3 flex flex-col gap-3">
      {open ? (
        <div className="flex flex-col gap-2">
          <label className="flex flex-col gap-1.5 text-body-sm text-on-surface-variant">
            {written.mine ? 'Your answer' : 'Write your answer'}
            <textarea
              value={text}
              onChange={(e) => {
                setDraft(e.target.value)
                setProblem(null)
              }}
              rows={3}
              maxLength={POLL_ANSWER_MAX + 200}
              aria-label={`Your answer to: ${question}`}
              className="min-h-[5.5rem] w-full resize-y rounded-[var(--radius-row)] bg-transparent px-3 py-2.5 text-body-md text-on-surface hairline focus:outline-none focus:ring-2 focus:ring-primary/50"
            />
          </label>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={send}
              disabled={save.isPending || !changed}
              className="tap rounded-full bg-primary px-4 py-2 text-body-sm font-semibold text-on-primary hover:opacity-90 disabled:opacity-50"
            >
              {save.isPending ? 'Sending…' : written.mine ? 'Update answer' : 'Send answer'}
            </button>
            {written.mine && (
              <button
                type="button"
                onClick={() => save.mutate('')}
                disabled={save.isPending}
                className="tap rounded-full hairline px-4 py-2 text-body-sm font-medium text-on-surface"
              >
                Take back
              </button>
            )}
            {text.length > POLL_ANSWER_MAX * 0.9 && (
              <span className="font-mono text-label-sm tabular text-on-surface-faint">
                {text.trim().length}/{POLL_ANSWER_MAX}
              </span>
            )}
          </div>
          {problem && (
            <p role="alert" className="text-label-md text-error">
              {problem}
            </p>
          )}
          <p className="text-label-sm text-on-surface-faint">{whoReads}</p>
        </div>
      ) : (
        written.mine && (
          <div>
            <Eyebrow>Your answer</Eyebrow>
            <p className="mt-1 whitespace-pre-wrap break-words text-body-sm text-on-surface">{written.mine}</p>
          </div>
        )
      )}

      {written.answers && written.answers.length > 0 && (
        <div>
          <Eyebrow>Answers · {written.answers.length}</Eyebrow>
          <ul className="mt-2 flex flex-col gap-2" aria-label="Answers">
            {written.answers.map((a) => (
              <li key={a.id} className="rounded-[var(--radius-row)] bg-raised px-3 py-2.5 hairline">
                <p className="whitespace-pre-wrap break-words text-body-sm text-on-surface">{a.answer}</p>
                <p className="mt-1 flex flex-wrap items-center gap-2 text-label-sm text-on-surface-faint">
                  <span><Named text={a.name ?? 'Anonymous'} /></span>
                  {a.mine && <Pill tone="neutral">You</Pill>}
                </p>
              </li>
            ))}
          </ul>
        </div>
      )}
      {written.answers && written.answers.length === 0 && asker && (
        <p className="text-label-sm text-on-surface-faint">Nobody has answered yet.</p>
      )}
    </div>
  )
}
