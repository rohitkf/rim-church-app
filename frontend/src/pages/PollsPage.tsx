import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { Lifespan } from '../components/Lifespan'
import { ServiceCountdown } from '../components/ServiceCountdown'
import { useSearchParams } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { z } from 'zod'
import { supabase } from '../lib/supabaseClient'
import { useAuth } from '../auth/AuthContext'
import { usePermissions } from '../lib/usePermissions'
import { useErrorText } from '../lib/useErrorText'
import { fetchDepartments } from '../lib/queries'
import { todayIso } from '../lib/monthGrid'
import { formatServiceDay } from '../lib/sunday'
import { POLLS_KEY, POLL_AUDIENCES, audienceLabel, type PollAudience } from '../lib/pollAudience'
import { QueryState } from '../components/QueryState'
import { notRead } from '../lib/notRead'
import { ListSearch } from '../components/ListSearch'
import { useListSearch } from '../lib/useListSearch'
import { ActionButton, Eyebrow, Field, PageHeader, Pill, SegmentedControl, Tile, inputClasses, type PillTone } from '../components/Surface'
import { CheckIcon, CloseIcon, ShareIosIcon } from '../components/icons'
import { pollLink, shareLink } from '../lib/shareLink'
import { Select } from '../components/Select'
import { DateTimeField } from '../components/DateTimeFields'
import { useConfirmAction } from '../components/ConfirmAction'
import {
  optionShare,
  pollIsOpen,
  topOptions,
  withTopFirst,
  respondentsFrom,
  tallyFromRows,
  timeLeft,
  type ChoiceMode,
  type PollTallyRow,
} from '../lib/polls'
import { useAppSettings } from '../lib/appSettings'
import { guestCandidates, guestNote, guestPayload, type RotaPlace, type TeamPlace } from '../lib/pollGuests'
import { PollGuestPicker } from '../components/PollGuestPicker'
import { REMINDERS_KEY } from '../lib/reminders'
import {
  NO_OPTION_NOTES,
  NO_WRITTEN,
  POLL_NOTE_PROMPT_MAX,
  fetchPollOptionNotes,
  fetchPollWritten,
  alsoRead,
  type PollOptionNotes,
  type PollWritten,
} from '../lib/pollWritten'
import { PollOptionNote } from '../components/PollOptionNote'
import { PollWrittenAnswers } from '../components/PollWrittenAnswers'
import { defaultPollClear, pollClearProblem, toLocalInput, untilText } from '../lib/expiry'
import { PutRight, Reason, Refused } from '../components/PutRight'
import { usePutRight, type Fault } from '../lib/usePutRight'
import { READER_LOCALE } from '../lib/readerLocale'
import { Named } from '../components/Named'

const pollSchema = z.object({
  id: z.string(),
  audience: z.enum(POLL_AUDIENCES).default('team'),
  department_id: z.string().nullable(),
  service_id: z.string().nullable().default(null),
  recipient_ids: z.array(z.string()).default([]),
  created_by: z.string(),
  question: z.string(),
  choice_mode: z.enum(['single', 'multiple']),
  /** Picked from options, or answered in the person's own words (0407). */
  answer_kind: z.enum(['choice', 'written']).catch('choice'),
  /** For a written poll: who reads the answers (0407). */
  answers_seen_by: z.enum(['asker', 'everyone']).catch('asker'),
  /** Whether the names stay with the Owner (0172). */
  anonymous: z.boolean().default(true),
  /** Whether guests are asked, and which: null is every one (0177). */
  include_guests: z.boolean().default(true),
  guest_ids: z.array(z.string()).nullable().default(null),
  closes_at: z.string().nullable(),
  /** Whether it was put to this person (0443): Overwatch reads every poll, and answers only its own. */
  asked_of_me: z.boolean().default(true),
  /** When it is deleted with every answer (0128). */
  clears_at: z.string(),
  created_at: z.string(),
  department: z.object({ name: z.string() }).nullable().default(null),
  service: z.object({ date: z.string(), service_type: z.string() }).nullable().default(null),
  options: z.array(
    z.object({
      id: z.string(),
      label: z.string(),
      sort_order: z.number(),
      /** Whoever picks it is offered a box for a short note, and what the box asks (0409). */
      asks_note: z.boolean().catch(false),
      note_prompt: z.string().nullable().catch(null),
    }),
  ),
  /*
   * The answer rows the database lets this person see (0172): their own,
   * and everybody's when the poll is named or they may see the names.
   */
  votes: z.array(
    z.object({
      option_id: z.string(),
      user_id: z.string(),
      voter: z
        .object({
          first_name: z.string(),
          last_name: z.string(),
          // Only the memberships this viewer may read come back (0003).
          teams: z
            .array(
              z.object({
                member_type: z.string(),
                department: z.object({ name: z.string() }).nullable().default(null),
              }),
            )
            .default([]),
        })
        .nullable()
        .default(null),
    }),
  ),
})
type Poll = z.infer<typeof pollSchema> & { tally: PollTallyRow[]; written: PollWritten; optionNotes: PollOptionNotes }

const tallySchema = z.object({
  poll_id: z.string(),
  option_id: z.string(),
  votes: z.number(),
  voters: z.number(),
})

// The database decides which of these come back: a poll is visible to
// exactly the people it was addressed to (0114), so this asks for all of
// them and gets only the caller's own.
async function fetchPolls(): Promise<Poll[]> {
  const { data, error } = await supabase
    .from('team_polls')
    .select(
      'id, audience, department_id, service_id, recipient_ids, include_guests, guest_ids, created_by, question, choice_mode, answer_kind, answers_seen_by, anonymous, asked_of_me, closes_at, clears_at, created_at, department:departments(name), service:services(date, service_type), options:team_poll_options(id, label, sort_order, asks_note, note_prompt), votes:team_poll_votes(option_id, user_id, voter:profiles(first_name, last_name, teams:department_members(member_type, department:departments(name))))',
    )
    .order('created_at', { ascending: false })
  if (error) throw error
  const polls = z.array(pollSchema).parse(data)
  if (polls.length === 0) return []
  // The counts come from the database, which sees every answer; the rows
  // above are only the ones this person may (0172).
  const tallies = await supabase.rpc('poll_tallies', { p_polls: polls.map((p) => p.id) })
  if (tallies.error) throw tallies.error
  const rows = z.array(tallySchema).parse(tallies.data ?? [])
  // A written poll's answers, as far as this person may read them (0407).
  const written = await fetchPollWritten(polls.filter((p) => p.answer_kind === 'written').map((p) => p.id))
  // The notes under options that ask for a detail, as far as this person may read them (0409).
  const optionNotes = await fetchPollOptionNotes(polls.filter((p) => p.options.some((o) => o.asks_note)).map((p) => p.id))
  return polls.map((p) => ({
    ...p,
    tally: rows.filter((r) => r.poll_id === p.id),
    written: written.get(p.id) ?? NO_WRITTEN,
    optionNotes: optionNotes.get(p.id) ?? NO_OPTION_NOTES,
  }))
}

const personSchema = z.object({ id: z.string(), first_name: z.string(), last_name: z.string() })
type Person = z.infer<typeof personSchema>

async function fetchPeople(): Promise<Person[]> {
  const { data, error } = await supabase
    .from('profiles')
    .select('id, first_name, last_name')
    .order('first_name')
  if (error) throw error
  return z.array(personSchema).parse(data)
}

const upcomingSchema = z.object({ id: z.string(), date: z.string(), service_type: z.string() })

async function fetchUpcomingServices(from: string) {
  const { data, error } = await supabase
    .from('services')
    .select('id, date, service_type')
    .gte('date', from)
    .order('date')
    .limit(20)
  if (error) throw error
  return z.array(upcomingSchema).parse(data)
}

