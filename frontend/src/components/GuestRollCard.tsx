import { searchList } from '../lib/searchMatch'
import { nameToSave, tidyName } from '../lib/personName'
import { type FormEvent, useMemo, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { z } from 'zod'
import { supabase } from '../lib/supabaseClient'
import { useErrorText } from '../lib/useErrorText'
import { PlainRefusal } from '../lib/humanError'
import { usePermissions } from '../lib/usePermissions'
import { QueryState } from './QueryState'
import { Chevron, useExpanded } from './Collapsible'
import { useConfirmAction } from './ConfirmAction'
import { Overlay } from './Surface'
import { GUESTS_KEY, addGuest, alreadyOnTheRoll, fetchGuests, guestLabel, guestsMatching, type Guest } from '../lib/guests'
import { SearchField } from './SearchField'
import { FAMILIES_KEY, fetchFamilies } from '../lib/families'
import { notRead } from '../lib/notRead'
import { personJoined, writtenLine, writtenMatches, type WrittenMatch } from '../lib/personJoined'
import { Named } from './Named'

/** The designations this church actually uses, as a starting point. It is
    free text underneath — a list of the ones we thought of is a list
    somebody's minister is missing from. */
const TITLES = ['Pastor', 'Ps', 'Apostle', 'Evangelist', 'Bishop', 'Rev', 'Br', 'Sr']

const fieldClasses =
  'w-full rounded-[var(--radius-chip)] bg-surface-lowest px-3.5 py-2 text-body-sm text-on-surface hairline placeholder:text-on-surface-faint focus:outline-none focus:ring-1 focus:ring-secondary'

const profileSchema = z.object({ id: z.string(), first_name: z.string(), last_name: z.string() })

async function fetchPeople() {
  const { data, error } = await supabase
    .from('profiles')
    .select('id, first_name, last_name')
    .order('first_name')
  if (error) throw error
  return z.array(profileSchema).parse(data)
}

/** A change the rules turn away is not an error: it changes nothing and says nothing. */
function changed({ data, error }: { data: unknown[] | null; error: unknown }) {
  if (error) throw error
  if (!data?.length) throw new PlainRefusal('Nothing was changed. That guest may be gone already, or changing the guest list is not open to you.')
}

/**
 * The church's guest roll.
 *
 * Guests used to belong to a service: next month's visitor was assumed to
 * be a different person, so every planner started with an empty box and
 * whoever was planning it typed the name in again: one person on two or
 * three rows, spelled however the hurry of the moment spelled them.
 *
 * So they are people the church knows, kept in one place, picked from
 * wherever a name is needed. They sit on this page because this is the
 * page about who helps; they are simply the ones without an account yet.
 *
 * `linksFamilies` is whether the reader holds people.family. Somebody on
 * this list can also be written into a family by hand (0320); for a reader
 * who may link families, "Now a member" looks for them there by name and
 * offers to link both in the one step (0332, lib/personJoined).
 *
 * The list has a search box of its own once it holds two, and answers the
 * page's too: `find` is what is typed into Volunteers' "Find somebody",
 * and while it matches anybody here the card opens itself to show them.
 * The Owner, 29 November 2026: "Why can't i search names in guest list as
 * well?" — the page's box looked through accounts only, and the people
 * without one were the ones it could not find.
 */
export function GuestRollCard({ linksFamilies = false, find = '' }: { linksFamilies?: boolean; find?: string }) {
  const errorText = useErrorText()
  // Reading the list is open to more people than changing it (guests_insert, _update and _delete).
  const mayChange = usePermissions().can('svc.guests')
  const queryClient = useQueryClient()
  const { ask, dialog } = useConfirmAction()
  const { isExpanded, toggle } = useExpanded()
  const [typed, setTyped] = useState('')
  /** The form to add somebody: shut until "+ Add guest" is pressed, and it opens the card with it. */
  const [adding, setAdding] = useState(false)

  const [name, setName] = useState('')
  const [title, setTitle] = useState('')
  const [note, setNote] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [editing, setEditing] = useState<string | null>(null)
  const [draft, setDraft] = useState({ name: '', title: '', note: '' })
  /** The guest being pointed at the account they now have. */
  const [linking, setLinking] = useState<Guest | null>(null)
  /** What the last link did, when it did more than the guest list. */
  const [said, setSaid] = useState<string | null>(null)

  const guestsQuery = useQuery({ queryKey: GUESTS_KEY, queryFn: fetchGuests })
  // Read only once somebody is being linked, and only by a reader the database would answer.
  const familiesQuery = useQuery({ queryKey: FAMILIES_KEY, queryFn: fetchFamilies, enabled: linksFamilies && !!linking })
  const guests = useMemo(() => guestsQuery.data ?? [], [guestsQuery.data])
  // The card's own box wins; without it, whatever the page is looking for.
  const query = typed.trim() ? typed : find
  const searching = query.trim().length > 0
  const shown = useMemo(() => (searching ? guestsMatching(guests, query) : guests), [guests, query, searching])
  const [waiting, joined] = useMemo(
    () => [shown.filter((g) => !g.became_member), shown.filter((g) => g.became_member)],
    [shown],
  )
  const onRoll = useMemo(() => guests.filter((g) => !g.became_member).length, [guests])
  // Open when asked, and while the page's search has found somebody here.
  const open = isExpanded('guest-roll') || adding || (find.trim().length > 0 && !typed.trim() && shown.length > 0)

  const refresh = () => {
    setError(null)
    queryClient.invalidateQueries({ queryKey: GUESTS_KEY })
  }

  const add = useMutation({
    mutationFn: () => addGuest({ name, title, note }),
    onSuccess: () => {
      setName('')
      setTitle('')
      setNote('')
      setAdding(false)
      refresh()
    },
    onError: (err: unknown) => setError(errorText(err, 'Could not add that guest.')),
  })

  const save = useMutation({
    mutationFn: async (id: string) => {
      changed(
        await supabase
          .from('guests')
          .update({
            name: nameToSave(draft.name, 'A guest’s name'),
            title: draft.title.trim() || null,
            note: draft.note.trim() || null,
          })
          .eq('id', id)
          .select('id'),
      )
    },
    onSuccess: () => {
      setEditing(null)
      refresh()
    },
    onError: (err: unknown) => setError(errorText(err, 'Could not save that change.')),
  })

  const link = useMutation({
    mutationFn: async ({ id, member, written = [] }: { id: string; member: string | null; written?: WrittenMatch[] }) => {
      // With a family entry too, both are linked together or neither is (0332).
      if (member && written.length > 0) {
        await personJoined(member, id, written.map((w) => w.id))
        return
      }
      changed(await supabase.from('guests').update({ became_member: member }).eq('id', id).select('id'))
    },
    onSuccess: (_d, v) => {
      const also = v.written ?? []
      setSaid(
        also.length > 0
          ? `Linked on the guest list and in ${also.length === 1 ? 'the family' : 'the families'}: ${also.map(writtenLine).join('; ')}. The family has been told.`
          : null,
      )
      setLinking(null)
      refresh()
      if (also.length > 0) {
        void queryClient.invalidateQueries({ queryKey: ['family'] })
        void queryClient.invalidateQueries({ queryKey: ['married-couples'] })
      }
    },
    onError: (err: unknown) => setError(errorText(err, 'Could not link that guest.')),
  })

  const remove = useMutation({
    mutationFn: async (id: string) => {
      changed(await supabase.from('guests').delete().eq('id', id).select('id'))
    },
    onSuccess: refresh,
    onError: (err: unknown) =>
      setError(errorText(err, 'Could not remove that guest — they may still be named on a service.')),
  })

  function submit(event: FormEvent) {
    event.preventDefault()
    const typed = name.trim()
    if (!typed) return
    // The whole point of the roll is that there is one of each person.
    const existing = alreadyOnTheRoll(guests, typed)
    if (existing) {
      setError(`${guestLabel(existing)} is already on the list.`)
      return
    }
    add.mutate()
  }

  function stopAdding() {
    setAdding(false)
    setName('')
    setTitle('')
    setNote('')
    setError(null)
  }

  function startEditing(guest: Guest) {
    setEditing(guest.id)
    setDraft({ name: guest.name, title: guest.title ?? '', note: guest.note ?? '' })
  }

  return (
    <section className="rounded-[var(--radius-card)] bg-surface-lowest hairline p-6">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <button
          type="button"
          onClick={() => toggle('guest-roll')}
          aria-expanded={open}
          aria-controls="guest-roll"
          className="tap flex min-w-0 flex-1 items-center gap-2 text-left"
        >
          <h2 className="text-headline-md">Guests</h2>
          <span className="font-mono text-label-sm text-on-surface-variant">
            {searching ? `${shown.length} of ${guests.length}` : onRoll}
          </span>
          <span className="ml-auto">
            <Chevron open={open} />
          </span>
        </button>
        {mayChange && !adding && (
          <button
            type="button"
            onClick={() => {
              setError(null)
              setAdding(true)
            }}
            className="tap shrink-0 rounded-full bg-raised px-4 py-1.5 text-label-md text-on-surface hairline hover:border-secondary"
          >
            + Add guest
          </button>
        )}
      </div>
      <p className="mt-1.5 text-body-sm text-on-surface-variant">
        People who take part without an account — a visiting preacher, somebody&rsquo;s guest
        musician. Added once and offered everywhere a name is needed, until they have an account of
        their own.
      </p>

      <div id="guest-roll" hidden={!open}>
        {/* Asked for, not standing at the foot of the list: the Owner, 29 November 2026 — "we have the form at the
            very end. Better would be to have like a '+add guest' which would then open the form". */}
        {mayChange && adding && (
          <form onSubmit={submit} aria-label="Add a guest" className="mt-5 flex flex-col gap-2 rounded-[var(--radius-chip)] bg-raised p-3 hairline">
            <div className="flex flex-wrap gap-2">
              <input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                list="guest-titles"
                placeholder="Pastor"
                aria-label="Designation"
                className={`${fieldClasses} sm:w-32`}
              />
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                onBlur={() => setName(tidyName(name))}
                placeholder="Name"
                aria-label="Guest name"
                autoFocus
                className={`${fieldClasses} sm:flex-1`}
              />
            </div>
            <datalist id="guest-titles">
              {TITLES.map((t) => (
                <option key={t} value={t} />
              ))}
            </datalist>
            <div className="flex flex-wrap gap-2">
              <input
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Visiting from Kochi"
                aria-label="Note"
                className={`${fieldClasses} sm:flex-1`}
              />
              <button
                type="button"
                onClick={stopAdding}
                className="tap shrink-0 rounded-full px-3 py-2 text-body-sm text-on-surface-variant hover:text-on-surface"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={!name.trim() || add.isPending}
                className="tap shrink-0 rounded-full bg-primary px-5 py-2 text-body-sm font-semibold text-on-primary disabled:opacity-40"
              >
                {add.isPending ? 'Adding…' : 'Add'}
              </button>
            </div>
            {error && (
              <p role="alert" className="rounded-[var(--radius-chip)] bg-error-container px-3 py-2 text-body-sm text-on-error-container">
                {error}
              </p>
            )}
          </form>
        )}
        <QueryState
          isLoading={guestsQuery.isLoading}
          error={guestsQuery.error}
          isEmpty={guests.length === 0}
          emptyMessage="Nobody on the list yet."
        >
          {(guests.length >= 2 || typed) && (
            <SearchField
              className="mt-5"
              value={typed}
              onChange={setTyped}
              label="Find a guest"
              placeholder="Find a guest: name, designation or note"
              status={
                searching
                  ? shown.length === 0
                    ? `Nobody on the guest list matches “${query.trim()}”. Try fewer letters.`
                    : `${shown.length} ${shown.length === 1 ? 'guest' : 'guests'} found`
                  : null
              }
            />
          )}
          <ul className={`${waiting.length > 0 ? 'mt-5' : ''} flex flex-col gap-2.5`}>
            {waiting.map((guest) => (
              <li key={guest.id} className="rounded-[var(--radius-row)] bg-raised p-3.5 hairline">
                {mayChange && editing === guest.id ? (
                  <div className="flex flex-col gap-2">
                    <div className="flex flex-wrap gap-2">
                      <input
                        value={draft.title}
                        onChange={(e) => setDraft({ ...draft, title: e.target.value })}
                        list="guest-titles"
                        placeholder="Pastor"
                        aria-label="Designation"
                        className={`${fieldClasses} sm:w-32`}
                      />
                      <input
                        value={draft.name}
                        onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                        onBlur={() => setDraft({ ...draft, name: tidyName(draft.name) })}
                        placeholder="Name"
                        aria-label="Name"
                        className={`${fieldClasses} sm:flex-1`}
                      />
                    </div>
                    <input
                      value={draft.note}
                      onChange={(e) => setDraft({ ...draft, note: e.target.value })}
                      placeholder="Visiting from Kochi"
                      aria-label="Note"
                      className={fieldClasses}
                    />
                    <div className="flex flex-wrap justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setEditing(null)}
                        className="tap rounded-full px-3 py-1.5 text-label-md text-on-surface-variant hover:text-on-surface"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        onClick={() => save.mutate(guest.id)}
                        disabled={!draft.name.trim() || save.isPending}
                        className="tap rounded-full bg-primary px-4 py-1.5 text-label-md font-semibold text-on-primary disabled:opacity-40"
                      >
                        {save.isPending ? 'Saving…' : 'Save'}
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1.5">
                    <span className="min-w-0">
                      <span className="block break-words text-body-md font-medium text-on-surface">
                        {guestLabel(guest)}
                      </span>
                      {guest.note && (
                        <span className="block break-words text-body-sm text-on-surface-variant">
                          {guest.note}
                        </span>
                      )}
                    </span>
                    {mayChange && <span className="flex shrink-0 flex-wrap items-center gap-3">
                      <button
                        type="button"
                        onClick={() => startEditing(guest)}
                        className="tap text-label-md text-on-surface-variant hover:text-on-surface hover:underline"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => setLinking(guest)}
                        className="tap text-label-md text-accent-blue-soft hover:underline"
                      >
                        Now a member
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          ask({
                            title: `Remove ${guestLabel(guest)} from the guest list?`,
                            body: 'They come off every team, and off every rota and running order that names them, past services too. Their availability answers go. There is no undo. If they have simply joined the app, use “Now a member” instead: that keeps the record.',
                            confirmLabel: 'Remove',
                            onConfirm: () => remove.mutate(guest.id),
                          })
                        }
                        className="tap text-label-md text-on-surface-faint hover:text-error hover:underline"
                      >
                        Remove
                      </button>
                    </span>}
                  </div>
                )}
              </li>
            ))}
          </ul>

          {/*
            The ones who joined.
            
            Kept rather than deleted: a running order from March still says
            a guest took the message, and that name has to resolve to
            somebody. They are out of the pickers, which is the part that
            mattered.
          */}
          {joined.length > 0 && (
            <div className="mt-5 border-t border-border-subtle pt-4">
              <p className="font-mono text-label-sm text-on-surface-faint">
                Now members
              </p>
              <ul className="mt-2 flex flex-wrap gap-2">
                {joined.map((guest) => (
                  <li
                    key={guest.id}
                    className="flex items-center gap-2 rounded-full bg-surface-container px-3 py-1.5 text-label-md text-on-surface-variant"
                  >
                    {guestLabel(guest)}
                    {mayChange && (
                      <button
                        type="button"
                        onClick={() => link.mutate({ id: guest.id, member: null })}
                        className="tap text-label-sm text-on-surface-faint hover:text-on-surface hover:underline"
                      >
                        Undo
                      </button>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </QueryState>


        {said && (
          <p role="status" className="mt-3 rounded-[var(--radius-chip)] bg-raised px-3 py-2 text-body-sm text-on-surface hairline [overflow-wrap:anywhere]">
            {said}
          </p>
        )}
        {error && !adding && (
          <p className="mt-3 rounded-[var(--radius-chip)] bg-error-container px-3 py-2 text-body-sm text-on-error-container">
            {error}
          </p>
        )}
      </div>

      {linking && (
        <LinkToMemberDialog
          guest={linking}
          onClose={() => setLinking(null)}
          onPick={(member, written) => link.mutate({ id: linking.id, member, written })}
          saving={link.isPending}
          families={linksFamilies ? familiesQuery.data : undefined}
          familiesLoading={linksFamilies && notRead(familiesQuery)}
          error={error}
        />
      )}

      {dialog}
    </section>
  )
}

/**
 * Which account this guest turned out to be.
 *
 * One tap, as it always was, unless the same person is also written into
 * a family: then the dialog says so and asks once, with each family entry
 * on a tick, before anything is linked (0332).
 */
function LinkToMemberDialog({
  guest,
  onClose,
  onPick,
  saving,
  families,
  familiesLoading = false,
  error = null,
}: {
  guest: Guest
  onClose: () => void
  onPick: (memberId: string, written: WrittenMatch[]) => void
  saving: boolean
  /** Every family, for a reader who may link them; undefined for one who may not. */
  families?: Awaited<ReturnType<typeof fetchFamilies>>
  familiesLoading?: boolean
  error?: string | null
}) {
  const [query, setQuery] = useState(guest.name)
  const peopleQuery = useQuery({ queryKey: ['guest-link-people'], queryFn: fetchPeople })
  /** The account chosen, while its family entries are being asked about. */
  const [chosen, setChosen] = useState<{ person: z.infer<typeof profileSchema>; found: WrittenMatch[] } | null>(null)
  const [ticked, setTicked] = useState<Set<string>>(new Set())

  const matches = useMemo(() => {
    const all = peopleQuery.data ?? []
    // Best match first, both names in either order, a slip forgiven (lib/searchMatch).
    return searchList(query, all, (p) => [{ text: `${p.first_name} ${p.last_name}`, weight: 3 }]).slice(0, 8)
  }, [peopleQuery.data, query])

  function pick(person: z.infer<typeof profileSchema>) {
    const found = families ? writtenMatches(families, [guest.name, `${person.first_name} ${person.last_name}`], person.id) : []
    if (found.length === 0) {
      onPick(person.id, [])
      return
    }
    setChosen({ person, found })
    // The whole name the same: ticked. Only alike: theirs to tick.
    setTicked(new Set(found.filter((f) => f.exact).map((f) => f.id)))
  }

  return (
    <Overlay closable={false} onDismiss={onClose} label={`Link ${guestLabel(guest)} to an account`}>
      <div className="w-full max-w-sm rounded-[var(--radius-shell)] bg-surface-lowest p-6 shadow-[var(--shadow-lifted)] ring-1 ring-black/10 dark:ring-white/12">
        <h3 className="text-headline-md">{guestLabel(guest)} has an account?</h3>
        {chosen ? (
          <div role="group" aria-label="Link them in a family too">
            <p className="mt-1.5 text-body-sm text-on-surface-variant [overflow-wrap:anywhere]">
              Linking to{' '}
              <span className="font-semibold text-on-surface">
                <Named text={`${chosen.person.first_name} ${chosen.person.last_name}`} id={chosen.person.id} />
              </span>
              . Somebody by that name is also written into a family. Tick the ones that are this person and the account
              takes their place there too.
            </p>
            <ul className="mt-3 flex flex-col gap-1.5">
              {chosen.found.map((m) => (
                <li key={m.id}>
                  <label className="tap flex items-start gap-2.5 rounded-[var(--radius-row)] bg-raised p-3 text-body-sm text-on-surface hairline">
                    <input
                      type="checkbox"
                      id={`written-${m.id}`}
                      className="mt-0.5 size-4 shrink-0 accent-[var(--color-primary)]"
                      checked={ticked.has(m.id)}
                      disabled={saving}
                      onChange={(e) => {
                        const next = new Set(ticked)
                        if (e.target.checked) next.add(m.id)
                        else next.delete(m.id)
                        setTicked(next)
                      }}
                    />
                    <span className="min-w-0 [overflow-wrap:anywhere]">{writtenLine(m)}</span>
                  </label>
                </li>
              ))}
            </ul>
            <p className="mt-2 text-label-md text-on-surface-faint">
              Both are linked together, or neither is. The family is told, as with any link.
            </p>
            {error && (
              <p role="alert" className="mt-3 rounded-[var(--radius-chip)] bg-error-container px-3 py-2 text-body-sm text-on-error-container [overflow-wrap:anywhere]">
                {error}
              </p>
            )}
            <div className="mt-5 flex flex-wrap justify-end gap-2">
              <button
                type="button"
                onClick={() => setChosen(null)}
                disabled={saving}
                className="tap rounded-full px-4 py-2 text-body-sm text-on-surface-variant hover:text-on-surface disabled:opacity-50"
              >
                Back
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => onPick(chosen.person.id, chosen.found.filter((f) => ticked.has(f.id)))}
                className="tap rounded-full bg-primary px-5 py-2 text-body-sm font-semibold text-on-primary disabled:opacity-40"
              >
                {saving ? 'Linking…' : ticked.size > 0 ? 'Link both' : 'Link the guest only'}
              </button>
            </div>
          </div>
        ) : (
          <>
            <p className="mt-1.5 text-body-sm text-on-surface-variant">
              Point the guest at it and they stop being offered as one. Services that already name them
              go on naming them — that is what happened.
            </p>

            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              autoFocus
              placeholder="Search people…"
              aria-label="Search people"
              className={`${fieldClasses} mt-4`}
            />

            <QueryState isLoading={notRead(peopleQuery) || familiesLoading} error={peopleQuery.error}>
              <ul className="mt-2 max-h-64 overflow-y-auto">
                {matches.map((person) => (
                  <li key={person.id}>
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => pick(person)}
                      className="tap w-full rounded-[var(--radius-row)] px-3 py-2 text-left text-body-sm text-on-surface hover:bg-raised disabled:opacity-50"
                    >
                      <Named text={`${person.first_name} ${person.last_name}`} id={person.id} />
                    </button>
                  </li>
                ))}
                {matches.length === 0 && (
                  <li className="px-3 py-2 text-body-sm text-on-surface-variant">Nobody by that name.</li>
                )}
              </ul>
            </QueryState>

            <div className="mt-5 flex justify-end">
              <button
                type="button"
                onClick={onClose}
                className="tap rounded-full px-4 py-2 text-body-sm text-on-surface-variant hover:text-on-surface"
              >
                Cancel
              </button>
            </div>
          </>
        )}
      </div>
    </Overlay>
  )
}
