/**
 * The three things that may be chosen about how the app looks, beside light
 * and dark (looks.css draws them all):
 *
 *   a colour   each person's own, this browser's; Season turns with the season
 *   a season   each person's own, this browser's; Auto follows the calendar
 *   a look     each person's own, this browser's; until they choose one, the
 *              church's, which is the Owner's alone to set (0414, 0419)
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
/** The looks drawn in a colour of their own, which has the look's name. The rest are drawn in blue. */
export const LOOK_PALETTES = ['focus', 'hearth', 'aurora', 'paper', 'studio'] as const
type LookPalette = (typeof LOOK_PALETTES)[number]
export type Palette = (typeof PALETTES)[number]['value'] | LookPalette
export type PaletteChoice = (typeof PALETTES)[number]['value'] | 'season' | 'look'
export const PALETTE_CHOICES: { value: PaletteChoice; label: string }[] = [{ value: 'season', label: 'Season' }, { value: 'look', label: 'Look' }, ...PALETTES]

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
  { value: 'focus', label: 'Focus', blurb: 'Compact, quiet and exact, after Linear.' },
  { value: 'hearth', label: 'Hearth', blurb: 'Warm, soft and roomy, after Airbnb.' },
  { value: 'aurora', label: 'Aurora', blurb: 'Light titles under a wash of colour, after Stripe.' },
  { value: 'paper', label: 'Paper', blurb: 'One warm page and plain words, after Notion.' },
  { value: 'studio', label: 'Studio', blurb: 'Bold titles on layers of charcoal, after Spotify.' },
] as const
export type Look = (typeof LOOKS)[number]['value']

export interface LookChoices {
  palette: PaletteChoice
  season: SeasonChoice
  /** The church's look, as last heard. */
  look: Look
  /** The look this person chose for themselves; none follows the church's. */
  own: Look | null
  /** The colour they had before a look came in its own, to go back to. */
  before: PaletteChoice | null
}
export const PLAIN: LookChoices = { palette: 'season', season: 'auto', look: 'classic', own: null, before: null }

const KEYS: Record<keyof LookChoices, string> = { palette: 'rim-palette', season: 'rim-season', look: 'rim-look', own: 'rim-own-look', before: 'rim-palette-before' }
const ALLOWED: Record<keyof LookChoices, readonly string[]> = {
  palette: PALETTE_CHOICES.map((p) => p.value),
  season: SEASON_CHOICES.map((s) => s.value),
  look: LOOKS.map((l) => l.value),
  own: LOOKS.map((l) => l.value),
  before: PALETTE_CHOICES.map((p) => p.value),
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
  return { palette: read('palette'), season: read('season'), look: read('look'), own: read('own'), before: read('before') }
}

export function writeLookChoice(key: keyof LookChoices, value: string | null) {
  try {
    if (value === null) window.localStorage.removeItem(KEYS[key])
    else window.localStorage.setItem(KEYS[key], value)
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

/** The look on the screen: a person's own before the church's. */
export function lookShown({ look, own }: Pick<LookChoices, 'look' | 'own'>): Look {
  return own ?? look
}

/** The colour a look is drawn in when nobody has said otherwise. */
export function looksOwnColour(look: Look): Palette {
  return LOOK_PALETTES.find((p) => p === look) ?? 'blue'
}

/** The colour on the screen: the season's or the look's own unless one was picked, and blue with the season off. */
export function paletteShown({ palette, season, look, own }: Omit<LookChoices, 'before'>, today = new Date()): Palette {
  if (palette === 'look') return looksOwnColour(lookShown({ look, own }))
  if (palette !== 'season') return palette
  const shown = seasonShown(season, today)
  return shown ? SEASON_PALETTE[shown] : 'blue'
}

/** What wearing a look for oneself does: one with a colour of its own comes in it, and any other gives back the colour from before. */
export function withLook(choices: LookChoices, own: Look | null): LookChoices {
  const { palette, before } = choices
  if (own && looksOwnColour(own) !== 'blue') return palette === 'look' ? { ...choices, own } : { ...choices, own, palette: 'look', before: palette }
  return palette === 'look' && before ? { ...choices, own, palette: before, before: null } : { ...choices, own }
}

/** Stamp the choices on <html>, which is what looks.css keys off. */
export function applyLooks(choices: LookChoices, today = new Date()) {
  const { dataset } = document.documentElement
  const set = (key: string, value: string | null) => {
    if (value) dataset[key] = value
    else delete dataset[key]
  }
  const colour = paletteShown(choices, today)
  const look = lookShown(choices)
  set('palette', colour === 'blue' ? null : colour)
  set('season', seasonShown(choices.season, today))
  set('look', look === 'classic' ? null : look)
}
