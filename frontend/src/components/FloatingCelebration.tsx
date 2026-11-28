/**
 * Balloons and cakes rising behind the birthdays, hearts behind the
 * anniversaries, for as long as the card is on the Dashboard.
 *
 * The Owner, 28 November 2026: "for birthdays shown in dashboard let's
 * have like 🎈 or 🎂 floating endlessly. And for wedding anniversaries,
 * let's have ❣️. Just like we have that galaxy particle effect showing
 * events for the day." So it is built the way the galaxy is (index.css):
 * a layer behind the card that nothing can press, each thing in it on a
 * rate of its own, so nothing rises with anything else and it reads as a
 * few balloons let go rather than a pattern going round.
 *
 * Faint, so the names in front of it are what is read; nothing at all for
 * somebody whose phone asks for less motion; and the church can switch it
 * off (Settings › Page by Page › Dashboard, under birthdays and
 * anniversaries).
 */

import { FLIGHTS, celebrationGlyphs } from '../lib/celebrationGlyphs'

export function FloatingCelebration({ birthdays, anniversaries }: { birthdays: boolean; anniversaries: boolean }) {
  const glyphs = celebrationGlyphs(birthdays, anniversaries)
  if (glyphs.length === 0) return null
  return (
    <span
      aria-hidden="true"
      data-defects-ok="decoration that rises behind the card on purpose"
      className="celebration-sky pointer-events-none absolute inset-0 -z-10 overflow-hidden motion-reduce:hidden"
    >
      {glyphs.map((glyph, i) => {
        const f = FLIGHTS[i]
        return (
          <span
            key={i}
            className="celebration-rise"
            style={{ left: `${f.left}%`, animationDuration: `${f.secs}s`, animationDelay: `${f.delay}s` }}
          >
            <span
              className="celebration-sway"
              style={{ fontSize: `${f.size}rem`, animationDuration: `${(f.secs / 4).toFixed(1)}s`, ['--sway' as string]: `${f.sway}px` }}
            >
              {glyph}
            </span>
          </span>
        )
      })}
    </span>
  )
}
