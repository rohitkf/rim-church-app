import { describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { SignatureMark, SignaturePad } from './SignaturePad'

/*
 * A line to sign on (0367). What is kept is the pen's path and nothing
 * else: the database refuses anything that is not "M x y L x y …" on the
 * pad, so the pad must never hand over anything else.
 */
const PEN_PATH = /^M\d{1,3} \d{1,3}( [ML]\d{1,3} \d{1,3})*$/

describe('the signature pad', () => {
  it('says it is not signed, and where to sign', () => {
    render(<SignaturePad label="Your signature" value="" onChange={() => {}} />)
    expect(screen.getByRole('img', { name: 'Your signature: not signed yet' })).toBeInTheDocument()
    expect(screen.getByText('Sign here with your finger or mouse')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Clear and sign again' })).toBeNull()
  })

  it('starts a stroke where the pen comes down, as a path the database will take', () => {
    const onChange = vi.fn()
    render(<SignaturePad label="Your signature" value="" onChange={onChange} />)
    fireEvent.pointerDown(screen.getByRole('img'), { clientX: 12, clientY: 30, button: 0, pointerId: 1 })
    expect(onChange).toHaveBeenCalledTimes(1)
    expect(onChange.mock.calls[0][0]).toMatch(PEN_PATH)
  })

  it('adds a second stroke after the first, and never anything but a pen path', () => {
    const onChange = vi.fn()
    render(<SignaturePad label="Your signature" value="M10 20 L30 40" onChange={onChange} />)
    fireEvent.pointerDown(screen.getByRole('img'), { clientX: 5, clientY: 5, button: 0, pointerId: 1 })
    const next = onChange.mock.calls[0][0] as string
    expect(next.startsWith('M10 20 L30 40 M')).toBe(true)
    expect(next).toMatch(PEN_PATH)
  })

  it('stops taking ink when the path is as long as the database will keep', () => {
    const onChange = vi.fn()
    const full = `M1 1${' L1 1'.repeat(2399)}`
    render(<SignaturePad label="Your signature" value={full} onChange={onChange} />)
    fireEvent.pointerDown(screen.getByRole('img'), { clientX: 5, clientY: 5, button: 0, pointerId: 1 })
    expect(onChange).not.toHaveBeenCalled()
  })

  it('says it is signed, and clears on asking', async () => {
    const onChange = vi.fn()
    render(<SignaturePad label="Your signature" value="M10 20 L30 40" onChange={onChange} />)
    expect(screen.getByRole('img', { name: 'Your signature: signed' })).toBeInTheDocument()
    await userEvent.setup().click(screen.getByRole('button', { name: 'Clear and sign again' }))
    expect(onChange).toHaveBeenCalledWith('')
  })
})

describe('a signature read back', () => {
  it('draws the path it was given, under its name', () => {
    render(<SignatureMark path="M10 20 L30 40" label="Signed by hand: Godlee Cherian" />)
    expect(screen.getByRole('img', { name: 'Signed by hand: Godlee Cherian' }).querySelector('path')?.getAttribute('d')).toBe('M10 20 L30 40')
  })
})
