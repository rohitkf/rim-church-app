import { describe, expect, it, vi, beforeEach } from 'vitest'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter } from 'react-router-dom'
import { SetListsPage } from './SetListsPage'
import { chooseOption } from '../test/select'

const update = vi.fn()
const insert = vi.fn()
// Whether this person may keep the worship team's set lists (set.edit), as View as narrows it.
const canEdit = vi.fn()
// What the database answers a song's insert with: null, or why not.
let refusal: { code: string; message: string } | null = null
let finished: string[] = []
const setListItems = vi.fn()
const rotaAssignments = vi.fn()
let servicesList: { id: string; date: string; service_type: string }[] = [
  { id: 's1', date: '2026-09-06', service_type: 'Sunday Morning' },
]

vi.mock('../auth/AuthContext', () => ({
  useAuth: () => ({ session: { user: { id: 'me' } }, isAdmin: false }),
}))

vi.mock('../lib/useFinishedServices', () => ({
  useFinishedServices: () => ({ isFinished: (id: string) => finished.includes(id) }),
}))

// The pages' display preferences, at the app's own defaults.
vi.mock('../lib/appSettings', async () => {
  const { DISPLAY_DEFAULTS } = await import('../lib/display')
  return {
    useDisplay: () => DISPLAY_DEFAULTS,
    useAppSettings: () => ({ rota_window_days: 7 }),
  }
})

vi.mock('../lib/monthGrid', () => ({ todayIso: () => '2026-09-01' , serviceDayIso: () => '2026-09-01'}))

vi.mock('../lib/queries', () => ({
  fetchServices: () => Promise.resolve(servicesList),
  fetchDepartments: () =>
    Promise.resolve([{ id: 'worship', name: 'Worship', is_worship: true, is_service_flow: false }]),
  fetchSetListItems: () => setListItems(),
  fetchRotaAssignments: () => rotaAssignments(),
}))

vi.mock('../lib/usePermissions', () => ({
  usePermissions: () => ({ can: (cap: string, at?: { departmentId?: string }) => cap === 'set.edit' && at?.departmentId === 'worship' && canEdit() }),
}))

vi.mock('../lib/songLibrary', async () => {
  const actual = await vi.importActual<typeof import('../lib/songLibrary')>('../lib/songLibrary')
  return {
    ...actual,
    fetchSongLibrary: () =>
      Promise.resolve([
        {
          id: 'lib1',
          title: 'Raise a Hallelujah',
          song_key: 'D major',
          link: 'https://youtube.com/watch?v=r',
          lyrics: 'I raise a hallelujah',
          last_sung_on: '2026-08-01',
          times_sung: 4,
        },
      ]),
  }
})

vi.mock('../lib/supabaseClient', () => ({
  supabase: {
    from: () => ({
      insert: (row: unknown) => {
        insert(row)
        return Promise.resolve({ error: refusal })
      },
      update: (patch: unknown) => ({
        eq: (_col: string, id: string) => {
          update(patch, id)
          return Promise.resolve({ error: null })
        },
      }),
      delete: () => ({ eq: () => Promise.resolve({ error: null }) }),
    }),
  },
}))

const song = {
  id: 'song1',
  service_id: 's1',
  title: 'Goodness of God',
  led_by: null,
  link: null,
  lyrics: null,
  sort_order: 0,
  song_key: null,
  leader: null,
}

const leaderOnRota = {
  id: 'a1',
  service_id: 's1',
  department_id: 'worship',
  user_id: 'u1',
  role_label: 'Worship Leader 1',
  role_id: null,
  profile: { id: 'u1', first_name: 'Grace', last_name: 'Mensah' },
  department: null,
}

// The page reads its address: a link from a service's running order
// (`?service=<id>`) opens on that service.
function show(at = '/set-lists') {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={[at]}>
        <SetListsPage />
      </MemoryRouter>
    </QueryClientProvider>,
  )
  return userEvent.setup()
}

