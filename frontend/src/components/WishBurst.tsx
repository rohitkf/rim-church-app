import { useEffect } from 'react'
import { createPortal } from 'react-dom'
import { BURST, BURST_MS, burstGlyphs } from '../lib/celebrationGlyphs'

/**
 * Balloons and cakes, or hearts, thrown up across the whole page once,
 * when somebody presses Wish (0342). The Owner: "The animation should then
 * fill the whole page (once) when they press the wish."
 *
 * Over everything and touching nothing: it lies on top of the page, takes
 * no presses, a screen reader does not hear it, and it takes itself away
 * when the last one is past the top. For somebody whose phone asks for
 * less motion it is not drawn at all: the button saying "Wished" is the
 * answer, and nothing is said only by moving.
 */
export function WishBurst({ kind, onDone }: { kind: 'birthday' | 'anniversary'; onDone: () => void }) {
  const still = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  useEffect(() => {
    const done = setTimeout(onDone, still ? 0 : BURST_MS)
    return () => clearTimeout(done)
  }, [onDone, still])
  if (still || typeof document === 'undefined') return null
  const glyphs = burstGlyphs(kind)
  return createPortal(
    <div aria-hidden="true" data-defects-ok="a burst across the page on purpose, gone in three seconds" className="pointer-events-none fixed inset-0 z-[90] overflow-hidden">
      {BURST.map((b, i) => (
        <span
          key={i}
          className="wish-burst"
          style={{
            left: `${b.left}%`,
            fontSize: `${b.size}rem`,
            animationDuration: `${b.secs}s`,
            animationDelay: `${b.delay}s`,
            ['--drift' as string]: `${b.drift}px`,
          }}
        >
          {glyphs[i]}
        </span>
      ))}
    </div>,
    document.body,
  )
}