const placeSchema = z.object({
  user_id: z.string(),
  department_id: z.string(),
  member_type: z.string(),
  department: z.object({ name: z.string() }).nullable().default(null),
  person: z.object({ first_name: z.string(), last_name: z.string() }).nullable().default(null),
})

/** Every team place the asker can read (0003): an Admin, all; a Head, their own team's. */
async function fetchTeamPlaces(): Promise<TeamPlace[]> {
  const { data, error } = await supabase
    .from('department_members')
    .select('user_id, department_id, member_type, department:departments(name), person:profiles(first_name, last_name)')
  if (error) throw error
  return z
    .array(placeSchema)
    .parse(data)
    .map((p) => ({
      user_id: p.user_id,
      department_id: p.department_id,
      member_type: p.member_type,
      team: p.department?.name ?? 'A team',
      name: p.person ? `${p.person.first_name} ${p.person.last_name}`.trim() : 'Somebody',
    }))
}

async function fetchServiceRota(serviceId: string): Promise<RotaPlace[]> {
  const { data, error } = await supabase
    .from('rota_assignments')
    .select('user_id, department_id')
    .eq('service_id', serviceId)
  if (error) throw error
  return z.array(z.object({ user_id: z.string(), department_id: z.string() })).parse(data)
}

const AUDIENCE_TONE: Record<PollAudience, PillTone> = {
  everyone: 'blue',
  team: 'indigo',
  people: 'orange',
  service: 'green',
}

/** A ticking clock, so a deadline visibly runs down rather than just being a date. */
function useNow(active: boolean): number {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    if (!active) return
    const id = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(id)
  }, [active])
  return now
}

/**
 * Polls.
 *
 * They lived inside a team's chat, which meant the church could only ever
 * ask one team at a time. A poll now says who it is for — everyone, one
 * team, the people named, or whoever is serving at a service — and this
 * page shows each person the ones addressed to them. That is the
 * database's rule, not this page's: a poll somebody was not asked never
 * reaches their browser.
 *
 * Asking is a leadership act: an Admin may ask anybody, a Head their own
 * team, whole or at a service. Answering belongs to everyone asked. A
 * deadline stops the buttons here and the writes in the database, which
 * are two different promises and both are needed.
 */