describe('SetListsPage', () => {
  beforeEach(() => {
    update.mockReset()
    insert.mockReset()
    canEdit.mockReset().mockReturnValue(true)
    refusal = null
    finished = []
    setListItems.mockReset().mockResolvedValue([song])
    rotaAssignments.mockReset().mockResolvedValue([leaderOnRota])
  })

  /** The row for the song, which is where the edit form appears. */
  const songRow = async () => (await screen.findByText('Goodness of God')).closest('li')!

  it('offers to fill in who leads a song that has nobody against it', async () => {
    // The commonest reason a song has no leader is that the rota was not
    // filled when it was added — so that gap is the way in, not a shrug.
    const user = show()
    const row = await songRow()
    await user.click(within(row).getByRole('button', { name: 'Add who leads it' }))
    expect(within(row).getByLabelText('Led by')).toBeInTheDocument()
  })

  it('saves a leader onto a song that was added without one', async () => {
    const user = show()
    const row = await songRow()
    await user.click(within(row).getByRole('button', { name: 'Add who leads it' }))
    await chooseOption(user, within(row).getByLabelText('Led by'), /Grace Mensah/)
    await user.click(within(row).getByRole('button', { name: 'Save' }))
    await waitFor(() =>
      expect(update).toHaveBeenCalledWith(
        expect.objectContaining({ title: 'Goodness of God', led_by: 'u1' }),
        'song1',
      ),
    )
  })

  it('keeps the add form shut until somebody asks for it', async () => {
    // A page of set lists should read as a page of songs. Left open, the
    // form was the tallest thing on every service and the songs sat
    // between two of them.
    const user = show()
    await screen.findByText('Goodness of God')
    expect(screen.queryByRole('button', { name: 'Add song' })).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: /Add a song/ }))
    expect(screen.getByRole('button', { name: 'Add song' })).toBeInTheDocument()
  })

  it('keeps what was typed when the song is refused, and says why beside it', async () => {
    refusal = { code: 'P0001', message: 'Not today.' }
    const user = show()
    await user.click(await screen.findByRole('button', { name: /Add a song/ }))
    await user.type(screen.getByRole('combobox', { name: /^Song/ }), 'Typed with care')
    await user.click(screen.getByRole('button', { name: 'Add song' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Not today.')
    expect(screen.getByRole('combobox', { name: /^Song/ })).toHaveValue('Typed with care')
    refusal = null
    await user.click(screen.getByRole('button', { name: 'Add song' }))
    await waitFor(() => expect(screen.queryByRole('combobox', { name: /^Song/ })).toBeNull())
  })

  it('takes no more songs once the service is over', async () => {
    finished = ['s1']
    show('/set-lists?service=s1')
    await songRow()
    expect(screen.queryByRole('button', { name: /Add a song/ })).toBeNull()
  })

  it('says the songs could not be read, rather than that there are none', async () => {
    setListItems.mockRejectedValue(new Error('down'))
    show()
    expect(await screen.findByText('Something went wrong loading this.')).toBeInTheDocument()
    expect(screen.queryByText('Nothing listed yet.')).toBeNull()
  })

  it('edits the title, link and lyrics of a song already listed', async () => {
    const user = show()
    const row = await songRow()
    await user.click(within(row).getByRole('button', { name: 'Edit' }))
    const title = within(row).getByLabelText('Song')
    await user.clear(title)
    await user.type(title, 'What a Beautiful Name')
    await user.click(within(row).getByRole('button', { name: 'Add a link or lyrics' }))
    await user.type(within(row).getByLabelText('Link'), 'youtube.com/watch?v=abc')
    await user.click(within(row).getByRole('button', { name: 'Save' }))
    await waitFor(() =>
      expect(update).toHaveBeenCalledWith(
        expect.objectContaining({
          title: 'What a Beautiful Name',
          link: 'youtube.com/watch?v=abc',
        }),
        'song1',
      ),
    )
  })

  it('opens straight onto the link and lyrics when the song already has them', async () => {
    // Correcting a link should not begin with hunting for where it went.
    setListItems.mockResolvedValue([{ ...song, link: 'https://example.org/song' }])
    const user = show()
    const row = await songRow()
    await user.click(within(row).getByRole('button', { name: 'Edit' }))
    expect(within(row).getByLabelText('Link')).toHaveValue('https://example.org/song')
  })

  it('leaves the song alone when the edit is cancelled', async () => {
    const user = show()
    const row = await songRow()
    await user.click(within(row).getByRole('button', { name: 'Edit' }))
    await user.clear(within(row).getByLabelText('Song'))
    await user.type(within(row).getByLabelText('Song'), 'Something else entirely')
    await user.click(within(row).getByRole('button', { name: 'Cancel' }))
    expect(update).not.toHaveBeenCalled()
    expect(screen.getByText('Goodness of God')).toBeInTheDocument()
  })

  it('will not save a song with its title emptied', async () => {
    const user = show()
    const row = await songRow()
    await user.click(within(row).getByRole('button', { name: 'Edit' }))
    await user.clear(within(row).getByLabelText('Song'))
    expect(within(row).getByRole('button', { name: 'Save' })).toBeDisabled()
    expect(update).not.toHaveBeenCalled()
  })

  describe('somebody who is not on the worship team', () => {
    beforeEach(() => canEdit.mockReturnValue(false))

    it('can read the set list and change nothing', async () => {
      show()
      expect(await screen.findByText('Goodness of God')).toBeInTheDocument()
      expect(screen.queryByRole('button', { name: 'Edit' })).not.toBeInTheDocument()
      expect(screen.queryByRole('button', { name: 'Remove' })).not.toBeInTheDocument()
      expect(screen.queryByRole('button', { name: 'Add who leads it' })).not.toBeInTheDocument()
      expect(screen.queryByRole('button', { name: /Add a song/ })).not.toBeInTheDocument()
      // And is told, rather than left wondering why there is no leader.
      expect(screen.getByText('Nobody yet')).toBeInTheDocument()
    })
  })
})

describe('set lists, three weeks at a time', () => {
  beforeEach(() => {
    servicesList = [
      { id: 's1', date: '2026-09-06', service_type: 'Sunday Morning' },
      { id: 's3', date: '2026-09-20', service_type: 'Three weeks out' },
      { id: 'far', date: '2026-10-11', service_type: 'Too far ahead' },
      { id: 'past', date: '2026-08-30', service_type: 'Last Sunday' },
    ]
    canEdit.mockReturnValue(true)
    rotaAssignments.mockResolvedValue([])
    setListItems.mockResolvedValue([])
    insert.mockClear()
    update.mockClear()
  })

  it('puts the next service day under Next, the rest to three weeks under Upcoming, and the past under Finished', async () => {
    show()
    const next = await screen.findByRole('region', { name: 'Next service' })
    expect(within(next).getByText('Sunday Morning')).toBeInTheDocument()
    const upcoming = screen.getByRole('region', { name: 'Upcoming services' })
    expect(within(upcoming).getByText('Three weeks out')).toBeInTheDocument()
    expect(screen.queryByText('Too far ahead')).toBeNull()
    expect(screen.getByRole('button', { name: /Finished services/ })).toBeInTheDocument()
  })

  // A link from a service's running order (lib/serviceLinks) lands on that
  // service, not on a list to find it in again.
  it('opens on the service the address asks for, finished and folded away or not', async () => {
    show('/set-lists?service=past')
    await screen.findByRole('region', { name: 'Next service' })
    // Finished is folded and a finished list is shut, unless it was asked for.
    expect(screen.getByRole('button', { name: /Finished services/ })).toHaveAttribute('aria-expanded', 'true')
    const card = document.getElementById('service-past')
    expect(card).not.toBeNull()
    expect(within(card as HTMLElement).getByRole('button', { name: /Last Sunday/ })).toHaveAttribute('aria-expanded', 'true')
    expect(screen.queryByRole('status')).toBeNull()
  })

  it('keeps a finished list shut when nobody asked for it, and says when the one asked for is not listed', async () => {
    show('/set-lists?service=far')
    await screen.findByRole('region', { name: 'Next service' })
    expect(screen.getByRole('button', { name: /Finished services/ })).toHaveAttribute('aria-expanded', 'false')
    expect(screen.getByRole('status')).toHaveTextContent('The service you came from is not on this page')
  })

  // A Sunday's two lists sit under one date heading, not the date twice.
  it('groups the services of a day under one date heading', async () => {
    servicesList = [
      { id: 's1', date: '2026-09-06', service_type: 'English Service' },
      { id: 's1b', date: '2026-09-06', service_type: 'Malayalam Service' },
      { id: 's3', date: '2026-09-13', service_type: 'The week after' },
    ]
    show()
    const next = await screen.findByRole('region', { name: 'Next service' })
    const days = within(next).getAllByRole('region')
    expect(days).toHaveLength(1)
    expect(within(days[0]).getByText('English Service')).toBeInTheDocument()
    expect(within(days[0]).getByText('Malayalam Service')).toBeInTheDocument()
    expect(within(days[0]).getByText('2 services')).toBeInTheDocument()
    const upcoming = screen.getByRole('region', { name: 'Upcoming services' })
    expect(within(upcoming).getByText('The week after')).toBeInTheDocument()
  })

  it('saves the key a song is in', async () => {
    const user = userEvent.setup()
    show()
    const next = await screen.findByRole('region', { name: 'Next service' })
    await user.click(within(next).getAllByRole('button', { name: /Add a song/ })[0])
    await user.type(screen.getByPlaceholderText('Start typing a song…'), 'Way Maker')
    await chooseOption(user, screen.getByRole('combobox', { name: 'Key' }), 'G major')
    await user.click(screen.getByRole('button', { name: 'Add song' }))
    await waitFor(() =>
      expect(insert).toHaveBeenCalledWith(expect.objectContaining({ title: 'Way Maker', song_key: 'G major' })),
    )
  })

  it('shows the key beside the song', async () => {
    setListItems.mockResolvedValue([{ ...song, song_key: 'B♭ major' }])
    show()
    expect(await screen.findByText('B♭ major')).toBeInTheDocument()
  })

  it('reorders songs, and writes the new order once the song is let go', async () => {
    setListItems.mockResolvedValue([
      { ...song, id: 'a', title: 'First', sort_order: 0 },
      { ...song, id: 'b', title: 'Second', sort_order: 1 },
    ])
    const user = userEvent.setup()
    show()
    const list = await screen.findByRole('list', { name: 'Songs in order' })
    const grips = within(list).getAllByRole('button', { name: /Move|Reorder|Drag/i })
    grips[0].focus()
    await user.keyboard('{ArrowDown}')
    await waitFor(() => {
      expect(update).toHaveBeenCalledWith({ sort_order: 0 }, 'b')
      expect(update).toHaveBeenCalledWith({ sort_order: 1 }, 'a')
    })
  })

  it('suggests songs sung before as a title is typed, and brings their key, link and words', async () => {
    const user = show()
    await user.click((await screen.findAllByRole('button', { name: /Add a song/ }))[0])
    await user.type(screen.getByRole('combobox', { name: /^Song/ }), 'rai')
    const offer = await screen.findByRole('option', { name: /Raise a Hallelujah/ })
    expect(offer).toHaveTextContent(/sung 4 times/)
    await user.click(offer)
    expect(screen.getByRole('combobox', { name: /^Song/ })).toHaveValue('Raise a Hallelujah')
    await user.click(screen.getByRole('button', { name: 'Add song' }))
    await waitFor(() =>
      expect(insert).toHaveBeenCalledWith(
        expect.objectContaining({
          title: 'Raise a Hallelujah',
          song_key: 'D major',
          link: 'https://youtube.com/watch?v=r',
          lyrics: 'I raise a hallelujah',
        }),
      ),
    )
  })

  it('still adds a song the library has never seen', async () => {
    const user = show()
    await user.click((await screen.findAllByRole('button', { name: /Add a song/ }))[0])
    await user.type(screen.getByRole('combobox', { name: /^Song/ }), 'A brand new song')
    expect(screen.queryByRole('option')).toBeNull()
    await user.click(screen.getByRole('button', { name: 'Add song' }))
    await waitFor(() => expect(insert).toHaveBeenCalledWith(expect.objectContaining({ title: 'A brand new song' })))
  })
})
