import { useState, type FormEvent, type ReactNode } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ActionButton, Overlay, PageHeader, Pill, SectionTile, SegmentedControl, inputClasses } from '../components/Surface'
import { QueryState } from '../components/QueryState'
import { notRead } from '../lib/notRead'
import { ListSearch } from '../components/ListSearch'
import { useListSearch } from '../lib/useListSearch'
import { Switch } from '../components/SettingRows'
import { useConfirmAction } from '../components/ConfirmAction'
import { useErrorText } from '../lib/useErrorText'
import { useAuth } from '../auth/AuthContext'
import { usePermissions } from '../lib/usePermissions'
import { usePrayerLive } from '../lib/usePrayerLive'
import { formatRelativeTime } from '../lib/relativeTime'
import { fetchDepartments } from '../lib/queries'
import { AudienceEditor } from '../components/AudienceEditor'
import { Select } from '../components/Select'
import { ActionMenu, type MenuAction } from '../components/ActionMenu'
import {
  PRAYER_KEY,
  RESPONSES,
  RESPONSE_WORDS,
  addPrayerUpdate,
  addToPrayerList,
  askForPrayer,
  assignPrayer,
  deletePrayerList,
  removeFromPrayerList,
  savePrayerList,
  unassignPrayer,
  closePrayer,
  countsLine,
  editPrayer,
  fetchPrayerBoard,
  markPrayerAnswered,
  prayerSections,
  previewedBoard,
  removePrayer,
  removePrayerUpdate,
  reopenPrayer,
  respondToPrayer,
  whoAsked,
  type PrayerBoard,
  type PrayerList,
  type PrayerRequest,
  type PrayerResponse,
} from '../lib/prayer'
import { Named } from '../components/Named'

type Tab = 'requests' | 'mine' | 'testimonies' | 'assigned' | 'lists' | 'inbox'

/**
 * Prayer Requests (0197).
 *
 * Ask the pastors privately, or the whole church — with or without your
 * name. Pray for each other with one response each. Mark your own answered,
 * and it becomes a testimony of what God has done; or close it when it is
 * no longer needed. The pastors read the private requests in their inbox.
 */
