import { type FormEvent, useId, useMemo, useState } from 'react'
import { FloatingServiceTitle } from '../components/FloatingServiceTitle'
import { Lifespan } from '../components/Lifespan'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { supabase } from '../lib/supabaseClient'
import { useAuth } from '../auth/AuthContext'
import { QueryState } from '../components/QueryState'
import {
  ActionButton,
  Field,
  PageHeader,
  Pill,
  Row,
  Tile,
  inputClasses,
} from '../components/Surface'
import { Chevron } from '../components/Collapsible'
import { serviceAnchor, useServiceFocus } from '../lib/serviceLinks'
import {
  fetchDepartments,
  fetchRotaAssignments,
  fetchServices,
  fetchSetListItems,
} from '../lib/queries'
import { useServiceDay } from '../lib/useServiceDay'
import { formatServiceDay, shortServiceDay } from '../lib/sunday'
import { useFinishedServices } from '../lib/useFinishedServices'
import { useDisplay } from '../lib/appSettings'
import { useErrorText } from '../lib/useErrorText'
import { usePermissions } from '../lib/usePermissions'
import { Refused } from '../components/PutRight'
import {
  SONG_KEYS,
  groupSetListServices,
  nextSongOrder,
  safeSongLink,
  songLeaders,
  songsFor,
} from '../lib/setList'
import { useDragReorder } from '../lib/useDragReorder'
import { DragHandle } from '../components/DragHandle'
import { DayHeading } from '../components/DayHeading'
import { serviceDays } from '../lib/callTimes'
import { ServiceSections } from '../components/ServiceSections'
import type { SetListItem } from '../lib/types'
import { Select } from '../components/Select'
import { useConfirmAction } from '../components/ConfirmAction'
import { SONG_LIBRARY_KEY, fetchSongLibrary, suggestSongs, type LibrarySong } from '../lib/songLibrary'
import { Named } from '../components/Named'

/**
 * What we are singing, and who is leading it.
 *
 * One list per service, in the order the songs come. Everybody can read
 * it — knowing the songs before Sunday is most of the point — and the
 * worship team keeps it, along with the Admins.
 *
 * Who leads a song is chosen from that service's worship rota rather than
 * typed, so the set list and the rota cannot end up disagreeing about who
 * is even in the building.
 */
