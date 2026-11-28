/*
 * What rises behind the Dashboard's birthdays and anniversaries, and how
 * (components/FloatingCelebration).
 */

/** Where each one rises, how big, how slowly, and how far into its climb it starts. */
export const FLIGHTS = [
  { left: 6, size: 1.35, secs: 17, delay: -3, sway: 10 },
  { left: 19, size: 1.05, secs: 22, delay: -14, sway: -8 },
  { left: 31, size: 1.5, secs: 19, delay: -9, sway: 12 },
  { left: 44, size: 1.15, secs: 24, delay: -19, sway: -10 },
  { left: 57, size: 1.4, secs: 18, delay: -6, sway: 9 },
  { left: 69, size: 1.0, secs: 21, delay: -16, sway: -12 },
  { left: 81, size: 1.3, secs: 16, delay: -11, sway: 8 },
  { left: 92, size: 1.1, secs: 23, delay: -1, sway: -9 },
  { left: 13, size: 1.2, secs: 20, delay: -21, sway: 11 },
  { left: 63, size: 1.25, secs: 25, delay: -4, sway: -11 },
] as const

/** What rises: balloons and cakes for a birthday, hearts for an anniversary, in turn when there are both. */
/**
 * The burst across the whole page when somebody wishes (0342): many more,
 * quicker, from the bottom of the screen to past its top, once. Spread
 * evenly across the width with a little of each one's own in where and
 * when, so it reads as a handful thrown up and not a grid.
 */
export const BURST = Array.from({ length: 28 }, (_, i) => {
  const wobble = [0.3, -0.7, 0.9, -0.2, 0.5, -0.9, 0.1, 0.7, -0.4][i % 9]
  return {
    left: Math.max(2, Math.min(98, ((i + 0.5) / 28) * 100 + wobble * 3)),
    size: 1.6 + ((i * 7) % 5) * 0.35,
    secs: 2.2 + ((i * 5) % 7) * 0.22,
    delay: ((i * 3) % 8) * 0.07,
    drift: [-40, 30, -18, 44, -30, 12, 36, -8][i % 8],
  }
})

/** How long the burst takes, its slowest one included: then it is taken away. */
export const BURST_MS = Math.ceil(Math.max(...BURST.map((b) => (b.secs + b.delay) * 1000))) + 100

export function burstGlyphs(kind: 'birthday' | 'anniversary'): string[] {
  return BURST.map((_, i) => (kind === 'anniversary' ? '❣️' : i % 2 ? '🎂' : '🎈'))
}

export function celebrationGlyphs(birthdays: boolean, anniversaries: boolean): string[] {
  const birthday = ['🎈', '🎂']
  const anniversary = ['❣️']
  return FLIGHTS.map((_, i) => {
    if (birthdays && anniversaries) return i % 3 === 2 ? anniversary[0] : birthday[i % 2]
    if (birthdays) return birthday[i % 2]
    if (anniversaries) return anniversary[0]
    return ''
  }).filter(Boolean)
}