export function PrayerPage() {
  const { viewAs } = useAuth()
  const { can } = usePermissions()
  const query = useQuery({ queryKey: PRAYER_KEY, queryFn: fetchPrayerBoard, refetchInterval: 60_000 })
  // Everybody else's prayers and updates, as they happen (0199).
  usePrayerLive()
  const [params, setParams] = useSearchParams()
  // Previewing a role: only what that role would be shown (lib/prayer).
  const board = query.data ? previewedBoard(query.data, viewAs, can) : undefined
  const sections = board ? prayerSections(board) : null
  const lists = board?.lists ?? []
  const showAssigned = (sections?.assigned.length ?? 0) > 0
  const showLists = lists.length > 0 || !!board?.may_run_lists
  const wanted = (params.get('tab') as Tab | null) ?? 'requests'
  const tab: Tab =
    (wanted === 'inbox' && !board?.pastoral) || (wanted === 'lists' && !showLists) || (wanted === 'assigned' && !showAssigned)
      ? 'requests'
      : wanted
  // Within the tab being read: by what was asked, who asked (where this reader is shown that), the testimony, or an update to it.
  const search = useListSearch(sections && tab !== 'lists' ? sections[tab] : [], (r) => [
    { text: r.body, weight: 3 },
    { text: `${r.author?.first_name ?? ''} ${r.author?.last_name ?? ''}`, weight: 2 },
    { text: `${r.testimony ?? ''} ${r.updates.map((u) => u.body).join(' ')}` },
  ])
  const choose = (next: Tab) => setParams(next === 'requests' ? {} : { tab: next }, { replace: true })

  const tabs: { value: Tab; label: string; hint: string; count: number }[] = sections
    ? [
        { value: 'requests', label: 'Requests', hint: 'Open, for the whole church', count: sections.requests.length },
        { value: 'mine', label: 'Mine', hint: 'Everything you have asked', count: sections.mine.length },
        { value: 'testimonies', label: 'Testimonies', hint: 'What God has done', count: sections.testimonies.length },
        ...(showAssigned
          ? [{ value: 'assigned' as Tab, label: 'Asked of me', hint: 'A pastor asked you to pray', count: sections.assigned.length }]
          : []),
        ...(showLists ? [{ value: 'lists' as Tab, label: 'Lists', hint: 'Prayer lists you are on', count: lists.length }] : []),
        ...(board?.pastoral
          ? [
              {
                value: 'inbox' as Tab,
                label: 'Pastors',
                hint: 'Private requests, for the pastors',
                count: sections.inbox.filter((r) => r.status === 'open').length,
              },
            ]
          : []),
      ]
    : []
  const [asking, setAsking] = useState(false)
  const [sent, setSent] = useState<string | null>(null)

  return (
    <div className="w-full max-w-[900px]">
      {/* Asking is one button, not a form standing over the page: the
          requests are what most people open it for, and they come first. */}
      <PageHeader
        title="Prayer Requests"
        description="Ask the pastors privately, or ask the whole church. Pray for each other, and see what God has done."
        action={
          <ActionButton
            glyph="+"
            onClick={() => {
              setSent(null)
              setAsking(true)
            }}
          >
            Ask for prayer
          </ActionButton>
        }
      />
      <div className="flex flex-col gap-4">
        {sent && (
          <p role="status" className="rounded-[var(--radius-row)] bg-raised px-4 py-3 text-body-sm text-accent-green-soft">
            {sent}
          </p>
        )}
        <QueryState isLoading={notRead(query)} error={query.error}>
          {board && sections && (
            <>
              {/* A section to a row, the width of the page, all of them in
                  one grouped list — a menu, drawn unlike the request cards
                  it leads to; the one you are in is filled blue. Six labels
                  in one line ran off a phone. */}
              <nav aria-label="Which requests">
                <ul className="divide-y divide-border-subtle overflow-hidden rounded-[var(--radius-card)] bg-surface-lowest hairline">
                  {tabs.map((t) => {
                    const on = tab === t.value
                    return (
                      <li key={t.value}>
                        <button
                          type="button"
                          aria-current={on ? 'true' : undefined}
                          aria-controls="prayer-shown"
                          onClick={() => choose(t.value)}
                          className={`tap flex w-full items-center gap-3 px-4 py-3 text-left transition-colors duration-200 ease-[var(--ease-glide)] ${
                            on ? 'bg-primary text-on-primary' : 'text-on-surface hover:bg-raised'
                          }`}
                        >
                          {/* White on the blue is 4.7:1. The count's pill
                              darkens the blue rather than lightening it,
                              so the number under it keeps that. */}
                          <span className="min-w-0 flex-1">
                            <span className="block text-body-md font-semibold">{t.label}</span>
                            <span className={`block text-label-md ${on ? 'font-semibold' : 'text-on-surface-variant'}`}>{t.hint}</span>
                          </span>
                          <span
                            className={`min-w-7 rounded-full px-2 py-0.5 text-center font-mono text-label-sm tabular ${
                              on ? 'bg-black/20 font-semibold' : 'bg-raised-strong text-on-surface-variant'
                            }`}
                          >
                            {t.count}
                          </span>
                          <span aria-hidden="true" className={`text-headline-sm leading-none ${on ? '' : 'text-on-surface-variant'}`}>
                            ›
                          </span>
                        </button>
                      </li>
                    )
                  })}
                </ul>
              </nav>
              {/* What the chosen row holds, under its own heading, so the
                  list above reads as the way in and this as the thing itself. */}
              <div id="prayer-shown" className="mt-4">
                {(() => {
                  const chosen = tabs.find((t) => t.value === tab)
                  return chosen ? (
                    <header className="mb-3 flex items-baseline gap-2.5 px-1">
                      <h2 className="text-headline-md text-on-surface">{chosen.label}</h2>
                      <span className="font-mono text-label-sm tabular text-on-surface-variant">{chosen.count}</span>
                    </header>
                  ) : null
                })()}
                {tab === 'lists' ? (
                  <ListsView board={board} />
                ) : sections[tab].length === 0 ? (
                  <p className="rounded-[var(--radius-row)] bg-surface-lowest px-4 py-6 text-center text-body-sm text-on-surface-variant hairline">
                    {EMPTY[tab]}
                  </p>
                ) : (
                  <>
                  <ListSearch search={search} label="Find a request" placeholder="Find a request by what it says or who asked" noun={['request', 'requests']} />
                  <ul aria-label={tabs.find((t) => t.value === tab)?.label} className="flex flex-col gap-3">
                    {search.shown.map((r) => (
                      <li key={r.id}>
                        {tab === 'testimonies' ? <TestimonyCard request={r} board={board} /> : <RequestCard request={r} board={board} />}
                      </li>
                    ))}
                  </ul>
                  </>
                )}
              </div>
            </>
          )}
        </QueryState>
      </div>
      {asking && (
        <AskSheet
          onClose={() => setAsking(false)}
          onSent={(message) => {
            setSent(message)
            setAsking(false)
          }}
        />
      )}
    </div>
  )
}

const EMPTY: Record<Tab, string> = {
  requests: 'No requests at the moment. Be the first to ask.',
  mine: 'You have not asked for prayer yet.',
  testimonies: 'No testimonies yet. When a prayer is answered, it is shared here.',
  assigned: 'Nobody has asked you to pray for anything just now.',
  lists: '',
  inbox: 'No private requests.',
}

function usePrayerMutation<T>(run: (arg: T) => Promise<unknown>, onDone?: () => void) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: run,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: PRAYER_KEY })
      onDone?.()
    },
  })
}

/** Who a private request reaches: said before it is sent, and after. */
const PRIVATE_READERS = 'The pastors, the Admins and the Owner can read it, and anybody they ask to pray for it.'

