import { useRef, useState, type PointerEvent } from 'react'
import { ActionButton } from './Surface'
import { SIGNATURE_PAD } from '../lib/guestForm'

/**
 * A line to sign on (0367): the paper form ends "Signature:", so the form
 * on the phone has one too, signed with a finger, a pen or a mouse.
 *
 * What is kept is the pen's path and nothing else ("M10 20 L30 40"), in
 * the pad's own units whatever size it is drawn at: no picture to upload,
 * nothing that can carry anything but lines, and the database refuses a
 * path that is not one. It is beside the typed name, never instead of it:
 * somebody who cannot draw one can still send the form.
 */

const { width: W, height: H, most: MOST } = SIGNATURE_PAD

const strokeProps = { fill: 'none', stroke: 'currentColor', strokeWidth: 2.5, strokeLinecap: 'round', strokeLinejoin: 'round' } as const

export function SignaturePad({ value, onChange, label }: { value: string; onChange: (path: string) => void; label: string }) {
  const pad = useRef<SVGSVGElement>(null)
  const [drawing, setDrawing] = useState(false)
  // Where the pen last was, in the pad's units: a point is added once it has moved.
  const last = useRef<{ x: number; y: number } | null>(null)

  const spot = (e: PointerEvent<SVGSVGElement>) => {
    const box = pad.current!.getBoundingClientRect()
    const clamp = (n: number, most: number) => (Number.isFinite(n) ? Math.max(0, Math.min(most, Math.round(n))) : 0)
    return { x: clamp(((e.clientX - box.left) / (box.width || 1)) * W, W), y: clamp(((e.clientY - box.top) / (box.height || 1)) * H, H) }
  }

  const down = (e: PointerEvent<SVGSVGElement>) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return
    e.preventDefault()
    pad.current?.setPointerCapture?.(e.pointerId)
    const at = spot(e)
    last.current = at
    setDrawing(true)
    // A touch with no travel is still a mark: the dot of an i.
    const next = `${value ? `${value} ` : ''}M${at.x} ${at.y} L${at.x} ${at.y}`
    if (next.length <= MOST) onChange(next)
  }

  const move = (e: PointerEvent<SVGSVGElement>) => {
    if (!drawing || !last.current) return
    const at = spot(e)
    if (Math.abs(at.x - last.current.x) + Math.abs(at.y - last.current.y) < 3) return
    last.current = at
    const next = `${value} L${at.x} ${at.y}`
    if (next.length <= MOST) onChange(next)
  }

  const up = () => {
    setDrawing(false)
    last.current = null
  }

  return (
    <div className="flex flex-col gap-1.5">
      <div className="relative rounded-[var(--radius-chip)] bg-raised hairline">
        <svg
          ref={pad}
          role="img"
          aria-label={value ? `${label}: signed` : `${label}: not signed yet`}
          viewBox={`0 0 ${W} ${H}`}
          className="block h-36 w-full cursor-crosshair touch-none select-none text-on-surface sm:h-40"
          preserveAspectRatio="none"
          onPointerDown={down}
          onPointerMove={move}
          onPointerUp={up}
          onPointerCancel={up}
        >
          <line x1="24" y1={H - 34} x2={W - 24} y2={H - 34} stroke="currentColor" strokeOpacity="0.25" strokeWidth="1" vectorEffect="non-scaling-stroke" />
          {value && <path d={value} {...strokeProps} vectorEffect="non-scaling-stroke" />}
        </svg>
        {!value && <span className="pointer-events-none absolute inset-x-0 top-1/2 -translate-y-1/2 text-center text-body-sm text-on-surface-faint">Sign here with your finger or mouse</span>}
      </div>
      {value && (
        <div>
          <ActionButton tone="ghost" size="sm" onClick={() => onChange('')}>
            Clear and sign again
          </ActionButton>
        </div>
      )}
    </div>
  )
}

/** A signature as it was drawn, read back on the visit's card. */
export function SignatureMark({ path, label }: { path: string; label: string }) {
  return (
    <svg role="img" aria-label={label} viewBox={`0 0 ${W} ${H}`} className="block h-20 w-full max-w-xs rounded-[var(--radius-chip)] bg-raised text-on-surface hairline">
      <path d={path} {...strokeProps} />
    </svg>
  )
}
