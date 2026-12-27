import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { DiaryEntrySheet } from './DiaryEntrySheet'
import { dayStart, newDraft, type PastorDiaryEntry } from '../lib/pastorDiary'
import { READER_LOCALE } from '../lib/readerLocale'

/*
 * One of a repeating entry, changed or taken out by itself (0375).
 *
 * The Owner, of the Pastor's Diary: "i hope that he has ability to repeat
 * those things as well as make changes to single item of a repeating thing
 * as well... Same like in church calender".
 *
 * A repeat is one row, so until this a change changed every day of it and
 * Delete deleted them all. The sheet now asks which ones, and both Save and
 * Delete do what was chosen.
 */
const db = vi.hoisted(() => {
  const calls: { rpc: [string, Record<string, unknown>][]; updates: [Record<string, unknown>, string][]; deletes: string[]; inserts: Record<string, unknown>[] } = {
    rpc: [],
    updates: [],
    deletes: [],
    inserts: [],
  }
  return { calls }
})

vi.mock('../lib/supabaseClient', () => ({
  supabase: {
    rpc: (fn: string, args: Record<string, unknown>) => {
      db.calls.rpc.push([fn, args])
      return Promise.resolve({ data: null, error: null })
    },
    from: () => ({
      update: (row: Record<string, unknown>) => ({
        eq: (_: string, id: string) => {
          db.calls.updates.push([row, id])
          return Promise.resolve({ error: null })
        },
      }),
      delete: () => ({
        eq: (_: string, id: string) => {
          db.calls.deletes.push(id)
          return Promise.resolve({ error: null })
        },
      }),
      insert: (row: Record<string, unknown>) => {
        db.calls.inserts.push(row)
        return Promise.resolve({ error: null })
      },
    }),
  },
}))
vi.mock('../auth/AuthContext', () => ({ useAuth: () => ({ isAdmin: false }) }))
vi.mock('../lib/recycleBin', async (original) => ({ ...(await original<typeof import('../lib/recycleBin')>()), useBinDays: () => 30 }))

const local = (iso: string, h: number, m = 0) => {
  const d = dayStart(iso)
  return new Date(d.getFullYear(), d.getMonth(), d.getDate(), h, m)
}

// Prayer, 19:30 to 20:15 every Monday from 1 February 2027 to 29 March, with 15 March already taken out.
const PRAYER: PastorDiaryEntry = {
  id: 'prayer',
  kind: 'unavailable',
  title: 'Prayer',
  starts_at: local('2027-02-01', 19, 30).toISOString(),
  ends_at: local('2027-02-01', 20, 15).toISOString(),
  all_day: false,
  place: null,
  notes: null,
  repeat_weekly_until: '2027-03-29',
  repeat_days: null,
  repeat_every: 1,
  repeat_except: ['2027-03-15'],
}
// A day as this device says it ("Monday 8 February" here, "Monday, February 8" elsewhere).
const said = (iso: string) => dayStart(iso).toLocaleDateString(READER_LOCALE, { weekday: 'long', day: 'numeric', month: 'long' })

const ONCE: PastorDiaryEntry = { ...PRAYER, id: 'once', title: 'Hospital visit', kind: 'appointment', repeat_weekly_until: null, repeat_except: null }

function show(editing: PastorDiaryEntry, day: string | null) {
  const onDone = vi.fn<(said: string, undo?: () => Promise<void>) => Promise<void>>(() => Promise.resolve())
  const onDeleted = vi.fn<(id: string) => Promise<void>>(() => Promise.resolve())
  const start = new Date(editing.starts_at)
  render(<DiaryEntrySheet draft={newDraft(start, new Date(editing.ends_at))} editing={editing} day={day} keeper="pastor" onDone={onDone} onClose={() => {}} onDeleted={onDeleted} />)
  return { onDone, onDeleted, user: userEvent.setup() }
}

const which = () => screen.getByRole('radiogroup', { name: 'Which ones' })
const choose = (user: ReturnType<typeof userEvent.setup>, name: string | RegExp) => user.click(within(which()).getByRole('radio', { name }))
const confirmWith = (user: ReturnType<typeof userEvent.setup>, name: string) => user.click(within(screen.getByRole('alertdialog')).getByRole('button', { name }))

beforeEach(() => {
  db.calls.rpc = []
  db.calls.updates = []
  db.calls.deletes = []
  db.calls.inserts = []
})

