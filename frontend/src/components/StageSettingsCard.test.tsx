import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { StageSettingsCard } from './StageSettingsCard'
import { settingsRow } from '../test/settingsRow'
import { DEFAULT_SETTINGS } from '../lib/appSettings'

/*
 * Settings › Stage Layout: ticks per team, the asks waiting, the clear day.
 */

const db = vi.hoisted(() => ({
  saved: null as null | unknown[],
  access: [] as unknown[],
  decided: [] as { id: string; approve: boolean }[],
  areas: [] as unknown[],
}))

vi.mock('../auth/AuthContext', async () => (await import('../test/settingsRow')).adminAuth())
vi.mock('../lib/supabaseClient', async () => (await import('../test/settingsRow')).settingsRowMock())
vi.mock('../lib/queries', () => ({
  fetchDepartments: () =>
    Promise.resolve([{ id: 'd1', name: 'Worship', handbook_url: null, color: '#ff0000', is_service_flow: false, is_worship: true, created_at: 'x', updated_at: 'x' }]),
}))
vi.mock('../lib/stage', async () => {
  const actual = await vi.importActual<typeof import('../lib/stage')>('../lib/stage')
  return {
    ...actual,
    fetchStageTeamAccess: () => Promise.resolve(db.access),
    fetchStageTemplates: () => Promise.resolve([]),
    fetchStageAreas: () => Promise.resolve([{ id: 'A', name: 'Stage', width: 1200, height: 700, top_label: 'Back of stage', bottom_label: 'Front · congregation', position: 0 }]),
    addStageArea: (area: unknown) => {
      db.areas.push(area)
      return Promise.resolve()
    },
    fetchStageTemplateRequests: () =>
      Promise.resolve([
        { id: 'r1', name: 'Full band', blocks: [{}, {}, {}], requested_by: 'u', requested_at: '2026-10-17T10:00:00Z', status: 'pending', decided_by: null, decided_at: null, requester: { id: 'u', first_name: 'Rohit', last_name: 'K' } },
      ]),
    setStageTeamAccess: (changes: unknown[]) => {
      db.saved = changes
      return Promise.resolve()
    },
    decideStageTemplateRequest: (id: string, approve: boolean) => {
      db.decided.push({ id, approve })
      return Promise.resolve()
    },
  }
})

function show() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(
    <QueryClientProvider client={client}>
      <StageSettingsCard />
    </QueryClientProvider>,
  )
  return client
}

beforeEach(() => {
  db.saved = null
  db.access = []
  db.decided = []
  db.areas = []
  settingsRow.reset({ ...DEFAULT_SETTINGS })
})

describe('Settings › Stage Layout', () => {
  it('lists every team with a tick per privilege, and saves the ticked ones', async () => {
    const user = userEvent.setup()
    show()
    await user.click(await screen.findByRole('checkbox', { name: 'Worship: Add' }))
    await user.click(screen.getByRole('checkbox', { name: 'Worship: Edit' }))
    await user.click(screen.getByRole('button', { name: 'Save who may draw' }))
    await waitFor(() =>
      expect(db.saved).toEqual([
        { capability: 'stage.add', team: 'd1', reach: 'all' },
        { capability: 'stage.edit', team: 'd1', reach: 'all' },
      ]),
    )
  })

  it('says which tick is for the Heads only, and leaves it so when another is saved', async () => {
    db.access = [{ department_id: 'd1', can_add: false, can_edit: true, can_delete: false, can_comment: false, can_templates: false, heads_only: ['edit'] }]
    const user = userEvent.setup()
    show()
    expect(await screen.findByRole('checkbox', { name: 'Worship: Edit, Heads only' })).toBeChecked()
    await user.click(screen.getByRole('checkbox', { name: 'Worship: Comment' }))
    await user.click(screen.getByRole('button', { name: 'Save who may draw' }))
    await waitFor(() => expect(db.saved).toEqual([{ capability: 'stage.comment', team: 'd1', reach: 'all' }]))
  })

  it('keeps a tick not saved yet when somebody else saves another', async () => {
    const user = userEvent.setup()
    const client = show()
    await user.click(await screen.findByRole('checkbox', { name: 'Worship: Add' }))
    db.access = [{ department_id: 'd1', can_add: false, can_edit: true, can_delete: false, can_comment: false, can_templates: false }]
    await client.invalidateQueries()
    await waitFor(() => expect(screen.getByRole('checkbox', { name: 'Worship: Edit' })).toBeChecked())
    expect(screen.getByRole('checkbox', { name: 'Worship: Add' })).toBeChecked()
    await user.click(screen.getByRole('button', { name: 'Save who may draw' }))
    await waitFor(() => expect(db.saved).toEqual([{ capability: 'stage.add', team: 'd1', reach: 'all' }]))
  })

  it('shows a template ask with who and how big, and answers it', async () => {
    const user = userEvent.setup()
    show()
    expect(await screen.findByText('Full band')).toBeInTheDocument()
    expect(screen.getByText(/3 blocks · Rohit K/)).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Approve' }))
    await waitFor(() => expect(db.decided).toEqual([{ id: 'r1', approve: true }]))
  })

  it('sets the clear day and hour, with Never on offer', async () => {
    const user = userEvent.setup()
    show()
    await user.click(await screen.findByRole('combobox', { name: 'Day stage layouts clear' }))
    await user.click(await screen.findByRole('option', { name: 'Wednesday' }))
    await user.click(screen.getByRole('combobox', { name: 'Hour stage layouts clear' }))
    await user.click(await screen.findByRole('option', { name: '04:00' }))
    await user.click(screen.getByRole('button', { name: 'Save settings' }))
    await waitFor(() => expect(settingsRow.writes).toEqual([{ stage_clear_dow: 3, stage_clear_hour: 4 }]))
    await user.click(screen.getByRole('combobox', { name: 'Day stage layouts clear' }))
    await user.click(await screen.findByRole('option', { name: 'Never' }))
    expect(screen.queryByRole('combobox', { name: 'Hour stage layouts clear' })).toBeNull()
  })

  it('lists the areas and adds one', async () => {
    const user = userEvent.setup()
    show()
    expect(await screen.findByRole('textbox', { name: 'Stage: Name' })).toHaveValue('Stage')
    await user.type(screen.getByRole('textbox', { name: 'New area name' }), 'Foyer')
    await user.click(screen.getByRole('button', { name: 'Add area' }))
    await waitFor(() => expect(db.areas).toEqual([{ name: 'Foyer', width: 1200, height: 700, top_label: 'Back', bottom_label: 'Front' }]))
  })
})