export function SetListsPage() {
  const { session } = useAuth()
  const myId = session?.user.id
  const errorText = useErrorText()
  const queryClient = useQueryClient()
  // The service's day: a service running past midnight is still today's until it is over (lib/useServiceDay).
  const today = useServiceDay()
  // How far ahead (and back) the page looks — the church's choice.
  const lookDays = useDisplay().windows.setListDays
  const [error, setError] = useState<string | null>(null)

  const servicesQuery = useQuery({ queryKey: ['services'], queryFn: fetchServices })
  const departmentsQuery = useQuery({ queryKey: ['departments'], queryFn: fetchDepartments })
  // The same rule as can_edit_set_list, asked here so View as narrows it.
  const { can } = usePermissions()
  const canEdit = can('set.edit') || (departmentsQuery.data ?? []).some((d) => d.is_worship && can('set.edit', { departmentId: d.id }))

  const worshipId = (departmentsQuery.data ?? []).find((d) => d.is_worship)?.id ?? null

  const allServiceIds = useMemo(
    () => (servicesQuery.data ?? []).map((s) => s.id),
    [servicesQuery.data],
  )
  const { isFinished } = useFinishedServices(allServiceIds)
  // Three weeks ahead, so a set can be written well before its Sunday —
  // the same horizon people answer availability over — and the last three
  // weeks behind, under Finished.
  const groups = useMemo(
    () => groupSetListServices(servicesQuery.data ?? [], today, isFinished, lookDays),
    [servicesQuery.data, today, isFinished, lookDays],
  )
  const services = useMemo(
    () => [...groups.today, ...groups.next, ...groups.upcoming, ...groups.finished],
    [groups],
  )
  const serviceIds = useMemo(() => services.map((s) => s.id), [services])

  const itemsQuery = useQuery({
    queryKey: ['set-list-items', serviceIds],
    queryFn: () => fetchSetListItems(serviceIds),
    enabled: serviceIds.length > 0,
  })
  const items = useMemo(() => itemsQuery.data ?? [], [itemsQuery.data])

  const assignmentsQuery = useQuery({
    queryKey: ['rota-assignments', serviceIds],
    queryFn: () => fetchRotaAssignments(serviceIds),
    enabled: serviceIds.length > 0,
  })
  const assignments = useMemo(() => assignmentsQuery.data ?? [], [assignmentsQuery.data])

  // Open unless the service is over. A finished set list is a record, and
  // this week's is the question — so the page opens on the question and
  // still lets somebody look back at what was sung last Sunday.
  const [toggled, setToggled] = useState<Record<string, boolean>>({})
  // The service a link from its running order asked for (lib/serviceLinks): it arrives open, finished or not.
  const focusId = useServiceFocus()
  const isExpanded = (id: string) => toggled[id] ?? (!isFinished(id) || id === focusId)
  const toggle = (id: string) =>
    setToggled((s) => ({ ...s, [id]: !(s[id] ?? !isFinished(id)) }))

  const invalidate = () => {
    // The library (0241) learns every song added or changed, by trigger.
    void queryClient.invalidateQueries({ queryKey: SONG_LIBRARY_KEY })
    return queryClient.invalidateQueries({ queryKey: ['set-list-items'] })
  }

  const addSong = useMutation({
    mutationFn: async (song: {
      service_id: string
      title: string
      led_by: string | null
      link: string | null
      lyrics: string | null
      song_key: string | null
    }) => {
      const { error: insertError } = await supabase.from('set_list_items').insert({
        ...song,
        sort_order: nextSongOrder(items, song.service_id),
        created_by: myId ?? null,
      })
      if (insertError) throw insertError
    },
    onSuccess: () => {
      setError(null)
      invalidate()
    },
  })

  const editSong = useMutation({
    mutationFn: async ({
      id,
      ...song
    }: {
      id: string
      title: string
      led_by: string | null
      link: string | null
      lyrics: string | null
      song_key: string | null
    }) => {
      const { error: updateError } = await supabase
        .from('set_list_items')
        .update({ ...song, updated_at: new Date().toISOString() })
        .eq('id', id)
      if (updateError) throw updateError
    },
    onSuccess: () => {
      setError(null)
      invalidate()
    },
  })

  // The order the songs come in, as dragged. Renumbered 0, 1, 2… so two
  // songs added at the same moment, sharing a number, can still be moved.
  const reorderSongs = useMutation({
    mutationFn: async (ids: string[]) => {
      for (const [i, id] of ids.entries()) {
        const { error: orderError } = await supabase
          .from('set_list_items')
          .update({ sort_order: i })
          .eq('id', id)
        if (orderError) throw orderError
      }
    },
    onSuccess: () => {
      setError(null)
      invalidate()
    },
    onError: (err: unknown) => {
      setError(errorText(err, 'Could not move that song.'))
      invalidate()
    },
  })

  const removeSong = useMutation({
    mutationFn: async (id: string) => {
      const { error: deleteError } = await supabase.from('set_list_items').delete().eq('id', id)
      if (deleteError) throw deleteError
    },
    onSuccess: () => {
      setError(null)
      invalidate()
    },
    onError: (err: unknown) => setError(errorText(err, 'Could not remove that song.')),
  })

  const renderService = (service: (typeof services)[number]) => {
            const songs = songsFor(items, service.id)
            const leaders = songLeaders(assignments, service.id, worshipId)
            const open = isExpanded(service.id)
            const finished = isFinished(service.id)
            return (
              /* The same tile the Team Rota gives a service, because it is
                 the same service: name, then when, then how it stands, and
                 the chevron at the end of that line rather than in front of
                 the name. Two pages about one Sunday should not disagree
                 about what a Sunday looks like. */
              <Tile
                key={service.id}
                id={serviceAnchor(service.id)}
                as="li"
                padded={false}
                className={finished ? 'opacity-70' : ''}
              >
                <header className="px-5 pb-4 pt-5 sm:px-7 sm:pt-6">
                  <button
                    type="button"
                    onClick={() => toggle(service.id)}
                    aria-expanded={open}
                    aria-controls={`set-list-${service.id}`}
                    className="tap flex w-full text-left"
                  >
                    <span className="w-full">
                      <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
                        <h2 className="min-w-0 break-words text-headline-md leading-tight">
                          {service.service_type}
                        </h2>
                        {finished && <Pill tone="green">Finished</Pill>}
                      </span>
                      {/* The date is the heading above, said once for the day. */}
                      <span className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 font-mono text-label-sm text-on-surface-variant">
                        <span>
                          {songs.length === 0
                            ? 'no songs yet'
                            : `${songs.length} ${songs.length === 1 ? 'song' : 'songs'}`}
                        </span>
                        <Chevron open={open} />
                      </span>
                    </span>
                  </button>
                </header>

                <div
                  id={`set-list-${service.id}`}
                  hidden={!open}
                  className="px-5 pb-5 sm:px-7 sm:pb-7"
                >
                  {/* Which service this is, once its heading has scrolled away. */}
                  {open && <FloatingServiceTitle title={service.service_type} detail={shortServiceDay(service.date)} />}
                  {songs.length === 0 ? (
                    <Row variant="dashed" className="text-body-sm">
                      Nothing listed yet.
                      {!canEdit && ' The worship team will add the songs before the service.'}
                    </Row>
                  ) : (
                    <SongList
                      songs={songs}
                      canEdit={canEdit && !finished}
                      leaders={leaders}
                      onReorder={(ids) => reorderSongs.mutate(ids)}
                      onSave={(id, fields) => editSong.mutateAsync({ id, ...fields })}
                      onRemove={(id) => removeSong.mutate(id)}
                      removing={removeSong.isPending}
                    />
                  )}

                  {canEdit && !finished && (
                    <AddSongForm
                      leaders={leaders}
                      busy={addSong.isPending}
                      onAdd={(song) => addSong.mutateAsync({ ...song, service_id: service.id })}
                    />
                  )}
                </div>
              </Tile>
            )
  }

  /*
   * A run of services, a day at a time: one date heading over a Sunday's
   * English and Malayalam lists rather than the date on every card.
   */
  const renderDays = (list: (typeof services)[number][], newestFirst = false) => {
    const days = serviceDays(list)
    return (
      <div className="mt-3 flex flex-col gap-6">
        {(newestFirst ? days.reverse() : days).map((day) => (
          <section key={day.date} aria-label={formatServiceDay(day.date)}>
            <DayHeading date={day.date} today={today} count={day.services.length} />
            {/* Each day reads in its own running order, even in Finished,
                where the days themselves go newest first. */}
            <ul className="mt-3 flex flex-col gap-4">
              {day.services.map(renderService)}
            </ul>
          </section>
        ))}
      </div>
    )
  }

  return (
    <div>
      <PageHeader
        title="Set Lists"
        description="One list per service, in the order the songs come. The worship team keeps it, and everybody can read it."
      />
      <Lifespan page="set-lists" className="mb-4" />

      {error && (
        <p className="mt-4 rounded-[var(--radius-chip)] bg-error-container px-3 py-2 text-body-sm text-on-error-container">
          {error}
        </p>
      )}

      <QueryState
        isLoading={servicesQuery.isLoading}
        // Songs already on screen stay there when reading them again fails.
        error={servicesQuery.error ?? (itemsQuery.data ? null : itemsQuery.error)}
        isEmpty={services.length === 0}
        emptyMessage="No services in the three weeks either side of today."
      >
        <ServiceSections
          sections={groups}
          finishedId="finished-set-lists"
          render={(list, finished) => renderDays(list, finished)}
          empty={`Nothing ahead in the next ${lookDays % 7 === 0 ? `${lookDays / 7} weeks` : `${lookDays} days`}.`}
        />
      </QueryState>
    </div>
  )
}