describe('one of a repeat, changed', () => {
  it('asks which ones, starting at the one pressed, and writes that day as an entry of its own', async () => {
    const { user, onDone } = show(PRAYER, '2027-02-08')
    expect(within(which()).getAllByRole('radio').map((r) => r.closest('label')!.textContent)).toEqual([
      `Only this one (${said('2027-02-08')})`,
      'This one and every one after it',
      'Every one of them',
    ])
    expect(within(which()).getByRole('radio', { name: /^Only this one/ })).toBeChecked()
    // One day by itself does not repeat: the choice is not offered, and the page says why.
    expect(screen.queryByRole('combobox', { name: 'Repeats' })).toBeNull()
    expect(screen.queryByLabelText('Repeats')).toBeNull()
    expect(screen.getByText('Only this day changes. The others stay as they are.')).toBeInTheDocument()

    await user.clear(screen.getByLabelText('What'))
    await user.type(screen.getByLabelText('What'), 'Prayer, at the hall')
    await user.click(screen.getByRole('button', { name: 'Save the changes' }))

    await waitFor(() => expect(onDone).toHaveBeenCalledWith('Changed'))
    expect(db.calls.updates).toEqual([])
    expect(db.calls.rpc).toEqual([
      [
        'diary_repeat_change',
        {
          p_entry: 'prayer',
          p_day: '2027-02-08',
          p_only: true,
          p_new: {
            kind: 'unavailable',
            title: 'Prayer, at the hall',
            starts_at: local('2027-02-08', 19, 30).toISOString(),
            ends_at: local('2027-02-08', 20, 15).toISOString(),
            all_day: false,
            place: null,
            notes: null,
            repeat_weekly_until: null,
            repeat_days: null,
            repeat_every: 1,
          },
        },
      ],
    ])
  })

  it('this one and every one after it: the repeat from that day on, written again', async () => {
    const { user, onDone } = show(PRAYER, '2027-03-01')
    await choose(user, 'This one and every one after it')
    expect(screen.getByLabelText('Repeats')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Save the changes' }))

    await waitFor(() => expect(onDone).toHaveBeenCalledWith('Changed'))
    expect(db.calls.rpc).toHaveLength(1)
    expect(db.calls.rpc[0][1]).toMatchObject({
      p_entry: 'prayer',
      p_day: '2027-03-01',
      p_only: false,
      p_new: { starts_at: local('2027-03-01', 19, 30).toISOString(), repeat_weekly_until: '2027-03-29', repeat_every: 1 },
    })
    expect(db.calls.updates).toEqual([])
  })

  it('every one of them: the entry itself, from its first day', async () => {
    const { user, onDone } = show(PRAYER, '2027-03-01')
    await choose(user, 'Every one of them')
    await user.click(screen.getByRole('button', { name: 'Save the changes' }))

    await waitFor(() => expect(onDone).toHaveBeenCalledWith('Changed'))
    expect(db.calls.rpc).toEqual([])
    expect(db.calls.updates).toHaveLength(1)
    expect(db.calls.updates[0][1]).toBe('prayer')
    expect(db.calls.updates[0][0]).toMatchObject({ starts_at: PRAYER.starts_at, ends_at: PRAYER.ends_at, repeat_weekly_until: '2027-03-29' })
    // The days already taken out of it are not in what is written, so they stay.
    expect(db.calls.updates[0][0]).not.toHaveProperty('repeat_except')
  })

  it('from the first one, every one after it is all of them: two choices, and the entry itself is written', async () => {
    const { user, onDone } = show(PRAYER, '2027-02-01')
    expect(within(which()).getAllByRole('radio')).toHaveLength(2)
    await choose(user, 'This one and every one after it')
    await user.click(screen.getByRole('button', { name: 'Save the changes' }))

    await waitFor(() => expect(onDone).toHaveBeenCalledWith('Changed'))
    expect(db.calls.rpc).toEqual([])
    expect(db.calls.updates[0][1]).toBe('prayer')
  })

  it('asks nothing of an entry that does not repeat', async () => {
    const { user, onDone } = show(ONCE, '2027-02-01')
    expect(screen.queryByRole('radiogroup', { name: 'Which ones' })).toBeNull()
    await user.click(screen.getByRole('button', { name: 'Save the changes' }))
    await waitFor(() => expect(onDone).toHaveBeenCalledWith('Changed'))
    expect(db.calls.rpc).toEqual([])
    expect(db.calls.updates[0][1]).toBe('once')
  })
})

describe('one of a repeat, taken out', () => {
  it('takes out only that day, deletes nothing, and can be undone', async () => {
    const { user, onDone, onDeleted } = show(PRAYER, '2027-02-08')
    await user.click(screen.getByRole('button', { name: 'Delete' }))
    const dialog = screen.getByRole('alertdialog', { name: `Take ${said('2027-02-08')} out of Prayer?` })
    expect(within(dialog).getByText('Only that day goes. The others stay as they are.')).toBeInTheDocument()
    expect(db.calls.rpc).toEqual([])
    await confirmWith(user, 'Take it out')

    await waitFor(() => expect(onDone).toHaveBeenCalledTimes(1))
    expect(db.calls.rpc).toEqual([['diary_repeat_change', { p_entry: 'prayer', p_day: '2027-02-08', p_only: true, p_new: null }]])
    expect(db.calls.deletes).toEqual([])
    expect(onDeleted).not.toHaveBeenCalled()
    const [toast, undo] = onDone.mock.calls[0]
    expect(toast).toBe('Taken out')

    // Undo: the repeat as it was, skipping what it skipped before and nothing more.
    await undo!()
    expect(db.calls.updates).toEqual([[{ repeat_except: ['2027-03-15'], repeat_weekly_until: '2027-03-29' }, 'prayer']])
  })

  it('this one and every one after it: ends the repeat there, and keeps the earlier ones', async () => {
    const { user, onDone } = show(PRAYER, '2027-03-01')
    await choose(user, 'This one and every one after it')
    await user.click(screen.getByRole('button', { name: 'Delete' }))
    const dialog = screen.getByRole('alertdialog', { name: `End Prayer before ${said('2027-03-01')}?` })
    expect(within(dialog).getByText('That day and every one after it go. Earlier ones stay.')).toBeInTheDocument()
    await confirmWith(user, 'End it there')

    await waitFor(() => expect(onDone).toHaveBeenCalledTimes(1))
    expect(db.calls.rpc).toEqual([['diary_repeat_change', { p_entry: 'prayer', p_day: '2027-03-01', p_only: false, p_new: null }]])
    expect(onDone.mock.calls[0][0]).toBe('Ended')
    expect(db.calls.deletes).toEqual([])
  })

  it('every one of them: the entry is deleted, into Recently deleted, as before', async () => {
    const { user, onDeleted, onDone } = show(PRAYER, '2027-03-01')
    await choose(user, 'Every one of them')
    await user.click(screen.getByRole('button', { name: 'Delete' }))
    const dialog = screen.getByRole('alertdialog', { name: 'Delete Prayer?' })
    expect(within(dialog).getByText(/^Every time it repeats is taken out of the diary\. It can be put back from Recently deleted for 30 days\.$/)).toBeInTheDocument()
    await confirmWith(user, 'Delete it')

    await waitFor(() => expect(onDeleted).toHaveBeenCalledWith('prayer'))
    expect(db.calls.deletes).toEqual(['prayer'])
    expect(db.calls.rpc).toEqual([])
    expect(onDone).not.toHaveBeenCalled()
  })

  it('a meeting somebody booked says they are told, and told again if it is put back', async () => {
    const start = new Date(ONCE.starts_at)
    render(<DiaryEntrySheet draft={newDraft(start, new Date(ONCE.ends_at))} editing={ONCE} day={null} keeper="pastor" bookedBy="Mia Member" onDone={() => Promise.resolve()} onClose={() => {}} onDeleted={() => Promise.resolve()} />)
    await userEvent.click(screen.getByRole('button', { name: 'Delete' }))
    expect(within(screen.getByRole('alertdialog')).getByText(/Mia Member booked: they are told it is cancelled\. It can be put back .* for 30 days, and they are then told it is on after all\.$/)).toBeInTheDocument()
  })

  it('from the first one, every one after it is the whole entry: deleted, into Recently deleted', async () => {
    const { user, onDeleted } = show(PRAYER, '2027-02-01')
    await choose(user, 'This one and every one after it')
    await user.click(screen.getByRole('button', { name: 'Delete' }))
    await confirmWith(user, 'Delete it')
    await waitFor(() => expect(onDeleted).toHaveBeenCalledWith('prayer'))
    expect(db.calls.rpc).toEqual([])
  })
})

describe('a repeat with no end date (0382)', () => {
  it('is saved as never ending, and asks for no last day', async () => {
    const onDone = vi.fn<(said: string, undo?: () => Promise<void>) => Promise<void>>(() => Promise.resolve())
    const draft = { ...newDraft(local('2027-02-01', 10), local('2027-02-01', 11)), repeat: 'weekly' as const, repeatForever: true, repeatUntil: '' }
    render(<DiaryEntrySheet draft={draft} editing={null} keeper="pastor" onDone={onDone} onClose={() => {}} onDeleted={() => Promise.resolve()} />)
    expect(screen.queryByText('Until')).not.toBeInTheDocument()
    const user = userEvent.setup()
    await user.click(screen.getByRole('button', { name: 'Add to the diary' }))
    await waitFor(() => expect(onDone).toHaveBeenCalled())
    expect(db.calls.inserts).toEqual([expect.objectContaining({ kind: 'available', repeat_weekly_until: '9999-12-31', repeat_every: 1, owner_id: 'pastor' })])
  })

  it('with a last day, is saved until that day', async () => {
    const onDone = vi.fn<(said: string, undo?: () => Promise<void>) => Promise<void>>(() => Promise.resolve())
    const draft = { ...newDraft(local('2027-02-01', 10), local('2027-02-01', 11)), repeat: 'weekly' as const, repeatUntil: '2027-04-05' }
    render(<DiaryEntrySheet draft={draft} editing={null} keeper="pastor" onDone={onDone} onClose={() => {}} onDeleted={() => Promise.resolve()} />)
    expect(screen.getByText('Until')).toBeInTheDocument()
    const user = userEvent.setup()
    await user.click(screen.getByRole('button', { name: 'Add to the diary' }))
    await waitFor(() => expect(onDone).toHaveBeenCalled())
    expect(db.calls.inserts).toEqual([expect.objectContaining({ repeat_weekly_until: '2027-04-05' })])
  })
})
