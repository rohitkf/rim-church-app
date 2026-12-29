import { useEffect, useState, type FormEvent } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useAuth } from '../auth/AuthContext'
import {
  CHURCH_FEEDBACK_KEY,
  CHURCH_STATUSES,
  CHURCH_TOPICS,
  answerChurchFeedback,
  churchStatus,
  fetchChurchFeedback,
  removeChurchFeedback,
  sendChurchFeedback,
  senderOf,
  topicLabel,
  type ChurchFeedback,
  type ChurchStatus,
  type ChurchTopic,
} from '../lib/churchFeedback'
import { MAX_BODY, MAX_REPLY } from '../lib/feedback'
import { notRead } from '../lib/notRead'
import { formatRelativeTime } from '../lib/relativeTime'
import { useErrorText } from '../lib/useErrorText'
import { useListSearch } from '../lib/useListSearch'
import { usePermissions } from '../lib/usePermissions'
import { usePutRight, type Fault } from '../lib/usePutRight'
import { useConfirmAction } from '../components/ConfirmAction'
import { ListSearch } from '../components/ListSearch'
import { Named } from '../components/Named'
import { PutRight, Reason } from '../components/PutRight'
import { QueryState } from '../components/QueryState'
import { Select } from '../components/Select'
import { SwitchLine } from '../components/SettingRows'
import { ActionButton, PageHeader, Pill, SectionTile, SegmentedControl, Tile, inputClasses } from '../components/Surface'

/**
 * Feedback about the church, from anybody in it (0459): with their name, or
 * without. The Owner sees who sent every one, with a tag on those that asked
 * to be anonymous; anybody else who reads them is not told, and the form says
 * so before anything is written. (/feedback is about the app.)
 */
export function ChurchFeedbackPage() {
  const { can } = usePermissions()
  // Off while the Owner previews somebody else: they see what that person would.
  const { isSuperAdmin: seesNames } = useAuth()
  const maySend = can('voice.send')
  const reads = can('voice.manage')
  const [params] = useSearchParams()
  const openedId = params.get('feedback')
  const query = useQuery({ queryKey: CHURCH_FEEDBACK_KEY, queryFn: fetchChurchFeedback })
  const all = query.data ?? []
  const mine = all.filter((f) => f.mine)
  const [view, setView] = useState<'everyone' | 'mine'>('everyone')
  const everyones = reads && view === 'everyone'

  // A tap on the notification lands on the feedback it was about, wherever the page was left. Once: what
  // arrives while an answer is being written must not move the page.
  const [cameFor, setCameFor] = useState(openedId)
  if (openedId !== cameFor) {
    setCameFor(openedId)
    setView('everyone')
  }
  const isHere = all.some((f) => f.id === openedId)
  useEffect(() => {
    if (openedId && isHere) document.getElementById(`feedback-${openedId}`)?.scrollIntoView?.({ block: 'center' })
  }, [openedId, isHere])

  return (
    <div className="w-full max-w-3xl">
      <PageHeader title="Church Feedback" description="What is good at church, and what could be better. Put your name to it, or don’t." />
      {maySend && <Composer toTheApp={can('feedback.send')} />}
      {reads && (
        <SegmentedControl
          label="Whose feedback"
          kind="tab"
          value={view}
          onChange={setView}
          options={[
            { value: 'everyone', label: `Everyone’s (${all.filter((f) => f.status !== 'done').length} open)` },
            { value: 'mine', label: `Yours (${mine.length})` },
          ]}
          className="mt-8 sm:w-fit"
        />
      )}
      <QueryState isLoading={notRead(query)} error={query.error}>
        {everyones ? <Everyones items={all} openedId={openedId} seesNames={seesNames} /> : <Yours items={mine} openedId={openedId} seesNames={seesNames} />}
      </QueryState>
    </div>
  )
}