/** What a song is made of. The same fields whether adding or correcting. */
export interface SongFields {
  title: string
  led_by: string | null
  link: string | null
  lyrics: string | null
  song_key: string | null
}

/**
 * The fields, shared by adding and editing.
 *
 * One set of inputs rather than two nearly-identical ones: a set list
 * mostly gets written in a hurry and corrected later — a leader arrives,
 * a key changes, somebody finds the lyrics — and the two jobs should not
 * be able to drift apart in what they let you type.
 */
function SongInputs({
  value,
  onChange,
  leaders,
  showExtras,
  onToggleExtras,
  titlePlaceholder,
  library,
  onPick,
}: {
  value: SongFields
  onChange: (next: SongFields) => void
  leaders: ReturnType<typeof songLeaders>
  showExtras: boolean
  onToggleExtras: () => void
  titlePlaceholder?: string
  /** The song library (0241), to suggest from as a title is typed. */
  library?: LibrarySong[]
  /** A song chosen from the suggestions. */
  onPick?: (song: LibrarySong) => void
}) {
  return (
    <>
      {/* Field and inputClasses, like every other form in the app: a mono
          eyebrow over a chip-shaped box that lights from the inside when
          it takes focus. This page used to draw pill inputs with a blue
          border on focus, which is the one thing here that looked like a
          different product. */}
      <div className="flex flex-wrap items-end gap-3">
        <Field required label="Song" className="min-w-48 flex-1">
          {library && onPick ? (
            <SongTitleWithSuggestions
              value={value.title}
              onType={(title) => onChange({ ...value, title })}
              library={library}
              onPick={onPick}
              placeholder={titlePlaceholder}
            />
          ) : (
            <input
              value={value.title}
              onChange={(e) => onChange({ ...value, title: e.target.value })}
              placeholder={titlePlaceholder}
              className={inputClasses}
            />
          )}
        </Field>

        <Field label="Key" className="min-w-36">
          <Select
            value={value.song_key ?? ''}
            onChange={(k) => onChange({ ...value, song_key: k || null })}
            aria-label="Key"
            options={[
              { value: '', label: 'Not set' },
              // A key typed in before this list existed stays choosable.
              ...(value.song_key && !SONG_KEYS.includes(value.song_key)
                ? [{ value: value.song_key, label: value.song_key }]
                : []),
              { label: 'Major', options: SONG_KEYS.filter((k) => k.endsWith('major')).map((k) => ({ value: k, label: k })) },
              { label: 'Minor', options: SONG_KEYS.filter((k) => k.endsWith('minor')).map((k) => ({ value: k, label: k })) },
            ]}
          />
        </Field>

        <Field label="Led by" className="min-w-44">
          <Select
            value={value.led_by ?? ''}
            onChange={(id) => onChange({ ...value, led_by: id || null })}
            aria-label="Led by"
            options={[
              { value: '', label: 'Nobody yet' },
              ...leaders.map((leader) => ({
                value: leader.id,
                label: `${leader.name} — ${leader.role}`,
              })),
            ]}
          />
        </Field>
      </div>

      <div className="mt-3">
        <ActionButton
          size="sm"
          tone="ghost"
          onClick={onToggleExtras}
          aria-expanded={showExtras}
        >
          {showExtras ? 'Hide link and lyrics' : 'Add a link or lyrics'}
        </ActionButton>
      </div>

      {showExtras && (
        <div className="mt-3 flex flex-col gap-3">
          <Field label="Link">
            <input
              value={value.link ?? ''}
              onChange={(e) => onChange({ ...value, link: e.target.value })}
              placeholder="youtube.com/watch?v=…"
              className={inputClasses}
            />
          </Field>
          <Field label="Lyrics">
            <textarea
              value={value.lyrics ?? ''}
              onChange={(e) => onChange({ ...value, lyrics: e.target.value })}
              rows={6}
              placeholder="Paste the words here…"
              className={inputClasses}
            />
          </Field>
        </div>
      )}

      {leaders.length === 0 && (
        <p className="mt-3 text-label-sm text-on-surface-faint">
          Nobody from the worship team is on this service&rsquo;s rota yet, so there is nobody to
          put against a song. Assign them on the Team Rota and they will appear here.
        </p>
      )}
    </>
  )
}

