import { beforeEach, describe, expect, it, vi } from 'vitest'

const rpc = vi.fn()
const from = vi.fn()
vi.mock('./supabaseClient', () => ({ supabase: { rpc: (...a: unknown[]) => rpc(...a), from: (...a: unknown[]) => from(...a) } }))

import { PART_WORDS, fetchMySessions, lengthWords, withWords, type MySession, groupByService } from './mySessions'
import { PERSON_NOTE_MAX, fetchSessionPersonNotes, setSessionPersonNote, tidyPersonNote } from './sessionPersonNotes'
import migration from '../../../supabase/migrations/0339_your_sessions_and_a_note_for_you.sql?raw'
import told from '../../../supabase/migrations/0340_a_description_and_a_word_to_the_person.sql?raw'

beforeEach(() => {
  rpc.mockReset()
  from.mockReset()
})

const session = (over: Partial<MySession> = {}): MySession => ({
  assignee_id: 'a1',
  part: 'lead',
  session_id: 's1',
  session_name: 'Worship',
  starts_at: '2026-11-29T10:30:00Z',
  minutes: 30,
  note: null,
  my_note: null,
  my_note_from: null,
  service: { id: 'v1', date: '2026-11-29', service_type: 'English Service' },
  with: [],
  ...over,
})

describe('the sessions somebody is on', () => {
  it('asks the database for the caller’s own, and takes an answer of none', async () => {
    rpc.mockResolvedValue({ data: null, error: null })
    expect(await fetchMySessions()).toEqual([])
    expect(rpc).toHaveBeenCalledWith('my_sessions')
  })

  it('reads a session with what the database leaves out filled in', async () => {
    rpc.mockResolvedValue({
      data: [{ assignee_id: 'a1', part: 'lead', session_id: 's1', session_name: 'Worship', starts_at: '2026-11-29T10:30:00Z', service: { id: 'v1', date: '2026-11-29', service_type: 'English Service' } }],
      error: null,
    })
    expect(await fetchMySessions()).toEqual([session({ minutes: 0 })])
  })

  it('says how long in the words a card has room for', () => {
    expect(lengthWords(30)).toBe('30 min')
    expect(lengthWords(60)).toBe('1 hr')
    expect(lengthWords(75)).toBe('1 hr 15 min')
    expect(lengthWords(0)).toBeNull()
  })

  it('says who else is on it, and as what', () => {
    expect(withWords(session())).toBeNull()
    expect(withWords(session({ with: [{ name: 'Grace Mensah', part: 'lead' }] }))).toBe('with Grace Mensah')
    expect(withWords(session({ with: [{ name: 'Grace Mensah', part: 'lead' }, { name: 'Sam Varghese', part: 'lead' }, { name: 'Kofi Owusu', part: 'lead' }] }))).toBe('with Grace Mensah, Sam Varghese and Kofi Owusu')
    expect(withWords(session({ with: [{ name: 'Sam Varghese', part: 'substitute' }, { name: 'Anna Varghese', part: 'translator' }] }))).toBe('Sam Varghese standing in · Anna Varghese translating')
    // Somebody standing in is told whose session it is.
    expect(withWords(session({ part: 'substitute', with: [{ name: 'Grace Mensah', part: 'lead' }] }))).toBe('Grace Mensah is taking it')
    expect(withWords(session({ part: 'translator', with: [{ name: 'Grace Mensah', part: 'lead' }, { name: 'Sam Varghese', part: 'lead' }] }))).toBe('Grace Mensah and Sam Varghese are taking it')
  })

  it('says each part to the person as a sentence begins', () => {
    expect(PART_WORDS.lead.says).toBe('You are leading')
    expect(PART_WORDS.substitute.says).toBe('You are standing in')
    expect(PART_WORDS.translator.says).toBe('You are translating')
  })
})

describe('a note for one person on a session', () => {
  it('reads the notes on the rows asked about, by the row that puts somebody on the session', async () => {
    const chain = { select: vi.fn().mockReturnThis(), in: vi.fn().mockResolvedValue({ data: [{ assignee_id: 'a1', note: 'Start with the new song.' }], error: null }) }
    from.mockReturnValue(chain)
    const notes = await fetchSessionPersonNotes(['a1', 'a2'])
    expect(from).toHaveBeenCalledWith('session_person_notes')
    expect(chain.in).toHaveBeenCalledWith('assignee_id', ['a1', 'a2'])
    expect([...notes]).toEqual([['a1', 'Start with the new song.']])
  })

  it('asks nothing when there is nobody to ask about', async () => {
    expect((await fetchSessionPersonNotes([])).size).toBe(0)
    expect(from).not.toHaveBeenCalled()
  })

  it('sends the description tidied, and nothing at all to take it off', async () => {
    rpc.mockResolvedValue({ data: 'Start with the new song.', error: null })
    expect(await setSessionPersonNote('a1', '  Start with   the new song.\n')).toBe('Start with the new song.')
    expect(rpc).toHaveBeenCalledWith('session_person_note_set', { p_assignee: 'a1', p_note: 'Start with the new song.' })
    rpc.mockResolvedValue({ data: null, error: null })
    expect(await setSessionPersonNote('a1', '   ')).toBeNull()
    expect(rpc).toHaveBeenLastCalledWith('session_person_note_set', { p_assignee: 'a1', p_note: '' })
  })

  it('is a description: its lines are kept, each tidied, with no run of blank ones (0340)', () => {
    expect(tidyPersonNote('  Three songs:  \r\n1. The new one   \n2. Offering song\n\n\n\n\nHand over to   the Pastor.  \n\n')).toBe(
      'Three songs:\n1. The new one\n2. Offering song\n\nHand over to the Pastor.',
    )
    expect(tidyPersonNote(' \n \n ')).toBeNull()
    expect(tidyPersonNote(null)).toBeNull()
  })

  it('runs to 2,000 characters, the line the database holds', () => {
    expect(PERSON_NOTE_MAX).toBe(2000)
    expect(tidyPersonNote('word '.repeat(1000))).toHaveLength(1999)
    expect(told).toContain('check (char_length(note) between 1 and 2000 and note = btrim(note))')
    expect(told).toContain("2000), E' \\n'), '');")
  })
})

