import { beforeEach, describe, expect, it, vi } from 'vitest'

const { rpc, from } = vi.hoisted(() => ({ rpc: vi.fn(), from: vi.fn() }))
vi.mock('./supabaseClient', () => ({ supabase: { rpc, from } }))

import { descriptionKey, fetchServiceTemplateDescriptions, fetchTemplateDescriptions, saveServiceAsTemplate, templateFromRunningOrder } from './templateDescriptions'
import { mySessionSchema } from './mySessions'
import migration from '../../../supabase/migrations/0341_a_description_in_the_template.sql?raw'

beforeEach(() => {
  rpc.mockReset()
  from.mockReset()
})

describe('what a template says to do in a session (0341)', () => {
  it('is found by the session’s name, lower case and trimmed, as the database keeps it', () => {
    expect(descriptionKey('  Worship ')).toBe('worship')
    expect(descriptionKey('Conclusion | Live End')).toBe('conclusion | live end')
    expect(migration).toContain("session_key = lower(btrim(session_key))")
    expect(migration).toContain('d.session_key = lower(btrim(s.session_name))')
  })

  it('reads one template’s descriptions by that name', async () => {
    const eq = vi.fn().mockResolvedValue({ data: [{ session_key: 'worship', note: 'Three songs.' }], error: null })
    const select = vi.fn(() => ({ eq }))
    from.mockReturnValue({ select })
    const got = await fetchTemplateDescriptions('t1')
    expect(from).toHaveBeenCalledWith('service_template_descriptions')
    expect(eq).toHaveBeenCalledWith('template_id', 't1')
    expect(got.get(descriptionKey('Worship'))).toBe('Three songs.')
  })

  it('asks the database what a service’s template says, by session, and takes nothing for an answer', async () => {
    rpc.mockResolvedValueOnce({ data: { s1: 'Three songs.' }, error: null })
    expect([...(await fetchServiceTemplateDescriptions('v1'))]).toEqual([['s1', 'Three songs.']])
    expect(rpc).toHaveBeenCalledWith('service_template_descriptions_for', { p_service: 'v1' })
    rpc.mockResolvedValueOnce({ data: null, error: null })
    expect((await fetchServiceTemplateDescriptions('v1')).size).toBe(0)
  })
})

describe('the database’s side of it (0341)', () => {
  const fn = (name: string) => {
    const at = migration.indexOf(`create or replace function public.${name}(`)
    expect(at, name).toBeGreaterThan(-1)
    return migration.slice(at, migration.indexOf('$function$;', at))
  }

  it('leaves the template’s own save as it was and goes round it, in one transaction', () => {
    expect(migration).not.toContain('create or replace function public.save_service_template(')
    const save = fn('save_service_template_described')
    expect(save).toContain('answer := public.save_service_template(p_id, p_name, p_start, p_sessions, p_upcoming);')
    // Restated on a function made here, or it would run as whoever calls it.
    expect(save).toContain('security definer')
    expect(save).toContain('set search_path = public')
  })

  it('tells whoever is already on such a session that there is something to read, and never what it says', () => {
    const save = fn('save_service_template_described')
    const message = save.slice(save.indexOf('insert into public.notifications'), save.indexOf('get diagnostics told'))
    expect(message).toContain("'session_description'")
    expect(message).not.toMatch(/\bnote\b/)
    // Once each, for the soonest; not the person saving; not a translator; not somebody with their own.
    expect(save).toContain('where h.k = 1')
    expect(save).toContain('a.user_id is distinct from uid')
    expect(save).toContain('not a.is_translator')
    expect(save).toContain('not exists (select 1 from public.session_person_notes n where n.assignee_id = a.id)')
    expect(save).toContain("interval '30 minutes'")
  })

  it('hands a person their own description first, and the template’s only when they take the session or stand in', () => {
    const mine = fn('my_sessions')
    expect(mine).toContain("'my_note', coalesce(n.note, d.note)")
    expect(mine).toContain("'my_note_from', case when n.note is not null then 'person' when d.note is not null then 'template' end")
    expect(mine).toContain('and not a.is_translator')
    expect(mine).toContain('where a.user_id = auth.uid()')
    expect(mySessionSchema.shape.my_note_from.parse('template')).toBe('template')
    // A copy of the app from before today reads the answer all the same.
    expect(mySessionSchema.shape.my_note_from.parse(undefined)).toBeNull()
  })

  it('finds a service’s template through its repeat, or on the service itself when it was made once', () => {
    expect(migration).toContain('add column if not exists template_id uuid references public.service_templates(id) on delete set null')
    expect(fn('service_template_of')).toContain('select coalesce(v.template_id, r.template_id)')
  })

  it('keeps the descriptions from everybody but whoever builds templates, and writes them only through the save', () => {
    expect(migration).toContain('alter table public.service_template_descriptions enable row level security;')
    expect(migration).toContain('revoke all on public.service_template_descriptions from anon, authenticated;')
    expect(migration).toContain('grant select on public.service_template_descriptions to authenticated;')
    expect(migration).toContain("using (public.may((select auth.uid()), 'svc.templates'));")
    const planner = fn('service_template_descriptions_for')
    expect(planner).toContain("public.may(auth.uid(), 'svc.sessions', null::uuid, p_service)")
    expect(planner).toContain("else '{}'::jsonb")
  })
})

describe('a service saved as a template', () => {
  const order = [
    { id: 's2', order_index: 2, session_name: 'Sermon', duration_minutes: 40 },
    { id: 's1', order_index: 1, session_name: ' Worship ', duration_minutes: 25 },
    { id: 's3', order_index: 3, session_name: '  ', duration_minutes: 5 },
    { id: 's4', order_index: 4, session_name: 'Close', duration_minutes: 0 },
  ]

  it('keeps the running order, its lengths, and what the template said to do in each session', () => {
    const notes = new Map([['s1', 'Three songs.'], ['s4', '  ']])
    expect(templateFromRunningOrder(order, notes)).toEqual([
      { session_name: 'Worship', duration_minutes: 25, description: 'Three songs.' },
      { session_name: 'Sermon', duration_minutes: 40, description: '' },
      { session_name: 'Close', duration_minutes: 0, description: '' },
    ])
  })

  it('is saved in one call, as a new template that changes no service', async () => {
    rpc.mockResolvedValue({ data: { id: 't9', updated: 0, kept: 0, untouched: 0, told: 0 }, error: null })
    await expect(saveServiceAsTemplate(' Sunday ', '10:30', order, new Map())).resolves.toBe('t9')
    expect(rpc).toHaveBeenCalledWith('save_service_template_described', {
      p_id: null,
      p_name: 'Sunday',
      p_start: '10:30',
      p_sessions: templateFromRunningOrder(order, new Map()),
      p_upcoming: 'none',
    })
  })

  it('says so plainly when the name is taken', async () => {
    rpc.mockResolvedValue({ data: null, error: { code: '23505', message: 'duplicate key value violates unique constraint "service_templates_name_key"' } })
    await expect(saveServiceAsTemplate('Sunday', '10:30', order, new Map())).rejects.toThrow('A template is already called "Sunday". Give this one another name.')
  })
})
