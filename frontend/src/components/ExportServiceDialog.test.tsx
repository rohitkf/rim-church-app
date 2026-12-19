import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { ServiceSheet } from '../lib/serviceSheet'

const { built } = vi.hoisted(() => ({ built: [] as ServiceSheet[] }))
vi.mock('./ExportSheetDialog', () => ({
  ExportSheetDialog: ({ build, children }: { build: (t: string, f: string) => unknown; children?: React.ReactNode }) => (
    <div>
      {children}
      <button type="button" onClick={() => build('dark', 'page')}>PDF</button>
    </div>
  ),
}))
vi.mock('../lib/serviceSheet', () => ({ serviceSheetPage: (sheet: ServiceSheet) => built.push(sheet) }))

import { ExportServiceDialog } from './ExportServiceDialog'

const sheet = (rotas: ServiceSheet['rotas']): ServiceSheet => ({
  serviceType: 'English Service',
  date: '2026-12-20',
  sessions: [],
  totalLabel: '1h',
  windowLabel: null,
  printedOn: 'today',
  rotas,
})

describe('exporting a running order with teams’ rotas (0406)', () => {
  it('asks whether to include them, ticked to start, and leaves them off when unticked', async () => {
    const user = userEvent.setup()
    render(<ExportServiceDialog sheet={sheet([{ team: 'Worship', lines: [] }, { team: 'Media', lines: [] }])} onClose={() => {}} />)
    const ask = screen.getByRole('checkbox', { name: /Include the team rotas/ })
    expect(ask).toBeChecked()
    expect(screen.getByText('Worship, Media, under the running order.')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'PDF' }))
    expect(built.at(-1)?.rotas).toHaveLength(2)
    await user.click(ask)
    await user.click(screen.getByRole('button', { name: 'PDF' }))
    expect(built.at(-1)?.rotas).toEqual([])
  })

  it('asks nothing when the service shows no rotas', () => {
    render(<ExportServiceDialog sheet={sheet([])} onClose={() => {}} />)
    expect(screen.queryByRole('checkbox')).toBeNull()
  })
})