/** `toTheApp`: the page about the app is open to them too. Somebody on no team has no such page to be sent to. */
function Composer({ toTheApp }: { toTheApp: boolean }) {
  const errorText = useErrorText()
  const queryClient = useQueryClient()
  const [id, setId] = useState(() => crypto.randomUUID())
  const [topic, setTopic] = useState<ChurchTopic | ''>('')
  const [body, setBody] = useState('')
  const [anonymous, setAnonymous] = useState(false)
  const [sent, setSent] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const send = useMutation({
    mutationFn: () => sendChurchFeedback({ id, topic: topic as ChurchTopic, body, anonymous }),
    onSuccess: () => {
      setError(null)
      setSent(true)
      setId(crypto.randomUUID())
      setTopic('')
      setBody('')
      setAnonymous(false)
      void queryClient.invalidateQueries({ queryKey: CHURCH_FEEDBACK_KEY })
    },
    onError: (err: unknown) => setError(errorText(err, 'Could not send your feedback.')),
  })

  const wrong: Fault<'topic' | 'body'>[] = []
  if (!topic) wrong.push({ spot: 'topic', text: 'Choose what it is about.' })
  if (!body.trim()) wrong.push({ spot: 'body', text: 'Write your feedback.' })
  const form = usePutRight(wrong)
  const onSubmit = (e: FormEvent) => {
    e.preventDefault()
    if (form.check() && !send.isPending) send.mutate()
  }

  return (
    <SectionTile title="Send feedback" hint={toTheApp ? 'About the church. For something wrong with the app, use Feedback in the menu.' : 'About the church.'}>
      <form noValidate onSubmit={onSubmit}>
        {/* Held while it goes: what is changed in that moment would be cleared as if it had been sent. */}
        <fieldset disabled={send.isPending} className="flex min-w-0 flex-col gap-4">
          <div ref={form.at('topic')} className="flex flex-col gap-2">
            <span aria-hidden="true" className="required-mark text-label-md text-on-surface-variant">What it is about</span>
            <Select
              aria-label="What it is about"
              aria-required
              value={topic}
              onChange={(v) => {
                setSent(false)
                setTopic(v as ChurchTopic | '')
              }}
              options={[...CHURCH_TOPICS]}
              placeholder="Choose"
              {...form.marked('topic')}
            />
            <Reason id={form.reasonId('topic')} text={form.of('topic')} />
          </div>

          <div ref={form.at('body')} className="flex flex-col gap-2">
            <label className="flex flex-col gap-2">
              <span className="required-mark text-label-md text-on-surface-variant">Your feedback</span>
              <textarea
                value={body}
                onChange={(e) => {
                  setSent(false)
                  setBody(e.target.value.slice(0, MAX_BODY))
                }}
                rows={5}
                aria-label="Your feedback"
                aria-required="true"
                placeholder="What went well, or what would you change?"
                className={`${inputClasses} ${form.of('body') ? 'field-error' : ''}`}
                {...form.marked('body')}
              />
              <span className="self-end font-mono text-label-sm text-on-surface-faint">
                {body.length}/{MAX_BODY}
              </span>
            </label>
            <Reason id={form.reasonId('body')} text={form.of('body')} />
          </div>

          <SwitchLine
            label="Send it as anonymous"
            hint={
              anonymous
                ? 'It is marked Anonymous, and nobody who reads it sees your name except the Owner of the app.'
                : 'Your name is shown to the Owner and whoever else reads the feedback.'
            }
            checked={anonymous}
            onChange={setAnonymous}
          />

          <PutRight title="Not sent yet:" faults={form.faults} onGo={form.goTo} />
          {error && <p role="alert" className="rounded-[var(--radius-chip)] bg-error-container px-3 py-2 text-body-sm text-on-error-container">{error}</p>}
          <div className="flex flex-wrap items-center gap-3">
            <ActionButton type="submit" disabled={send.isPending}>
              {send.isPending ? 'Sending…' : 'Send feedback'}
            </ActionButton>
            {sent && (
              <span role="status" className="text-body-sm text-accent-green-soft">
                Thank you, it has been sent. Any reply shows here.
              </span>
            )}
          </div>
        </fieldset>
      </form>
    </SectionTile>
  )
}

function Yours({ items, openedId, seesNames }: { items: ChurchFeedback[]; openedId: string | null; seesNames: boolean }) {
  return (
    <section aria-labelledby="your-church-feedback" className="mt-8">
      <h2 id="your-church-feedback" className="text-headline-md text-on-surface">Your feedback</h2>
      {items.length === 0 ? (
        <p className="mt-3 text-body-sm text-on-surface-variant">Nothing sent yet. Whatever you send shows here, with where it stands and any reply.</p>
      ) : (
        <Cards items={items} openedId={openedId} seesNames={seesNames} />
      )}
    </section>
  )
}