/** Trimmed, with the empty strings turned back into nothing. */
function tidy(fields: SongFields): SongFields {
  return {
    title: fields.title.trim(),
    led_by: fields.led_by || null,
    link: fields.link?.trim() || null,
    lyrics: fields.lyrics?.trim() || null,
    song_key: fields.song_key?.trim() || null,
  }
}

/**
 * The songs in their order, draggable by whoever keeps the set list. The
 * grip works by finger, by mouse, and by arrow keys once focused; the new
 * order is written when the song is let go.
 */
function SongList({
  songs,
  canEdit,
  leaders,
  onReorder,
  onSave,
  onRemove,
  removing,
}: {
  songs: SetListItem[]
  canEdit: boolean
  leaders: ReturnType<typeof songLeaders>
  onReorder: (ids: string[]) => void
  onSave: (id: string, fields: SongFields) => Promise<unknown>
  onRemove: (id: string) => void
  removing: boolean
}) {
  const byId = new Map(songs.map((s) => [s.id, s]))
  const { ordered, handleProps, rowProps } = useDragReorder(
    songs.map((s) => s.id),
    onReorder,
    { enabled: canEdit },
  )
  return (
    <ol className="flex flex-col gap-2" aria-label="Songs in order">
      {ordered.map((id, index) => {
        const song = byId.get(id)
        if (!song) return null
        return (
          <li key={id} {...rowProps(id)}>
            <SongRow
              song={song}
              index={index}
              canEdit={canEdit}
              leaders={leaders}
              onSave={(fields) => onSave(id, fields)}
              onRemove={() => onRemove(id)}
              removing={removing}
              grip={canEdit && songs.length > 1 ? <DragHandle label={song.title} {...handleProps(id)} /> : undefined}
            />
          </li>
        )
      })}
    </ol>
  )
}

