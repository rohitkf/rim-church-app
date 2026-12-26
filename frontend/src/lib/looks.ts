/**
 * The three things that may be chosen about how the app looks, beside light
 * and dark (looks.css draws them all):
 *
 *   a colour   each person's own, this browser's; Season turns with the season
 *   a season   each person's own, this browser's; Auto follows the calendar
 *   a look     the church's, and the Owner's alone to set (0414)
 *
 * Each is an attribute on <html>. Blue, Off and Classic set none, so
 * somebody who chooses nothing but those has the app index.css draws.
 */
export const PALETTES = [
  { value: 'blue', label: 'Blue' },
  { value: 'frost', label: 'Frost' },
  { value: 'violet', label: 'Violet' },
  { value: 'rose', label: 'Rose' },
  { value: 'ocean', label: 'Ocean' },
  { value: 'bronze', label: 'Bronze' },
  { value: 'graphite', label: 'Graphite' },
] as const
export type Palette = (typeof PALETTES)[number]['value']
export type PaletteChoice = Palette | 'season'
export const PALETTE_CHOICES: { value: PaletteChoice; label: string }[] = [{ value: 'season', label: 'Season' }, ...PALETTES]

export type Season = 'winter' | 'spring' | 'summer' | 'autumn'
export type SeasonChoice = Season | 'auto' | 'off'
const SEASON_PALETTE: Record<Season, Palette> = { winter: 'frost', spring: 'rose', summer: 'ocean', autumn: 'bronze' }
export const SEASON_CHOICES: { value: SeasonChoice; label: string }[] = [
  { value: 'auto', label: 'Auto' },
  { value: 'spring', label: 'Spring' },
  { value: 'summer', label: 'Summer' },
  { value: 'autumn', label: 'Autumn' },
  { value: 'winter', label: 'Winter' },
  { value: 'off', label: 'Off' },
]

export const LOOKS = [
  { value: 'classic', label: 'Classic', blurb: 'The app as it has always looked.' },
  { value: 'glass', label: 'Glass', blurb: 'Clear panes over soft light, after Apple’s Liquid Glass.' },
  { value: 'expressive', label: 'Expressive', blurb: 'Big, round and full of colour, after Google’s Material 3 Expressive.' },
  { value: 'crisp', label: 'Crisp', blurb: 'Fine lines and small corners, after shadcn/ui.' },
] as const
export type Look = (typeof LOOKS)[number]['value']

export interface LookChoices {
  palette: PaletteChoice
  season: SeasonChoice
  look: Look
}
export const PLAIN: LookChoices = { palette: 'season', season: 'auto', look: 'classic' }

const KEYS: Record<keyof LookChoices, string> = { palette: 'rim-palette', season: 'rim-season', look: 'rim-look' }
const ALLOWED: Record<keyof LookChoices, readonly string[]> = {
  palette: PALETTE_CHOICES.map((p) => p.value),
  season: SEASON_CHOICES.map((s) => s.value),
  look: LOOKS.map((l) => l.value),
}

export function isLook(value: unknown): value is Look {
  return typeof value === 'string' && ALLOWED.look.includes(value)
}

/** Reading storage can throw (lib/theme); anything unexpected is the plain answer. */
export function readLookChoices(): LookChoices {
  const read = <K extends keyof LookChoices>(key: K): LookChoices[K] => {
    try {
      const stored = window.localStorage.getItem(KEYS[key])
      if (stored && ALLOWED[key].includes(stored)) return stored as LookChoices[K]
    } catch {
      // ignore — unreadable storage just means "no preference"
    }
    return PLAIN[key]
  }
  return { palette: read('palette'), season: read('season'), look: read('look') }
}

export function writeLookChoice(key: keyof LookChoices, value: string) {
  try {
    window.localStorage.setItem(KEYS[key], value)
  } catch {
    // ignore — the choice still holds for this session
  }
}

/** The season a day is in, as the north counts them: December to February is winter. */
export function seasonOn(day: Date): Season {
  return (['winter', 'spring', 'summer', 'autumn'] as const)[Math.floor(((day.getMonth() + 1) % 12) / 3)]
}

/** The season on the screen, or none. */
export function seasonShown(choice: SeasonChoice, today = new Date()): Season | null {
  if (choice === 'off') return null
  return choice === 'auto' ? seasonOn(today) : choice
}

/** The colour on the screen: the season's own unless one was picked, and blue with the season off. */
export function paletteShown({ palette, season }: Pick<LookChoices, 'palette' | 'season'>, today = new Date()): Palette {
  if (palette !== 'season') return palette
  const shown = seasonShown(season, today)
  return shown ? SEASON_PALETTE[shown] : 'blue'
}

/** Stamp the choices on <html>, which is what looks.css keys off. */
export function applyLooks({ palette, season, look }: LookChoices, today = new Date()) {
  const { dataset } = document.documentElement
  const set = (key: string, value: string | null) => {
    if (value) dataset[key] = value
    else delete dataset[key]
  }
  const colour = paletteShown({ palette, season }, today)
  set('palette', colour === 'blue' ? null : colour)
  set('season', seasonShown(season, today))
  set('look', look === 'classic' ? null : look)
}