function Everyones({ items, openedId, seesNames }: { items: ChurchFeedback[]; openedId: string | null; seesNames: boolean }) {
  // A link to one already dealt with opens on All, so it is there.
  const forOpened = () => (items.find((f) => f.id === openedId)?.status === 'done' ? 'all' : 'open')
  const [filter, setFilter] = useState<'open' | 'done' | 'all'>(forOpened)
  const [cameFor, setCameFor] = useState(openedId)
  if (openedId !== cameFor) {
    setCameFor(openedId)
    setFilter(forOpened())
  }
  // Those being answered stay on the page whatever happens to them meanwhile: another reader may mark
  // one as dealt with, and what is being typed goes with its card.
  const [writing, setWriting] = useState<string[]>([])
  const onWriting = (id: string, on: boolean) => setWriting((now) => (on ? [...now, id] : now.filter((w) => w !== id)))
  const within = (value: typeof filter) => items.filter((f) => value === 'all' || (f.status === 'done') === (value === 'done'))
  // By the name shown and never by one that is not, or the search would tell whose it is.
  const shown = within(filter)
  const listed = items.filter((f) => shown.includes(f) || writing.includes(f.id))
  const search = useListSearch(listed, (f) => [
    { text: f.body, weight: 3 },
    { text: `${senderOf(f, seesNames)} ${f.anonymous ? 'anonymous' : ''}`, weight: 2 },
    { text: `${topicLabel(f.topic)} ${f.reply ?? ''}` },
  ])
  return (
    <section aria-label="Everyone’s feedback" className="mt-5">
      <SegmentedControl
        label="Show"
        value={filter}
        onChange={setFilter}
        options={[
          { value: 'open', label: `Open (${within('open').length})` },
          { value: 'done', label: `Dealt with (${within('done').length})` },
          { value: 'all', label: `All (${items.length})` },
        ]}
        className="sm:w-fit"
      />
      <ListSearch search={search} label="Find a piece of feedback" placeholder="Find feedback by what it says or who sent it" noun={['piece', 'pieces']} className="mt-5" />
      {search.shown.length > 0 ? (
        <Cards items={search.shown} openedId={openedId} seesNames={seesNames} answerable onWriting={onWriting} />
      ) : (
        !search.searching && (
          <p className="mt-5 text-body-sm text-on-surface-variant">{filter === 'open' && items.length > 0 ? 'Nothing waiting: every piece of feedback has been dealt with.' : 'No feedback here yet.'}</p>
        )
      )}
    </section>
  )
}

type OnWriting = (id: string, on: boolean) => void

function Cards({ items, openedId, seesNames, answerable, onWriting }: { items: ChurchFeedback[]; openedId: string | null; seesNames: boolean; answerable?: boolean; onWriting?: OnWriting }) {
  return (
    <ul className="mt-3 flex flex-col gap-3">
      {items.map((f) => (
        <li key={f.id}>
          <Card item={f} seesNames={seesNames} answerable={answerable} onWriting={onWriting} highlighted={f.id === openedId} />
        </li>
      ))}
    </ul>
  )
}