function AskSheet({ onClose, onSent }: { onClose: () => void; onSent: (message: string) => void }) {
  const errorText = useErrorText()
  const [kind, setKind] = useState<'general' | 'private'>('general')
  const [body, setBody] = useState('')
  const [anonymous, setAnonymous] = useState(false)
  const ask = usePrayerMutation(
    () => askForPrayer(kind, body, kind === 'general' && anonymous),
    () => onSent(kind === 'private' ? `Sent to the pastors. ${PRIVATE_READERS}` : 'Shared with the church.'),
  )

  return (
    <Overlay label="Ask for prayer" align="sheet" onDismiss={onClose}>
      <form
        aria-label="Ask for prayer"
        className="flex w-full flex-col gap-3 rounded-t-[var(--radius-card)] bg-surface-lowest p-6 shadow-[inset_0_0_0_1px_var(--color-outline-variant),var(--shadow-lifted)] sm:max-w-lg sm:rounded-[var(--radius-card)]"
        onSubmit={(e: FormEvent) => {
          e.preventDefault()
          if (body.trim()) ask.mutate(undefined)
        }}
      >
        <h2 className="text-headline-sm">Ask for prayer</h2>
        <p className="-mt-1 text-body-sm text-on-surface-variant">
          Everybody here can pray with you, or it can go to the pastors, if you prefer.
        </p>
        <SegmentedControl
          label="Who it is for"
          value={kind}
          onChange={setKind}
          options={[
            { value: 'general', label: 'The church' },
            { value: 'private', label: 'The pastors' },
          ]}
        />
        <textarea
          value={body}
          onChange={(e) => setBody(e.target.value.slice(0, 2000))}
          autoFocus
          rows={4}
          aria-label="What to pray for"
          placeholder={kind === 'private' ? 'What would you like the pastors to pray about?' : 'What can the church pray for?'}
          className={inputClasses}
        />
        {kind === 'general' ? (
          <label className="flex items-center justify-between gap-3 text-body-sm text-on-surface">
            <span>
              Post anonymously
              <span className="block text-label-sm text-on-surface-variant">
                Your name is hidden from everyone except the pastors, the Admins and the Owner.
              </span>
            </span>
            <Switch label="Post anonymously" checked={anonymous} onChange={setAnonymous} />
          </label>
        ) : (
          <p className="text-label-sm text-on-surface-variant">{PRIVATE_READERS}</p>
        )}
        {ask.error && (
          <p role="alert" className="text-body-sm text-accent-red-soft">
            {errorText(ask.error, 'Could not send it.')}
          </p>
        )}
        <div className="mt-3 flex flex-wrap justify-end gap-2">
          <ActionButton tone="quiet" onClick={onClose} disabled={ask.isPending}>
            Cancel
          </ActionButton>
          <ActionButton type="submit" disabled={ask.isPending || !body.trim()}>
            {ask.isPending ? 'Sending…' : kind === 'private' ? 'Send to the pastors' : 'Ask the church'}
          </ActionButton>
        </div>
      </form>
    </Overlay>
  )
}

function Meta({ request: r }: { request: PrayerRequest }) {
  return (
    <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-label-md text-on-surface-variant">
      <span className="font-medium text-on-surface"><Named text={whoAsked(r)} /></span>
      <span aria-hidden="true">·</span>
      <span>{formatRelativeTime(r.created_at)}</span>
      {r.kind === 'private' && <Pill tone="indigo">Private</Pill>}
      {r.status === 'answered' && <Pill tone="green">Answered</Pill>}
      {r.status === 'closed' && <Pill>Closed</Pill>}
    </p>
  )
}