/** One song: its place in the order, who leads it, and what is attached. */
function SongRow({
  song,
  index,
  canEdit,
  leaders,
  onSave,
  onRemove,
  removing,
  grip,
}: {
  song: SetListItem
  index: number
  canEdit: boolean
  leaders: ReturnType<typeof songLeaders>
  onSave: (fields: SongFields) => Promise<unknown>
  onRemove: () => void
  removing: boolean
  /** The drag handle, when the list can be reordered. */
  grip?: React.ReactNode
}) {
  const [showLyrics, setShowLyrics] = useState(false)
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState<SongFields>(() => ({
    title: song.title,
    led_by: song.led_by,
    link: song.link,
    lyrics: song.lyrics,
    song_key: song.song_key,
  }))
  // Open on whichever of them already has something in it, so correcting a
  // link does not begin with hunting for where the link went.
  const [showExtras, setShowExtras] = useState(!!song.link || !!song.lyrics)
  const [saving, setSaving] = useState(false)
  const [refused, setRefused] = useState<string | null>(null)
  const errorText = useErrorText()
  const href = safeSongLink(song.link)
  const { ask, dialog } = useConfirmAction()

  const startEditing = () => {
    setDraft({ title: song.title, led_by: song.led_by, link: song.link, lyrics: song.lyrics, song_key: song.song_key })
    setShowExtras(!!song.link || !!song.lyrics)
    setRefused(null)
    setEditing(true)
  }

  const save = async (e: FormEvent) => {
    e.preventDefault()
    const fields = tidy(draft)
    if (!fields.title) return
    setSaving(true)
    try {
      await onSave(fields)
      setEditing(false)
    } catch (err) {
      setRefused(errorText(err, 'Could not save that song.'))
    } finally {
      setSaving(false)
    }
  }

  if (editing) {
    return (
      <Row variant="raised" stack>
        <form onSubmit={save}>
          <SongInputs
            value={draft}
            onChange={setDraft}
            leaders={leaders}
            showExtras={showExtras}
            onToggleExtras={() => setShowExtras((was) => !was)}
          />
          <Refused text={refused} className="mt-4" />
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <ActionButton type="submit" size="sm" disabled={saving || !draft.title.trim()}>
              {saving ? 'Saving…' : 'Save'}
            </ActionButton>
            <ActionButton size="sm" tone="ghost" onClick={() => setEditing(false)}>
              Cancel
            </ActionButton>
          </div>
        </form>
      </Row>
    )
  }

  return (
    <Row variant="raised" stack>
      <div className="flex items-center gap-x-3">
        {grip}
        <span className="shrink-0 font-mono text-label-sm tabular text-on-surface-faint">
          {index + 1}
        </span>
        {/* On a phone whoever leads it goes under the song, on the song's own
            left edge. Left to wrap, a long name dropped to the row's edge
            under the grip and a short one stayed beside the title, so no two
            rows of a set list lined up. */}
        <div className="flex min-w-0 flex-1 flex-col items-start gap-y-0.5 sm:flex-row sm:flex-wrap sm:items-center sm:gap-x-3 sm:gap-y-1">
          <span className="min-w-0 break-words text-body-md font-medium text-on-surface sm:min-w-[9rem] sm:flex-1">
            {song.title}
            {song.song_key && (
              <span className="ml-2 inline-block rounded-full bg-[color-mix(in_oklab,var(--color-accent-indigo)_16%,transparent)] px-2 py-0.5 align-middle font-mono text-label-sm font-normal text-accent-indigo-soft">
                {song.song_key}
              </span>
            )}
          </span>
          {song.leader ? (
            <span className="min-w-0 break-words text-body-sm text-on-surface-variant sm:shrink-0">
              <Named text={`${song.leader.first_name} ${song.leader.last_name}`} />
            </span>
          ) : canEdit ? (
            // Not a shrug: the commonest reason a song has nobody against it
            // is that the rota was not filled when it was added, and this is
            // the moment somebody can fix it.
            <ActionButton size="sm" tone="quiet" onClick={startEditing}>
              Add who leads it
            </ActionButton>
          ) : (
            <span className="shrink-0 font-mono text-label-sm text-on-surface-faint">Nobody yet</span>
          )}
        </div>
      </div>

      {/* Every one of these was a blue underlined word in a row of blue
          underlined words. They are buttons — the same pill every other
          page uses for a row's actions — so the song is the thing being
          read and these are the things being pressed. */}
      {(href || song.lyrics || canEdit) && (
        <div className="flex flex-wrap items-center gap-2">
          {href && (
            <a
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              className="tap inline-flex items-center justify-center gap-2 rounded-full px-3.5 py-1.5 text-label-md text-on-surface-variant transition-colors duration-200 ease-[var(--ease-glide)] hover:text-on-surface"
            >
              Open the song
            </a>
          )}
          {song.lyrics && (
            <ActionButton
              size="sm"
              tone="ghost"
              onClick={() => setShowLyrics((was) => !was)}
              aria-expanded={showLyrics}
            >
              {showLyrics ? 'Hide lyrics' : 'Lyrics'}
            </ActionButton>
          )}
          {canEdit && (
            <span className="ml-auto flex flex-wrap items-center gap-2">
              <ActionButton size="sm" tone="quiet" onClick={startEditing}>
                Edit
              </ActionButton>
              <ActionButton
                size="sm"
                tone="danger-quiet"
                onClick={() =>
                  ask({
                    title: `Remove ${song.title} from the set?`,
                    body: 'The lyrics and the link go with it.',
                    confirmLabel: 'Remove',
                    onConfirm: onRemove,
                  })
                }
                disabled={removing}
              >
                Remove
              </ActionButton>
            </span>
          )}
        </div>
      )}

      {showLyrics && song.lyrics && (
        // Kept as typed: verses, blank lines and all. A lyric sheet
        // reflowed into a paragraph is no use to anybody on a stage.
        <pre className="max-h-96 overflow-auto whitespace-pre-wrap rounded-[var(--radius-chip)] bg-surface-lowest p-4 font-sans text-body-sm text-on-surface">
          {song.lyrics}
        </pre>
      )}

      {dialog}
    </Row>
  )
}

