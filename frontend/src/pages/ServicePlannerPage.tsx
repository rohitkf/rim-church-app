import { usePageTitle } from '../lib/pageTitle'
import { type FormEvent, useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { z } from 'zod'
import { supabase } from '../lib/supabaseClient'
import { usePermissions } from '../lib/usePermissions'
import { LeadPicker, type LeadOption } from '../components/LeadPicker'
import { ExportServiceDialog } from '../components/ExportServiceDialog'
import { ServiceRotasTile } from '../components/ServiceRotasTile'
import { fetchServiceRotas, SERVICE_ROTAS_KEY, sheetRotas } from '../lib/serviceRotas'
import type { SheetSession } from '../lib/serviceSheet'
import { editingLocked, editingLocksAt, serviceStanding } from '../lib/serviceState'
import { useAppSettings } from '../lib/appSettings'
import { RUN_CONTROLS, type PlannerControl } from '../lib/plannerControls'
import { usePlannerControls } from '../lib/usePlannerControls'
import { GUESTS_KEY, addGuest, fetchGuests, guestLabel, pickable } from '../lib/guests'
import {
  assigneeInitials,
  assigneeName,
  partOf,
  peopleOn,
  refOf,
  saveAssignees,
  sheetPeople,
  substitutesOn,
  translatorsOn,
  withNewOrder,
  type PersonRef,
  type SessionPart,
} from '../lib/sessionAssignees'
import { GrowingField } from '../components/GrowingField'
import { NOTE_MAX, noteOf, tidyNote } from '../lib/sessionNote'
import { DateField, TimeField } from '../components/DateTimeFields'
import { formatMinutes } from '../lib/lifespan'
import { grantsOf, runsForMinutes } from '../lib/sessionLength'
import { QueryState } from '../components/QueryState'
import { ActionButton, ActionLink, Eyebrow, Overlay, Panel, Row, Tile, BackLink } from '../components/Surface'
import { TimerIcon } from '../components/icons'
import { usePageAccess } from '../lib/usePageAccess'
import { servicesHome } from '../lib/servicesHome'
import { ServiceLinks } from '../components/ServiceLinks'
import { AssigneePill, RailCountdown, TimelineCard, TimelineRow } from '../components/Timeline'
import { DragHandle } from '../components/DragHandle'
import { NumberDialField } from '../components/NumberDial'
import { useDragReorder } from '../lib/useDragReorder'
import { serviceClock } from '../lib/serviceClock'
import { orderWithInsert } from '../lib/sessionInsert'
import { addMinutesIso, combineDateAndTime, formatTime, timeInputValue } from '../lib/time'
import { formatDuration } from '../lib/duration'
import { runVariance, serviceBounds, serviceProgress, startableSession } from '../lib/serviceProgress'
import {
  addTimePlan,
  heldBackBy,
  holdPlan,
  jumpedSessions,
  releasePlan,
  skipPlan,
  snapshotFor,
  startAtPlan,
  toTheMinute,
  unskipPlan,
  type RunWrite,
} from '../lib/sessionRunPlan'
import { SessionRunDialog, type RunAction } from '../components/SessionRunDialog'
import { ServiceLinkControl } from '../components/ServiceLinkControl'
import { AnswersCloseControl } from '../components/AnswersCloseControl'
import { answersCloseAt, closesWords } from '../lib/availabilityDeadline'
import { AddTimeDialog } from '../components/AddTimeDialog'
import { ServiceRotaSheet } from '../components/ServiceRotaSheet'
import { DropLine, SessionKindTray } from '../components/SessionKindTray'
import { useKindDrop } from '../lib/useKindDrop'
import { SESSION_KINDS_KEY, fetchSessionKinds, insertAt, renames, type SessionKind } from '../lib/sessionKinds'
import { useErrorText } from '../lib/useErrorText'
import { useConfirmAction } from '../components/ConfirmAction'
import { ActionMenu, type MenuAction } from '../components/ActionMenu'
import { SessionComments } from '../components/SessionComments'
import { SessionPersonNotes, type NotablePerson } from '../components/SessionPersonNotes'
import { SESSION_PERSON_NOTES_KEY, fetchSessionPersonNotes, setSessionPersonNote } from '../lib/sessionPersonNotes'
import { fetchServiceTemplateDescriptions, saveServiceAsTemplate } from '../lib/templateDescriptions'
import {
  SESSION_COMMENTS_KEY,
  addSessionComment,
  bySession,
  deleteSessionComment,
  fetchSessionComments,
  seenBy,
  type SessionComment,
} from '../lib/sessionComments'
import { useAuth } from '../auth/AuthContext'
import { fetchServiceSeries, repeatSummary, stopServiceSeries } from '../lib/serviceRepeat'
import {
  serviceSchema,
  serviceSessionRowSchema,
  profileOptionSchema,
  type ProfileOption,
  type Service,
  type ServiceSessionRow,
} from '../lib/types'
import { READER_LOCALE } from '../lib/readerLocale'

async function fetchService(id: string): Promise<Service | null> {
  const { data, error } = await supabase.from('services').select('*').eq('id', id).maybeSingle()
  if (error) throw error
  return data ? serviceSchema.parse(data) : null
}

async function fetchSessions(serviceId: string): Promise<ServiceSessionRow[]> {
  const { data, error } = await supabase
    .from('service_sessions')
    .select(
      '*, assignees:service_session_assignees(id, user_id, guest_id, order_index, is_substitute, is_translator, from_rota, profile:profiles(id, first_name, last_name), guest:guests(id, name, title, note))',
    )
    .eq('service_id', serviceId)
    .order('order_index')
  if (error) throw error
  return z.array(serviceSessionRowSchema).parse(data)
}

async function fetchProfileOptions(): Promise<ProfileOption[]> {
  const { data, error } = await supabase.from('profiles').select('id, first_name, last_name').order('first_name')
  if (error) throw error
  return z.array(profileOptionSchema).parse(data)
}

/** When a session is over: its length and the time it was given, or at once when it was skipped. */
function endOfSession(session: ServiceSessionRow): string {
  return addMinutesIso(session.start_time, session.skipped_at ? 0 : runsForMinutes(session))
}

export function ServicePlannerPage() {
  const { serviceId } = useParams<{ serviceId: string }>()
  const settings = useAppSettings()
  const navigate = useNavigate()
  const errorText = useErrorText()
  const queryClient = useQueryClient()

  /*
   * Preview: the planner as everyone else gets it.
   *
   * An Admin never sees the page the team sees, because every control they
   * have is one the team hasn't — so it is easy to leave a running order
   * that reads perfectly from the editing side and is missing a name or a
   * time from the other. Preview is simply an Admin choosing not to be one
   * for a moment: `canManage` goes false and every affordance falls away
   * with it, rather than the page growing a second read-only rendering
   * that could drift from the real one.
   */
  const [previewing, setPreviewing] = useState(false)
  const [exporting, setExporting] = useState(false)

  // Who plans a service is the church's to say (Settings › Access &
  // privileges): the running order, the service itself, its guests, its
  // repeat and its templates are each their own permission. Preview turns
  // every one of them off at once.
  const { can } = usePermissions()
  const mayPlan = can('svc.sessions') && !previewing
  const mayService = can('svc.manage') && !previewing
  const mayGuests = can('svc.guests') && !previewing
  const mayRepeat = can('svc.repeat') && !previewing
  const mayTemplates = can('svc.templates') && !previewing
  const canManage = mayPlan || mayService
  // A comment on a session (0308) is its own two rights and has nothing to
  // do with planning: a Pastor's to write and the Admins' to read, out of
  // the box. Preview shows the page as the team gets it, and the team gets
  // no comments, so both go with the rest.
  const mayComment = can('svc.comment') && !previewing
  const mayReadComments = can('svc.comment_read') && !previewing
  const auth = useAuth()
  const myId = auth.session?.user.id ?? null
  // The service's rota beside its running order: the Owner's alone for now
  // (13 December 2026). View as and Preview both put it away.
  const mayReadRota = auth.isSuperAdmin && !previewing
  // Buttons the church gave this person on top of that (Settings › Page by
  // page › Service Planner, 0184). Preview drops them with the rest.
  const heldControls = usePlannerControls()
  const given = previewing ? new Set<PlannerControl>() : heldControls

  // Whether the Countdown is theirs to open, once that is known: a button
  // that appears and then goes is worse than one that arrives a moment late.
  const { canOpen, settled: accessSettled } = usePageAccess()
  const seesCountdown = accessSettled && canOpen('/countdown')

  const serviceQuery = useQuery({
    queryKey: ['service', serviceId],
    queryFn: () => fetchService(serviceId!),
    enabled: !!serviceId,
  })
  // The browser's tab is named for the service (lib/pageTitle).
  usePageTitle(serviceQuery.data?.service_type)
  const sessionsQuery = useQuery({
    queryKey: ['service-sessions', serviceId],
    queryFn: () => fetchSessions(serviceId!),
    enabled: !!serviceId,
  })
  // The teams' rotas this service shows at the foot of its running order (0406).
  const rotasQuery = useQuery({
    queryKey: [...SERVICE_ROTAS_KEY, serviceId],
    queryFn: () => fetchServiceRotas(serviceId!),
    enabled: !!serviceId,
  })
  const profilesQuery = useQuery({
    queryKey: ['profile-options'],
    queryFn: fetchProfileOptions,
    enabled: mayPlan || given.has('substitute') || given.has('translator'),
  })

  // Asked for only by somebody who writes comments or reads them: nobody
  // else has any to be given, and most people who open a running order
  // are neither.
  const commentsQuery = useQuery({
    queryKey: [...SESSION_COMMENTS_KEY, serviceId],
    queryFn: () => fetchSessionComments(serviceId!),
    enabled: !!serviceId && (mayComment || mayReadComments),
  })
  // The database already gave back only what this person may read. The
  // narrowing here is for View as, where it gave back what the Admin
  // looking may read and the screen has to show what the previewed role
  // would: their own, unless that role reads them all.
  const commentsOf = bySession(seenBy(commentsQuery.data ?? [], { mayRead: mayReadComments, myId }))

  // The notes written for the people on these sessions (0339): one each,
  // read on that person's Dashboard. Asked for only by whoever could write
  // one — the planner, or the holder of the substitute's or translator's
  // button — and the database hands back only what they may read.
  const writesPersonNotes = mayPlan || given.has('substitute') || given.has('translator')
  const notedIds = useMemo(
    () => (sessionsQuery.data ?? []).flatMap((s) => (s.assignees ?? []).filter((a) => a.user_id).map((a) => a.id)).sort(),
    [sessionsQuery.data],
  )
  const personNotesQuery = useQuery({
    queryKey: [...SESSION_PERSON_NOTES_KEY, serviceId, notedIds],
    queryFn: () => fetchSessionPersonNotes(notedIds),
    enabled: !!serviceId && writesPersonNotes && notedIds.length > 0,
  })
  const personNotes = useMemo(() => personNotesQuery.data ?? new Map<string, string>(), [personNotesQuery.data])
  // What the service's template already says to do in each session (0341),
  // so whoever plans it sees what will be read and does not write it again.
  // Under the same key, so anything that moves a description reads it again.
  const templateNotesQuery = useQuery({
    queryKey: [...SESSION_PERSON_NOTES_KEY, 'template', serviceId],
    queryFn: () => fetchServiceTemplateDescriptions(serviceId!),
    enabled: !!serviceId && writesPersonNotes,
  })
  const templateNotes = useMemo(() => templateNotesQuery.data ?? new Map<string, string>(), [templateNotesQuery.data])

  const invalidate = () => queryClient.invalidateQueries({ queryKey: ['service-sessions', serviceId] })

  const [undoStack, setUndoStack] = useState<{ label: string; writes: RunWrite[] }[]>([])
  // The session a Start or Skip is being confirmed for. Both actions rewrite
  // every time after them, so neither happens on a single tap.
  const [confirming, setConfirming] = useState<{ action: RunAction; id: string } | null>(null)
  const [endingService, setEndingService] = useState(false)
  const [addingTimeTo, setAddingTimeTo] = useState<string | null>(null)
  const [readingRota, setReadingRota] = useState(false)
  // The church's sessions to pick from (0402), and the numbering they get.
  const kindsQuery = useQuery({ queryKey: SESSION_KINDS_KEY, queryFn: fetchSessionKinds })
  /**
   * Numbers the sessions on the list that come more than once (Worship 1,
   * Worship 2), top to bottom, after anything that adds, takes away, moves
   * or renames one. Read from the database, so it numbers the order as it
   * now is rather than as this page last saw it. Names not on the list are
   * never touched.
   */
  const numberRunningOrder = async () => {
    // Renaming is a planner's: somebody given only a button to add or remove one would be refused.
    if (!mayPlan) return
    const kinds = kindsQuery.data ?? []
    if (kinds.length === 0) return
    for (const change of renames(await fetchSessions(serviceId!), kinds)) {
      const { error } = await supabase.from('service_sessions').update({ session_name: change.name }).eq('id', change.id)
      if (error) throw error
    }
  }
  // Sessions whose substitute row was opened from the menu but has nobody
  // on it yet. One with a substitute always shows its row.
  const [substituteOpen, setSubstituteOpen] = useState<Set<string>>(() => new Set())
  // The same for a translator's row (0315).
  const [translatorOpen, setTranslatorOpen] = useState<Set<string>>(() => new Set())
  // Sessions whose note row was opened from the menu and has nothing in it
  // yet (0316). One with a note always shows its row.
  const [noteOpen, setNoteOpen] = useState<Set<string>>(() => new Set())
  const writeNote = (sessionId: string, open: boolean) =>
    setNoteOpen((was) => {
      const next = new Set(was)
      if (open) next.add(sessionId)
      else next.delete(sessionId)
      return next
    })
  // Sessions whose notes for the people on them were opened from the menu
  // (0339): a line for each person who can be written to.
  const [personNotesOpen, setPersonNotesOpen] = useState<Set<string>>(() => new Set())
  const writePersonNotes = (sessionId: string, open: boolean) =>
    setPersonNotesOpen((was) => {
      const next = new Set(was)
      if (open) next.add(sessionId)
      else next.delete(sessionId)
      return next
    })
  const savePersonNote = useMutation({
    mutationFn: ({ assigneeId, note }: { assigneeId: string; note: string | null }) => setSessionPersonNote(assigneeId, note),
    onSuccess: () => {
      setServiceError(null)
      return queryClient.invalidateQueries({ queryKey: SESSION_PERSON_NOTES_KEY })
    },
    onError: (err: unknown) => {
      setServiceError(errorText(err, 'Could not save that description.'))
      return queryClient.invalidateQueries({ queryKey: SESSION_PERSON_NOTES_KEY })
    },
  })
  // Sessions whose box for a new comment is open, from the menu or from
  // "Add a comment" under the ones already there.
  const [commentOpen, setCommentOpen] = useState<Set<string>>(() => new Set())
  const writeComment = (sessionId: string, open: boolean) =>
    setCommentOpen((was) => {
      const next = new Set(was)
      if (open) next.add(sessionId)
      else next.delete(sessionId)
      return next
    })

  const updateField = useMutation({
    mutationFn: async ({
      id,
      patch,
      label,
    }: {
      id: string
      patch: Partial<ServiceSessionRow>
      /** What Undo should offer to put back. Omitted for changes not worth it. */
      label?: string
    }) => {
      const before = sessions.find((s) => s.id === id)
      const { error } = await supabase.from('service_sessions').update(patch).eq('id', id)
      if (error) throw error
      if ('session_name' in patch) await numberRunningOrder()
      if (!label || !before) return null
      // Only the keys this write touches, so undoing a rename cannot also
      // revive a start time somebody has since corrected by hand.
      const undoPatch = Object.fromEntries(
        Object.keys(patch).map((key) => [key, before[key as keyof ServiceSessionRow] ?? null]),
      ) as RunWrite['patch']
      return { label, writes: [{ id, patch: undoPatch }] }
    },
    onSuccess: (entry) => {
      if (entry) setUndoStack((stack) => [...stack, entry].slice(-25))
      return invalidate()
    },
    onError: (err: unknown) =>
      setServiceError(errorText(err, 'Could not save that change.')),
  })

  /*
   * Who is on a session.
   *
   * Not part of `updateField`, because it is no longer a field: the people
   * are rows of their own, and saving is a matter of which of them are new
   * and which have gone. Undo does not offer to put a name back — the
   * picker has the list in front of it, and a person removed by mistake is
   * two taps rather than a stack entry.
   */
  // The same for whoever stands in (0182): a second list on the same rows.
  const setPeople = useMutation({
    mutationFn: ({
      session,
      next,
      part = 'lead',
    }: {
      session: ServiceSessionRow
      next: PersonRef[]
      /** Which of the session's three lists this is: who takes it, stands in or translates. */
      part?: SessionPart
    }) =>
      saveAssignees(
        session.id,
        part === 'translator' ? translatorsOn(session) : part === 'substitute' ? substitutesOn(session) : peopleOn(session),
        next,
        part,
      ),
    // A new order for the same people is drawn at once (lib/sessionAssignees).
    onMutate: ({ session, next, part = 'lead' }) => {
      const moved = withNewOrder(session, next, part)
      if (!moved) return
      queryClient.setQueryData<ServiceSessionRow[]>(['service-sessions', serviceId], (rows) =>
        rows?.map((row) => (row.id === session.id ? { ...row, assignees: moved.assignees } : row)),
      )
    },
    onSuccess: () => invalidate(),
    onError: (err: unknown) => {
      setServiceError(errorText(err, 'Could not save who is on that.'))
      // Whatever was drawn ahead of the save, the page goes back to what is kept.
      return invalidate()
    },
  })

  /*
   * Working the running order while the service is on.
   *
   * Both live actions — "this is starting now" and "this is not happening" —
   * come down to the same thing: a set of writes computed from the current
   * rows by `sessionRunPlan`, applied in one go. Keeping the arithmetic out
   * of the mutation is what lets the confirmation dialog show the very plan
   * that is about to run, and what makes it testable without a database.
   */
  const applyWrites = async (writes: RunWrite[]) => {
    // Whole or not at all (0450): a service that locks on the way used to keep half.
    const { error } = await supabase.rpc('service_sessions_apply', { p_service: serviceId, p_writes: writes })
    if (error) throw error
  }

  const runPlan = useMutation({
    mutationFn: async ({
      label,
      build,
    }: {
      label: string
      build: (rows: ServiceSessionRow[], now: number) => RunWrite[]
    }) => {
      // Re-read first: the plan has to be computed against what is actually
      // stored, not a list this tab loaded several minutes ago.
      const current = await fetchSessions(serviceId!)
      const writes = build(current, Date.now())
      if (writes.length === 0) return null
      await applyWrites(writes)
      return { label, writes: snapshotFor(current, writes, mayControl('hold')) }
    },
    onSuccess: (entry) => {
      setServiceError(null)
      if (entry) setUndoStack((stack) => [...stack, entry].slice(-25))
      return invalidate()
    },
    onError: (err: unknown) => setServiceError(errorText(err, 'Could not change the running order.')),
  })

  /**
   * Putting back what the last action changed.
   *
   * The stack holds the rows' previous values, taken from the same read the
   * plan was computed against — so undoing is a restore rather than an
   * inverse somebody had to derive, and it gets multi-row, multi-field
   * changes right. It lives in this tab only: a reload starts a fresh
   * history rather than offering to undo something from an hour ago.
   */
  const undo = useMutation({
    mutationFn: async () => {
      const entry = undoStack.at(-1)
      if (!entry) return
      await applyWrites(entry.writes)
    },
    onSuccess: () => {
      setServiceError(null)
      setUndoStack((stack) => stack.slice(0, -1))
      return invalidate()
    },
    onError: (err: unknown) => setServiceError(errorText(err, 'Could not undo that.')),
  })

  /**
   * Calling the end of the service, and taking it back.
   *
   * Ending it starts the hour, the same way the last session's planned end
   * does. Everything stays editable inside that hour, Undo included, and
   * reopening is the way back afterwards — the services row itself is not
   * gated on the service being finished, which is what leaves that possible.
   */
  const endService = useMutation({
    mutationFn: async (at: string | null) => {
      const { error } = await supabase
        .from('services')
        // The end has been called, so nothing is being held any more; a
        // service reopened later starts without the hold.
        .update(at ? { ended_at: at, end_held_at: null } : { ended_at: null })
        .eq('id', serviceId!)
      if (error) throw error
    },
    onSuccess: () => {
      setServiceError(null)
      // The page's clock only ticks every 30 seconds, so without this the
      // service could sit there ended but still reading as running for up to
      // half a minute — offering live controls the database has by then
      // already stopped accepting.
      setClock(Date.now())
      queryClient.invalidateQueries({ queryKey: ['service', serviceId] })
      return invalidate()
    },
    onError: (err: unknown) => setServiceError(errorText(err, 'Could not change the service.')),
  })

  /**
   * "Not ended": the last session is still going.
   *
   * Every other session is held on by the one after it not starting. The
   * last has nothing after it, so the hold is the service's own
   * (services.end_held_at, 0292): while it is set the closing session
   * stays on past its time and its overrun counts, here and on the
   * Countdown page, until End service — which is what records how far
   * over it ran. Pressing it again takes it back.
   */
  const holdEnd = useMutation({
    mutationFn: async (hold: boolean) => {
      const { error } = await supabase
        .from('services')
        .update({ end_held_at: hold ? new Date().toISOString() : null })
        .eq('id', serviceId!)
      if (error) throw error
    },
    onSuccess: () => {
      setServiceError(null)
      return queryClient.invalidateQueries({ queryKey: ['service', serviceId] })
    },
    onError: (err: unknown) => setServiceError(errorText(err, 'Could not change the service.')),
  })

  const addSession = useMutation({
    mutationFn: async () => {
      // Read the tail of the list from the database rather than the cached
      // copy: if the cache were stale, the computed order_index would
      // already be taken and the insert would fail its unique constraint.
      const current = await fetchSessions(serviceId!)
      const last = current[current.length - 1]
      const nextOrderIndex = (last?.order_index ?? 0) + 1
      const startTime = last
        ? endOfSession(last)
        : combineDateAndTime(serviceQuery.data!.date, '09:00')

      const { error } = await supabase.from('service_sessions').insert({
        service_id: serviceId,
        order_index: nextOrderIndex,
        start_time: startTime,
        duration_minutes: 5,
        session_name: 'New Session',
      })
      if (error) throw error
    },
    // Returning the promise keeps the button in its "Adding…" state until
    // the refreshed list is actually in hand, so the new row is on screen
    // the moment the button reads normally again.
    onSuccess: () => {
      setServiceError(null)
      return invalidate()
    },
    onError: (err: unknown) =>
      setServiceError(errorText(err, 'Could not add the session.')),
  })

  /**
   * A session added where somebody is looking, rather than at the end.
   *
   * A running order is built in the order the morning runs, and a service
   * that has been planned once is edited in the middle of it: the notices
   * go after the second worship set, not after the benediction. Every new
   * session landing at the bottom meant adding one and then dragging it up
   * past eight others, on a phone, with a finger.
   *
   * It is still inserted at the end first. The order index has a unique
   * constraint on it and the start times cascade from the first session,
   * so the safe move is to add where nothing can collide and then hand the
   * whole order to `reorder_service_sessions`, which renumbers and redoes
   * the cascade in one transaction — the same function a drag uses.
   */
  const addSessionAfter = useMutation({
    mutationFn: async (afterId: string) => {
      const current = await fetchSessions(serviceId!)
      const last = current[current.length - 1]
      const nextOrderIndex = (last?.order_index ?? 0) + 1
      const startTime = last
        ? endOfSession(last)
        : combineDateAndTime(serviceQuery.data!.date, '09:00')

      const { data: created, error } = await supabase
        .from('service_sessions')
        .insert({
          service_id: serviceId,
          order_index: nextOrderIndex,
          start_time: startTime,
          duration_minutes: 5,
          session_name: 'New Session',
        })
        .select('id')
        .single()
      if (error) throw error

      const order = orderWithInsert(current.map((s) => s.id), afterId, created.id)
      // Already at the end: the anchor has gone under somebody else's
      // edit, and there is nothing to put right.
      if (order[order.length - 1] === created.id) return

      const { error: moveError } = await supabase.rpc('reorder_service_sessions', {
        svc: serviceId,
        ids: order,
      })
      if (moveError) throw moveError
    },
    onSuccess: () => {
      setServiceError(null)
      return invalidate()
    },
    onError: (err: unknown) =>
      setServiceError(errorText(err, 'Could not add the session.')),
  })

  const deleteSession = useMutation({
    mutationFn: async (sessionId: string) => {
      const sessions = sessionsQuery.data ?? []
      const { error: deleteError } = await supabase.from('service_sessions').delete().eq('id', sessionId)
      if (deleteError) throw deleteError

      const at = sessions.findIndex((s) => s.id === sessionId)
      const remaining = sessions.filter((s) => s.id !== sessionId)
      let cursor: string | null = null
      for (let i = 0; i < remaining.length; i++) {
        const s = remaining[i]
        const newOrderIndex = i + 1
        // What came before it keeps the time it was recorded as starting.
        const newStart = i === 0 || i < at ? s.start_time : cursor!
        if (newOrderIndex !== s.order_index || newStart !== s.start_time) {
          const { error } = await supabase
            .from('service_sessions')
            .update({ order_index: newOrderIndex, start_time: newStart })
            .eq('id', s.id)
          if (error) throw error
        }
        cursor = endOfSession({ ...s, start_time: newStart })
      }
      await numberRunningOrder()
    },
    onSuccess: () => {
      setServiceError(null)
      return invalidate()
    },
    onError: (err: unknown) =>
      setServiceError(errorText(err, 'Could not delete the session.')),
  })

  /*
   * A session from the church's list, at the place it was dropped or, when
   * tapped, at the end: its name and its usual length. Added at the end
   * first and then moved, as "Add a session after" does, because the order
   * has a unique index and the start times cascade; then the running order
   * is numbered.
   */
  const addKind = useMutation({
    mutationFn: async ({ kind, index }: { kind: SessionKind; index?: number }) => {
      const current = await fetchSessions(serviceId!)
      const last = current[current.length - 1]
      const { data: created, error } = await supabase
        .from('service_sessions')
        .insert({
          service_id: serviceId,
          order_index: (last?.order_index ?? 0) + 1,
          start_time: last ? endOfSession(last) : combineDateAndTime(serviceQuery.data!.date, '09:00'),
          duration_minutes: kind.minutes,
          session_name: kind.name,
        })
        .select('id')
        .single()
      if (error) throw error
      const order = insertAt(
        current.map((s) => s.id),
        created.id as string,
        index ?? current.length,
      )
      if (order[order.length - 1] !== created.id) {
        const { error: moveError } = await supabase.rpc('reorder_service_sessions', { svc: serviceId, ids: order })
        if (moveError) throw moveError
      }
      await numberRunningOrder()
    },
    onSuccess: () => {
      setServiceError(null)
      return invalidate()
    },
    onError: (err: unknown) => setServiceError(errorText(err, 'Could not add the session.')),
  })

  /*
   * A copy of a session, straight under it: its name, length, team, role
   * and note. Not the people on it, its comments or whether it was
   * skipped: those are the day's. Added at the end and moved, as a session
   * from the tray is, then the running order is numbered, so a second
   * Worship becomes Worship 2.
   */
  const duplicateSession = useMutation({
    mutationFn: async (sessionId: string) => {
      const current = await fetchSessions(serviceId!)
      const original = current.find((s) => s.id === sessionId)
      if (!original) throw new Error('That session has gone. Refresh to see the running order as it is now.')
      const last = current[current.length - 1]
      const { data: created, error } = await supabase
        .from('service_sessions')
        .insert({
          service_id: serviceId,
          order_index: last.order_index + 1,
          start_time: endOfSession(last),
          duration_minutes: original.duration_minutes,
          session_name: original.session_name,
          department_id: original.department_id ?? null,
          role_label: original.role_label ?? null,
          note: original.note ?? null,
        })
        .select('id')
        .single()
      if (error) throw error
      const order = orderWithInsert(current.map((s) => s.id), sessionId, created.id as string)
      if (order[order.length - 1] !== created.id) {
        const { error: moveError } = await supabase.rpc('reorder_service_sessions', { svc: serviceId, ids: order })
        if (moveError) throw moveError
      }
      await numberRunningOrder()
    },
    onSuccess: () => {
      setServiceError(null)
      return invalidate()
    },
    onError: (err: unknown) => setServiceError(errorText(err, 'Could not duplicate the session.')),
  })

  const refreshComments = () => queryClient.invalidateQueries({ queryKey: [...SESSION_COMMENTS_KEY, serviceId] })
  // A refusal is said in the box the comment was typed in, not at the top
  // of the page, which may be a screen away from the session it is about.
  const addComment = useMutation({
    mutationFn: async ({ sessionId, body }: { sessionId: string; body: string }) => {
      try {
        await addSessionComment(sessionId, body)
      } catch (err) {
        throw new Error(errorText(err, 'Could not save the comment.'))
      }
    },
    onSuccess: () => refreshComments(),
  })
  const deleteComment = useMutation({
    mutationFn: (comment: SessionComment) => deleteSessionComment(comment.id),
    onSuccess: () => {
      setServiceError(null)
      return refreshComments()
    },
    onError: (err: unknown) => setServiceError(errorText(err, 'Could not delete the comment.')),
  })

  /*
   * Dragging a session up or down the running order.
   *
   * The whole list goes to the database in its new order, and the cascade
   * — every session after the first starting when the one before it ends —
   * is redone there, in one transaction. Doing it a row at a time from here
   * would trip the unique index the running order relies on, halfway
   * through, leaving a service in an order nobody asked for.
   */
  const reorderSessions = useMutation({
    mutationFn: async (ids: string[]) => {
      const { error } = await supabase.rpc('reorder_service_sessions', { svc: serviceId, ids })
      if (error) throw error
      await numberRunningOrder()
    },
    onSuccess: () => {
      setServiceError(null)
      return invalidate()
    },
    onError: (err: unknown) =>
      setServiceError(errorText(err, 'Could not reorder the running order.')),
  })

  const sessions = useMemo(() => sessionsQuery.data ?? [], [sessionsQuery.data])

  // The rail doubles as a clock, so it needs one. Twenty seconds is finer
  // than anyone can see on a 3-minute item and coarse enough to cost
  // nothing on a screen left open through a service.
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const tick = window.setInterval(() => setNow(Date.now()), 20_000)
    return () => window.clearInterval(tick)
  }, [])
  const progress = useMemo(() => serviceProgress(sessions, now), [sessions, now])
  const endedAt = serviceQuery.data?.ended_at ?? null
  /** "Not ended" is on: the last session is still going, until the end is called. */
  const endHeld = !!serviceQuery.data?.end_held_at && !endedAt
  const variance = useMemo(() => runVariance(sessions, endedAt), [sessions, endedAt])
  const startable = useMemo(() => startableSession(sessions, now), [sessions, now])
  // What the running order adds up to, and what has nobody on it — the two
  // things a planner is actually managing, neither of which a table showed.
  // A skipped session takes no time, so it takes none of the total either —
  // otherwise the running order claims a length the service will not run to.
  const totalMinutes = sessions.reduce(
    (n, session) => n + (session.skipped_at ? 0 : runsForMinutes(session)),
    0,
  )
  // The church's guest roll, not this service's: whoever came last month
  // is who you are most likely to be naming now.
  const guestsQuery = useQuery({ queryKey: GUESTS_KEY, queryFn: fetchGuests })

  // The clock, re-read on a timer so a service that ends while the page is
  // open locks itself rather than waiting for a reload.
  const [clock, setClock] = useState(() => Date.now())
  useEffect(() => {
    const id = window.setInterval(() => setClock(Date.now()), 30_000)
    return () => window.clearInterval(id)
  }, [])
  const standing = serviceStanding(sessions, clock, endedAt, serviceQuery.data?.end_held_at).state
  // "Not ended", or a session still marked not started, holds it open:
  // serviceStanding has already said so.
  const finished = standing === 'done'
  /*
   * Once the service has started, the running order is something people
   * read off a phone, not a list being arranged: a drag handle beside every
   * session is clutter, and a slip of the thumb moves one. So the handles
   * go once it is under way, and come back on purpose — Reorder sessions in
   * the ⋯ menu — until Done.
   */
  const started = standing === 'running' || standing === 'done'
  const [reordering, setReordering] = useState(false)

  /*
   * Editing stops an hour after the service does.
   *
   * Once the last session has ended the running order is no longer a plan —
   * it is what happened. Changing it a week later is almost always a mistake
   * (the wrong service opened, a stray tap on a phone in a pocket), and the
   * cost is a record of a Sunday that quietly stops matching the Sunday.
   *
   * But the corrections worth making are all noticed in the minutes after
   * the last session, while people are packing down: a session nobody
   * pressed the button on, a name spelt wrong, ten minutes granted that
   * never got recorded. Locking on the stroke of the end means the record is
   * wrong for good. So the lock comes an hour late.
   *
   * The database refuses these writes on the same rule, so this is not the
   * lock — it only saves someone the round trip and an error message about a
   * button that should not have been there.
   */
  const graceMs = settings.edit_grace_minutes * 60_000
  const locksAt = editingLocksAt(sessions, endedAt, graceMs, serviceQuery.data?.end_held_at)
  const locked = editingLocked(sessions, clock, endedAt, graceMs, serviceQuery.data?.end_held_at)
  const canEdit = mayPlan && !locked
  /** Whether the drag handles are drawn: always before the start, on request after. */
  const canDrag = canEdit && (!started || reordering)
  // A session dragged in from the list, let go between two in the running order.
  const kinds = kindsQuery.data ?? []
  const { listProps: kindDropProps, line: kindDropLine } = useKindDrop((kindId, index) => {
    const kind = kinds.find((k) => k.id === kindId)
    if (kind) addKind.mutate({ kind, index })
  }, canEdit && !addKind.isPending)
  // Once the list is in hand: before that it would say there is nothing on it.
  const kindTray = canEdit && kindsQuery.isSuccess && (kinds.length > 0 || mayTemplates) && (
    <SessionKindTray
      kinds={kinds}
      busy={addKind.isPending}
      onAdd={(kind) => addKind.mutate({ kind })}
      manageHref={mayTemplates ? '/service-planner/templates#session-list' : undefined}
    />
  )
  /** A button in a session's menu: everybody who plans, and whoever was given it. */
  const mayControl = (control: PlannerControl) => canEdit || (!locked && given.has(control))
  const mayRun = RUN_CONTROLS.some(mayControl)
  const mayEnd = mayService || given.has('end')

  const {
    ordered: sessionOrder,
    handleProps: dragHandleProps,
    rowProps: dragRowProps,
  } = useDragReorder(
    sessions.map((session) => session.id),
    (ids) => reorderSessions.mutate(ids),
    { enabled: canDrag },
  )
  // The running order as it is drawn, which mid-drag is a step ahead of
  // what the database has been told.
  const sessionById = useMemo(() => new Map(sessions.map((s) => [s.id, s])), [sessions])
  const drawn = useMemo(
    () =>
      sessionOrder
        .map((id) => sessionById.get(id))
        .filter((s): s is (typeof sessions)[number] => !!s),
    [sessionOrder, sessionById],
  )

  // A name typed into a picker that nobody has heard of goes on the guest
  // roll, for whoever may add one: the same for all three of a session's lists.
  const addTypedGuest = mayGuests
    ? async (name: string): Promise<PersonRef> => {
        const made = await addGuest({ name })
        await queryClient.invalidateQueries({ queryKey: GUESTS_KEY })
        return { kind: 'guest', id: made.id }
      }
    : undefined

  // Everyone who could take a session: the people with accounts, then
  // this service's guests.
  const leadOptions: LeadOption[] = useMemo(
    () => [
      ...(profilesQuery.data ?? []).map((p) => ({
        kind: 'member' as const,
        id: p.id,
        name: `${p.first_name} ${p.last_name}`,
      })),
      ...pickable(guestsQuery.data ?? []).map((g) => ({
        kind: 'guest' as const,
        id: g.id,
        name: guestLabel(g),
        note: g.note,
      })),
    ],
    [profilesQuery.data, guestsQuery.data],
  )

  // A session that was dropped needs nobody on it, so it is not something
  // the page should still be asking anyone to fix.
  const unassignedSessions = sessions.filter(
    (session) => !session.skipped_at && peopleOn(session).length === 0,
  )
  /*
   * When the service actually ends, not when the plan's lengths add up to.
   *
   * Adding the total to the first start assumes nothing has slipped, which
   * stopped being true the moment a session could be started late or
   * dropped: it would have claimed a 07:55 finish for a service whose last
   * session now runs to 08:02. The bounds read the real last end.
   */
  const bounds = useMemo(() => serviceBounds(sessions), [sessions])
  /** When the last session that runs is due to finish: the End of service node. */
  const plannedEnd = bounds?.to ?? null
  /** What the countdown on the rail is counting to, if anything is on. */
  const railClock = useMemo(() => serviceClock(drawn, now, endedAt, { endHeld }), [drawn, now, endedAt, endHeld])
  /** The last session that runs: the one "Not ended" keeps on. */
  const lastLiveId = useMemo(() => [...drawn].reverse().find((s) => !s.skipped_at)?.id ?? null, [drawn])
  /** Past the planned end with "Not ended" on: the last session is running over. */
  const overrunning = endHeld && plannedEnd !== null && now >= plannedEnd
  /** How the last session ran against its time, once the end has been called. */
  const lastDrift = endedAt && lastLiveId ? variance.get(lastLiveId) : undefined
  const lastName = lastLiveId ? (sessionById.get(lastLiveId)?.session_name ?? 'The last session') : 'The last session'
  /** Ending, and holding the end, stay open while it is held — however long it overruns. */
  const endOpen = mayEnd && (!locked || endHeld)
  /** How long it actually ran, once somebody has called the end. Null until then. */
  const ranMinutes =
    endedAt && bounds ? Math.round((new Date(endedAt).getTime() - bounds.from) / 60_000) : null
  const endsAt = endedAt
    ? formatTime(endedAt)
    : bounds
      ? formatTime(new Date(bounds.to).toISOString())
      : null

  // Exactly what the page is showing, handed over in the shape the sheet
  // takes — so an export is a copy of the running order rather than a
  // second reading of it.
  const exportSheet = useMemo(
    () => ({
      serviceType: serviceQuery.data?.service_type ?? 'Service',
      date: serviceQuery.data?.date ?? '',
      // Dropped sessions are left off: the export is the running order
      // people work from, and a line for something that is not happening is
      // worse than no line at all.
      sessions: sessions.filter((s) => !s.skipped_at).map<SheetSession>((session) => ({
        time: formatTime(session.start_time),
        minutes: runsForMinutes(session),
        name: session.session_name,
        // A guest's note goes with their name, on each of the three lists.
        leads: sheetPeople(peopleOn(session)),
        substitutes: sheetPeople(substitutesOn(session)),
        translators: sheetPeople(translatorsOn(session)),
        note: noteOf(session),
      })),
      totalLabel: formatDuration(totalMinutes),
      windowLabel:
        sessions.length > 0 && endsAt
          ? `Doors at ${formatTime(sessions[0].start_time)}, closing around ${endsAt}.`
          : null,
      printedOn: `exported ${new Date().toLocaleDateString(READER_LOCALE)}`,
      startsAt: sessions.find((s) => !s.skipped_at) ? formatTime(sessions.find((s) => !s.skipped_at)!.start_time) : null,
      endsAt,
      // The teams' rotas the service shows (0406); the export asks whether they go on.
      rotas: sheetRotas(rotasQuery.data?.teams ?? []),
    }),
    [serviceQuery.data, sessions, totalMinutes, endsAt, rotasQuery.data],
  )

  const [serviceError, setServiceError] = useState<string | null>(null)

  const updateService = useMutation({
    mutationFn: async (patch: { service_type?: string; date?: string; link?: string | null; link_label?: string | null; availability_closes_override?: string | null }) => {
      // Moving the service to another day moves its sessions too, in the database (0441).
      const { data, error } = await supabase.from('services').update(patch).eq('id', serviceId).select('id')
      if (error) throw error
      // A write the rules leave out changes no row and says nothing.
      if (!data?.length) throw Object.assign(new Error('That was not saved: changing the service itself is not open to you.'), { code: '42501' })
    },
    onSuccess: () => {
      setServiceError(null)
      queryClient.invalidateQueries({ queryKey: ['service', serviceId] })
      queryClient.invalidateQueries({ queryKey: ['services'] })
      invalidate()
    },
    onError: (err: unknown) =>
      setServiceError(errorText(err, 'Could not update the service.')),
  })

  const [confirmingDelete, setConfirmingDelete] = useState(false)
  const [confirmingClear, setConfirmingClear] = useState(false)

  const clearPlan = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from('service_sessions').delete().eq('service_id', serviceId)
      if (error) throw error
    },
    onSuccess: () => {
      setConfirmingClear(false)
      invalidate()
    },
    onError: (err: unknown) =>
      setServiceError(errorText(err, 'Could not clear the plan.')),
  })

  const deleteService = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from('services').delete().eq('id', serviceId)
      if (error) throw error
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['services'] })
      navigate(servicesHome(canOpen))
    },
    onError: (err: unknown) =>
      setServiceError(errorText(err, 'Could not delete the service.')),
  })

  /*
   * The repeat this service came from, if it came from one.
   *
   * Read-only as far as this service goes: it is here to say where the
   * service came from and to offer "Stop repeating". Nothing on this page
   * changes the other services a repeat made — each is its own.
   */
  const seriesId = serviceQuery.data?.series_id ?? null
  const seriesQuery = useQuery({
    queryKey: ['service-series', seriesId],
    queryFn: () => fetchServiceSeries(seriesId!),
    enabled: !!seriesId,
  })
  const series = seriesQuery.data ?? null

  const stopSeries = useMutation({
    mutationFn: () => stopServiceSeries(series!.id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['service-series', seriesId] }),
    onError: (err: unknown) => setServiceError(errorText(err, 'Could not stop the repeat.')),
  })

  const [templateFormOpen, setTemplateFormOpen] = useState(false)
  const [templateName, setTemplateName] = useState('')
  const [templateMessage, setTemplateMessage] = useState<{ ok: boolean; text: string } | null>(null)

  const saveTemplate = useMutation({
    // One call, as the Templates page saves (0341): the running order and
    // what its template said to do in each session go in together, or not at all.
    mutationFn: () => {
      // The template starts when the first session in the running order does.
      const first = sessions.reduce((a, b) => (b.order_index < a.order_index ? b : a))
      return saveServiceAsTemplate(templateName, timeInputValue(first.start_time), sessions, templateNotes)
    },
    onSuccess: () => {
      setTemplateFormOpen(false)
      setTemplateMessage({ ok: true, text: `Saved "${templateName.trim()}" — pick it when creating a service.` })
      setTemplateName('')
      queryClient.invalidateQueries({ queryKey: ['service-templates'] })
    },
    onError: (err: unknown) =>
      setTemplateMessage({
        ok: false,
        text: errorText(err, 'Could not save template.'),
      }),
  })

  const { ask, dialog } = useConfirmAction()

  /*
   * What can be done to the service itself, as one menu.
   *
   * Export sits outside the Admin block deliberately: anyone rostered on
   * needs the running order on a phone or a printed sheet, and having to
   * ask an Admin for a copy of a plan they can already read on this page
   * is a worse answer than letting them take it. It stays in Preview,
   * which is meant to show what everyone else gets.
   */
  const pageActions: MenuAction[] = [
    {
      label: 'Export',
      hint: 'The running order as an image or a PDF',
      onSelect: () => setExporting(true),
    },
    {
      label: 'Stage Layout',
      hint: 'Where everything and everybody stands for this service',
      onSelect: () => navigate(`/stage/${serviceId}`),
    },
    ...(canEdit && started && !reordering && sessions.length > 1
      ? ([
          {
            label: 'Reorder sessions',
            hint: 'Show the handles to drag sessions into a new order',
            onSelect: () => setReordering(true),
          },
        ] as MenuAction[])
      : []),
    ...(canManage
      ? ([
          {
            label: 'Preview',
            hint: 'See the page as everyone who is not an Admin sees it',
            onSelect: () => setPreviewing(true),
          },
          ...(mayTemplates && sessions.length > 0
            ? ([
                {
                  label: 'Save as template',
                  hint: 'Reuse this running order for another service',
                  onSelect: () => {
                    setTemplateMessage(null)
                    // Named as the service is until it is given another name.
                    if (!templateName.trim()) setTemplateName(serviceQuery.data?.service_type ?? '')
                    setTemplateFormOpen((v) => !v)
                  },
                },
              ] as MenuAction[])
            : []),
          ...(canEdit && sessions.length > 0
            ? ([
                {
                  label: 'Clear plan',
                  hint: 'Empties the running order, keeping the service',
                  tone: 'danger',
                  onSelect: () => {
                    setConfirmingDelete(false)
                    setConfirmingClear(true)
                  },
                },
              ] as MenuAction[])
            : []),
          ...(mayRepeat && series && !series.stopped_at
            ? ([
                {
                  label: 'Stop repeating',
                  hint: 'No new ones are made. The ones already made stay.',
                  onSelect: () =>
                    ask({
                      title: `Stop repeating ${series.service_type}?`,
                      body: 'No more will be made from now on. Every one already in the planner stays exactly as it is — delete any you no longer want one at a time.',
                      confirmLabel: 'Stop repeating',
                      onConfirm: () => stopSeries.mutate(),
                    }),
                },
              ] as MenuAction[])
            : []),
          ...(mayService
            ? ([
                {
                  label: 'Delete service',
                  tone: 'danger',
                  onSelect: () => {
                    setConfirmingClear(false)
                    setConfirmingDelete(true)
                  },
                },
              ] as MenuAction[])
            : []),
        ] as MenuAction[])
      : []),
  ]

  function handleSaveTemplate(e: FormEvent) {
    e.preventDefault()
    if (!templateName.trim() || sessions.length === 0) return
    setTemplateMessage(null)
    saveTemplate.mutate()
  }

  return (
    <QueryState
      isLoading={serviceQuery.isLoading}
      error={serviceQuery.error}
      isEmpty={serviceQuery.data === null}
      missing={{
        title: 'Service not found',
        body: 'It may have been deleted, or the link may be wrong.',
        back: { to: servicesHome(canOpen), label: 'Services' },
      }}
    >
      <div>
        <BackLink to={servicesHome(canOpen)}>Services</BackLink>
        <div className="mt-2 flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            {mayService && !locked ? (
              <>
                {/* The name is a field here, and a field is not a heading:
                    the page still has one, for a screen reader and for
                    anything that lists a page's headings. */}
                <h1 className="sr-only">{serviceQuery.data?.service_type}</h1>
                <GrowingField
                  key={serviceQuery.data?.service_type}
                  value={serviceQuery.data?.service_type ?? ''}
                  label="Service name"
                  onCommit={(value) => updateService.mutate({ service_type: value })}
                  /* Block, not inline: two inline fields sat on one line and
                     the name ran straight into the date. */
                  className="max-w-xl rounded-[var(--radius-chip)] border-0 bg-transparent px-2 py-1 -ml-2 text-headline-lg text-on-surface transition-colors duration-200 ease-[var(--ease-glide)] hover:bg-raised focus:bg-raised focus:outline-none focus-visible:shadow-[inset_0_0_0_2px_color-mix(in_oklab,var(--color-primary)_60%,transparent)] sm:text-headline-xl"
                />
                <div className="mt-1.5">
                  <DateField
                    value={serviceQuery.data?.date ?? ''}
                    label="Service date"
                    aria-label="Service date"
                    onChange={(d) => {
                      if (!d || d === serviceQuery.data?.date) return
                      updateService.mutate({ date: d })
                    }}
                    className="inline-flex items-center gap-2 rounded-full border-0 bg-raised-strong px-3 py-1 font-mono text-label-md text-on-surface-variant transition-colors duration-200 ease-[var(--ease-glide)] hover:text-on-surface focus:outline-none focus-visible:shadow-[inset_0_0_0_2px_color-mix(in_oklab,var(--color-primary)_60%,transparent)]"
                  />
                </div>
              </>
            ) : (
              <>
                <h1 className="text-headline-lg sm:text-headline-xl">
                  {serviceQuery.data?.service_type}
                </h1>
                <p className="mt-1.5 font-mono text-label-md text-on-surface-variant">
                  {serviceQuery.data?.date}
                </p>
              </>
            )}
            {/* This service's other pages, each opening on this service. */}
            {serviceQuery.data && serviceId && <ServiceLinks serviceId={serviceId} date={serviceQuery.data.date} here="/service-planner" className="mt-3" />}
            <ServiceLinkControl
              service={serviceQuery.data}
              canEdit={mayService && !locked}
              busy={updateService.isPending}
              error={serviceError}
              onSave={(patch, done) => updateService.mutate(patch, { onSuccess: done })}
            />
            {/* When answers close for it (0310): said here because moving the
                first session can move it, and changed here for one service
                by whoever manages services. Not on a service that is over. */}
            {serviceQuery.data && !endedAt && !previewing && (
              <AnswersCloseControl
                closesAt={answersCloseAt(serviceQuery.data.date, sessions[0]?.start_time ?? null, settings, serviceQuery.data.availability_closes_override)}
                byRule={answersCloseAt(serviceQuery.data.date, sessions[0]?.start_time ?? null, settings)}
                ruleWords={closesWords(settings, sessions[0]?.start_time ?? null)}
                override={serviceQuery.data.availability_closes_override}
                startsAt={sessions[0]?.start_time ?? null}
                now={now}
                canEdit={mayService && !locked}
                busy={updateService.isPending}
                error={serviceError}
                onSave={(patch, done) => updateService.mutate(patch, { onSuccess: done })}
              />
            )}
            {/* Where it came from, said quietly. Stopped repeats say so,
                rather than looking like one still running. */}
            {series && (
              <p className="mt-1.5 font-mono text-label-sm text-on-surface-faint">
                {series.stopped_at
                  ? 'Made by a repeat that has been stopped'
                  : repeatSummary(series.frequency, series.anchor_date)}
              </p>
            )}
          </div>
          {/* One primary action and a menu.
              Six pills across the top — Export, Preview, Save as template,
              Add Session, Clear plan, Delete — wrapped into three rows on
              a phone and put a red word beside a blue one at the same
              size, so the page opened as a wall of buttons above the
              running order it is actually for. Adding a session is the
              thing an Admin came to do; the rest is a menu. */}
          <div className="flex flex-wrap items-center gap-2 sm:shrink-0">
            {mayRun && undoStack.length > 0 && (
              <button
                onClick={() => undo.mutate()}
                disabled={undo.isPending}
                title="Only what has been changed since this page was opened"
                className="rounded-full hairline px-4 py-2.5 text-body-sm font-medium text-on-surface disabled:opacity-50"
              >
                {undo.isPending ? 'Undoing…' : `Undo ${undoStack.at(-1)!.label}`}
              </button>
            )}
            {canEdit && started && reordering && (
              <button
                onClick={() => setReordering(false)}
                className="rounded-full hairline px-4 py-2.5 text-body-sm font-medium text-on-surface"
              >
                Done reordering
              </button>
            )}
            {mayReadRota && serviceId && (
              <button
                onClick={() => setReadingRota(true)}
                className="rounded-full hairline px-4 py-2.5 text-body-sm font-medium text-on-surface"
              >
                Who is on the rota
              </button>
            )}
            {canEdit && (
              <button
                onClick={() => addSession.mutate()}
                disabled={addSession.isPending}
                className="rounded-full bg-primary px-4 py-2.5 text-body-sm font-semibold text-on-primary hover:opacity-90 disabled:opacity-50"
              >
                {addSession.isPending ? 'Adding…' : '+ Add Session'}
              </button>
            )}
            <ActionMenu
              label="this service"
              actions={pageActions}
              className="h-11 w-11 bg-raised-strong hairline-strong"
            />
          </div>
        </div>

        {/* Preview hides every control an Admin has, including the button
            that started it — so the way out has to be somewhere those
            controls are not. It sticks to the top of the page for the
            same reason. */}
        {previewing && (
          <div className="sticky top-16 z-10 mt-4 flex flex-wrap items-center gap-x-3 gap-y-2 rounded-[var(--radius-card)] bg-[color-mix(in_oklab,var(--color-accent-indigo)_12%,var(--color-surface-lowest))] px-4 py-3 shadow-[inset_0_0_0_1px_color-mix(in_oklab,var(--color-accent-indigo)_30%,transparent)] backdrop-blur-xl">
            <span className="font-mono text-label-sm text-accent-indigo-soft">
              Preview
            </span>
            <span className="text-body-sm text-on-surface-variant">
              This is the running order as everyone who isn&rsquo;t an Admin sees it.
            </span>
            <button
              onClick={() => setPreviewing(false)}
              className="tap ml-auto rounded-full bg-raised-strong px-4 py-2 text-body-sm font-medium text-on-surface hairline-strong transition-transform duration-300 ease-[var(--ease-glide)] active:scale-[0.97] active:duration-[80ms]"
            >
              Back to editing
            </button>
          </div>
        )}

        {/* A page with its controls quietly missing reads as broken. Say
            what happened and that nothing is lost. */}
        {finished && (
          <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 rounded-[var(--radius-card)] bg-[color-mix(in_oklab,var(--color-accent-green)_8%,var(--color-surface-lowest))] px-4 py-3 shadow-[inset_0_0_0_1px_color-mix(in_oklab,var(--color-accent-green)_24%,transparent)]">
            <span className="font-mono text-label-sm text-accent-green-soft">
              Finished
            </span>
            <span className="text-body-sm text-on-surface-variant">
              {canEdit
                ? 'This service is over. The running order is a record of it now, still open to be corrected.'
                : 'This service is over, so the running order is now a record of it and can’t be changed.'}
            </span>
            {canEdit && locksAt !== null && (
              // The one number somebody standing on a stage needs: how long
              // they have to fix what they just noticed.
              <span className="text-label-md text-accent-green-soft">
                Changes close at{' '}
                <span className="font-mono">{formatTime(new Date(locksAt).toISOString())}</span>.
              </span>
            )}
            {canManage && (
              <span className="text-label-md text-on-surface-faint">
                Who turned up can still be marked on Availability. The After the service checklist stays open for a while.
              </span>
            )}
          </div>
        )}

        {exporting && (
        <ExportServiceDialog sheet={exportSheet} onClose={() => setExporting(false)} />
      )}

      {confirming && mayControl(confirming.action) && (() => {
        const index = sessions.findIndex((s) => s.id === confirming.id)
        if (index < 0) return null
        const session = sessions[index]
        const now = Date.now()
        return (
          <SessionRunDialog
            action={confirming.action}
            session={session}
            jumpedAt={(when) => jumpedSessions(sessions, index, when)}
            earliest={(() => {
              const before = sessions
                .slice(0, index)
                .filter((s) => !s.skipped_at)
                .at(-1)
              return before ? new Date(before.start_time).getTime() : null
            })()}
            at={new Date(toTheMinute(now)).getTime()}
            busy={runPlan.isPending}
            onClose={() => setConfirming(null)}
            onConfirm={(reason, chosen) => {
              const action = confirming.action
              setConfirming(null)
              runPlan.mutate({
                label:
                  action === 'start'
                    ? `starting ${session.session_name}`
                    : `skipping ${session.session_name}`,
                // Re-found against the rows the mutation re-read, so a plan
                // built here cannot act on a stale position in the list.
                // A start uses the minute chosen in the dialog rather than
                // the mutation's own clock: that is the whole point of being
                // able to correct it.
                build: (rows, at) => {
                  const i = rows.findIndex((r) => r.id === session.id)
                  if (i < 0) return []
                  return action === 'start'
                    ? startAtPlan(rows, i, chosen, reason)
                    : skipPlan(rows, i, at, reason)
                },
              })
            }}
          />
        )
      })()}

      {readingRota && serviceId && (
        <ServiceRotaSheet
          serviceId={serviceId}
          serviceName={serviceQuery.data?.service_type ?? 'this service'}
          onClose={() => setReadingRota(false)}
        />
      )}

      {addingTimeTo && mayControl('add_time') && (() => {
        const session = sessions.find((s) => s.id === addingTimeTo)
        if (!session) return null
        return (
          <AddTimeDialog
            session={session}
            busy={runPlan.isPending}
            onClose={() => setAddingTimeTo(null)}
            onConfirm={(minutes, note) => {
              setAddingTimeTo(null)
              runPlan.mutate({
                label: `adding ${minutes} min to ${session.session_name}`,
                build: (rows) => {
                  const i = rows.findIndex((r) => r.id === session.id)
                  return i < 0 ? [] : addTimePlan(rows, i, minutes, note)
                },
              })
            }}
          />
        )
      })()}

      {endingService && endOpen && (
        <Overlay label="End this service" align="sheet" onDismiss={() => setEndingService(false)}>
          <div className="w-full rounded-t-[var(--radius-card)] bg-surface-lowest p-6 shadow-[inset_0_0_0_1px_var(--color-outline-variant),var(--shadow-lifted)] sm:max-w-md sm:rounded-[var(--radius-card)]">
            <h2 className="text-headline-md">End the service?</h2>
            <p className="mt-2 text-body-sm text-on-surface-variant">
              It will be recorded as finishing at{' '}
              <span className="font-mono text-on-surface">
                {formatTime(new Date(toTheMinute(clock)).toISOString())}
              </span>
              , which is what gives the closing session its over or under. The running order
              becomes a record of it
              {settings.edit_grace_minutes > 0
                ? `, still open to be corrected for ${formatMinutes(settings.edit_grace_minutes)}. After that it is closed.`
                : ' and cannot be corrected.'}
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setEndingService(false)}
                className="tap rounded-full px-4 py-2.5 text-body-sm font-medium text-on-surface-variant hover:text-on-surface"
              >
                Cancel
              </button>
              <ActionButton
                type="button"
                disabled={endService.isPending}
                onClick={() => {
                  setEndingService(false)
                  endService.mutate(toTheMinute(Date.now()))
                }}
              >
                {endService.isPending ? 'Ending…' : 'Yes, end it'}
              </ActionButton>
            </div>
          </div>
        </Overlay>
      )}

      {confirmingClear && (
          <div className="mt-4 max-w-md rounded-lg border border-error/40 bg-error-container p-4">
            <p className="text-body-sm font-medium text-on-error-container">
              Clear the whole running order for "{serviceQuery.data?.service_type}"?
            </p>
            <p className="mt-1 text-body-sm text-on-error-container">
              All {sessions.length} session{sessions.length === 1 ? '' : 's'} will be removed. The
              service itself, its checklists, and attendance stay. This can't be undone.
            </p>
            <div className="mt-3 flex items-center gap-3">
              <button
                onClick={() => clearPlan.mutate()}
                disabled={clearPlan.isPending}
                className="rounded-full bg-error px-4 py-2 text-body-sm font-medium text-on-error hover:opacity-90 disabled:opacity-50"
              >
                {clearPlan.isPending ? 'Clearing…' : 'Yes, clear plan'}
              </button>
              <button
                onClick={() => setConfirmingClear(false)}
                className="text-body-sm font-medium text-on-error-container hover:underline"
              >
                Cancel
              </button>
            </div>
          </div>
        )}

        {confirmingDelete && (
          <div className="mt-4 max-w-md rounded-lg border border-error/40 bg-error-container p-4">
            <p className="text-body-sm font-medium text-on-error-container">
              Delete "{serviceQuery.data?.service_type}" on {serviceQuery.data?.date}?
            </p>
            <p className="mt-1 text-body-sm text-on-error-container">
              Its running order, checklists, and attendance records go with it. This can't be
              undone.
              {series &&
                ' Only this one goes — the other services in the repeat stay as they are, and this date is not made again.'}
            </p>
            <div className="mt-3 flex items-center gap-3">
              <button
                onClick={() => deleteService.mutate()}
                disabled={deleteService.isPending}
                className="rounded-full bg-error px-4 py-2 text-body-sm font-medium text-on-error hover:opacity-90 disabled:opacity-50"
              >
                {deleteService.isPending ? 'Deleting…' : 'Yes, delete service'}
              </button>
              <button
                onClick={() => setConfirmingDelete(false)}
                className="text-body-sm font-medium text-on-error-container hover:underline"
              >
                Cancel
              </button>
            </div>
          </div>
        )}

        {serviceError && (
          <p className="mt-3 max-w-md rounded-[var(--radius-chip)] bg-error-container px-3 py-2 text-body-sm text-on-error-container">
            {serviceError}
          </p>
        )}

        {templateFormOpen && (
          <form
            onSubmit={handleSaveTemplate}
            className="mt-4 flex max-w-md flex-wrap items-end gap-3 rounded-[var(--radius-card)] bg-surface-lowest hairline p-4"
          >
            <label className="flex flex-1 flex-col gap-1 text-body-sm text-on-surface-variant">
              <span className="required-mark">Template name</span>
              <input
                value={templateName}
                onChange={(e) => setTemplateName(e.target.value)}
                placeholder="English Sunday service"
                className="rounded-full hairline px-3 py-2 text-body-md text-on-surface focus:border-2 focus:border-secondary focus:outline-none"
              />
            </label>
            <button
              type="submit"
              disabled={saveTemplate.isPending || !templateName.trim()}
              className="rounded-full bg-primary px-4 py-2.5 text-body-sm font-semibold text-on-primary hover:opacity-90 disabled:opacity-50"
            >
              {saveTemplate.isPending ? 'Saving…' : 'Save'}
            </button>
          </form>
        )}
        {templateMessage && (
          <p
            className={`mt-3 max-w-md rounded-sm px-3 py-2 text-body-sm ${
              templateMessage.ok ? 'bg-secondary/10 text-accent-blue-soft' : 'bg-error-container text-on-error-container'
            }`}
          >
            {templateMessage.text}
          </p>
        )}

        <QueryState
          isLoading={sessionsQuery.isLoading}
          error={sessionsQuery.error}
          isEmpty={sessions.length === 0}
          emptyMessage="No sessions yet."
        >
          <div className="mt-6 grid grid-cols-1 gap-5 lg:grid-cols-12">
            <Tile as="section" className="lg:col-span-8" padded={false}>
              {/* Less to each side on a small phone: the room goes to the sessions' names. */}
              <div className="px-3 py-5 min-[400px]:px-5 sm:px-7 sm:py-6">
                <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
                  <Eyebrow>Running order</Eyebrow>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
                    <span className="font-mono text-label-sm text-on-surface-faint">
                      {sessions.length} {sessions.length === 1 ? 'session' : 'sessions'} ·{' '}
                      {formatDuration(totalMinutes)}
                    </span>
                    {/* The same clock, large (/countdown), which already
                        links back here. Only for whoever may open it: the
                        answer the menu and the page's own door give
                        (usePageAccess), a preview's included. */}
                    {seesCountdown && (
                      <ActionLink as={Link} to="/countdown" size="sm" tone="quiet">
                        <TimerIcon className="h-4 w-4" />
                        Countdown
                      </ActionLink>
                    )}
                  </div>
                </div>

                <ul {...kindDropProps} className="relative mt-5 flex flex-col">
                  <DropLine y={kindDropLine} />
                  {drawn.map((session, idx) => {
                    const isFirst = idx === 0
                    const skipped = !!session.skipped_at
                    // A dropped session needs nobody on it, so it is never
                    // the thing the page is nagging about.
                    const unassigned = !skipped && peopleOn(session).length === 0
                    const timing = progress.byId.get(session.id)
                    const running = progress.runningId === session.id
                    const drift = variance.get(session.id)
                    // Somebody has said the next one has not begun, so this
                    // one is still going whatever its planned end says.
                    const heldBack = heldBackBy(drawn, idx)
                    // Or the service has been marked not ended, and this is
                    // its last session, past its time.
                    const runningOver = overrunning && session.id === lastLiveId
                    const onNow = running || !!heldBack || runningOver
                    const held = !!session.held_at
                    // Every session gets the controls, not just the one the
                    // clock is on: a session that finishes early is started
                    // by pressing the next one, and a session nobody got to
                    // is skipped from wherever the service actually is.
                    const isNext = startable === session.id
                    /* The one time the planner actually sets; every other
                       start is this one plus the durations. It is rendered
                       in the rail on a desktop and inside the card on a
                       phone — only ever one of the two at a time. */
                    const startTimeEditor = (
                      <TimeField
                        aria-label="Service start time"
                        label="Service start time"
                        value={timeInputValue(session.start_time)}
                        onChange={(t) => {
                          if (!t || t === timeInputValue(session.start_time)) return
                          updateField.mutate({
                            id: session.id,
                            patch: {
                              start_time: combineDateAndTime(serviceQuery.data!.date, t),
                            },
                          })
                        }}
                        className="flex w-full min-w-0 items-center justify-end gap-1.5 rounded-full bg-raised-strong px-2 py-1 font-mono text-label-md text-on-surface hairline"
                      />
                    )

                    /*
                     * Everything that can be done to this session, in the
                     * order somebody would reach for it on a Sunday: what
                     * is happening now, then the clock, then the shape of
                     * the running order, then the one that removes it.
                     *
                     * Built as data rather than as buttons so the same
                     * list can be read by the menu and by a test — and so
                     * a session nobody may edit simply has none.
                     */
                    const substitutes = substitutesOn(session)
                    const translators = translatorsOn(session)
                    const sessionActions: MenuAction[] = (
                      skipped
                        ? ([
                            [
                              'skip',
                              {
                                label: 'Put it back',
                                hint: 'Undoes the skip and returns it to the running order',
                                tone: 'accent',
                                disabled: runPlan.isPending,
                                onSelect: () =>
                                  runPlan.mutate({
                                    label: `un-skipping ${session.session_name}`,
                                    build: (rows) =>
                                      unskipPlan(
                                        rows,
                                        rows.findIndex((r) => r.id === session.id),
                                      ),
                                  }),
                              },
                            ],
                          ] as [PlannerControl, MenuAction][])
                        : ([
                            [
                              'start',
                              {
                                label: 'Session started',
                                hint: 'Sets this to now and moves everything after it',
                                tone: 'accent',
                                disabled: runPlan.isPending,
                                onSelect: () => setConfirming({ action: 'start', id: session.id }),
                                badge: isNext ? (
                                  <span className="shrink-0 rounded-full bg-accent-green px-2 py-0.5 font-mono text-label-sm text-accent-green-ink">
                                    Next
                                  </span>
                                ) : undefined,
                              },
                            ],
                            [
                              'hold',
                              {
                                // On a session being held this takes the
                                // hold off, and has to say so. It used to
                                // read "Still not started — Keeps holding",
                                // which is the opposite of what pressing it
                                // did, so somebody who had marked two
                                // sessions by mistake could find no way back
                                // (the Owner, mid-service, November 2026).
                                // Worded as its twin on the last session is:
                                // Clear “Not ended”.
                                label: held ? 'Clear “Not started”' : 'Not started',
                                hint: held
                                  ? 'Takes “Holding” off: it starts at its planned time'
                                  : 'Holds the start until the one before it finishes',
                                disabled: runPlan.isPending,
                                onSelect: () =>
                                  runPlan.mutate({
                                    label: held
                                      ? `un-holding ${session.session_name}`
                                      : `holding ${session.session_name}`,
                                    build: (rows, at) => {
                                      const i = rows.findIndex((r) => r.id === session.id)
                                      if (i < 0) return []
                                      return held ? releasePlan(rows, i) : holdPlan(rows, i, at)
                                    },
                                  }),
                              },
                            ],
                            [
                              'add_time',
                              {
                                label: 'Add time',
                                hint: 'Grants extra minutes and moves the rest down',
                                disabled: runPlan.isPending,
                                onSelect: () => setAddingTimeTo(session.id),
                              },
                            ],
                            [
                              'skip',
                              {
                                label: 'Skip this session',
                                hint: 'Takes it out of the order without deleting it',
                                disabled: runPlan.isPending,
                                onSelect: () => setConfirming({ action: 'skip', id: session.id }),
                              },
                            ],
                            [
                              'substitute',
                              {
                                label: 'Assign substitute',
                                hint: 'Names who steps in if the person on it cannot',
                                onSelect: () =>
                                  setSubstituteOpen((open) => new Set(open).add(session.id)),
                              },
                            ],
                            // Naming a translator (0315) is a button that can
                            // be given too, as the one above it is (0318).
                            [
                              'translator',
                              {
                                label: 'Assign translator',
                                hint: 'Names who translates it as it is taken',
                                onSelect: () =>
                                  setTranslatorOpen((open) => new Set(open).add(session.id)),
                              },
                            ],
                            [
                              'add_below',
                              {
                                label: 'Add a session below',
                                disabled: addSessionAfter.isPending,
                                onSelect: () => addSessionAfter.mutate(session.id),
                              },
                            ],
                            [
                              'remove',
                              {
                                label: 'Remove this session',
                                tone: 'danger',
                                onSelect: () =>
                                  ask({
                                    title: `Remove ${session.session_name}?`,
                                    body: 'The session and everything written against it go, and the ones after it move up.',
                                    confirmLabel: 'Remove',
                                    onConfirm: () => deleteSession.mutate(session.id),
                                  }),
                              },
                            ],
                          ] as [PlannerControl, MenuAction][])
                    )
                      // Whoever plans has them all; anybody else, the ones
                      // the church gave them (0184), until the lock.
                      .filter(([control]) => mayControl(control))
                      .map(([, action]) => action)
                    // Add a note (0316), under those: part of the plan, so it
                    // is for whoever plans the running order, and not one of
                    // the buttons somebody can be given. A session that has
                    // one shows it, to be changed where it stands.
                    // Duplicate, beside "Add a session below": part of the plan,
                    // for whoever plans the running order, as the note is.
                    if (canEdit) {
                      const below = sessionActions.findIndex((a) => a.label === 'Add a session below')
                      const removes = sessionActions.findIndex((a) => a.tone === 'danger')
                      const at = below >= 0 ? below + 1 : removes < 0 ? sessionActions.length : removes
                      sessionActions.splice(at, 0, {
                        label: 'Duplicate',
                        hint: 'A copy straight under it: name, length, team and note',
                        disabled: duplicateSession.isPending,
                        onSelect: () => duplicateSession.mutate(session.id),
                      })
                    }
                    const note = noteOf(session)
                    if (canEdit && !skipped && !note) {
                      const removes = sessionActions.findIndex((a) => a.tone === 'danger')
                      sessionActions.splice(removes < 0 ? sessionActions.length : removes, 0, {
                        label: 'Add a note',
                        hint: 'Shown to everyone, and on the exported sheet',
                        onSelect: () => writeNote(session.id, true),
                      })
                    }
                    // A note for one of the people on it (0339): theirs
                    // alone, on their Dashboard. For whoever may put that
                    // person on the session, and only for somebody with an
                    // account, who has a Dashboard to read it on.
                    const notable: NotablePerson[] = skipped
                      ? []
                      : (session.assignees ?? [])
                          .filter(
                            (a) =>
                              !!a.user_id &&
                              !!a.profile &&
                              (canEdit ||
                                (partOf(a) === 'substitute' && mayControl('substitute')) ||
                                (partOf(a) === 'translator' && mayControl('translator'))),
                          )
                          .map((a) => ({
                            assigneeId: a.id,
                            name: assigneeName(a) ?? 'them',
                            firstName: a.profile?.first_name || 'them',
                            readsTemplate: partOf(a) !== 'translator',
                          }))
                    const templateNote = skipped ? null : (templateNotes.get(session.id) ?? null)
                    const personNotesShown = personNotesOpen.has(session.id)
                    if (notable.length > 0 && !personNotesShown && notable.some((n) => !personNotes.has(n.assigneeId))) {
                      const removes = sessionActions.findIndex((a) => a.tone === 'danger')
                      sessionActions.splice(removes < 0 ? sessionActions.length : removes, 0, {
                        label: notable.length === 1 ? `Describe what ${notable[0].firstName} should do` : 'Describe what each person should do',
                        hint: 'Only they see it, on their Dashboard, and they are told',
                        onSelect: () => writePersonNotes(session.id, true),
                      })
                    }
                    // Not a planner button: its own right (svc.comment), on
                    // every session — a skipped one and a finished service
                    // included, since "that ran long" is said afterwards.
                    // Above Remove, which stays the last thing in the menu.
                    if (mayComment) {
                      const removes = sessionActions.findIndex((a) => a.tone === 'danger')
                      sessionActions.splice(removes < 0 ? sessionActions.length : removes, 0, {
                        label: 'Add a comment',
                        hint: 'Private: not shown to the team',
                        onSelect: () => writeComment(session.id, true),
                      })
                    }
                    // The last session has no next one to mark "Not
                    // started", so its hold is the service's: Not ended.
                    if (!skipped && session.id === lastLiveId && endOpen && !endedAt) {
                      sessionActions.splice(Math.min(2, sessionActions.length), 0, {
                        label: endHeld ? 'Clear “Not ended”' : 'Not ended',
                        hint: endHeld
                          ? 'Stops holding: the service ends at its planned time'
                          : 'Keeps this session on past its time and counts the overrun until End service',
                        disabled: holdEnd.isPending,
                        onSelect: () => holdEnd.mutate(!endHeld),
                      })
                    }

                    return (
                      <TimelineRow
                        key={`${session.id}-${session.updated_at}`}
                        // The End of service node follows, so no session's
                        // rail stops short any more.
                        last={false}
                        dropRow
                        rowRef={dragRowProps(session.id).ref}
                        style={dragRowProps(session.id).style}
                        fill={timing?.fill}
                        running={running || runningOver}
                        tone={unassigned ? 'warning' : isFirst && !skipped ? 'now' : 'plain'}
                        time={
                          isFirst && canEdit ? (
                            <>
                              {/* The rail is 56px wide on a phone and a time
                                  input is nearly twice that, so there it
                                  reads the time and the editor moves into
                                  the card, which has the room. */}
                              <span className="font-mono sm:hidden">
                                {formatTime(session.start_time)}
                              </span>
                              <span className="hidden sm:block">{startTimeEditor}</span>
                            </>
                          ) : (
                            formatTime(session.start_time)
                          )
                        }
                        meta={
                          canEdit ? (
                            <span className="flex items-center justify-end gap-1">
                              {/* The rail is 56px wide on a phone, so the
                                  ruler opens over the row rather than living
                                  in it — the chip is what the column can
                                  hold, and a length is what the ruler is
                                  good at. */}
                              <NumberDialField
                                value={session.duration_minutes}
                                onChange={(next) => {
                                  if (next === session.duration_minutes) return
                                  updateField.mutate({
                                    id: session.id,
                                    patch: { duration_minutes: next },
                                  })
                                }}
                                min={0}
                                max={180}
                                majorEvery={5}
                                unit="min"
                                shortUnit="m"
                                label={`${session.session_name} duration in minutes`}
                              />
                            </span>
                          ) : (
                            `${session.duration_minutes} min`
                          )
                        }
                        over={drift}
                        skipped={skipped}
                        grants={grantsOf(session)}
                        runsFor={runsForMinutes(session)}
                        countdown={
                          // The same clock the Countdown page shows large
                          // (lib/serviceClock): to the next session, or for
                          // the last one to the End of service node. Past
                          // that the page calls the service over, so the
                          // rail's clock stops rather than counting up
                          // beside a "Finished" banner.
                          railClock && railClock.current?.id === session.id ? (
                            <RailCountdown
                              startsAt={new Date(railClock.target).toISOString()}
                              holding={railClock.holding}
                              to={railClock.to}
                            />
                          ) : undefined
                        }
                      >
                        {/* Nobody on it still outranks "on now": an empty
                            session is the thing that needs a person. */}
                        <TimelineCard
                          tone={
                            skipped
                              ? 'skipped'
                              : unassigned
                                ? 'warning'
                                : onNow
                                  ? 'running'
                                  : 'plain'
                          }
                        >
                          {/*
                            The card at rest says the two things anybody
                            opens the running order for: what the session
                            is, and who is doing it. Everything that can be
                            done to it — started, not started, more time,
                            skip, add one below, remove — used to sit on
                            the card as seven pills, which on a phone was
                            four rows of buttons above one line of fact.
                            They are all still one press away, behind the
                            menu at the end of the row.
                          */}
                          <div className="flex items-start gap-2">
                            {canDrag && (
                              <DragHandle
                                label={session.session_name}
                                className="mt-2"
                                {...dragHandleProps(session.id)}
                              />
                            )}

                            <div className="min-w-0 flex-1">
                              {canEdit ? (
                                <GrowingField
                                  value={session.session_name}
                                  label="Session name"
                                  onCommit={(value) =>
                                    updateField.mutate({
                                      id: session.id,
                                      patch: { session_name: value },
                                    })
                                  }
                                  className="rounded-[var(--radius-chip)] bg-transparent px-2 py-1 -ml-2 text-headline-sm max-[359px]:text-[1.0625rem] max-[359px]:leading-[1.375rem] text-on-surface transition-shadow duration-200 ease-[var(--ease-glide)] hover:bg-raised focus:bg-raised focus:outline-none focus-visible:shadow-[inset_0_0_0_2px_color-mix(in_oklab,var(--color-primary)_60%,transparent)]"
                                />
                              ) : (
                                <div className="text-headline-sm">{session.session_name}</div>
                              )}

                              {/* Who is doing it, directly under the name:
                                  the pair reads as one fact, and neither
                                  has to compete with a row of controls. */}
                              <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-2">
                                {canEdit ? (
                                  <LeadPicker
                                    label={`Who leads ${session.session_name}`}
                                    options={leadOptions}
                                    values={peopleOn(session).map(refOf)}
                                    exclude={[...substitutes, ...translators].map(refOf)}
                                    onAddGuest={addTypedGuest}
                                    onChange={(next) =>
                                      setPeople.mutate({ session, next })
                                    }
                                  />
                                ) : (
                                  peopleOn(session).map((person) => {
                                    const name = assigneeName(person)
                                    return name ? (
                                      <AssigneePill
                                        key={person.id}
                                        name={name}
                                        initials={assigneeInitials(person)}
                                        note={person.guest?.note}
                                      />
                                    ) : null
                                  })
                                )}

                                {unassigned && (
                                  <span className="text-label-md text-accent-orange-soft">
                                    Nobody assigned yet
                                  </span>
                                )}
                                {skipped && (
                                  <span className="rounded-full bg-raised-strong px-2.5 py-1 font-mono text-label-sm text-on-surface-variant">
                                    Skipped
                                  </span>
                                )}
                                {held && !skipped && (
                                  <span className="rounded-full bg-error-container px-2.5 py-1 font-mono text-label-sm text-on-error-container">
                                    Holding
                                  </span>
                                )}
                              </div>

                              {/* Whoever steps in if the person on it
                                  cannot (0182): a row of its own, labelled,
                                  in amber with dashed pills, so it is never
                                  read as one more person taking it. */}
                              {(substitutes.length > 0 || (mayControl('substitute') && substituteOpen.has(session.id))) && (
                                <div
                                  className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-2"
                                  aria-label={`Substitute for ${session.session_name}`}
                                  role="group"
                                >
                                  <span className="font-mono text-label-sm text-accent-orange-soft">
                                    Substitute
                                  </span>
                                  {mayControl('substitute') ? (
                                    <LeadPicker
                                      variant="substitute"
                                      label={`Substitute for ${session.session_name}`}
                                      options={leadOptions}
                                      values={substitutes.map(refOf)}
                                      exclude={[...peopleOn(session), ...translators].map(refOf)}
                                      onAddGuest={addTypedGuest}
                                      onChange={(next) => {
                                        if (next.length === 0)
                                          setSubstituteOpen((open) => {
                                            const left = new Set(open)
                                            left.delete(session.id)
                                            return left
                                          })
                                        setPeople.mutate({ session, next, part: 'substitute' })
                                      }}
                                    />
                                  ) : (
                                    substitutes.map((person) => {
                                      const name = assigneeName(person)
                                      return name ? (
                                        <AssigneePill
                                          key={person.id}
                                          name={name}
                                          initials={assigneeInitials(person)}
                                          note={person.guest?.note}
                                          substitute
                                        />
                                      ) : null
                                    })
                                  )}
                                </div>
                              )}

                              {/* Whoever translates it as it is taken
                                  (0315): a row of its own again, in indigo,
                                  so they are read as neither taking the
                                  session nor standing by to. */}
                              {(translators.length > 0 || (mayControl('translator') && translatorOpen.has(session.id))) && (
                                <div
                                  className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-2"
                                  aria-label={`Translator for ${session.session_name}`}
                                  role="group"
                                >
                                  <span className="font-mono text-label-sm text-accent-indigo-soft">
                                    Translator
                                  </span>
                                  {mayControl('translator') ? (
                                    <LeadPicker
                                      variant="translator"
                                      label={`Translator for ${session.session_name}`}
                                      options={leadOptions}
                                      values={translators.map(refOf)}
                                      exclude={[...peopleOn(session), ...substitutes].map(refOf)}
                                      onAddGuest={addTypedGuest}
                                      onChange={(next) => {
                                        if (next.length === 0)
                                          setTranslatorOpen((open) => {
                                            const left = new Set(open)
                                            left.delete(session.id)
                                            return left
                                          })
                                        setPeople.mutate({ session, next, part: 'translator' })
                                      }}
                                    />
                                  ) : (
                                    translators.map((person) => {
                                      const name = assigneeName(person)
                                      return name ? (
                                        <AssigneePill
                                          key={person.id}
                                          name={name}
                                          initials={assigneeInitials(person)}
                                          note={person.guest?.note}
                                          translator
                                        />
                                      ) : null
                                    })
                                  )}
                                </div>
                              )}

                            </div>

                            <ActionMenu
                              label={session.session_name}
                              actions={sessionActions}
                              className="mt-0.5"
                            />
                          </div>

                          {/* What the session's name, time and people do not
                              say (0316): a row of its own again, in teal, for
                              everybody who reads the running order. Cleared,
                              it goes. Under the row above and not inside it,
                              so on a phone it has the whole card to wrap in:
                              beside the handle and the menu it was a column
                              five letters wide. */}
                          {(note || (canEdit && noteOpen.has(session.id))) && (
                            <div className="mt-2.5 flex items-start gap-2">
                              {/* On a wide screen the row lines up with the
                                  name and the rows under it, so where there is
                                  a handle beside those it stands clear of one
                                  the same width: the handle's own shape, unseen. */}
                              {canDrag && (
                                <span aria-hidden="true" className="invisible hidden h-0 min-w-6 shrink-0 px-1.5 sm:block">
                                  <span className="text-body-md leading-none tracking-[-0.15em]">⠿</span>
                                </span>
                              )}
                              <div
                                className="flex min-w-0 flex-1 flex-col gap-y-0.5 sm:flex-row sm:items-start sm:gap-x-3"
                                aria-label={`Note for ${session.session_name}`}
                                role="group"
                              >
                                <span className="shrink-0 font-mono text-label-sm text-accent-teal-soft sm:pt-1">
                                  Note
                                </span>
                                {canEdit ? (
                                  <GrowingField
                                    value={note ?? ''}
                                    label={`Note for ${session.session_name}`}
                                    allowEmpty
                                    lines
                                    autoFocus={!note}
                                    maxLength={NOTE_MAX}
                                    placeholder="For everyone who reads the running order"
                                    onRest={() => {
                                      if (!note) writeNote(session.id, false)
                                    }}
                                    onCommit={(value) => {
                                      const next = tidyNote(value)
                                      if (!next) writeNote(session.id, false)
                                      if (next === note) return
                                      updateField.mutate({
                                        id: session.id,
                                        patch: { note: next },
                                        // Undo puts back what the note said: one cleared by a slip is a sentence somebody typed.
                                        label: !next
                                          ? `taking the note off ${session.session_name}`
                                          : note
                                            ? `changing the note on ${session.session_name}`
                                            : `adding a note to ${session.session_name}`,
                                      })
                                    }}
                                    className="min-w-0 rounded-[var(--radius-chip)] bg-transparent px-2 py-1 -ml-2 text-body-sm text-on-surface transition-shadow sm:flex-1 duration-200 ease-[var(--ease-glide)] placeholder:text-on-surface-faint hover:bg-raised focus:bg-raised focus:outline-none focus-visible:shadow-[inset_0_0_0_2px_color-mix(in_oklab,var(--color-primary)_60%,transparent)]"
                                  />
                                ) : (
                                  <p className="min-w-0 whitespace-pre-line text-body-sm text-on-surface [overflow-wrap:anywhere] sm:flex-1 sm:py-1">
                                    {note}
                                  </p>
                                )}
                              </div>
                            </div>
                          )}

                          {/* A note for each person on it (0339), under the
                              session's own: said to them alone. */}
                          {(templateNote || (notable.length > 0 && (personNotesShown || notable.some((n) => personNotes.has(n.assigneeId))))) && (
                            <div className="mt-2 flex items-start gap-2">
                              {canDrag && (
                                <span aria-hidden="true" className="invisible hidden h-0 min-w-6 shrink-0 px-1.5 sm:block">
                                  <span className="text-body-md leading-none tracking-[-0.15em]">⠿</span>
                                </span>
                              )}
                              <SessionPersonNotes
                                sessionName={session.session_name}
                                people={notable}
                                notes={personNotes}
                                templateNote={templateNote}
                                open={personNotesShown}
                                busy={savePersonNote.isPending}
                                onSave={(assigneeId, next) => savePersonNote.mutate({ assigneeId, note: next })}
                                onClose={() => writePersonNotes(session.id, false)}
                              />
                            </div>
                          )}

                          {/* What the plan is carrying that the two lines
                              above cannot say: why it was held, why it was
                              skipped, and every minute granted on request. */}
                          {held && !skipped && (
                            <p className="mt-2.5 text-label-sm text-error">
                              Not started yet — the one before it is still running, and its overrun
                              is still counting.
                            </p>
                          )}
                          {skipped && session.skip_reason && (
                            <p className="mt-2.5 text-label-md text-on-surface-faint">
                              Skipped — {session.skip_reason}
                            </p>
                          )}
                          {!skipped && grantsOf(session).length > 0 && (
                            <ul className="mt-2.5 flex flex-col gap-0.5">
                              {grantsOf(session).map((grant, i) => (
                                <li key={i} className="text-label-md text-accent-blue-soft">
                                  +{grant.minutes} min added on request
                                  {grant.note ? ` — ${grant.note}` : ''}
                                </li>
                              ))}
                            </ul>
                          )}

                          {/* What was said about it (0308), to whoever may
                              read that: nothing at all for everybody else,
                              and nothing on the Preview or the sheet. */}
                          {(mayComment || mayReadComments) && (
                            <SessionComments
                              sessionName={session.session_name}
                              comments={commentsOf.get(session.id) ?? []}
                              myId={myId}
                              mayWrite={mayComment}
                              writing={commentOpen.has(session.id)}
                              onWriting={(open) => writeComment(session.id, open)}
                              onAdd={(body) => addComment.mutateAsync({ sessionId: session.id, body })}
                              onDelete={(comment) =>
                                ask({
                                  title: 'Delete this comment?',
                                  body: `“${comment.body.length > 120 ? `${comment.body.slice(0, 120)}…` : comment.body}” goes for good, for you and for whoever could read it.`,
                                  confirmLabel: 'Delete',
                                  onConfirm: () => deleteComment.mutate(comment),
                                })
                              }
                              busy={addComment.isPending || deleteComment.isPending}
                            />
                          )}

                          {/* The rail is too narrow for a time field on a
                              phone, so the first session carries its own. */}
                          {isFirst && canEdit && (
                            <label className="mt-3 flex items-center gap-2 sm:hidden">
                              <span className="shrink-0 font-mono text-label-sm text-on-surface-faint">
                                Starts
                              </span>
                              {startTimeEditor}
                            </label>
                          )}
                        </TimelineCard>
                      </TimelineRow>
                    )
                  })}

                  {/*
                    The end of the service, as a node of its own at the foot of
                    the running order, so the last session has a gap to count
                    down across like every other.

                    A service used to be over only once the clock passed the
                    last session's planned end, which is wrong every time one
                    finishes early — and left the closing session with no way
                    to record how it ran, because nothing came after it. So
                    ending it lives here too.
                  */}
                  {plannedEnd !== null && (
                    <TimelineRow
                      last
                      fill={endedAt || (now >= plannedEnd && !endHeld) ? 1 : 0}
                      time={formatTime(endedAt ?? new Date(plannedEnd).toISOString())}
                      meta={endedAt ? 'ended' : 'planned'}
                    >
                      <TimelineCard tone="end">
                        <div className="flex flex-wrap items-center gap-3">
                          <span className="min-w-0 flex-1 basis-48">
                            <span className="block text-body-md font-medium text-on-surface">End of service</span>
                            <span className="mt-0.5 block text-body-sm text-on-surface-variant">
                              {endedAt ? (
                                <>
                                  Ended at <span className="font-mono text-on-surface">{formatTime(endedAt)}</span>.
                                  {/* How the closing session ran, said here as well as
                                      on its own row: this is where End was pressed. */}
                                  {lastDrift !== undefined && lastDrift !== 0 && (
                                    <span className={lastDrift > 0 ? 'text-error' : 'text-accent-green-soft'}>
                                      {' '}
                                      {lastName} {lastDrift > 0 ? `ran ${formatDuration(lastDrift)} over` : `finished ${formatDuration(-lastDrift)} early`}.
                                    </span>
                                  )}
                                </>
                              ) : endHeld ? (
                                <span className="text-error">
                                  {overrunning
                                    ? `Not ended yet — ${lastName} is still running, and its overrun is counting.`
                                    : `Marked not ended — ${lastName} will stay on past its time until you end the service.`}
                                </span>
                              ) : endOpen ? (
                                'Closes the running order and records when it really finished.'
                              ) : (
                                <>
                                  Planned for{' '}
                                  <span className="font-mono text-on-surface">
                                    {formatTime(new Date(plannedEnd).toISOString())}
                                  </span>
                                  .
                                </>
                              )}
                            </span>
                          </span>
                          {endedAt
                            ? mayEnd && (
                                <button
                                  type="button"
                                  onClick={() => endService.mutate(null)}
                                  disabled={endService.isPending}
                                  className="tap rounded-full hairline px-4 py-2 text-body-sm font-medium text-on-surface disabled:opacity-50"
                                >
                                  {endService.isPending ? 'Reopening…' : 'Reopen service'}
                                </button>
                              )
                            : endOpen && (
                                <span className="flex flex-wrap items-center gap-2">
                                  {/* The last session's "Not started": it has no next
                                      session to put that on, so it lives here. */}
                                  <button
                                    type="button"
                                    aria-pressed={endHeld}
                                    onClick={() => holdEnd.mutate(!endHeld)}
                                    disabled={holdEnd.isPending}
                                    className={`tap rounded-full px-4 py-2 text-body-sm font-medium disabled:opacity-50 ${
                                      endHeld
                                        ? 'bg-error-container text-error shadow-[inset_0_0_0_1px_color-mix(in_oklab,var(--color-error)_45%,transparent)]'
                                        : 'text-on-surface hairline'
                                    }`}
                                  >
                                    Not ended
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setEndingService(true)}
                                    disabled={endService.isPending}
                                    className="tap rounded-full bg-raised-strong px-4 py-2 text-body-sm font-medium text-on-surface hairline disabled:opacity-50"
                                  >
                                    End service
                                  </button>
                                </span>
                              )}
                        </div>
                      </TimelineCard>
                    </TimelineRow>
                  )}
                </ul>
              </div>
            </Tile>

            {/* What the running order adds up to — the number a planner is
                actually managing, and the only one the table never showed. */}
            <div className="flex flex-col gap-5 lg:col-span-4">
              <Tile tone="accent">
                <Eyebrow>Service window</Eyebrow>
                <div className="mt-3 flex flex-wrap items-baseline gap-x-3">
                  <span className="font-mono text-headline-lg tabular">
                    {formatDuration(ranMinutes ?? totalMinutes)}
                  </span>
                  {/* Once the end has been called, the headline number is how
                      long it actually took. Leaving the plan's total there
                      claimed "1h 20m end to end" for a service the same tile
                      said had closed eleven minutes after it opened. */}
                  <span className="text-label-md text-on-surface-variant">
                    {ranMinutes === null ? 'end to end' : 'as it ran'}
                  </span>
                </div>
                <p className="mt-3 text-body-sm text-on-surface-variant">
                  {sessions.length === 0
                    ? 'Add a session to start the clock.'
                    : ranMinutes === null
                      ? `Doors at ${formatTime(sessions[0].start_time)}, closing around ${endsAt}.`
                      : `Doors at ${formatTime(sessions[0].start_time)}, ended at ${endsAt}. Planned for ${formatDuration(totalMinutes)}.`}
                </p>
              </Tile>

              {kindTray && (
                // Under the running order on a phone, where a tapped one
                // lands; beside it on a computer, kept in sight to drag from.
                <Tile className="max-lg:order-first lg:sticky lg:top-20 lg:order-last">{kindTray}</Tile>
              )}

              {unassignedSessions.length > 0 && (
                <Panel title="Needs attention" tone="warning">
                  <ul className="flex flex-col gap-2.5">
                    {unassignedSessions.map((session) => (
                      <Row key={session.id} as="li" variant="inset">
                        <span
                          aria-hidden="true"
                          className="h-2 w-2 shrink-0 rounded-full bg-accent-orange"
                        />
                        <span className="min-w-0 flex-1 break-words text-body-sm">
                          {session.session_name}
                        </span>
                        <span className="shrink-0 font-mono text-label-sm text-accent-orange-soft">
                          No lead
                        </span>
                      </Row>
                    ))}
                  </ul>
                </Panel>
              )}

            </div>
          </div>
        </QueryState>

        {/* The teams' rotas the planner chose for this service (0406): for
            everyone who reads it, Preview included; chosen by whoever plans it. */}
        {serviceId && rotasQuery.data && (
          <ServiceRotasTile
            serviceId={serviceId}
            rotas={rotasQuery.data}
            canChoose={canManage}
            inRepeat={!!serviceQuery.data?.series_id}
          />
        )}

        {/* A service with nothing in it yet starts from the list. */}
        {sessionsQuery.isSuccess && sessions.length === 0 && kindTray && <Tile className="mt-4">{kindTray}</Tile>}

        {dialog}
      </div>
    </QueryState>
  )
}