function RequestCard({
  request: r,
  board,
  onList,
}: {
  request: PrayerRequest
  board: PrayerBoard
  /** Shown on a prayer list: its runners can take it off. */
  onList?: PrayerList
}) {
  const errorText = useErrorText()
  const confirm = useConfirmAction()
  const [assigning, setAssigning] = useState(false)
  const [listing, setListing] = useState(false)
  const unassign = usePrayerMutation((person: string) => unassignPrayer(r.id, person))
  const unlist = usePrayerMutation(() => removeFromPrayerList(onList!.id, r.id))
  const [editing, setEditing] = useState(false)
  const [updating, setUpdating] = useState(false)
  const [answering, setAnswering] = useState(false)
  const [text, setText] = useState('')
  const respond = useRespond(r)
  const update = usePrayerMutation(() => addPrayerUpdate(r.id, text), () => {
    setText('')
    setUpdating(false)
  })
  const close = usePrayerMutation(() => closePrayer(r.id))
  const reopen = usePrayerMutation(() => reopenPrayer(r.id))
  const remove = usePrayerMutation(() => removePrayer(r.id))
  const removeUpdate = usePrayerMutation((id: string) => removePrayerUpdate(id))
  const error =
    respond.error ?? update.error ?? close.error ?? reopen.error ?? remove.error ?? removeUpdate.error ?? unassign.error ?? unlist.error
  const counts = countsLine(r.counts)
  const open = r.status === 'open'
  const mayRemove = r.mine || board.pastoral || (board.moderator && r.kind === 'general')
  // Somebody else's open request is answered with the chips, which carry
  // their own counts; anything else just says how many have prayed.
  const responding = open && !r.mine
  const busy = editing || updating

  // What is done now and then lives behind ⋯, so the card shows the
  // request and the one or two things done to it most.
  const actions: MenuAction[] = []
  if (r.mine && open && !busy) {
    actions.push({ label: 'Edit', onSelect: () => setEditing(true) })
    actions.push({
      label: 'Close',
      hint: 'No longer needed',
      onSelect: () =>
        confirm.ask({
          title: 'Close this request?',
          body: 'For when it is no longer needed. It leaves the list, and is deleted after the days set in Settings › Page by Page. You can reopen it until then.',
          confirmLabel: 'Close it',
          onConfirm: () => close.mutate(undefined),
        }),
    })
  }
  if (r.mine && r.status === 'answered') actions.push({ label: 'Change testimony', onSelect: () => setAnswering(true) })
  if (r.mine && !open) actions.push({ label: 'Reopen', onSelect: () => reopen.mutate(undefined), disabled: reopen.isPending })
  // Their own as well: whoever may ask people to pray may ask for theirs
  // (prayer_assign has always allowed it; it only never asks the author).
  if (open && board.may_assign) actions.push({ label: 'Ask someone to pray', onSelect: () => setAssigning(true) })
  if (open && board.may_run_lists && board.lists.length > 0 && !onList)
    actions.push({ label: 'Add to a list', onSelect: () => setListing(true) })
  if (onList && board.may_run_lists)
    actions.push({ label: 'Take off this list', onSelect: () => unlist.mutate(undefined), disabled: unlist.isPending })
  if (mayRemove && !onList)
    actions.push({
      label: r.mine ? 'Delete' : 'Take down',
      tone: 'danger',
      onSelect: () =>
        confirm.ask({
          title: r.mine ? 'Delete your request?' : 'Take this request down?',
          body: r.mine
            ? 'It is gone for everybody, with its updates and who prayed.'
            : 'It is deleted for everybody, with its updates and who prayed. The person who asked is not told.',
          confirmLabel: r.mine ? 'Delete' : 'Take it down',
          onConfirm: () => remove.mutate(undefined),
        }),
    })

  return (
    <article className="rounded-[var(--radius-card)] bg-surface-lowest p-4 hairline sm:p-5">
      {r.assigned_to_me && (
        <p className="mb-2 rounded-[var(--radius-row)] bg-[color-mix(in_oklab,var(--color-accent-indigo)_12%,transparent)] px-3 py-2 text-label-md text-on-surface">
          {r.assigned_to_me.by ? <Named text={`${r.assigned_to_me.by.first_name} ${r.assigned_to_me.by.last_name}`} /> : 'A pastor'} asked you to
          pray for this{r.assigned_to_me.note ? `: “${r.assigned_to_me.note}”` : '.'}
        </p>
      )}
      <div className="flex items-start gap-2">
        <div className="min-w-0 flex-1">
          <Meta request={r} />
        </div>
        {actions.length > 0 && <ActionMenu label="this request" actions={actions} className="-mr-2 -mt-2" />}
      </div>
      {editing ? (
        <EditForm request={r} onDone={() => setEditing(false)} />
      ) : (
        <p className="mt-2 whitespace-pre-line break-words text-body-md text-on-surface">{r.body}</p>
      )}

      {r.status === 'answered' && r.testimony && (
        <blockquote className="mt-3 border-l border-border-subtle pl-3 text-body-sm text-on-surface">“{r.testimony}”</blockquote>
      )}

      {r.updates.length > 0 && (
        <ul aria-label="Updates" className="mt-3 flex flex-col gap-2">
          {r.updates.map((u) => (
            <li key={u.id} className="rounded-[var(--radius-row)] bg-raised px-3 py-2 text-body-sm text-on-surface">
              <span className="font-mono text-label-sm text-on-surface-faint">
                Update · {formatRelativeTime(u.created_at)}
              </span>
              <span className="block whitespace-pre-line break-words">{u.body}</span>
              {r.mine && (
                <button
                  type="button"
                  onClick={() => removeUpdate.mutate(u.id)}
                  className="tap mt-1 text-label-sm text-on-surface-faint hover:text-accent-red-soft"
                >
                  Remove update
                </button>
              )}
            </li>
          ))}
        </ul>
      )}

      {responding ? (
        <ResponseChips request={r} onChoose={(next) => respond.mutate(next === r.my_response ? null : next)} />
      ) : (
        counts && <p className="mt-3 text-label-md text-on-surface-variant">{counts}</p>
      )}

      {r.responders && r.responders.length > 0 && (
        <details className="mt-3 text-label-md text-on-surface-variant">
          <summary className="tap cursor-pointer">Who is praying</summary>
          <ul className="mt-1 flex flex-col gap-0.5">
            {r.responders.map((p, i) => (
              <li key={i}>
                <Named text={`${p.first_name} ${p.last_name}`} /> — {RESPONSE_WORDS[p.kind].counted}
              </li>
            ))}
          </ul>
        </details>
      )}

      {r.assignees && r.assignees.length > 0 && (
        <div className="mt-3 text-label-md text-on-surface-variant">
          <span className="font-mono text-label-sm text-on-surface-faint">Asked to pray</span>
          <ul aria-label="Asked to pray" className="mt-1 flex flex-wrap gap-1.5">
            {r.assignees.map((p) => (
              <li key={p.id} className="flex items-center gap-1 rounded-full bg-raised px-3 py-1">
                <span className="text-on-surface">
                  <Named text={`${p.first_name} ${p.last_name}`} />
                </span>
                <span>· {p.response ? RESPONSE_WORDS[p.response].counted : 'not yet'}</span>
                {board.may_assign && (
                  <button
                    type="button"
                    onClick={() => unassign.mutate(p.id)}
                    aria-label={`No longer ask ${p.first_name} ${p.last_name}`}
                    className="tap -mr-1 rounded-full px-1.5 text-on-surface-faint hover:text-accent-red-soft"
                  >
                    ×
                  </button>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}

      {updating && (
        <form
          aria-label="Add an update"
          className="mt-3 flex flex-col gap-2"
          onSubmit={(e) => {
            e.preventDefault()
            if (text.trim()) update.mutate(undefined)
          }}
        >
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value.slice(0, 1000))}
            rows={2}
            aria-label="The update"
            placeholder="How are things now?"
            className={inputClasses}
          />
          <div className="flex gap-2">
            <ActionButton type="submit" size="sm" disabled={update.isPending || !text.trim()}>
              Post update
            </ActionButton>
            <ActionButton tone="quiet" size="sm" onClick={() => setUpdating(false)}>
              Cancel
            </ActionButton>
          </div>
        </form>
      )}

      {error && (
        <p role="alert" className="mt-2 text-body-sm text-accent-red-soft">
          {errorText(error, 'Could not do that.')}
        </p>
      )}

      {r.mine && open && !busy && (
        <div className="mt-4 flex flex-wrap gap-2">
          <ActionButton size="sm" tone="success" onClick={() => setAnswering(true)}>
            Mark answered
          </ActionButton>
          <ActionButton size="sm" tone="quiet" onClick={() => setUpdating(true)}>
            Add an update
          </ActionButton>
        </div>
      )}
      {answering && <AnswerDialog request={r} onClose={() => setAnswering(false)} />}
      {assigning && <AssignDialog request={r} onClose={() => setAssigning(false)} />}
      {listing && <AddToListDialog request={r} lists={board.lists} onClose={() => setListing(false)} />}
      {confirm.dialog}
    </article>
  )
}

/**
 * I prayed · Still praying · Fasting, as three chips that say how many
 * have answered each way. Tapping one is your answer; tapping it again
 * takes it back. Yours is filled blue — the one thing on the card that is
 * yours to act on.
 */
function ResponseChips({ request: r, onChoose }: { request: PrayerRequest; onChoose: (next: PrayerResponse) => void }) {
  return (
    <div role="group" aria-label="Your response" className="mt-4 flex flex-wrap gap-2">
      {RESPONSES.map((k) => {
        const on = r.my_response === k
        const n = r.counts[k]
        return (
          <button
            key={k}
            type="button"
            aria-pressed={on}
            aria-label={`${RESPONSE_WORDS[k].button}, ${n}`}
            onClick={() => onChoose(k)}
            className={`tap inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-label-md transition-[background-color,color,box-shadow,transform] duration-200 ease-[var(--ease-glide)] active:scale-[0.97] active:duration-[80ms] ${
              on ? 'bg-primary font-semibold text-on-primary' : 'bg-raised-strong font-medium text-on-surface hairline hover:bg-raised'
            }`}
          >
            {RESPONSE_WORDS[k].button}
            <span className={`font-mono text-label-sm tabular ${on ? 'text-on-primary' : 'text-on-surface-variant'}`}>{n}</span>
          </button>
        )
      })}
    </div>
  )
}

function EditForm({ request: r, onDone }: { request: PrayerRequest; onDone: () => void }) {
  const errorText = useErrorText()
  const [body, setBody] = useState(r.body)
  const [anonymous, setAnonymous] = useState(r.anonymous)
  const save = usePrayerMutation(() => editPrayer(r.id, body, anonymous), onDone)
  return (
    <form
      aria-label="Edit your request"
      className="mt-2 flex flex-col gap-2"
      onSubmit={(e) => {
        e.preventDefault()
        if (body.trim()) save.mutate(undefined)
      }}
    >
      <textarea
        value={body}
        onChange={(e) => setBody(e.target.value.slice(0, 2000))}
        rows={3}
        aria-label="What to pray for"
        className={inputClasses}
      />
      {r.kind === 'general' && (
        <label className="flex items-center justify-between gap-3 text-body-sm text-on-surface">
          Post anonymously
          <Switch label="Post anonymously" checked={anonymous} onChange={setAnonymous} />
        </label>
      )}
      {save.error && (
        <p role="alert" className="text-body-sm text-accent-red-soft">
          {errorText(save.error, 'Could not save it.')}
        </p>
      )}
      <div className="flex gap-2">
        <ActionButton type="submit" size="sm" disabled={save.isPending || !body.trim()}>
          Save
        </ActionButton>
        <ActionButton tone="quiet" size="sm" onClick={onDone}>
          Cancel
        </ActionButton>
      </div>
    </form>
  )
}

/**
 * Marking it answered: in their own words if they like; their name only
 * if they tick it; a private request shared with everybody only if they
 * say so.
 */
function AnswerDialog({ request: r, onClose }: { request: PrayerRequest; onClose: () => void }) {
  const errorText = useErrorText()
  const [words, setWords] = useState(r.testimony ?? '')
  const [named, setNamed] = useState(r.testimony_named)
  const [share, setShare] = useState(r.shared)
  const goesPublic = r.kind === 'general' || share
  const answer = usePrayerMutation(() => markPrayerAnswered(r.id, words, goesPublic && named, share), onClose)

  return (
    <Overlay label="Mark answered" align="sheet" onDismiss={onClose}>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          answer.mutate(undefined)
        }}
        className="w-full rounded-t-[var(--radius-card)] bg-surface-lowest p-6 shadow-[inset_0_0_0_1px_var(--color-outline-variant),var(--shadow-lifted)] sm:max-w-md sm:rounded-[var(--radius-card)]"
      >
        <h2 className="text-headline-md">Praise God — answered</h2>
        <p className="mt-2 text-body-sm text-on-surface-variant">
          {r.kind === 'general'
            ? 'It moves to Testimonies, for everybody to see what God has done.'
            : 'It stays with the pastors, the Admins and the Owner, unless you share it as a testimony. Anybody who was asked to pray for it stops seeing it.'}
        </p>
        <textarea
          value={words}
          onChange={(e) => setWords(e.target.value.slice(0, 2000))}
          rows={3}
          aria-label="What happened"
          placeholder="What happened? (optional)"
          className={`${inputClasses} mt-4`}
        />
        {r.kind === 'private' && (
          <label className="mt-4 flex items-center justify-between gap-3 text-body-sm text-on-surface">
            <span>
              Share as a testimony
              <span className="block text-label-sm text-on-surface-variant">Everybody sees what you wrote and the request.</span>
            </span>
            <Switch label="Share as a testimony" checked={share} onChange={setShare} />
          </label>
        )}
        {goesPublic && (
          <label className="mt-4 flex items-center justify-between gap-3 text-body-sm text-on-surface">
            <span>
              Show my name
              <span className="block text-label-sm text-on-surface-variant">Off: it is shared anonymously.</span>
            </span>
            <Switch label="Show my name" checked={named} onChange={setNamed} />
          </label>
        )}
        {answer.error && (
          <p role="alert" className="mt-3 text-body-sm text-accent-red-soft">
            {errorText(answer.error, 'Could not mark it answered.')}
          </p>
        )}
        <div className="mt-6 flex flex-wrap justify-end gap-2">
          <ActionButton tone="quiet" onClick={onClose} disabled={answer.isPending}>
            Cancel
          </ActionButton>
          <ActionButton type="submit" tone="success" disabled={answer.isPending}>
            {answer.isPending ? 'Saving…' : 'Mark answered'}
          </ActionButton>
        </div>
      </form>
    </Overlay>
  )
}

function TestimonyCard({ request: r, board }: { request: PrayerRequest; board: PrayerBoard }) {
  const confirm = useConfirmAction()
  const errorText = useErrorText()
  const remove = usePrayerMutation(() => removePrayer(r.id))
  const counts = countsLine(r.counts)
  const mayRemove = r.mine || board.moderator
  return (
    <article className="rounded-[var(--radius-card)] bg-surface-lowest p-4 hairline sm:p-5">
      <div className="flex items-start gap-2">
        <p className="flex min-w-0 flex-1 flex-wrap items-center gap-x-2 gap-y-1 text-label-md text-on-surface-variant">
          <Pill tone="green">Answered</Pill>
          <span className="font-medium text-on-surface"><Named text={whoAsked(r)} /></span>
          {r.answered_at && (
            <>
              <span aria-hidden="true">·</span>
              <span>{formatRelativeTime(r.answered_at)}</span>
            </>
          )}
        </p>
        {mayRemove && (
          <ActionMenu
            label="this testimony"
            className="-mr-2 -mt-2"
            actions={[
              {
                label: r.mine ? 'Delete' : 'Take down',
                tone: 'danger',
                onSelect: () =>
                  confirm.ask({
                    title: r.mine ? 'Delete your testimony?' : 'Take this testimony down?',
                    body: 'It is deleted for everybody.',
                    confirmLabel: r.mine ? 'Delete' : 'Take it down',
                    onConfirm: () => remove.mutate(undefined),
                  }),
              },
            ]}
          />
        )}
      </div>
      {r.testimony && <p className="mt-2 whitespace-pre-line break-words text-body-lg text-on-surface">“{r.testimony}”</p>}
      <p className="mt-2 whitespace-pre-line break-words text-body-sm text-on-surface-variant">
        <span className="font-mono text-label-sm text-on-surface-faint">Asked · </span>
        {r.body}
      </p>
      {counts && <p className="mt-2 text-label-md text-on-surface-variant">Prayed for: {counts}</p>}
      {remove.error && (
        <p role="alert" className="mt-2 text-body-sm text-accent-red-soft">
          {errorText(remove.error, 'Could not do that.')}
        </p>
      )}
      {confirm.dialog}
    </article>
  )
}

function Sheet({ label, children, onClose, onSubmit }: { label: string; children: ReactNode; onClose: () => void; onSubmit: () => void }) {
  return (
    <Overlay label={label} align="sheet" onDismiss={onClose}>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          onSubmit()
        }}
        className="w-full rounded-t-[var(--radius-card)] bg-surface-lowest p-6 shadow-[inset_0_0_0_1px_var(--color-outline-variant),var(--shadow-lifted)] sm:max-w-md sm:rounded-[var(--radius-card)]"
      >
        {children}
      </form>
    </Overlay>
  )
}