export function PollsPage() {
  const { session, isAdmin, ledDepartmentIds, viewAs } = useAuth()
  const errorText = useErrorText()
  const queryClient = useQueryClient()
  const myId = session?.user.id ?? null
  // Who may ask is the church's to say (Settings › Access & Privileges,
  // msg.polls). Changing or removing a poll is its asker's, an Admin's —
  // the Owner is one (0177) — or, for a poll that is a team's own, that
  // team's Head's or Assisting Head's (0179).
  const { can } = usePermissions()
  const departmentsForAsk = useQuery({ queryKey: ['departments'], queryFn: fetchDepartments })
  const canAsk =
    can('msg.polls') || (departmentsForAsk.data ?? []).some((d) => can('msg.polls', { departmentId: d.id }))
  const [params] = useSearchParams()
  const openedId = params.get('poll')

  const [composing, setComposing] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  /** The poll whose link was just handed over, and how: said on its card. */
  const [shared, setShared] = useState<{ id: string; how: 'copied' | 'failed' } | null>(null)

  const pollsQuery = useQuery({ queryKey: POLLS_KEY, queryFn: fetchPolls, enabled: !!myId })

  // Only tick while something is actually counting down — and every poll
  // now clears at some point (0128), so something always is.
  const anyDeadline = (pollsQuery.data ?? []).length > 0
  const now = useNow(anyDeadline)
  // The database stops returning a poll once it clears; this takes it off
  // a screen that has been open since before then.
  const polls = useMemo(
    () => (pollsQuery.data ?? []).filter((p) => new Date(p.clears_at).getTime() > now),
    [pollsQuery.data, now],
  )
  const search = useListSearch(polls, (p) => [{ text: p.question, weight: 3 }, { text: p.options.map((o) => o.label).join(' ') }])

  // A tap on the notification lands on the poll it was about.
  useEffect(() => {
    if (!openedId || !pollsQuery.data) return
    document.getElementById(`poll-${openedId}`)?.scrollIntoView?.({ block: 'center' })
  }, [openedId, pollsQuery.data])

  // A link somebody was sent (lib/shareLink) to a poll that is not among
  // theirs: it was asked of other people, or it has cleared. The database
  // decides which; the page only knows it is not here, and says so rather
  // than showing a list with nothing marked.
  const linkedPollMissing = !!openedId && !!pollsQuery.data && !polls.some((p) => p.id === openedId)

  /**
   * Hand over the link to a poll. On a phone the system's sheet says all
   * that needs saying; a copy, or a link that could not be copied, is said
   * on the card.
   */
  const share = async (poll: Poll) => {
    const how = await shareLink({ title: 'A poll for you', text: poll.question, url: pollLink(poll.id) })
    setShared(how === 'copied' || how === 'failed' ? { id: poll.id, how } : null)
  }

  // An answer also takes the poll off the dashboard's reminders.
  const invalidate = () => {
    void queryClient.invalidateQueries({ queryKey: REMINDERS_KEY })
    return queryClient.invalidateQueries({ queryKey: POLLS_KEY })
  }

  // How the church runs its polls (Settings › Page by Page › Polls, 0181).
  const pollRules = useAppSettings()
  const leadsTeam = (poll: Poll) => !!poll.department_id && ledDepartmentIds.includes(poll.department_id)
  const mayManage = (poll: Poll) =>
    isAdmin || poll.created_by === myId || (pollRules.poll_managed_by === 'leads' && leadsTeam(poll))
  // Who sees the most-picked options lifted and marked. The counts are on
  // every card anyway; this is only how they are laid out.
  const seesTop = (poll: Poll) =>
    pollRules.poll_top_seen_by === 'everyone' ||
    isAdmin ||
    poll.created_by === myId ||
    (pollRules.poll_top_seen_by === 'leads' && leadsTeam(poll))

  // Seen as Overwatch, the way the database will answer Overwatch itself.
  const askedOfMe = (poll: Poll) =>
    viewAs?.as === 'overwatch' ? poll.audience === 'everyone' || poll.created_by === myId : poll.asked_of_me

  const vote = useMutation({
    mutationFn: async ({ poll, optionId, on }: { poll: Poll; optionId: string; on: boolean }) => {
      if (on) {
        // The single-choice rule lives in a database trigger, so picking a
        // different option here is one insert, not a delete and an insert
        // that could fail between the two.
        const { error: e } = await supabase
          .from('team_poll_votes')
          .insert({ poll_id: poll.id, option_id: optionId, user_id: myId! })
        if (e) throw e
      } else {
        const { error: e } = await supabase
          .from('team_poll_votes')
          .delete()
          .eq('option_id', optionId)
          .eq('user_id', myId!)
        if (e) throw e
      }
    },
    onSuccess: () => {
      setError(null)
      invalidate()
    },
    onError: (err: unknown) => setError(errorText(err, 'Could not record that answer.')),
  })

  const removePoll = useMutation({
    mutationFn: async (id: string) => {
      const { error: e } = await supabase.from('team_polls').delete().eq('id', id)
      if (e) throw e
    },
    onSuccess: () => {
      setError(null)
      invalidate()
    },
    onError: (err: unknown) => setError(errorText(err, 'Could not delete that poll.')),
  })

  const { ask, dialog } = useConfirmAction()

  return (
    <div className="w-full max-w-3xl">
      <PageHeader
        title="Polls"
        description="The questions put to you — by the church, your team, or for a service you are on."
        action={
          canAsk &&
          !composing && (
            <button
              type="button"
              onClick={() => setComposing(true)}
              className="tap rounded-full bg-primary px-4 py-2 text-body-sm font-semibold text-on-primary hover:opacity-90"
            >
              New poll
            </button>
          )
        }
      />
      <Lifespan page="polls" className="mb-4" />

      {error && (
        <p className="mb-4 rounded-[var(--radius-chip)] bg-error-container px-3 py-2 text-body-sm text-on-error-container">
          {error}
        </p>
      )}

      {linkedPollMissing && (
        <p role="status" className="mb-4 rounded-[var(--radius-chip)] bg-raised px-3 py-2.5 text-body-sm text-on-surface hairline">
          The poll that link was for isn’t on your list. It was asked of other people, or it has been cleared since.
        </p>
      )}

      {composing && canAsk && (
        <PollComposer
          onDone={() => {
            setComposing(false)
            invalidate()
          }}
          onCancel={() => setComposing(false)}
          onError={setError}
        />
      )}

      <QueryState
        isLoading={pollsQuery.isLoading}
        error={pollsQuery.error}
        isEmpty={polls.length === 0}
        emptyMessage={canAsk ? 'No polls yet — ask something.' : 'Nobody has asked you anything yet.'}
      >
        <ListSearch search={search} label="Find a poll" placeholder="Find a poll by its question or an answer" noun={['poll', 'polls']} className="mt-4" />
        <ul className="mt-4 flex flex-col gap-4">
          {search.shown.map((poll) => {
            const open = pollIsOpen(poll.closes_at, now)
            const askedMe = askedOfMe(poll)
            const asked = [...poll.options].sort((a, b) => a.sort_order - b.sort_order)
            const { counts, mine, voters } = tallyFromRows(
              asked.map((o) => o.id),
              poll.tally,
              poll.votes,
              myId,
            )
            const top = seesTop(poll) ? topOptions(counts, pollRules.poll_top_count) : new Set<string>()
            const options = withTopFirst(asked, top, counts)
            // Names reach the browser only for whoever may see them; on an
            // anonymous poll that is the Owner and whoever Settings allows.
            const named = poll.votes.filter((v) => v.voter)
            const showNames = named.some((v) => v.user_id !== myId)
            const namesFor = (optionId: string) =>
              named
                .filter((v) => v.option_id === optionId)
                .map((v) => `${v.voter!.first_name} ${v.voter!.last_name}`.trim())
            const respondents = showNames ? respondentsFrom(poll.votes) : []
            const isWritten = poll.answer_kind === 'written'
            // The notes under an option, for whoever may read them (0409). Your own is left out while its
            // box is on screen just above, so it is not said twice.
            const notesOn = (option: Poll['options'][number]) =>
              (poll.optionNotes.notes ?? []).filter(
                (n) => n.option_id === option.id && !(n.mine && open && option.asks_note && mine.has(option.id)),
              )
            const answerCount = isWritten ? poll.written.count : voters

            return (
              <li key={poll.id} id={`poll-${poll.id}`}>
                <Tile className={openedId === poll.id ? 'ring-2 ring-primary/50' : ''}>
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <span className="flex flex-wrap items-center gap-1.5">
                        <Pill tone={AUDIENCE_TONE[poll.audience]} className="max-w-full">
                          <span className="truncate">{audienceLabel(poll)}</span>
                        </Pill>
                        {guestNote(poll) && <Pill tone="neutral">{guestNote(poll)}</Pill>}
                      </span>
                      <h2 className="mt-2 break-words text-body-lg font-medium text-on-surface">
                        {poll.question}
                      </h2>
                    </div>
                    {mayManage(poll) && editingId !== poll.id && (
                      <div className="flex shrink-0 items-center gap-3">
                      <button
                        type="button"
                        onClick={() => setEditingId(poll.id)}
                        aria-label={`Edit poll: ${poll.question}`}
                        className="tap text-label-sm text-on-surface-faint hover:text-on-surface"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          ask({
                            title: 'Delete this poll?',
                            body: (
                              <>
                                <strong>{poll.question}</strong> and every answer given to it go
                                for good.
                              </>
                            ),
                            onConfirm: () => removePoll.mutate(poll.id),
                          })
                        }
                        aria-label={`Delete poll: ${poll.question}`}
                        className="tap shrink-0 text-label-sm text-on-surface-faint hover:text-error"
                      >
                        Delete
                      </button>
                      </div>
                    )}
                  </div>

                  {editingId === poll.id ? (
                    <PollEditor
                      poll={poll}
                      counts={counts}
                      answered={answerCount > 0}
                      onDone={() => {
                        setEditingId(null)
                        invalidate()
                      }}
                      onCancel={() => setEditingId(null)}
                      onError={setError}
                    />
                  ) : (
                  <>
                  <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1 font-mono text-label-sm text-on-surface-faint">
                    <span>{isWritten ? 'Written answers' : poll.choice_mode === 'single' ? 'Pick one' : 'Pick any'}</span>
                    <span aria-hidden="true">·</span>
                    <span>{poll.anonymous ? 'Anonymous' : 'Named'}</span>
                    <span aria-hidden="true">·</span>
                    <span>
                      {answerCount} {answerCount === 1 ? 'answer' : 'answers'}
                    </span>
                    {poll.closes_at && !open && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>Closed</span>
                      </>
                    )}
                  </div>

                  {/* A deadline runs down as a clock, the way every other
                      deadline in the app does, rather than as "4d 7h left"
                      in the small print: it is the one thing on the card
                      that changes whether an answer still counts. */}
                  {poll.closes_at && open && (
                    <div className="mt-2">
                      <ServiceCountdown
                        startsAt={poll.closes_at}
                        label="to answer"
                        until="closes"
                        fallback={
                          <span className="font-mono text-label-sm text-accent-orange-soft">
                            {timeLeft(poll.closes_at, now)}
                          </span>
                        }
                      />
                    </div>
                  )}

                  {/* And how long the poll itself has left (the Owner, 29 December 2026). Its own line, under the
                      deadline's: the two are different moments, and a poll with no deadline still has this one. */}
                  <div className="mt-1.5" title={new Date(poll.clears_at).toLocaleString(READER_LOCALE)}>
                    <ServiceCountdown
                      startsAt={poll.clears_at}
                      label="until this poll is deleted"
                      fallback={
                        <span className="font-mono text-label-sm text-on-surface-faint">Deleted {untilText(poll.clears_at, now)}</span>
                      }
                    />
                  </div>

                  {isWritten ? (
                    <PollWrittenAnswers
                      pollId={poll.id}
                      question={poll.question}
                      written={poll.written}
                      open={open}
                      seenBy={poll.answers_seen_by}
                      anonymous={poll.anonymous}
                      also={alsoRead(pollRules.poll_voters_seen_by, !!poll.department_id)}
                      asked={askedMe}
                      asker={poll.created_by === myId}
                    />
                  ) : (
                  <>
                  <ul className="mt-3 flex flex-col gap-2">
                    {options.map((option) => {
                      const picked = mine.has(option.id)
                      const count = counts[option.id] ?? 0
                      const isTop = top.has(option.id)
                      return (
                        <li key={option.id}>
                          <button
                            type="button"
                            disabled={!open || !askedMe || vote.isPending}
                            aria-pressed={picked}
                            onClick={() => vote.mutate({ poll, optionId: option.id, on: !picked })}
                            className={`tap relative flex w-full items-center gap-3 overflow-hidden rounded-[var(--radius-chip)] px-3 py-2 text-left transition-colors duration-200 ${
                              isTop
                                ? 'shadow-[inset_0_0_0_1.5px_var(--color-accent-orange)]'
                                : picked
                                  ? 'hairline-strong'
                                  : 'hairline'
                            } ${open && askedMe ? 'hover:bg-raised' : 'cursor-default opacity-90'}`}
                          >
                            {/* The bar is behind the label rather than beside
                                it, so a long option keeps the whole width. */}
                            <span
                              aria-hidden="true"
                              className={`absolute inset-y-0 left-0 transition-[width] duration-300 ease-[var(--ease-glide)] ${
                                picked ? 'bg-primary/25' : 'bg-raised-strong/60'
                              }`}
                              style={{ width: `${optionShare(count, counts)}%` }}
                            />
                            <span className="relative min-w-0 flex-1 text-body-sm text-on-surface">
                              {option.label}
                            </span>
                            {isTop && (
                              <span className="relative shrink-0">
                                <Pill tone="orange">Top</Pill>
                              </span>
                            )}
                            <span className="relative shrink-0 font-mono text-label-sm tabular text-on-surface-variant">
                              {count}
                            </span>
                            {picked && (
                              <CheckIcon aria-hidden="true" width={14} height={14} className="relative shrink-0 text-accent-blue-soft" />
                            )}
                          </button>
                          {showNames && namesFor(option.id).length > 0 && (
                            <p className="mt-1 px-3 text-label-sm text-on-surface-variant">
                              <Named text={namesFor(option.id).join(', ')} />
                            </p>
                          )}
                          {/* The detail this option asks for (0409): a box for whoever picked it, while the
                              poll is open; their saved note after that. */}
                          {picked && option.asks_note && open && (
                            <PollOptionNote
                              optionId={option.id}
                              label={option.label}
                              prompt={option.note_prompt}
                              mine={poll.optionNotes.mine[option.id] ?? null}
                            />
                          )}
                          {picked && !open && poll.optionNotes.mine[option.id] && !poll.optionNotes.notes && (
                            <p className="mt-1 px-3 text-label-sm text-on-surface-variant">
                              Your note: {poll.optionNotes.mine[option.id]}
                            </p>
                          )}
                          {/* The notes, for whoever may read them: a name only where the database gave one. */}
                          {notesOn(option).length > 0 && (
                            <ul className="mt-1.5 flex flex-col gap-1 px-3" aria-label={`Notes on ${option.label}`}>
                              {notesOn(option)
                                .map((n, i) => (
                                  <li key={i} className="flex flex-wrap items-baseline gap-x-2 text-label-md">
                                    <span className="break-words text-on-surface">{n.note}</span>
                                    <span className="text-on-surface-faint"><Named text={n.mine ? 'You' : (n.name ?? 'Anonymous')} /></span>
                                  </li>
                                ))}
                            </ul>
                          )}
                        </li>
                      )
                    })}
                  </ul>

                  {respondents.length > 0 && (
                    <div className="mt-3">
                      <Eyebrow>Who answered · {respondents.length}</Eyebrow>
                      <ul className="mt-1.5 flex flex-col gap-1" aria-label="Who answered">
                        {respondents.map((r) => {
                          // An Admin reads every team's roster, so "no team"
                          // is a fact for them; anybody else may just not see it.
                          const where = r.teams.length > 0 ? r.teams.join(', ') : isAdmin ? 'Church member' : null
                          return (
                            <li key={r.id} className="flex items-baseline justify-between gap-3 text-body-sm">
                              <span className="min-w-0 truncate text-on-surface"><Named text={r.name} /></span>
                              {where && (
                                <span className="shrink-0 text-label-sm text-on-surface-faint">{where}</span>
                              )}
                            </li>
                          )
                        })}
                      </ul>
                    </div>
                  )}

                  {showNames && poll.anonymous && (
                    <p className="mt-2 text-label-sm text-on-surface-faint">
                      Anonymous to everybody else — the names are shown to you as a leader.
                    </p>
                  )}

                  </>
                  )}

                  {open && !askedMe && (
                    <p className="mt-2 text-label-sm text-on-surface-faint">
                      This was asked of other people: you can read it, not answer it.
                    </p>
                  )}

                  {!open && (
                    <p className="mt-2 text-label-sm text-on-surface-faint">
                      The deadline has passed — answers are final.
                    </p>
                  )}

                  {/* A link to this poll, to send wherever the people it was
                      asked of will see it. It opens the poll for them and
                      for nobody else: who may see a poll is the database's
                      rule, and a link does not change it. */}
                  <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1.5">
                    <ActionButton
                      size="sm"
                      tone="quiet"
                      glyph={<ShareIosIcon width={15} height={15} aria-hidden="true" />}
                      onClick={() => void share(poll)}
                      aria-label={`Share poll: ${poll.question}`}
                    >
                      Share
                    </ActionButton>
                    {shared?.id === poll.id && shared.how === 'copied' && (
                      <p role="status" className="min-w-0 flex-1 text-label-md text-on-surface-variant">
                        Link copied. It opens this poll for the people it was asked of, once they are signed in.
                      </p>
                    )}
                  </div>
                  {shared?.id === poll.id && shared.how === 'failed' && (
                    <div className="mt-2 flex flex-col gap-1.5">
                      <p role="status" className="text-label-md text-on-surface-variant">
                        This browser would not copy it. Here is the link, to copy by hand:
                      </p>
                      <input
                        readOnly
                        value={pollLink(poll.id)}
                        aria-label="Link to this poll"
                        onFocus={(e) => e.currentTarget.select()}
                        className={`${inputClasses} font-mono text-label-md`}
                      />
                    </div>
                  )}
                  </>
                  )}
                </Tile>
              </li>
            )
          })}
        </ul>
      </QueryState>

      {dialog}
    </div>
  )
}

