import { useState } from 'react'
import { serviceSheetPage, type ServiceSheet } from '../lib/serviceSheet'
import { ExportSheetDialog } from './ExportSheetDialog'

/**
 * The running order as a file to keep or send on — the shared export
 * dialog, handed the running-order sheet. The filename comes from the
 * service, not from the database's id.
 *
 * When the service shows teams' rotas under its running order (0406), the
 * dialog asks whether they go on the sheet too: the Owner, "i should be
 * asked when exporting if i wanna include those info as well". Ticked to
 * start, because they were chosen to be read.
 */
export function ExportServiceDialog({ sheet, onClose }: { sheet: ServiceSheet; onClose: () => void }) {
  const rotas = sheet.rotas ?? []
  const [withRotas, setWithRotas] = useState(true)
  const sent: ServiceSheet = { ...sheet, rotas: withRotas ? rotas : [] }
  return (
    <ExportSheetDialog
      title="Export the running order"
      blurb={`${sheet.serviceType} · ${sheet.date} · ${sheet.sessions.length} ${sheet.sessions.length === 1 ? 'session' : 'sessions'}`}
      stem={`${sheet.date}-${sheet.serviceType}`}
      build={(theme, fit) => serviceSheetPage(sent, fit, theme)}
      onClose={onClose}
    >
      {rotas.length > 0 && (
        <label className="mt-4 flex items-start gap-3 rounded-[var(--radius-row)] bg-raised px-4 py-3 hairline text-body-sm text-on-surface">
          <input
            type="checkbox"
            className="mt-0.5"
            checked={withRotas}
            onChange={(e) => setWithRotas(e.target.checked)}
          />
          <span>
            <span className="block font-medium">Include the team rotas</span>
            <span className="block text-label-sm text-on-surface-variant">{rotas.map((r) => r.team).join(', ')}, under the running order.</span>
          </span>
        </label>
      )}
    </ExportSheetDialog>
  )
}