/** Shown when a private request is passed on: whether the people it goes to learn who asked. */
function ShowNameSwitch({ request: r, on, onChange }: { request: PrayerRequest; on: boolean; onChange: (on: boolean) => void }) {
  if (r.kind !== 'private') {
    return r.anonymous ? (
      <p className="mt-4 text-label-md text-on-surface-variant">It was asked anonymously, so they will not see who asked.</p>
    ) : null
  }
  return (
    <label className="mt-4 flex items-center justify-between gap-3 text-body-sm text-on-surface">
      <span>
        Show who asked
        <span className="block text-label-sm text-on-surface-variant">Only if they are happy to be named. Off: just the request.</span>
      </span>
      <Switch label="Show who asked" checked={on} onChange={onChange} />
    </label>
  )
}

/** Asking members to pray on the pastors' behalf (0198). */
function AssignDialog({ request: r, onClose }: { request: PrayerRequest; onClose: () => void }) {
  const errorText = useErrorText()
  const [people, setPeople] = useState<string[]>([])
  const [showName, setShowName] = useState(false)
  const [note, setNote] = useState('')
  const assign = usePrayerMutation(() => assignPrayer(r.id, people, showName, note), onClose)
  return (
    <Sheet label="Ask someone to pray" onClose={onClose} onSubmit={() => people.length > 0 && assign.mutate(undefined)}>
      <h2 className="text-headline-md">Ask someone to pray</h2>
      <p className="mt-2 line-clamp-3 text-body-sm text-on-surface-variant">“{r.body}”</p>
      <div className="mt-4">
        <AudienceEditor
          label="Who to ask"
          teams={[]}
          people={people}
          allTeams={[]}
          withPeople
          withTeams={false}
          editable
          empty="Nobody chosen yet."
          onChange={(next) => setPeople(next.people)}
        />
      </div>
      <ShowNameSwitch request={r} on={showName} onChange={setShowName} />
      <input
        value={note}
        onChange={(e) => setNote(e.target.value.slice(0, 500))}
        placeholder="A word for them (optional)"
        aria-label="A word for them"
        className={`${inputClasses} mt-4`}
      />
      {assign.error && (
        <p role="alert" className="mt-3 text-body-sm text-accent-red-soft">
          {errorText(assign.error, 'Could not ask them.')}
        </p>
      )}
      <div className="mt-6 flex flex-wrap justify-end gap-2">
        <ActionButton tone="quiet" onClick={onClose} disabled={assign.isPending}>
          Cancel
        </ActionButton>
        <ActionButton type="submit" disabled={assign.isPending || people.length === 0}>
          {assign.isPending ? 'Asking…' : people.length > 1 ? `Ask ${people.length} people` : 'Ask them'}
        </ActionButton>
      </div>
    </Sheet>
  )
}