/**
 * Under an option, when asking: whether whoever picks it is offered a box
 * for a short note, and what the box asks (0409). "Saturday", and under it
 * "What time are you free?".
 */
function OptionDetail({
  index,
  ask,
  prompt,
  onAsk,
  onPrompt,
}: {
  index: number
  ask: boolean
  prompt: string
  onAsk: (next: boolean) => void
  onPrompt: (next: string) => void
}) {
  return (
    <div className="flex flex-col gap-1.5 pl-3">
      <label className="flex items-center gap-2 text-label-md text-on-surface-variant">
        <input type="checkbox" checked={ask} onChange={(e) => onAsk(e.target.checked)} aria-label={`Ask for a detail on option ${index + 1}`} />
        Ask for a detail
      </label>
      {ask && (
        <input
          value={prompt}
          onChange={(e) => onPrompt(e.target.value)}
          maxLength={POLL_NOTE_PROMPT_MAX}
          placeholder="What time are you free?"
          aria-label={`What to ask on option ${index + 1}`}
          className="min-w-0 rounded-full hairline bg-transparent px-3 py-1.5 text-body-sm text-on-surface focus:outline-none focus:ring-2 focus:ring-primary/50"
        />
      )}
    </div>
  )
}

type PollSpot = 'team' | 'service' | 'people' | 'question' | 'options' | 'closes' | 'clears'
const TWO_OPTIONS = 'Write at least two options to pick from.'
/** The empty option boxes still to be filled for there to be two: which to ring. */
const stillBlank = (labels: string[]) => {
  const short = 2 - labels.filter((l) => l.trim()).length
  return labels.flatMap((l, i) => (l.trim() ? [] : [i])).slice(0, Math.max(0, short))
}
const DEADLINE_PASSED = 'The deadline has already passed. Choose a later one.'

/**
 * Changing a poll after it is asked: whoever may delete it may edit it
 * (team_polls_change, 0139). Who it is for stays as asked. Once somebody
 * has answered, whether it is pick-one and whether it is anonymous stay
 * too (0173 refuses the second), and an option somebody picked can be
 * renamed but not removed, since removing it deletes their answer.
 */
