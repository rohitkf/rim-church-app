import { type FormEvent, useLayoutEffect, useRef, useState } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { z } from 'zod'
import { supabase } from '../lib/supabaseClient'
import { usePermissions } from '../lib/usePermissions'
import { usePageAccess } from '../lib/usePageAccess'
import { servicesHome } from '../lib/servicesHome'
import { QueryState } from '../components/QueryState'
import { ListSearch } from '../components/ListSearch'
import { useListSearch } from '../lib/useListSearch'
import { NumberDialField } from '../components/NumberDial'
import { TimeField } from '../components/DateTimeFields'
import { PageHeader } from '../components/Surface'
import { fetchServiceTemplates, fetchTemplateSessions } from '../lib/queries'
import { isTemplateFormDirty, type TemplateFormState } from '../lib/formDirty'
import { UnsavedChangesDialog, useUnsavedChangesGuard } from '../components/UnsavedChangesGuard'
import type { ServiceTemplate } from '../lib/types'
import { useErrorText } from '../lib/useErrorText'
import { useConfirmAction } from '../components/ConfirmAction'
import { Select } from '../components/Select'
import { todayIso } from '../lib/monthGrid'
import { CloseIcon } from '../components/icons'
import { DragHandle } from '../components/DragHandle'
import { useDragReorder } from '../lib/useDragReorder'
import { PERSON_NOTE_MAX, tidyPersonNote } from '../lib/sessionPersonNotes'
import { descriptionKey, fetchTemplateDescriptions } from '../lib/templateDescriptions'
import { fetchDepartmentRoles, fetchDepartments, fetchRoleGroupsFor } from '../lib/queries'
import { describeFollow, fetchTemplateFollows, followByName, followChoices, followFromValue, followValue, followWords, saveTemplateFollows, sessionKey } from '../lib/sessionFollow'

interface SessionDraft {
  /** Which row of the form this is, so it can be moved and added to (not kept, and nothing of the template's). */
  key: string
  session_name: string
  duration_minutes: number
  /** What whoever takes it should do (0341). Empty for a session that says nothing. */
  description: string
  /** Whether its box is open on the form. Not kept. */
  describing: boolean
  /** The rota its leaders come from (0376), as followValue says it. Empty: typed by whoever plans the service. */
  follow: string
  /** Whether its choice is open on the form. Not kept. */
  following: boolean
}

let draftCount = 0
const draftKey = () => `draft-${(draftCount += 1)}`
const newDraft = (): SessionDraft => ({ key: draftKey(), session_name: '', duration_minutes: 5, description: '', describing: false, follow: '', following: false })

/**
 * What whoever takes a session should do: several lines, in a box that
 * grows with them. The same shape as the one in the running order
 * (components/SessionPersonNotes), kept with the form and saved with it.
 */
function WhatToDoField({ value, label, autoFocus, onChange }: { value: string; label: string; autoFocus: boolean; onChange: (next: string) => void }) {
  const ref = useRef<HTMLTextAreaElement>(null)
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    // Back to nothing first, or it can only ever grow.
    el.style.height = 'auto'
    el.style.height = `${el.scrollHeight}px`
  }, [value])
  return (
    <textarea
      ref={ref}
      rows={2}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      aria-label={label}
      placeholder="Three songs, then hand over to the MC…"
      maxLength={PERSON_NOTE_MAX}
      autoFocus={autoFocus}
      className="w-full min-w-0 resize-none rounded-[var(--radius-chip)] bg-surface-container px-3 py-2 text-body-sm text-on-surface hairline placeholder:text-on-surface-faint focus:outline-none focus:hairline-strong"
    />
  )
}

/** What saving does to the services a repeat already made from this template (0222). */
type Upcoming = 'keep' | 'all' | 'none'
const UPCOMING_CHOICES: { value: Upcoming; label: string }[] = [
  { value: 'keep', label: 'Update them, keeping changes made to one by hand' },
  { value: 'all', label: 'Update them all to match exactly' },
  { value: 'none', label: 'Leave them as they are' },
]

