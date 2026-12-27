import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { TeamChatPage } from './TeamChatPage'

const rooms = vi.hoisted(() => ({ m1: 'd2', gone: null, elsewhere: 'd9' }) as Record<string, string | null>)
vi.mock('../auth/AuthContext', () => ({
  useAuth: () => ({ isAdmin: true, isOverwatch: false, ledDepartmentIds: [], session: { user: { id: 'me' } } }),
}))
vi.mock('../lib/usePermissions', () => ({ usePermissions: () => ({ can: () => true }) }))
vi.mock('../lib/useOwnMemberships', () => ({ useOwnMemberships: () => ({ teamIds: [], isLoading: false, error: null }) }))
vi.mock('../lib/queries', () => ({
  fetchDepartments: () => Promise.resolve([{ id: 'd1', name: 'Audio' }, { id: 'd2', name: 'Media' }]),
}))
vi.mock('../lib/supabaseClient', () => ({
  supabase: {
    from: () => ({
      select: () => ({
        eq: (_c: string, id: string) => ({
          maybeSingle: () => Promise.resolve({ data: rooms[id] ? { department_id: rooms[id] } : null, error: null }),
        }),
      }),
    }),
  },
}))
vi.mock('../components/Lifespan', () => ({ Lifespan: () => null }))
vi.mock('../components/TeamBoard', () => ({ TeamBoard: (p: { departmentId: string }) => <p>room {p.departmentId}</p> }))
vi.mock('../components/TeamAlertPanel', () => ({ TeamAlertPanel: (p: { departmentId: string }) => <p>alert {p.departmentId}</p> }))

function show(path: string) {
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <MemoryRouter initialEntries={[path]}>
        <TeamChatPage />
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

beforeEach(() => vi.clearAllMocks())

describe('the room a link opens', () => {
  it('is the one the alert or the mention was said in, and the alert box follows it', async () => {
    show('/team-chat?message=m1')
    expect(await screen.findByText('room d2')).toBeInTheDocument()
    expect(screen.getByText('alert d2')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Audio' }))
    expect(screen.getByText('room d1')).toBeInTheDocument()
    expect(screen.getByText('alert d1')).toBeInTheDocument()
  })

  it.each(['gone', 'elsewhere'])('is the first of theirs when the message is %s', async (id) => {
    show(`/team-chat?message=${id}`)
    expect(await screen.findByText('room d1')).toBeInTheDocument()
  })
})
