import { beforeEach, describe, expect, it, vi } from 'vitest'

const rpc = vi.fn()
const from = vi.fn()
vi.mock('./supabaseClient', () => ({ supabase: { rpc: (...a: unknown[]) => rpc(...a), from: (...a: unknown[]) => from(...a) } }))

import { PART_WORDS, byService, fetchMySessions, lengthWords, withWords, type MySession } from './mySessions'
import { fetchSessionPersonNotes, setSessionPersonNote } from './sessionPersonNotes'
import migration from '../../../supabase/migrations/0339_your_sessions_and_a_note_for_you.sql?raw'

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

  it('files them service by service, in the order they come', () => {
    const later = { id: 'v2', date: '2026-12-06', service_type: 'English Service' }
    const days = byService([
      session({ assignee_id: 'c', session_name: 'Sermon', starts_at: '2026-12-06T11:00:00Z', service: later }),
      session({ assignee_id: 'b', session_name: 'Notices', starts_at: '2026-11-29T11:10:00Z' }),
      session({ assignee_id: 'a', session_name: 'Worship', starts_at: '2026-11-29T10:30:00Z' }),
    ])
    expect(days.map((d) => [d.service.id, d.sessions.map((s) => s.session_name)])).toEqual([
      ['v1', ['Worship', 'Notices']],
      ['v2', ['Sermon']],
    ])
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

  it('tags standing in and translating, and leaves taking it to the heading', () => {
    expect(PART_WORDS.lead.tag).toBeNull()
    expect(PART_WORDS.substitute.tag).toBe('Standing in')
    expect(PART_WORDS.translator.tag).toBe('Translating')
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

  it('sends the note tidied, and nothing at all to take it off', async () => {
    rpc.mockResolvedValue({ data: 'Start with the new song.', error: null })
    expect(await setSessionPersonNote('a1', '  Start with   the new song.\n')).toBe('Start with the new song.')
    expect(rpc).toHaveBeenCalledWith('session_person_note_set', { p_assignee: 'a1', p_note: 'Start with the new song.' })
    rpc.mockResolvedValue({ data: null, error: null })
    expect(await setSessionPersonNote('a1', '   ')).toBeNull()
    expect(rpc).toHaveBeenLastCalledWith('session_person_note_set', { p_assignee: 'a1', p_note: '' })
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