const saveResult = z.object({ id: z.string(), updated: z.number(), kept: z.number(), untouched: z.number(), told: z.number().catch(0).default(0) })

/** How many services still to come were made from this template by a repeat. */
async function countUpcomingFromTemplate(templateId: string): Promise<number> {
  const series = await supabase.from('service_series').select('id').eq('template_id', templateId)
  if (series.error) throw series.error
  const ids = (series.data ?? []).map((r) => r.id as string)
  if (ids.length === 0) return 0
  const { count, error } = await supabase
    .from('services')
    .select('id', { count: 'exact', head: true })
    .in('series_id', ids)
    .gte('date', todayIso())
  if (error) throw error
  return count ?? 0
}

function savedText(r: z.infer<typeof saveResult>): string {
  const services = (n: number) => `${n} upcoming ${n === 1 ? 'service' : 'services'}`
  const parts = [`Saved. ${r.updated > 0 ? `${services(r.updated)} updated.` : 'No upcoming service needed changing.'}`]
  if (r.kept > 0) parts.push(`${r.kept === 1 ? 'One' : r.kept} kept ${r.kept === 1 ? 'its' : 'their'} own changes where ${r.kept === 1 ? 'it was' : 'they were'} edited by hand.`)
  if (r.untouched > 0) parts.push(`${services(r.untouched)} already under way or not yours to plan ${r.untouched === 1 ? 'was' : 'were'} left alone.`)
  return parts.join(' ')
}

/** Who was told there is something to read, when what a session says to do is new or changed (0341). */
function toldText(told: number): string | null {
  if (told <= 0) return null
  return `${told === 1 ? 'One person' : `${told} people`} already on ${told === 1 ? 'that session was' : 'those sessions were'} told there is something new to read.`
}

/** How many sessions in the services to come started taking their leaders from a rota (0376). */
function followedText(linked: number): string | null {
  if (linked <= 0) return null
  return `${linked === 1 ? 'One session' : `${linked} sessions`} in the services to come now ${linked === 1 ? 'takes its' : 'take their'} leaders from the rota.`
}

function formatTotal(minutes: number): string {
  const h = Math.floor(minutes / 60)
  const m = minutes % 60
  if (h === 0) return `${m}m`
  return m === 0 ? `${h}h` : `${h}h ${m}m`
}