function PollEditor({
  poll,
  counts,
  answered,
  onDone,
  onCancel,
  onError,
}: {
  poll: Poll
  counts: Record<string, number>
  answered: boolean
  onDone: () => void
  onCancel: () => void
  onError: (message: string | null) => void
}) {
  const errorText = useErrorText()
  const original = useMemo(() => [...poll.options].sort((a, b) => a.sort_order - b.sort_order), [poll.options])
  const [question, setQuestion] = useState(poll.question)
  const [options, setOptions] = useState<{ id: string | null; label: string; ask: boolean; prompt: string }[]>(() =>
    original.map((o) => ({ id: o.id, label: o.label, ask: o.asks_note, prompt: o.note_prompt ?? '' })),
  )
  const [mode, setMode] = useState<ChoiceMode>(poll.choice_mode)
  const [anonymous, setAnonymous] = useState(poll.anonymous)
  // A written poll (0407): no options, and who reads its answers.
  const written = poll.answer_kind === 'written'
  const [seenBy, setSeenBy] = useState(poll.answers_seen_by)
  const [closesAt, setClosesAt] = useState(poll.closes_at ? toLocalInput(new Date(poll.closes_at)) : '')
  const [clearsAt, setClearsAt] = useState(toLocalInput(new Date(poll.clears_at)))
  const now = useNow(true)
  const clearProblem = pollClearProblem(closesAt, clearsAt, now)

  const kept = options.filter((o) => o.label.trim())
  const wrong: Fault<PollSpot>[] = []
  if (!question.trim()) wrong.push({ spot: 'question', text: 'Write the question.' })
  // Emptied, an option somebody picked would be taken off with their answer.
  const emptied = options.flatMap((o, i) => (o.id && counts[o.id] > 0 && !o.label.trim() ? [i] : []))
  if (!written && kept.length < 2) wrong.push({ spot: 'options', text: TWO_OPTIONS })
  else if (emptied.length > 0) wrong.push({ spot: 'options', text: 'Somebody picked that option, so it needs its words. It can be renamed, not removed.' })
  if (clearProblem) wrong.push({ spot: 'clears', text: clearProblem })
  const form = usePutRight(wrong)
  const blanks = form.of('options') ? [...emptied, ...stillBlank(options.map((o) => o.label))] : []
  // Words to be read: a written poll's answers, or the notes under an option that asks (0409).
  const hasWords = written || kept.some((o) => o.ask)

  const save = useMutation({
    networkMode: 'always',
    mutationFn: async () => {
      const { error } = await supabase
        .from('team_polls')
        .update({
          question: question.trim(),
          closes_at: closesAt ? new Date(closesAt).toISOString() : null,
          clears_at: new Date(clearsAt).toISOString(),
          // Sent only while nobody has answered: the database refuses a
          // change of anonymity after the first answer (0173).
          ...(answered ? {} : { choice_mode: mode, anonymous }),
          // Who reads a written poll's answers: closing it up is always allowed; opening it up only
          // while nobody has answered (0408 refuses it after).
          ...(hasWords && (!answered || seenBy === 'asker') ? { answers_seen_by: seenBy } : {}),
        })
        .eq('id', poll.id)
      if (error) throw error
      if (written) return

      const keptIds = new Set(kept.filter((o) => o.id).map((o) => o.id!))
      const removed = original.filter((o) => !keptIds.has(o.id)).map((o) => o.id)
      if (removed.length > 0) {
        const { error: e } = await supabase.from('team_poll_options').delete().in('id', removed)
        if (e) throw e
      }
      for (const [i, o] of kept.entries()) {
        const label = o.label.trim()
        const prompt = o.ask && o.prompt.trim() ? o.prompt.trim() : null
        const was = original.find((x) => x.id === o.id)
        if (o.id && was && (was.label !== label || was.sort_order !== i || was.asks_note !== o.ask || was.note_prompt !== prompt)) {
          const { error: e } = await supabase
            .from('team_poll_options')
            .update({ label, sort_order: i, asks_note: o.ask, note_prompt: prompt })
            .eq('id', o.id)
          if (e) throw e
        }
      }
      const added = kept
        .map((o, i) => ({ o, i }))
        .filter(({ o }) => !o.id)
        .map(({ o, i }) => ({
          poll_id: poll.id,
          label: o.label.trim(),
          sort_order: i,
          asks_note: o.ask,
          note_prompt: o.ask && o.prompt.trim() ? o.prompt.trim() : null,
        }))
      if (added.length > 0) {
        const { error: e } = await supabase.from('team_poll_options').insert(added)
        if (e) throw e
      }
    },
    onSuccess: () => {
      onError(null)
      onDone()
    },
  })

  function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (form.check()) save.mutate()
    else save.reset()
  }

  return (
    <form onSubmit={handleSubmit} aria-label="Edit poll" noValidate className="mt-3">
      <div ref={form.at('question')} className="flex flex-col gap-2">
        <Field required label="Question">
          <input
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            maxLength={300}
            className={`${inputClasses} ${form.of('question') ? 'field-error' : ''}`}
            {...form.marked('question')}
          />
        </Field>
        <Reason id={form.reasonId('question')} text={form.of('question')} />
      </div>

      {!written && (
      <div ref={form.at('options')} className="mt-3 flex flex-col gap-2">
        <Eyebrow required>Options</Eyebrow>
        {options.map((option, i) => {
          const picked = option.id ? (counts[option.id] ?? 0) : 0
          return (
            <div key={option.id ?? `new-${i}`} className="flex flex-col gap-1.5">
            <div className="flex items-center gap-2">
              <input
                value={option.label}
                onChange={(e) =>
                  setOptions((prev) => prev.map((o, j) => (j === i ? { ...o, label: e.target.value } : o)))
                }
                maxLength={120}
                placeholder={`Option ${i + 1}`}
                aria-label={`Option ${i + 1}`}
                {...(blanks.includes(i) ? form.marked('options') : {})}
                className={`min-w-0 flex-1 rounded-full hairline bg-transparent px-3 py-2 text-body-sm text-on-surface focus:outline-none focus:ring-2 focus:ring-primary/50 ${blanks.includes(i) ? 'field-error' : ''}`}
              />
              {picked > 0 ? (
                <span className="shrink-0 px-2 font-mono text-label-sm text-on-surface-faint" title="Answered, so it stays">
                  {picked}
                </span>
              ) : (
                options.length > 2 && (
                  <button
                    type="button"
                    onClick={() => setOptions((prev) => prev.filter((_, j) => j !== i))}
                    aria-label={`Remove option ${i + 1}`}
                    className="tap-square inline-flex shrink-0 items-center justify-center rounded-full px-2 text-on-surface-faint hover:text-error"
                  >
                    <CloseIcon aria-hidden="true" width={16} height={16} />
                  </button>
                )
              )}
            </div>
            <OptionDetail
              index={i}
              ask={option.ask}
              prompt={option.prompt}
              onAsk={(ask) => setOptions((prev) => prev.map((o, j) => (j === i ? { ...o, ask } : o)))}
              onPrompt={(prompt) => setOptions((prev) => prev.map((o, j) => (j === i ? { ...o, prompt } : o)))}
            />
            </div>
          )
        })}
        <Reason id={form.reasonId('options')} text={form.of('options')} />
        <button
          type="button"
          onClick={() => setOptions((prev) => [...prev, { id: null, label: '', ask: false, prompt: '' }])}
          className="tap self-start text-label-md text-accent-blue-soft hover:underline"
        >
          + Add option
        </button>
      </div>
      )}

      <div className="mt-3 flex flex-wrap gap-4">
        {hasWords && (!answered || poll.answers_seen_by === 'everyone') && (
          <div className="flex flex-col gap-1">
            <Eyebrow>{written ? 'Who reads the answers' : 'Who reads the notes'}</Eyebrow>
            <SegmentedControl
              label={written ? 'Who reads the answers' : 'Who reads the notes'}
              kind="pressed"
              value={seenBy}
              onChange={setSeenBy}
              options={[
                { value: 'asker', label: 'Whoever asked' },
                // Once somebody has answered for the asker alone, it is not offered at all.
                { value: 'everyone', label: 'Everyone it is for' },
              ]}
            />
          </div>
        )}
        {!answered && (
          <>
            {!written && (
            <div className="flex flex-col gap-1">
              <Eyebrow>Answers</Eyebrow>
              <SegmentedControl
                label="Answers"
                kind="pressed"
                value={mode}
                onChange={setMode}
                options={[
                  { value: 'single', label: 'Pick one' },
                  { value: 'multiple', label: 'Pick any' },
                ]}
              />
            </div>
            )}
            <div className="flex flex-col gap-1">
              <Eyebrow>Names</Eyebrow>
              <SegmentedControl
                label="Names"
                kind="pressed"
                value={anonymous ? 'anonymous' : 'named'}
                onChange={(v) => setAnonymous(v === 'anonymous')}
                options={[
                  { value: 'anonymous', label: 'Anonymous' },
                  { value: 'named', label: 'Named' },
                ]}
              />
            </div>
          </>
        )}
        {/* The two dates are a pair on a row of their own, half each (10 December 2026). A date-and-time field
            measures itself against the room it is given, so it has no width of its own: beside the two choices,
            in a wrapper that only shrank to its label, "Clears" was 80px wide and showed two icons and no date. */}
        <div className="grid w-full gap-4 sm:grid-cols-2">
          <div className="flex min-w-0 flex-col gap-1 text-body-sm text-on-surface-variant">
            Deadline (optional)
            <DateTimeField value={closesAt} onChange={setClosesAt} label="Poll deadline" min={todayIso()} />
          </div>
          <div ref={form.at('clears')} className="flex min-w-0 flex-col gap-1 text-body-sm text-on-surface-variant">
            <span className="required-mark">Clears</span>
            <DateTimeField
              value={clearsAt}
              onChange={(next) => next && setClearsAt(next)}
              label="Poll clears"
              clearable={false}
              min={closesAt ? closesAt.slice(0, 10) : todayIso()}
            />
          </div>
        </div>
      </div>

      {clearProblem && <p className="mt-2 text-label-sm text-error">{clearProblem}</p>}
      {answered && (
        <p className="mt-2 text-label-sm text-on-surface-faint">
          {written
            ? 'Somebody has answered, so anonymous or named stays as it is, and answers written for whoever asked stay theirs.'
            : 'Somebody has answered, so pick-one or pick-any and anonymous or named stay as they are, and an option somebody picked can be renamed but not removed.'}
        </p>
      )}

      <PutRight title="Not saved yet:" faults={form.faults} onGo={form.goTo} className="mt-4" />
      <Refused className="mt-4" text={save.error ? errorText(save.error, 'Could not save that poll.') : null} />
      <div className="mt-4 flex flex-wrap items-center justify-end gap-2">
        <button
          type="button"
          onClick={onCancel}
          className="tap rounded-full hairline px-4 py-2 text-body-sm font-medium text-on-surface"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={save.isPending}
          className="tap rounded-full bg-primary px-4 py-2 text-body-sm font-semibold text-on-primary hover:opacity-90 disabled:opacity-50"
        >
          {save.isPending ? 'Saving…' : 'Save'}
        </button>
      </div>
    </form>
  )
}