function Card({ item, seesNames, answerable = false, highlighted, onWriting }: { item: ChurchFeedback; seesNames: boolean; answerable?: boolean; highlighted: boolean; onWriting?: OnWriting }) {
  const errorText = useErrorText()
  const queryClient = useQueryClient()
  const { ask, dialog } = useConfirmAction()
  const [answering, setAnswering] = useState(false)
  const answer = (on: boolean) => {
    setAnswering(on)
    onWriting?.(item.id, on)
  }
  const [error, setError] = useState<string | null>(null)
  const status = churchStatus(item.status)
  const name = senderOf(item, seesNames)

  const remove = useMutation({
    mutationFn: () => removeChurchFeedback(item.id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: CHURCH_FEEDBACK_KEY }),
    onError: (err: unknown) => setError(errorText(err, 'Could not remove that.')),
  })
  const takesBack = item.mine && item.status === 'new'

  return (
    <Tile as="article" padded={false} className={`p-5 ${highlighted ? 'shadow-[inset_0_0_0_2px_color-mix(in_oklab,var(--color-primary)_60%,transparent)]' : ''}`}>
      <div id={`feedback-${item.id}`} className="scroll-mt-28">
        <div className="flex flex-wrap items-center gap-2">
          <span className="min-w-0 text-body-sm font-medium text-on-surface [overflow-wrap:anywhere]">
            <Named text={name} />
          </span>
          {/* Said beside a name; where there is no name the word is already there. */}
          {item.anonymous && name !== 'Anonymous' && <Pill tone="neutral">Anonymous</Pill>}
          <Pill tone={status.tone}>{status.label}</Pill>
          <span className="ml-auto font-mono text-label-sm text-on-surface-faint">{formatRelativeTime(item.created_at)}</span>
        </div>
        <p className="mt-1 text-label-md text-on-surface-variant">{topicLabel(item.topic)}</p>
        <p className="mt-3 whitespace-pre-wrap break-words text-body-md text-on-surface">{item.body}</p>

        {item.reply && (
          <div className="mt-4 rounded-[var(--radius-row)] bg-raised px-4 py-3">
            <p className="font-mono text-label-sm text-on-surface-faint">Reply{item.replier ? ` from ${item.replier}` : ''}</p>
            <p className="mt-1 whitespace-pre-wrap break-words text-body-sm text-on-surface">{item.reply}</p>
          </div>
        )}
        {error && <p role="alert" className="mt-3 text-body-sm text-error">{error}</p>}

        {!answering && (answerable || takesBack) && (
          <div className="mt-4 flex flex-wrap gap-2">
            {answerable && (
              <ActionButton size="sm" tone="quiet" onClick={() => answer(true)}>
                {item.reply || item.status !== 'new' ? 'Change answer' : 'Answer'}
              </ActionButton>
            )}
            {(takesBack || (answerable && seesNames)) && (
              <ActionButton
                size="sm"
                tone="ghost"
                onClick={() =>
                  ask({
                    title: takesBack ? 'Take this feedback back?' : 'Delete this feedback?',
                    body: takesBack ? (item.reply ? 'It goes for good, with its reply.' : 'Nobody has answered it yet, so it simply goes.') : 'It goes for good, for you and for whoever sent it, with any reply.',
                    confirmLabel: takesBack ? 'Take back' : 'Delete',
                    onConfirm: () => remove.mutate(),
                  })
                }
              >
                {takesBack ? 'Take back' : 'Delete'}
              </ActionButton>
            )}
          </div>
        )}
        {answering && <AnswerForm item={item} onDone={() => answer(false)} />}
      </div>
      {dialog}
    </Tile>
  )
}

/** Where it stands, and a line back to whoever sent it: an anonymous one gets the reply too, and stays anonymous. */
function AnswerForm({ item, onDone }: { item: ChurchFeedback; onDone: () => void }) {
  const errorText = useErrorText()
  const queryClient = useQueryClient()
  const [status, setStatus] = useState<ChurchStatus>(item.status === 'new' ? 'looking' : item.status)
  const [reply, setReply] = useState(item.reply ?? '')
  const [error, setError] = useState<string | null>(null)
  const save = useMutation({
    mutationFn: () => answerChurchFeedback(item.id, status, reply),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: CHURCH_FEEDBACK_KEY })
      onDone()
    },
    onError: (err: unknown) => setError(errorText(err, 'Could not save that answer.')),
  })
  const unchanged = status === item.status && reply.trim() === (item.reply ?? '')
  return (
    <div className="mt-4 flex flex-col gap-3 rounded-[var(--radius-row)] bg-raised p-4">
      <SegmentedControl label="Where it stands" value={status} onChange={setStatus} options={CHURCH_STATUSES.map((s) => ({ value: s.value, label: s.label }))} />
      <textarea
        value={reply}
        onChange={(e) => setReply(e.target.value.slice(0, MAX_REPLY))}
        rows={3}
        aria-label="Reply to the sender"
        placeholder={item.anonymous ? 'A line back. It reaches them, and they stay anonymous. Optional.' : 'A line back, if you want to. Optional.'}
        className={inputClasses}
      />
      {error && <p role="alert" className="text-body-sm text-error">{error}</p>}
      <div className="flex flex-wrap items-center gap-2">
        <ActionButton size="sm" onClick={() => save.mutate()} disabled={unchanged || save.isPending}>
          {save.isPending ? 'Saving…' : 'Save and tell them'}
        </ActionButton>
        <ActionButton size="sm" tone="ghost" onClick={onDone}>
          Cancel
        </ActionButton>
      </div>
    </div>
  )
}