export function ServiceTemplatesPage() {
  // Building templates is the church's to grant (Settings › Access & Privileges).
  const mayTemplates = usePermissions().can('svc.templates')
  const { canOpen } = usePageAccess()
  const errorText = useErrorText()
  const queryClient = useQueryClient()

  const [editingId, setEditingId] = useState<string | null>(null)
  const [name, setName] = useState('')
  const [startTime, setStartTime] = useState('10:00')
  const [drafts, setDrafts] = useState<SessionDraft[]>(() => [newDraft()])
  /** The row just added, whose name is about to be typed. */
  const [focusKey, setFocusKey] = useState<string | null>(null)
  const patch = (key: string, change: Partial<SessionDraft>) => setDrafts((rows) => rows.map((row) => (row.key === key ? { ...row, ...change } : row)))
  /** A new session under the row of that key, or at the foot. */
  const addAfter = (key: string | null) => {
    const added = newDraft()
    setFocusKey(added.key)
    setDrafts((rows) => {
      const at = key ? rows.findIndex((row) => row.key === key) : -1
      return at < 0 ? [...rows, added] : [...rows.slice(0, at + 1), added, ...rows.slice(at + 1)]
    })
  }
  /*
   * The order of a template's sessions, changed by dragging a row by its
   * grip or with the arrow keys on it. The Owner: "When i edit a template
   * I'm not able to reorder things when i wanna add something new". The
   * order is the form's until Save, as every other change here is.
   */
  const { ordered, handleProps, rowProps } = useDragReorder(
    drafts.map((d) => d.key),
    (keys) => setDrafts((rows) => keys.map((key) => rows.find((row) => row.key === key)).filter((row): row is SessionDraft => !!row)),
  )
  // As drawn: during a drag that is a step ahead of what is kept.
  const shown = ordered.map((key) => drafts.find((d) => d.key === key)).filter((d): d is SessionDraft => !!d)
  const [formError, setFormError] = useState<string | null>(null)
  const [upcoming, setUpcoming] = useState<Upcoming>('keep')
  const [savedNote, setSavedNote] = useState<string | null>(null)
  // What the form looked like when it was last loaded or saved — anything
  // that differs from this is an unsaved edit worth warning about.
  const [baseline, setBaseline] = useState<TemplateFormState>({ name: '', startTime: '10:00', sessions: [] })

  const templatesQuery = useQuery({ queryKey: ['service-templates'], queryFn: fetchServiceTemplates })
  const search = useListSearch(templatesQuery.data, (t) => [{ text: t.name, weight: 3 }])
  const upcomingQuery = useQuery({
    queryKey: ['template-upcoming', editingId],
    queryFn: () => countUpcomingFromTemplate(editingId!),
    enabled: !!editingId,
  })
  const upcomingCount = editingId ? (upcomingQuery.data ?? 0) : 0

  // The teams' roles, for a session that takes its leaders from a rota (0376).
  const departmentsQuery = useQuery({ queryKey: ['departments'], queryFn: fetchDepartments, enabled: mayTemplates })
  const departmentIds = (departmentsQuery.data ?? []).map((d) => d.id).sort()
  const rolesQuery = useQuery({ queryKey: ['department-roles', departmentIds], queryFn: () => fetchDepartmentRoles(departmentIds), enabled: departmentIds.length > 0 })
  const groupsQuery = useQuery({ queryKey: ['role-groups', 'for', departmentIds], queryFn: () => fetchRoleGroupsFor(departmentIds), enabled: departmentIds.length > 0 })
  const teamShape = { departments: departmentsQuery.data ?? [], roles: rolesQuery.data ?? [], groups: groupsQuery.data ?? [] }
  const followOptions = [
    { value: '', label: 'Typed in by whoever plans the service' },
    ...followChoices(teamShape).map((t) => ({ label: t.team, options: t.choices })),
  ]
  /** What a session follows by its name alone (0378), in words: said under one the template says nothing else for. */
  const byName = (sessionName: string): string | null => {
    const info = describeFollow(followByName(sessionName, teamShape), teamShape)
    return info ? followWords(info) : null
  }

  const isDirty = isTemplateFormDirty({ name, startTime, sessions: drafts }, baseline)
  const { blocker } = useUnsavedChangesGuard(isDirty)

  function resetForm() {
    setEditingId(null)
    setName('')
    setStartTime('10:00')
    setDrafts([newDraft()])
    setFormError(null)
    setBaseline({ name: '', startTime: '10:00', sessions: [] })
    setUpcoming('keep')
  }

  const saveTemplate = useMutation({
    // One call (0222): the template, its sessions, and the upcoming
    // services a repeat made from it, as the choice below says.
    mutationFn: async () => {
      const sessions = drafts
        .filter((d) => d.session_name.trim())
        .map((d) => ({ session_name: d.session_name.trim(), duration_minutes: d.duration_minutes, description: tidyPersonNote(d.description) ?? '' }))
      // The same save as before, and what each session says to do with it (0341).
      const { data, error } = await supabase.rpc('save_service_template_described', {
        p_id: editingId,
        p_name: name.trim(),
        p_start: startTime,
        p_sessions: sessions,
        p_upcoming: upcomingCount > 0 ? upcoming : 'none',
      })
      if (error) throw error
      const result = saveResult.parse(data)
      // Then which of its sessions take their leaders from a rota (0376): after, so a service to
      // come whose rows the save just renamed or added is brought into line by name.
      const followed = await saveTemplateFollows(
        result.id,
        drafts.map((d) => ({ session_name: d.session_name, follow: followFromValue(d.follow) })),
        upcoming !== 'none',
      )
      return { result, followed, edited: !!editingId && upcomingCount > 0 && upcoming !== 'none' }
    },
    onSuccess: ({ result, followed, edited }) => {
      resetForm()
      setSavedNote([edited ? savedText(result) : null, toldText(result.told), followedText(followed.linked)].filter(Boolean).join(' ') || null)
      queryClient.invalidateQueries({ queryKey: ['service-templates'] })
      if (edited || result.told > 0 || followed.linked > 0 || followed.unlinked > 0) queryClient.invalidateQueries()
    },
    onError: (err: unknown) => setFormError(errorText(err, 'Could not save template.')),
  })

  const deleteTemplate = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('service_templates').delete().eq('id', id)
      if (error) throw error
    },
    onSuccess: (_, id) => {
      if (id === editingId) resetForm()
      queryClient.invalidateQueries({ queryKey: ['service-templates'] })
    },
  })

  async function startEditing(template: ServiceTemplate) {
    const [sessions, descriptions, follows] = await Promise.all([
      fetchTemplateSessions(template.id),
      fetchTemplateDescriptions(template.id),
      fetchTemplateFollows(template.id),
    ])
    const loaded = sessions.map((s) => {
      const description = descriptions.get(descriptionKey(s.session_name)) ?? ''
      const follow = followValue(follows.get(sessionKey(s.session_name)) ?? null)
      return { key: draftKey(), session_name: s.session_name, duration_minutes: s.duration_minutes, description, describing: description !== '', follow, following: follow !== '' }
    })
    setEditingId(template.id)
    setName(template.name)
    setStartTime(template.start_time.slice(0, 5))
    setDrafts(loaded.length > 0 ? loaded : [newDraft()])
    setBaseline({ name: template.name, startTime: template.start_time.slice(0, 5), sessions: loaded })
    setFormError(null)
    setSavedNote(null)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const { ask, dialog } = useConfirmAction()

  function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (!name.trim() || drafts.every((d) => !d.session_name.trim())) {
      setFormError('Give the template a name and at least one session.')
      return
    }
    setFormError(null)
    saveTemplate.mutate()
  }

  if (!mayTemplates) return <Navigate to={servicesHome(canOpen)} replace />

  return (
    <div className="mx-auto max-w-2xl">
      <Link to={servicesHome(canOpen)} className="tap inline-flex items-center text-body-sm text-accent-blue-soft">
        ← Back to services
      </Link>
      <PageHeader
        title="Service Templates"
        description="A template is the usual shape of a service — its start time and the sessions that always happen. Pick one when creating a service and the whole running order is pre-filled, ready to tweak."
      />

      <form onSubmit={handleSubmit} className="mt-6 rounded-[var(--radius-card)] bg-surface-lowest hairline p-4 sm:p-6">
        <h2 className="text-headline-md">{editingId ? 'Edit template' : 'Create template'}</h2>
        <div className="mt-4 flex flex-wrap items-end gap-3">
          <label className="flex flex-1 flex-col gap-1 text-body-sm text-on-surface-variant">
            Template name
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="English Sunday service"
              className="rounded-full hairline px-3 py-2 text-body-md text-on-surface focus:border-2 focus:border-secondary focus:outline-none"
            />
          </label>
          <label className="flex flex-col gap-1 text-body-sm text-on-surface-variant">
            First session starts
            <TimeField
              value={startTime}
              onChange={setStartTime}
              label="First session starts"
              className="tap inline-flex items-center gap-2 rounded-full hairline px-3 py-2 text-body-md text-on-surface"
            />
          </label>
        </div>

        <div className="mt-5 font-mono text-label-sm text-on-surface-variant">Sessions</div>
        <p className="mt-1 text-label-md text-on-surface-variant">
          Say what to do in a session and whoever is put on it reads that on their Dashboard, in every service made from this template. A session can also take whoever leads it from a team’s rota, so nobody types them in twice.
        </p>
        <ul className="mt-2 flex flex-col gap-2">
          {shown.map((d, i) => (
            <li key={d.key} {...rowProps(d.key)} className="min-w-0 rounded-[var(--radius-chip)]">
              {/* Its length and the cross go under the name before the name is squeezed on a small phone. */}
              <div className="flex flex-wrap items-center justify-end gap-2">
              {/* Hold and drag, or the arrow keys: a session added late goes where it belongs. */}
              <DragHandle label={d.session_name.trim() || `session ${i + 1}`} {...handleProps(d.key)} />
              <span className="w-5 shrink-0 text-right font-mono text-label-sm text-on-surface-variant">{i + 1}.</span>
              <input
                // A session just added is the one about to be named.
                autoFocus={d.key === focusKey}
                value={d.session_name}
                onChange={(e) =>
                  patch(d.key, { session_name: e.target.value })
                }
                aria-label={`Session ${i + 1} name`}
                placeholder="Worship, Sermon, Announcements…"
                className="min-w-[9rem] flex-1 rounded-full hairline px-3 py-2 text-body-md text-on-surface focus:border-2 focus:border-secondary focus:outline-none"
              />
              {/* Together, so they move under the name as one. */}
              <span className="flex shrink-0 items-center gap-2">
                <NumberDialField
                  value={d.duration_minutes}
                  onChange={(next) =>
                    patch(d.key, { duration_minutes: next })
                  }
                  min={0}
                  max={180}
                  majorEvery={5}
                  unit="min"
                  label={`Duration of session ${i + 1} in minutes`}
                />
                <button
                  type="button"
                  onClick={() => setDrafts(drafts.length > 1 ? drafts.filter((x) => x.key !== d.key) : [newDraft()])}
                  aria-label={`Remove session ${i + 1}`}
                  className="tap-square inline-flex shrink-0 items-center justify-center px-1 text-on-surface-faint transition-colors duration-200 hover:text-error"
                >
                  <CloseIcon aria-hidden="true" width={16} height={16} />
                </button>
              </span>
              </div>
              {/* Under the name, in line with it: what whoever takes it should do (0341),
                  and which rota its leaders come from (0376). Each opens when asked for;
                  the ways of asking sit together on one line, or wrap flush under each
                  other on a phone. */}
              <div className="mt-1 pl-[3.75rem]">
                {d.describing && (
                  <WhatToDoField
                    value={d.description}
                    label={`What to do in session ${i + 1}`}
                    autoFocus={d.description === ''}
                    onChange={(next) => patch(d.key, { description: next })}
                  />
                )}
                {/* Its name alone links it (0378): said, so nobody chooses what is already so. */}
                {d.follow === '' && byName(d.session_name) && (
                  <p className="mt-1 text-label-md text-on-surface-variant" aria-label={`Who leads session ${i + 1}, by its name`}>
                    By its name, whoever leads it comes from {byName(d.session_name)}.
                  </p>
                )}
                {/* Who leads it, from a team's rota (0376): chosen once here, for every service made from this. */}
                {d.following && (
                  <label className="mt-1.5 flex flex-col gap-1 text-label-md text-on-surface-variant">
                    Who leads it
                    <Select
                      aria-label={`Who leads session ${i + 1}`}
                      value={d.follow}
                      onChange={(next) => patch(d.key, { follow: next })}
                      // With nothing chosen, a name that links itself still does: the choice says so and not "typed in".
                      options={byName(d.session_name) ? [{ value: '', label: `By its name: ${byName(d.session_name)}` }, ...followOptions.slice(1)] : followOptions}
                      search
                      className="sm:max-w-md"
                    />
                  </label>
                )}
                <div className="mt-0.5 flex flex-wrap items-center gap-x-4">
                  {!d.describing && (
                    <button
                      type="button"
                      onClick={() => patch(d.key, { describing: true })}
                      aria-label={`Say what to do in session ${i + 1}`}
                      className="tap inline-flex items-center text-label-md font-medium text-accent-blue-soft hover:underline"
                    >
                      + What to do
                    </button>
                  )}
                  {!d.following && (
                    <button
                      type="button"
                      onClick={() => patch(d.key, { following: true })}
                      aria-label={`Take who leads session ${i + 1} from a rota`}
                      className="tap inline-flex items-center text-label-md font-medium text-accent-blue-soft hover:underline"
                    >
                      + Who leads, from a rota
                    </button>
                  )}
                  {/* A new session here and not at the foot, to be dragged up past ten others on a phone. */}
                  <button
                    type="button"
                    onClick={() => addAfter(d.key)}
                    aria-label={`Add a session below session ${i + 1}`}
                    className="tap inline-flex items-center text-label-md font-medium text-accent-blue-soft hover:underline"
                  >
                    + Session below
                  </button>
                </div>
              </div>
            </li>
          ))}
        </ul>
        <div className="mt-3 flex items-center justify-between">
          <button
            type="button"
            onClick={() => addAfter(null)}
            className="tap inline-flex items-center text-body-sm font-medium text-accent-blue-soft hover:underline"
          >
            + Add session
          </button>
          <span className="font-mono text-label-sm text-on-surface-variant">
            Total: {formatTotal(drafts.reduce((sum, d) => sum + (d.session_name.trim() ? d.duration_minutes : 0), 0))}
          </span>
        </div>

        {upcomingCount > 0 && (
          <div className="mt-4">
            <p className="text-body-sm font-medium text-on-surface">
              {upcomingCount === 1 ? 'One upcoming service was' : `${upcomingCount} upcoming services were`} made from this
              template by a repeat
            </p>
            <Select
              aria-label="What saving does to the upcoming services"
              value={upcoming}
              onChange={(v) => setUpcoming(v as Upcoming)}
              options={UPCOMING_CHOICES}
              className="mt-1.5 sm:max-w-md"
            />
            <p className="mt-1 text-label-md text-on-surface-faint">
              A service already under way is never changed. People assigned to a session stay assigned.
            </p>
          </div>
        )}

        {formError && (
          <p className="mt-3 rounded-[var(--radius-chip)] bg-error-container px-3 py-2 text-body-sm text-on-error-container">
            {formError}
          </p>
        )}
        <div className="mt-4 flex items-center gap-3">
          <button
            type="submit"
            disabled={saveTemplate.isPending}
            className="rounded-full bg-primary px-4 py-2.5 text-body-sm font-semibold text-on-primary hover:opacity-90 disabled:opacity-50"
          >
            {saveTemplate.isPending ? 'Saving…' : editingId ? 'Save changes' : 'Create template'}
          </button>
          {editingId && (
            <button type="button" onClick={resetForm} className="text-body-sm text-on-surface-variant hover:underline">
              Cancel editing
            </button>
          )}
        </div>
        {savedNote && (
          <p role="status" className="mt-3 text-body-sm text-on-surface-variant">
            {savedNote}
          </p>
        )}
      </form>

      <section className="mt-8">
        <h2 className="text-headline-md">Your templates</h2>
        <QueryState
          isLoading={templatesQuery.isLoading}
          error={templatesQuery.error}
          isEmpty={templatesQuery.data?.length === 0}
          emptyMessage="No templates yet — create your first one above."
        >
          <ListSearch search={search} label="Find a template" placeholder="Find a template" noun={['template', 'templates']} className="mt-3" />
          <ul className="mt-3 flex flex-col gap-3">
            {search.shown.map((t) => (
              <li
                key={t.id}
                className="flex items-center gap-4 rounded-[var(--radius-card)] bg-surface-lowest hairline p-4"
              >
                <span className="min-w-0 flex-1">
                  <span className="block break-words font-medium text-on-surface">{t.name}</span>
                  <span className="block text-body-sm text-on-surface-variant">
                    First session at {t.start_time.slice(0, 5)}
                  </span>
                </span>
                <button
                  type="button"
                  onClick={() => startEditing(t)}
                  className="shrink-0 text-body-sm font-medium text-accent-blue-soft hover:underline"
                >
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() =>
                    ask({
                      title: `Delete the template ${t.name}?`,
                      body: 'Services already built from it are untouched — only the template goes.',
                      onConfirm: () => deleteTemplate.mutate(t.id),
                    })
                  }
                  disabled={deleteTemplate.isPending}
                  className="shrink-0 text-body-sm text-error hover:underline disabled:opacity-50"
                >
                  Delete
                </button>
              </li>
            ))}
          </ul>
        </QueryState>
      </section>

      <UnsavedChangesDialog
        blocker={blocker}
        message="This template hasn’t been saved yet. Leaving now discards it."
      />

      {dialog}
    </div>
  )
}