const AUDIENCE_CHOICES: { value: PollAudience; label: string; blurb: string; adminOnly?: boolean }[] = [
  { value: 'everyone', label: 'Everyone', blurb: 'Everybody signed in, Church Members too.', adminOnly: true },
  { value: 'team', label: 'A team', blurb: 'Everyone on the team, and whoever leads it.' },
  { value: 'people', label: 'People', blurb: 'Only the names you pick.', adminOnly: true },
  { value: 'service', label: 'A service', blurb: 'Whoever the rota puts on that service.' },
]

/** Asking: who it is for, a question, two or more options, and a deadline. */
function PollComposer({
  onDone,
  onCancel,
  onError,
}: {
  onDone: () => void
  onCancel: () => void
  onError: (message: string | null) => void
}) {
  const errorText = useErrorText()
  // Asking everybody, or people by name, takes "Everywhere" for msg.polls;
  // a team's own poll takes that team.
  const { can } = usePermissions()
  const everywhere = can('msg.polls')
  const choices = AUDIENCE_CHOICES.filter((c) => everywhere || !c.adminOnly)
  const departmentsQuery = useQuery({ queryKey: ['departments'], queryFn: fetchDepartments })
  // A team asker asks only the teams they may; somebody who reaches everywhere, any.
  const teams = (departmentsQuery.data ?? []).filter((d) => can('msg.polls', { departmentId: d.id }))

  const [audience, setAudience] = useState<PollAudience>(everywhere ? 'everyone' : 'team')
  const [teamId, setTeamId] = useState(everywhere ? '' : (teams[0]?.id ?? ''))
  const [serviceId, setServiceId] = useState('')
  const [personIds, setPersonIds] = useState<string[]>([])
  const [search, setSearch] = useState('')
  // Guests: asked unless the box is cleared, and then only those ticked —
  // every one of them until the asker unticks somebody (null).
  const [includeGuests, setIncludeGuests] = useState(true)
  // The ticks belong to the audience they were made for: choose another
  // audience and it starts again from every guest.
  const [pickedGuests, setPickedGuestsFor] = useState<{ scope: string; ids: Set<string> } | null>(null)
  const [question, setQuestion] = useState('')
  const [labels, setLabels] = useState<string[]>(['', ''])
  // Beside each option: whether it asks for a detail, and what it asks (0409).
  const [details, setDetails] = useState<{ ask: boolean; prompt: string }[]>([
    { ask: false, prompt: '' },
    { ask: false, prompt: '' },
  ])
  const [mode, setMode] = useState<ChoiceMode>('single')
  // Options to pick from, or a box to write in (0407); and for the second, who reads what is written.
  const [kind, setKind] = useState<'choice' | 'written'>('choice')
  const [seenBy, setSeenBy] = useState<'asker' | 'everyone'>('asker')
  // Anonymous unless the asker says otherwise: the names stay with the
  // Owner, and whoever Settings › Polls lets see them (0172).
  const [anonymous, setAnonymous] = useState(true)
  const [closesAt, setClosesAt] = useState('')
  // Follows the deadline until the asker picks a clear time of their own.
  const { poll_retention_days: clearDays, poll_voters_seen_by: votersSeenBy } = useAppSettings()
  const [chosenClear, setChosenClear] = useState<string | null>(null)
  const now = useNow(true)
  const clearsAt = chosenClear ?? defaultPollClear(closesAt, new Date(now), clearDays)
  const clearProblem = pollClearProblem(closesAt, clearsAt, now)

  const today = todayIso()
  const servicesQuery = useQuery({
    queryKey: ['poll-services', today],
    queryFn: () => fetchUpcomingServices(today),
    enabled: audience === 'service',
  })
  const peopleQuery = useQuery({
    queryKey: ['poll-people'],
    queryFn: fetchPeople,
    enabled: everywhere && audience === 'people',
  })

  const placesQuery = useQuery({
    queryKey: ['poll-team-places'],
    queryFn: fetchTeamPlaces,
    enabled: audience !== 'people',
  })
  const rotaQuery = useQuery({
    queryKey: ['poll-service-rota', serviceId],
    queryFn: () => fetchServiceRota(serviceId),
    enabled: audience === 'service' && !!serviceId,
  })
  const guests = useMemo(
    () =>
      guestCandidates(audience, placesQuery.data ?? [], {
        teamId: teamId || undefined,
        rota: rotaQuery.data ?? [],
      }),
    [audience, placesQuery.data, rotaQuery.data, teamId],
  )
  const guestScope = `${audience}:${teamId}:${serviceId}`
  const picked = useMemo(
    () =>
      pickedGuests && pickedGuests.scope === guestScope ? pickedGuests.ids : new Set(guests.map((g) => g.id)),
    [pickedGuests, guestScope, guests],
  )
  const setPickedGuests = (ids: Set<string>) => setPickedGuestsFor({ scope: guestScope, ids })

  const people = useMemo(() => peopleQuery.data ?? [], [peopleQuery.data])
  const matches = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return people
    return people.filter((p) => `${p.first_name} ${p.last_name}`.toLowerCase().includes(q))
  }, [people, search])
  const chosenPeople = people.filter((p) => personIds.includes(p.id))

  const create = useMutation({
    // With no signal it is tried and refused at once. Left to itself a save made offline is held back with
    // nothing said, and the button reads "Posting…" until the signal returns.
    networkMode: 'always',
    mutationFn: async () => {
      const kept = labels
        .map((l, i) => ({ label: l.trim(), ask: details[i]?.ask ?? false, prompt: details[i]?.prompt.trim() ?? '' }))
        .filter((o) => o.label)
      // The poll and its options in one call, so half of it is never left behind for somebody to be told about.
      const { error } = await supabase.rpc('post_poll', {
        p_poll: {
          audience,
          department_id:
            audience === 'team' || audience === 'service' ? teamId || null : null,
          service_id: audience === 'service' ? serviceId : null,
          recipient_ids: audience === 'people' ? personIds : [],
          ...(audience === 'people'
            ? { include_guests: true, guest_ids: null }
            : guestPayload(includeGuests, picked, guests)),
          question: question.trim(),
          // A written poll keeps choice_mode 'single' for the app already in people's hands (0407).
          choice_mode: kind === 'written' ? 'single' : mode,
          answer_kind: kind,
          answers_seen_by: seenBy,
          anonymous,
          // A local datetime-local value carries no zone; treating it as
          // local time is what the person typing it meant.
          closes_at: closesAt ? new Date(closesAt).toISOString() : null,
          clears_at: new Date(clearsAt).toISOString(),
        },
        p_options:
          kind === 'written'
            ? []
            : kept.map((o) => ({ label: o.label, asks_note: o.ask, note_prompt: o.ask && o.prompt ? o.prompt : null })),
      })
      if (error) throw error
    },
    onSuccess: () => {
      onError(null)
      onDone()
    },
  })

  const kept = labels.map((l) => l.trim()).filter(Boolean)
  // An option with words in it that asks for a detail (0409): then somebody has to say who reads them.
  const asksDetail = kind === 'choice' && labels.some((l, i) => l.trim() && details[i]?.ask)
  // What stops it being posted, in the order it stands on the page. The
  // button is never greyed out for it: pressed, it says.
  const wrong: Fault<PollSpot>[] = []
  if (audience === 'team' && !teamId) wrong.push({ spot: 'team', text: 'Choose the team it is for.' })
  if (audience === 'service' && !serviceId) wrong.push({ spot: 'service', text: 'Choose the service it is for.' })
  // A Head's service poll is for their own team's people on it.
  if (audience === 'service' && !everywhere && !teamId) wrong.push({ spot: 'team', text: 'Choose which team on it.' })
  if (audience === 'people' && personIds.length === 0) wrong.push({ spot: 'people', text: 'Tick at least one person to ask.' })
  if (!question.trim()) wrong.push({ spot: 'question', text: 'Write the question.' })
  if (kind === 'choice' && kept.length < 2) wrong.push({ spot: 'options', text: TWO_OPTIONS })
  if (closesAt && new Date(closesAt).getTime() <= now) wrong.push({ spot: 'closes', text: DEADLINE_PASSED })
  if (clearProblem) wrong.push({ spot: 'clears', text: clearProblem })
  const form = usePutRight(wrong)
  const also = alsoRead(votersSeenBy, (audience === 'team' || audience === 'service') && !!teamId)
  const blanks = form.of('options') ? stillBlank(labels) : []

  function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (form.check()) create.mutate()
    else create.reset()
  }

  const teamOptions = teams.map((d) => ({ value: d.id, label: d.name }))

  return (
    <Tile as="section" className="mb-4">
      <form onSubmit={handleSubmit} noValidate aria-label="New poll">
        <Eyebrow>Who it is for</Eyebrow>
        <SegmentedControl
          label="Who it is for"
          kind="pressed"
          value={audience}
          onChange={setAudience}
          options={choices.map((c) => ({ value: c.value, label: c.label }))}
          className="mt-2"
        />
        <p className="mt-2 text-label-sm text-on-surface-faint">
          {choices.find((c) => c.value === audience)?.blurb}
        </p>

        {audience === 'team' && (
          <div ref={form.at('team')} className="mt-3 flex flex-col gap-2">
            <Field required label="Team">
              <Select
                aria-label="Team"
                value={teamId}
                onChange={setTeamId}
                options={teamOptions}
                placeholder="Choose a team…"
                {...form.marked('team')}
              />
            </Field>
            <Reason id={form.reasonId('team')} text={form.of('team')} />
          </div>
        )}

        {audience === 'service' && (
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <div ref={form.at('service')} className="flex flex-col gap-2">
            <Field required label="Service">
              <Select
                aria-label="Service"
                value={serviceId}
                onChange={setServiceId}
                options={(servicesQuery.data ?? []).map((s) => ({
                  value: s.id,
                  label: `${s.service_type} · ${formatServiceDay(s.date)}`,
                }))}
                placeholder={servicesQuery.isLoading ? 'Loading…' : 'Choose a service…'}
                {...form.marked('service')}
              />
            </Field>
            <Reason id={form.reasonId('service')} text={form.of('service')} />
            </div>
            <div ref={form.at('team')} className="flex flex-col gap-2">
            <Field required={!everywhere} label="Who on it">
              <Select
                aria-label="Who on it"
                value={teamId}
                onChange={setTeamId}
                options={
                  everywhere
                    ? [{ value: '', label: 'Everybody serving' }, ...teamOptions]
                    : teamOptions
                }
                placeholder="Choose a team…"
                {...form.marked('team')}
              />
            </Field>
            <Reason id={form.reasonId('team')} text={form.of('team')} />
            </div>
          </div>
        )}

        {audience === 'people' && (
          <div ref={form.at('people')} className="mt-3">
            <Field label="Find somebody">
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Start typing a name…"
                className={`${inputClasses} ${form.of('people') ? 'field-error' : ''}`}
                {...form.marked('people')}
              />
            </Field>
            <Reason id={form.reasonId('people')} text={form.of('people')} className="mt-2" />
            {chosenPeople.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-1.5">
                {chosenPeople.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setPersonIds((ids) => ids.filter((x) => x !== p.id))}
                    aria-label={`Take ${p.first_name} ${p.last_name} off the list`}
                    className="tap inline-flex items-center gap-1.5 rounded-full bg-secondary-container px-3 py-1 text-label-md text-on-surface"
                  >
                    <Named text={`${p.first_name} ${p.last_name}`} id={p.id} />
                    <CloseIcon aria-hidden="true" width={14} height={14} className="shrink-0 text-on-surface-variant" />
                  </button>
                ))}
              </div>
            )}
            <QueryState isLoading={notRead(peopleQuery)} error={peopleQuery.error}>
              <ul className="mt-3 flex max-h-56 flex-col gap-1.5 overflow-y-auto">
                {matches.map((person) => (
                  <li key={person.id}>
                    <label className="flex cursor-pointer items-center gap-3 rounded-[var(--radius-row)] bg-raised px-4 py-2.5">
                      <input
                        type="checkbox"
                        checked={personIds.includes(person.id)}
                        onChange={() =>
                          setPersonIds((ids) =>
                            ids.includes(person.id)
                              ? ids.filter((x) => x !== person.id)
                              : [...ids, person.id],
                          )
                        }
                        className="h-4 w-4 shrink-0 accent-[var(--color-primary)]"
                      />
                      <span className="min-w-0 flex-1 truncate text-body-sm text-on-surface">
                        <Named text={`${person.first_name} ${person.last_name}`} id={person.id} />
                      </span>
                    </label>
                  </li>
                ))}
                {matches.length === 0 && (
                  <li className="text-label-sm text-on-surface-faint">Nobody by that name.</li>
                )}
              </ul>
            </QueryState>
          </div>
        )}

        {audience !== 'people' && (
          <PollGuestPicker
            guests={guests}
            include={includeGuests}
            onInclude={setIncludeGuests}
            picked={picked}
            onPicked={setPickedGuests}
            loading={placesQuery.isLoading || (audience === 'service' && !!serviceId && rotaQuery.isLoading)}
          />
        )}

        <div ref={form.at('question')} className="mt-4 flex flex-col gap-2">
          <Field required label="Question">
            <input
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              maxLength={300}
              placeholder={kind === 'written' ? 'What would make Sunday mornings easier for you?' : 'Which Sunday suits the picnic?'}
              className={`${inputClasses} ${form.of('question') ? 'field-error' : ''}`}
              {...form.marked('question')}
            />
          </Field>
          <Reason id={form.reasonId('question')} text={form.of('question')} />
        </div>

        <div className="mt-3 flex flex-col gap-1">
          <Eyebrow>How they answer</Eyebrow>
          <SegmentedControl
            label="How they answer"
            kind="pressed"
            value={kind}
            onChange={setKind}
            options={[
              { value: 'choice', label: 'Pick from options' },
              { value: 'written', label: 'In their own words' },
            ]}
          />
        </div>

        {kind === 'choice' && (
        <div ref={form.at('options')} className="mt-3 flex flex-col gap-2">
          <Eyebrow required>Options</Eyebrow>
          {labels.map((label, i) => (
            <div key={i} className="flex flex-col gap-1.5">
            <div className="flex items-center gap-2">
              <input
                value={label}
                onChange={(e) =>
                  setLabels((prev) => prev.map((l, j) => (j === i ? e.target.value : l)))
                }
                maxLength={120}
                placeholder={`Option ${i + 1}`}
                aria-label={`Option ${i + 1}`}
                {...(blanks.includes(i) ? form.marked('options') : {})}
                className={`min-w-0 flex-1 rounded-full hairline bg-transparent px-3 py-2 text-body-sm text-on-surface focus:outline-none focus:ring-2 focus:ring-primary/50 ${blanks.includes(i) ? 'field-error' : ''}`}
              />
              {labels.length > 2 && (
                <button
                  type="button"
                  onClick={() => {
                    setLabels((prev) => prev.filter((_, j) => j !== i))
                    setDetails((prev) => prev.filter((_, j) => j !== i))
                  }}
                  aria-label={`Remove option ${i + 1}`}
                  className="tap-square inline-flex shrink-0 items-center justify-center rounded-full px-2 text-on-surface-faint hover:text-error"
                >
                  <CloseIcon aria-hidden="true" width={16} height={16} />
                </button>
              )}
            </div>
            <OptionDetail
              index={i}
              ask={details[i]?.ask ?? false}
              prompt={details[i]?.prompt ?? ''}
              onAsk={(ask) => setDetails((prev) => prev.map((d, j) => (j === i ? { ...d, ask } : d)))}
              onPrompt={(prompt) => setDetails((prev) => prev.map((d, j) => (j === i ? { ...d, prompt } : d)))}
            />
            </div>
          ))}
          <Reason id={form.reasonId('options')} text={form.of('options')} />
          <button
            type="button"
            onClick={() => {
              setLabels((prev) => [...prev, ''])
              setDetails((prev) => [...prev, { ask: false, prompt: '' }])
            }}
            className="tap self-start text-label-md text-accent-blue-soft hover:underline"
          >
            + Add option
          </button>
        </div>
        )}

        <div className="mt-3 flex flex-wrap gap-4">
          {kind === 'choice' ? (
          <div className="flex flex-col gap-1">
            <Eyebrow>Answers</Eyebrow>
            <SegmentedControl
              label="Answers"
              kind="pressed"
              value={mode}
              onChange={setMode}
              options={[
                { value: 'single', label: 'Pick one' },
                { value: 'multiple', label: 'Pick any' },
              ]}
            />
          </div>
          ) : null}
          {(kind === 'written' || asksDetail) && (
          <div className="flex flex-col gap-1">
            <Eyebrow>{kind === 'written' ? 'Who reads the answers' : 'Who reads the notes'}</Eyebrow>
            <SegmentedControl
              label={kind === 'written' ? 'Who reads the answers' : 'Who reads the notes'}
              kind="pressed"
              value={seenBy}
              onChange={setSeenBy}
              options={[
                { value: 'asker', label: 'Whoever asked' },
                { value: 'everyone', label: 'Everyone it is for' },
              ]}
            />
          </div>
          )}

          <div className="flex flex-col gap-1">
            <Eyebrow>Names</Eyebrow>
            <SegmentedControl
              label="Names"
              kind="pressed"
              value={anonymous ? 'anonymous' : 'named'}
              onChange={(v) => setAnonymous(v === 'anonymous')}
              options={[
                { value: 'anonymous', label: 'Anonymous' },
                { value: 'named', label: 'Named' },
              ]}
            />
          </div>

          <div className="grid w-full gap-4 sm:grid-cols-2">
            <div ref={form.at('closes')} className="flex min-w-0 flex-col gap-1 text-body-sm text-on-surface-variant">
              Deadline (optional)
              <DateTimeField
                value={closesAt}
                onChange={setClosesAt}
                label="Poll deadline"
                min={todayIso()}
              />
              <Reason id={form.reasonId('closes')} text={form.of('closes')} />
            </div>

            <div ref={form.at('clears')} className="flex min-w-0 flex-col gap-1 text-body-sm text-on-surface-variant">
              <span className="required-mark">Clears</span>
              <DateTimeField
                value={clearsAt}
                onChange={(next) => setChosenClear(next || null)}
                label="Poll clears"
                clearable={false}
                min={closesAt ? closesAt.slice(0, 10) : todayIso()}
              />
            </div>
          </div>
        </div>

        <p className={`mt-2 text-label-sm ${clearProblem ? 'text-error' : 'text-on-surface-faint'}`}>
          {clearProblem ??
            `Deleted with every answer ${untilText(clearsAt, now)}${
              chosenClear ? '' : ` — ${clearDays} ${clearDays === 1 ? 'day' : 'days'} after ${closesAt ? 'the deadline' : 'it is posted'}`
            }.`}
        </p>
        <p className="mt-1 text-label-sm text-on-surface-faint">
          {kind === 'written'
            ? `${seenBy === 'asker' ? `Whoever asks reads the answers, and so can ${also}. Everybody else sees how many there are and their own.` : 'Everybody it is for reads the answers.'} ${
                anonymous ? 'Whose each one is stays with the Owner, and whoever Settings › Polls lets see the names.' : 'Each one shows whose it is.'
              }`
            : anonymous
              ? 'Everybody sees the counts and their own answer. The names stay with the Owner, and whoever Settings › Polls lets see them.'
              : 'Everybody it is for sees who picked what.'}
        </p>
        {asksDetail && (
          <p className="mt-1 text-label-sm text-on-surface-faint">
            A box opens under an option that asks for a detail, for whoever picks it. The note is optional.{' '}
            {seenBy === 'asker' ? `Whoever asks reads the notes, and so can ${also}.` : 'Everybody it is for reads the notes.'}
          </p>
        )}
        <p className="mt-1 text-label-sm text-on-surface-faint">
          Everyone it is for is told — their bell and their phone. After the deadline nobody can
          add, change or withdraw an answer.
        </p>

        <PutRight title="Not posted yet:" faults={form.faults} onGo={form.goTo} className="mt-4" />
        <Refused className="mt-4" text={create.error ? errorText(create.error, 'Could not create that poll.') : null} />
        <div className="mt-4 flex flex-wrap items-center justify-end gap-2">
          <button
            type="button"
            onClick={onCancel}
            className="tap rounded-full hairline px-4 py-2 text-body-sm font-medium text-on-surface"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={create.isPending}
            className="tap rounded-full bg-primary px-4 py-2 text-body-sm font-semibold text-on-primary hover:opacity-90 disabled:opacity-50"
          >
            {create.isPending ? 'Posting…' : 'Post poll'}
          </button>
        </div>
      </form>
    </Tile>
  )
}