function AddToListDialog({ request: r, lists, onClose }: { request: PrayerRequest; lists: PrayerList[]; onClose: () => void }) {
  const errorText = useErrorText()
  const free = lists.filter((l) => !l.items.some((i) => i.request_id === r.id))
  const [listId, setListId] = useState(free[0]?.id ?? '')
  const [showName, setShowName] = useState(false)
  const add = usePrayerMutation(() => addToPrayerList(listId, r.id, showName), onClose)
  return (
    <Sheet label="Add to a prayer list" onClose={onClose} onSubmit={() => listId && add.mutate(undefined)}>
      <h2 className="text-headline-md">Add to a prayer list</h2>
      <p className="mt-2 line-clamp-3 text-body-sm text-on-surface-variant">“{r.body}”</p>
      {free.length === 0 ? (
        <p className="mt-4 text-body-sm text-on-surface-variant">It is on every list already.</p>
      ) : (
        <div className="mt-4">
          <Select value={listId} onChange={setListId} options={free.map((l) => ({ value: l.id, label: l.name }))} aria-label="Which list" />
        </div>
      )}
      <ShowNameSwitch request={r} on={showName} onChange={setShowName} />
      <p className="mt-3 text-label-sm text-on-surface-faint">Everybody on the list is told.</p>
      {add.error && (
        <p role="alert" className="mt-3 text-body-sm text-accent-red-soft">
          {errorText(add.error, 'Could not add it.')}
        </p>
      )}
      <div className="mt-6 flex flex-wrap justify-end gap-2">
        <ActionButton tone="quiet" onClick={onClose} disabled={add.isPending}>
          Cancel
        </ActionButton>
        <ActionButton type="submit" disabled={add.isPending || !listId}>
          {add.isPending ? 'Adding…' : 'Add'}
        </ActionButton>
      </div>
    </Sheet>
  )
}

