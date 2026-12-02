import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { ClaimPdfPreview } from './ClaimPdfPreview'

/*
 * A claim's PDF, looked at before it is downloaded (0361): its pages, drawn
 * as pictures; Download PDF saves those same bytes; and a PDF that cannot
 * be had says so.
 */

const pdf = vi.hoisted(() => ({ fail: false, saved: [] as { name: string; type: string }[] }))
vi.mock('../lib/expenses', () => ({
  fetchClaimPdf: () => (pdf.fail ? Promise.reject(new Error('That claim cannot be downloaded.')) : Promise.resolve(new Uint8Array([37, 80, 68, 70]))),
  claimPdfFileName: (n: number) => `Expense claim ${n}.pdf`,
}))
vi.mock('../lib/pdfPages', () => ({
  pdfPagesAsImages: () => Promise.resolve([new Blob(['a']), new Blob(['b']), new Blob(['c'])]),
}))
vi.mock('../lib/downloadFile', () => ({
  downloadFile: (_bytes: Uint8Array, name: string, type: string) => pdf.saved.push({ name, type }),
}))
vi.mock('../auth/AuthContext', () => ({ useAuth: () => ({ isAdmin: false }) }))

let n = 0
URL.createObjectURL = () => `blob:page-${++n}`
URL.revokeObjectURL = () => {}

describe('the PDF preview', () => {
  it('shows each page, and downloads the same PDF', async () => {
    pdf.fail = false
    const onClose = vi.fn()
    render(<ClaimPdfPreview claimId="c1" number={31} onClose={onClose} />)
    expect(screen.getByRole('status', { name: 'Drawing the PDF' })).toBeInTheDocument()
    expect(await screen.findByRole('img', { name: 'Page 1 of 3' })).toBeInTheDocument()
    expect(screen.getAllByRole('img')).toHaveLength(3)
    expect(screen.getByText('3 pages, as it is emailed and downloaded.')).toBeInTheDocument()
    const user = userEvent.setup()
    await user.click(screen.getByRole('button', { name: 'Download PDF' }))
    expect(pdf.saved).toEqual([{ name: 'Expense claim 31.pdf', type: 'application/pdf' }])
    await user.click(screen.getByRole('button', { name: 'Close' }))
    expect(onClose).toHaveBeenCalled()
  })

  it('says so when the PDF cannot be had, and offers no download', async () => {
    pdf.fail = true
    render(<ClaimPdfPreview claimId="c1" number={31} onClose={() => {}} />)
    expect(await screen.findByRole('alert')).toHaveTextContent('The PDF could not be shown. Try again in a moment.')
    expect(screen.getByRole('button', { name: 'Download PDF' })).toBeDisabled()
  })
})