/** Adding a song: a title, optionally who leads it, a link and the words. */
function AddSongForm({
  leaders,
  busy,
  onAdd,
}: {
  leaders: ReturnType<typeof songLeaders>
  busy: boolean
  onAdd: (song: SongFields) => Promise<unknown>
}) {
  const empty: SongFields = { title: '', led_by: null, link: null, lyrics: null, song_key: null }
  const [draft, setDraft] = useState<SongFields>(empty)
  const [showExtras, setShowExtras] = useState(false)
  // Every song ever sung (0241), for the title to suggest from.
  const libraryQuery = useQuery({ queryKey: SONG_LIBRARY_KEY, queryFn: fetchSongLibrary, staleTime: 5 * 60_000 })
  const pick = (song: LibrarySong) => {
    // Its title and what the library knows of it; who leads it is this
    // service's to say, so that stays as chosen.
    setDraft((d) => ({ ...d, title: song.title, song_key: song.song_key, link: song.link, lyrics: song.lyrics }))
    if (song.link || song.lyrics) setShowExtras(true)
  }
  // Shut until asked for. Open, it made a page of set lists read as a page
  // of forms: two services meant two permanently-expanded forms stacked
  // above the fold, and the songs — the thing anybody came to read — sat
  // between them.
  const [adding, setAdding] = useState(false)
  const [refused, setRefused] = useState<string | null>(null)
  const errorText = useErrorText()
  const close = () => {
    setDraft(empty)
    setShowExtras(false)
    setRefused(null)
    setAdding(false)
  }

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    const fields = tidy(draft)
    if (!fields.title) return
    // The words stay in the form until they are really kept.
    try {
      await onAdd(fields)
      close()
    } catch (err) {
      setRefused(errorText(err, 'Could not add that song.'))
    }
  }

  if (!adding) {
    return (
      <div className="mt-3">
        <ActionButton
          size="sm"
          tone="quiet"
          onClick={() => setAdding(true)}
          glyph={<span aria-hidden="true">+</span>}
        >
          Add a song
        </ActionButton>
      </div>
    )
  }

  return (
    <form
      onSubmit={submit}
      className="mt-3 rounded-[var(--radius-panel)] bg-raised p-4 sm:p-5"
    >
      <SongInputs
        value={draft}
        onChange={setDraft}
        leaders={leaders}
        showExtras={showExtras}
        onToggleExtras={() => setShowExtras((was) => !was)}
        titlePlaceholder="Start typing a song…"
        library={libraryQuery.data ?? []}
        onPick={pick}
      />
      <Refused text={refused} className="mt-4" />
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <ActionButton type="submit" size="sm" disabled={busy || !draft.title.trim()}>
          {busy ? 'Adding…' : 'Add song'}
        </ActionButton>
        <ActionButton
          size="sm"
          tone="ghost"
          onClick={close}
        >
          Cancel
        </ActionButton>
      </div>
    </form>
  )
}