describe('what the database holds it to (0339)', () => {
  it('keeps the note out of the table everybody reads', () => {
    expect(migration).toContain('create table if not exists public.session_person_notes')
    expect(migration).not.toMatch(/alter table public\.service_session_assignees\s+add column/i)
  })
  it('lets the person it is for read it, and whoever could have written it, and nobody write it directly', () => {
    expect(migration).toContain('alter table public.session_person_notes enable row level security;')
    expect(migration).toContain('using (for_user = (select auth.uid()) or public.may_write_session_person(assignee_id));')
    expect(migration).toContain('revoke all on public.session_person_notes from anon, authenticated;')
    expect(migration).toContain('grant select on public.session_person_notes to authenticated;')
    expect(migration).not.toMatch(/grant (insert|update|delete|all)[^;]*session_person_notes/i)
  })
  it('answers my_sessions() for the caller alone', () => {
    const fn = migration.slice(migration.indexOf('create or replace function public.my_sessions()'), migration.indexOf('-- 4 --'))
    expect(fn).toContain('where a.user_id = auth.uid()')
    expect(fn).not.toMatch(/p_user|uid uuid/)
    expect(migration).toContain('revoke all on function public.my_sessions() from public, anon;')
  })
  it('takes the note with the person when they come off the session', () => {
    expect(migration).toContain('assignee_id uuid primary key references public.service_session_assignees(id) on delete cascade')
  })
})

describe('telling the person (0340)', () => {
  const assigned = told.slice(told.indexOf('create or replace function public.session_assignee_is_told()'), told.indexOf('drop trigger if exists session_assignee_told'))
  const setter = told.slice(told.indexOf('create or replace function public.session_person_note_set'), told.indexOf('-- 4 --'))

  it('tells somebody once when they are put on a session, in words that say what they are on it as', () => {
    expect(told).toContain('after insert or delete on public.service_session_assignees')
    expect(assigned).toContain("'You are standing in for '")
    expect(assigned).toContain("'You are translating '")
    expect(assigned).toContain("'You are leading '")
    expect(assigned).toContain("n.created_at > now() - interval '30 minutes'")
  })

  it('tells nobody of what they did themselves, of a guest, a skipped session or a service that is over', () => {
    expect(assigned).toContain('if new.user_id is null or new.user_id is not distinct from auth.uid() then')
    expect(assigned).toContain('s.skipped_at is not null')
    expect(assigned).toContain('v.date < public.church_today() or public.service_has_finished(v.id)')
  })

  it('never puts what the description says into the message', () => {
    const from = setter.indexOf("values (a.user_id, 'session_description'")
    const body = setter.slice(from, setter.indexOf(';', from))
    expect(body).toContain("' wrote what to do in '")
    expect(body).not.toMatch(/\btidy\b|p_note|\bnote\b/)
  })

  it('keeps the helpers off the API and restates the setter’s own settings', () => {
    expect(told).toContain('revoke all on function public.session_when_words(uuid) from public, anon, authenticated;')
    expect(told).toContain('revoke all on function public.session_assignee_is_told() from public, anon, authenticated;')
    expect(setter).toContain('security definer')
    expect(setter).toContain('set search_path = public')
  })
})

describe('their sessions, service by service', () => {
  const english = { id: 'v1', date: '2026-11-29', service_type: 'English Service' }
  const malayalam = { id: 'v2', date: '2026-11-29', service_type: 'Malayalam Service' }
  const next = { id: 'v3', date: '2026-12-06', service_type: 'English Service' }
  const at = (id: string, starts_at: string, service: typeof english) => session({ assignee_id: id, session_id: id, starts_at, service })

  it('puts the sessions of one service together, in the order they come', () => {
    const groups = groupByService([at('c', '2026-11-29T11:40:00Z', english), at('a', '2026-11-29T10:30:00Z', english), at('b', '2026-11-29T11:00:00Z', english)])
    expect(groups).toHaveLength(1)
    expect(groups[0].service).toEqual(english)
    expect(groups[0].sessions.map((s) => s.assignee_id)).toEqual(['a', 'b', 'c'])
  })

  it('keeps two services on one day apart, the earlier first, and the same service on another day as its own', () => {
    const groups = groupByService([
      at('n', '2026-12-06T10:30:00Z', next),
      at('m', '2026-11-29T13:30:00Z', malayalam),
      at('e2', '2026-11-29T11:40:00Z', english),
      at('e1', '2026-11-29T10:30:00Z', english),
    ])
    expect(groups.map((g) => [g.service.id, g.sessions.map((s) => s.assignee_id)])).toEqual([
      ['v1', ['e1', 'e2']],
      ['v2', ['m']],
      ['v3', ['n']],
    ])
  })

  it('is nothing for somebody on no session, and changes nothing it was handed', () => {
    expect(groupByService([])).toEqual([])
    const handed = [at('b', '2026-11-29T11:00:00Z', english), at('a', '2026-11-29T10:30:00Z', english)]
    groupByService(handed)
    expect(handed.map((s) => s.assignee_id)).toEqual(['b', 'a'])
  })
})