/**
 * Prayer lists (0198): a name, the people and teams on it, and the
 * requests on it, for praying through together. Runners make and fill
 * them; everybody on one sees it here.
 */
function ListsView({ board }: { board: PrayerBoard }) {
  const [making, setMaking] = useState(false)
  const byId = new Map(board.requests.map((r) => [r.id, r]))
  return (
    <div className="flex flex-col gap-4">
      {board.may_run_lists &&
        (making ? (
          <ListForm onDone={() => setMaking(false)} />
        ) : (
          <div>
            <ActionButton tone="quiet" glyph="+" onClick={() => setMaking(true)}>
              New prayer list
            </ActionButton>
          </div>
        ))}
      {board.lists.length === 0 && (
        <p className="rounded-[var(--radius-row)] bg-surface-lowest px-4 py-6 text-center text-body-sm text-on-surface-variant hairline">
          No prayer lists yet. Make one for a chain prayer, then add requests to it from Requests or the Pastors tab.
        </p>
      )}
      {board.lists.map((l) => (
        <ListSection key={l.id} list={l} board={board} requests={l.items.flatMap((i) => byId.get(i.request_id) ?? [])} />
      ))}
    </div>
  )
}

function ListSection({ list: l, board, requests }: { list: PrayerList; board: PrayerBoard; requests: PrayerRequest[] }) {
  const confirm = useConfirmAction()
  const [editing, setEditing] = useState(false)
  const remove = usePrayerMutation(() => deletePrayerList(l.id))
  const count = (l.members?.teams.length ?? 0) + (l.members?.people.length ?? 0)
  return (
    <SectionTile
      title={l.name}
      hint={`${requests.length === 1 ? '1 request' : `${requests.length} requests`}${
        l.members ? ` · ${count === 0 ? 'nobody on it yet' : count === 1 ? '1 team or person on it' : `${count} teams and people on it`}` : ''
      }`}
      collapsible
      defaultOpen={false}
    >
      {editing && <ListForm list={l} onDone={() => setEditing(false)} />}
      {board.may_run_lists && !editing && (
        <div className="mb-3 flex flex-wrap gap-2">
          <ActionButton size="sm" tone="quiet" onClick={() => setEditing(true)}>
            Edit list
          </ActionButton>
          <ActionButton
            size="sm"
            tone="ghost"
            onClick={() =>
              confirm.ask({
                title: `Delete ${l.name}?`,
                body: 'The list goes. The requests on it stay where they are.',
                confirmLabel: 'Delete list',
                onConfirm: () => remove.mutate(undefined),
              })
            }
          >
            Delete list
          </ActionButton>
        </div>
      )}
      {requests.length === 0 ? (
        <p className="text-body-sm text-on-surface-variant">Nothing on this list yet.</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {requests.map((r) => (
            <li key={r.id}>
              <RequestCard request={r} board={board} onList={l} />
            </li>
          ))}
        </ul>
      )}
      {confirm.dialog}
    </SectionTile>
  )
}