/**
 * The song box, offering what the library already has (0241) as it is
 * typed: tap one and its key, link and words come with it. Anything typed
 * that the library doesn't have is a new song, added as it always was.
 */
function SongTitleWithSuggestions({
  value,
  onType,
  library,
  onPick,
  placeholder,
}: {
  value: string
  onType: (title: string) => void
  library: LibrarySong[]
  onPick: (song: LibrarySong) => void
  placeholder?: string
}) {
  const listId = useId()
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(-1)
  const offers = open ? suggestSongs(library, value) : []

  const choose = (song: LibrarySong) => {
    onPick(song)
    setOpen(false)
    setActive(-1)
  }

  return (
    <div className="relative">
      <input
        value={value}
        onChange={(e) => {
          onType(e.target.value)
          setOpen(true)
          setActive(-1)
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        onKeyDown={(e) => {
          if (offers.length === 0) return
          if (e.key === 'ArrowDown') {
            e.preventDefault()
            setActive((i) => (i + 1) % offers.length)
          } else if (e.key === 'ArrowUp') {
            e.preventDefault()
            setActive((i) => (i <= 0 ? offers.length - 1 : i - 1))
          } else if (e.key === 'Enter' && active >= 0) {
            e.preventDefault()
            choose(offers[active])
          } else if (e.key === 'Escape') {
            setOpen(false)
          }
        }}
        role="combobox"
        aria-autocomplete="list"
        aria-expanded={offers.length > 0}
        aria-controls={listId}
        aria-activedescendant={active >= 0 ? `${listId}-${active}` : undefined}
        autoComplete="off"
        placeholder={placeholder}
        className={inputClasses}
      />
      {offers.length > 0 && (
        <ul
          id={listId}
          role="listbox"
          aria-label="Songs sung before"
          className="absolute inset-x-0 top-full z-20 mt-1 max-h-72 overflow-y-auto rounded-[var(--radius-card)] bg-surface-lowest py-1 shadow-[var(--shadow-lifted)] hairline"
        >
          {offers.map((song, i) => (
            <li
              key={song.id}
              id={`${listId}-${i}`}
              role="option"
              aria-selected={i === active}
              // Before the box loses focus, or the list is gone first.
              onMouseDown={(e) => {
                e.preventDefault()
                choose(song)
              }}
              className={`tap flex cursor-pointer flex-col justify-center px-3 py-2 ${i === active ? 'bg-raised' : 'hover:bg-raised'}`}
            >
              <span className="text-body-sm text-on-surface">{song.title}</span>
              <span className="font-mono text-label-sm text-on-surface-faint">
                {[song.song_key, song.times_sung > 1 ? `sung ${song.times_sung} times` : 'sung once', song.lyrics ? 'lyrics' : null]
                  .filter(Boolean)
                  .join(' · ')}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
