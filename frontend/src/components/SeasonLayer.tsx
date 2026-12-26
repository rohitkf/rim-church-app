import { useEffect, type CSSProperties, type ReactNode } from 'react'
import { seasonShown, type Season } from '../lib/looks'
import { lookAgain, useChurchLook, useLookChoices } from '../lib/useLooks'

/** One shape a season, on a 24 square, drawn in the season's own ink. */
const SHAPES: Record<Season, ReactNode> = {
  winter: (
    <path
      d="M12 2v20M3.3 7l17.4 10M20.7 7 3.3 17M12 6l-2.5-2M12 6l2.5-2M12 18l-2.5 2M12 18l2.5 2"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      fill="none"
    />
  ),
  spring: (
    <g fill="currentColor">
      <g opacity="0.72">
        {[0, 72, 144, 216, 288].map((turn) => (
          <ellipse key={turn} cx="12" cy="5.8" rx="3.5" ry="4.8" transform={`rotate(${turn} 12 12)`} />
        ))}
      </g>
      <circle cx="12" cy="12" r="2.8" />
    </g>
  ),
  summer: <circle cx="12" cy="12" r="6" fill="currentColor" />,
  autumn: (
    <path d="M12 1.5c1 3 2.5 4 4 3.5-.3 2 .4 3 3.5 3.5-1.5 1.5-2 2.5-1 4.5-2.5.5-4 1.5-5.5 4.500V22h-2v-4.500C9.5 14.5 8 13.5 5.5 13c1-2 .5-3-1-4.500C7.6 8 8.3 7 8 5c1.5.5 3-.5 4-3.500Z" fill="currentColor" />
  ),
}

/**
 * Where each fleck is: across (%), size (px), how long it takes to fall (s),
 * how far into the fall it starts (s), how far it sways (px), how faint, and
 * where it rests (%) for somebody who has asked for less motion. Written out
 * rather than random, so a screen is the same screen twice.
 */
const FLECKS: [number, number, number, number, number, number, number][] = [
  [4, 14, 34, 3, 14, 0.5, 12],
  [13, 9, 46, 30, 20, 0.35, 58],
  [22, 18, 40, 18, 16, 0.4, 84],
  [31, 10, 52, 44, 24, 0.3, 30],
  [42, 12, 38, 9, 18, 0.4, 70],
  [51, 8, 50, 25, 22, 0.3, 8],
  [60, 16, 44, 36, 14, 0.4, 46],
  [69, 10, 36, 14, 20, 0.35, 90],
  [78, 13, 48, 5, 18, 0.45, 22],
  [87, 9, 42, 28, 24, 0.35, 64],
  [95, 17, 54, 40, 12, 0.45, 38],
]

/** The season, drifting behind the page. Decoration: nothing to press and nothing read aloud. */
export function SeasonLayer({ season }: { season: Season }) {
  return (
    <div aria-hidden="true" data-motif={season} className="season-layer">
      {FLECKS.map(([x, size, fall, into, sway, fade, y]) => (
        <span
          key={x}
          className="season-fleck"
          style={{ '--x': `${x}%`, '--size': `${size}px`, '--fall': `${fall}s`, '--start': `-${into}s`, '--sway': `${sway}px`, '--fade': fade, '--y': `${y}%` } as CSSProperties}
        >
          <svg viewBox="0 0 24 24">{SHAPES[season]}</svg>
        </span>
      ))}
    </div>
  )
}

/**
 * What the app is wearing, for every page at once: asks for the church's
 * look, and draws the season. Mounted once, in App. An app left open is
 * looked at again when somebody comes back to it, so Auto turns with the
 * calendar and not with the next reload.
 */
export function AppLook() {
  useChurchLook()
  const { season } = useLookChoices()
  useEffect(() => {
    const again = () => {
      if (document.visibilityState === 'visible') lookAgain()
    }
    document.addEventListener('visibilitychange', again)
    return () => document.removeEventListener('visibilitychange', again)
  }, [])
  const shown = seasonShown(season)
  return shown ? <SeasonLayer season={shown} /> : null
}