function ListForm({ list, onDone }: { list?: PrayerList; onDone: () => void }) {
  const errorText = useErrorText()
  const teamsQuery = useQuery({ queryKey: ['departments'], queryFn: fetchDepartments })
  const [name, setName] = useState(list?.name ?? '')
  const [members, setMembers] = useState(list?.members ?? { teams: [], people: [] })
  const save = usePrayerMutation(() => savePrayerList(list?.id ?? null, name, members), onDone)
  return (
    <form
      aria-label={list ? `Edit ${list.name}` : 'New prayer list'}
      className="mb-3 flex flex-col gap-3 rounded-[var(--radius-row)] bg-raised p-4"
      onSubmit={(e) => {
        e.preventDefault()
        if (name.trim()) save.mutate(undefined)
      }}
    >
      <input
        value={name}
        onChange={(e) => setName(e.target.value.slice(0, 80))}
        placeholder="Name, e.g. Friday chain prayer"
        aria-label="List name"
        className={inputClasses}
      />
      <AudienceEditor
        label="Who is on it"
        teams={members.teams}
        people={members.people}
        allTeams={(teamsQuery.data ?? []).map((d) => ({ id: d.id, name: d.name }))}
        withPeople
        editable
        empty="Nobody yet — add teams or people."
        onChange={setMembers}
      />
      {save.error && (
        <p role="alert" className="text-body-sm text-accent-red-soft">
          {errorText(save.error, 'Could not save the list.')}
        </p>
      )}
      <div className="flex gap-2">
        <ActionButton type="submit" size="sm" disabled={save.isPending || !name.trim()}>
          {save.isPending ? 'Saving…' : list ? 'Save list' : 'Make list'}
        </ActionButton>
        <ActionButton tone="quiet" size="sm" onClick={onDone}>
          Cancel
        </ActionButton>
      </div>
    </form>
  )
}

/**
 * A response shows the moment it is tapped — the button and the counts —
 * and the board is asked again once the database has it, which puts it
 * right if the database said no.
 */
function useRespond(r: PrayerRequest) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (next: PrayerRequest['my_response']) => respondToPrayer(r.id, next),
    onMutate: async (next) => {
      await queryClient.cancelQueries({ queryKey: PRAYER_KEY })
      const before = queryClient.getQueryData<PrayerBoard>(PRAYER_KEY)
      if (before) {
        queryClient.setQueryData<PrayerBoard>(PRAYER_KEY, {
          ...before,
          requests: before.requests.map((x) => {
            if (x.id !== r.id) return x
            const counts = { ...x.counts }
            if (x.my_response) counts[x.my_response] = Math.max(0, counts[x.my_response] - 1)
            if (next) counts[next] += 1
            return { ...x, my_response: next, counts }
          }),
        })
      }
      return { before }
    },
    onError: (_err, _next, context) => {
      if (context?.before) queryClient.setQueryData(PRAYER_KEY, context.before)
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: PRAYER_KEY }),
  })
}
