import { beforeEach, describe, expect, it } from 'vitest'
import indexCss from '../index.css?raw'
import looksCss from '../looks.css?raw'
import { applyLooks, isLook, LOOK_PALETTES, LOOKS, lookShown, PALETTES, paletteShown, PLAIN, readLookChoices, seasonOn, seasonShown, writeLookChoice } from './looks'

beforeEach(() => localStorage.clear())

describe('the season on the screen', () => {
  it('turns on the first of December, March, June and September', () => {
    const on = (month: number, day: number) => seasonOn(new Date(2027, month - 1, day))
    expect([on(11, 30), on(12, 1), on(1, 15), on(2, 28)]).toEqual(['autumn', 'winter', 'winter', 'winter'])
    expect([on(3, 1), on(5, 31), on(6, 1), on(8, 31), on(9, 1)]).toEqual(['spring', 'spring', 'summer', 'summer', 'autumn'])
  })

  it('is the one chosen, the calendar’s on Auto, and none when off', () => {
    const july = new Date(2027, 6, 1)
    expect(seasonShown('winter', july)).toBe('winter')
    expect(seasonShown('auto', july)).toBe('summer')
    expect(seasonShown('off', july)).toBeNull()
  })
})

describe('the colour on the screen', () => {
  it('turns with the season, whether the calendar or somebody chose it', () => {
    const inMonth = (month: number) => paletteShown({ ...PLAIN, palette: 'season', season: 'auto' }, new Date(2027, month - 1, 15))
    expect([inMonth(1), inMonth(4), inMonth(7), inMonth(10)]).toEqual(['frost', 'rose', 'ocean', 'bronze'])
    expect(paletteShown({ ...PLAIN, palette: 'season', season: 'spring' }, new Date(2027, 0, 1))).toBe('rose')
  })

  it('is blue with the season off, and a colour somebody picked stays all year', () => {
    expect(paletteShown({ ...PLAIN, palette: 'season', season: 'off' })).toBe('blue')
    expect(paletteShown({ ...PLAIN, palette: 'blue', season: 'autumn' })).toBe('blue')
    applyLooks({ ...PLAIN, palette: 'season', season: 'autumn' })
    expect(document.documentElement.dataset.palette).toBe('bronze')
  })

  it('on Look is the look’s own, and blue for a look that has none', () => {
    expect(LOOKS.map((l) => paletteShown({ ...PLAIN, palette: 'look', look: l.value }))).toEqual(['blue', 'blue', 'blue', 'blue', ...LOOK_PALETTES])
    expect(paletteShown({ ...PLAIN, palette: 'look', look: 'hearth', own: 'studio' })).toBe('studio')
    expect(paletteShown({ ...PLAIN, palette: 'season', season: 'winter', own: 'studio' })).toBe('frost')
  })
})

describe('the choices', () => {
  it('are kept in the browser, and anything unreadable is the plain answer', () => {
    expect(readLookChoices()).toEqual({ palette: 'season', season: 'auto', look: 'classic', own: null, before: null })
    writeLookChoice('palette', 'rose')
    writeLookChoice('season', 'off')
    localStorage.setItem('rim-look', 'neon')
    expect(readLookChoices()).toEqual({ palette: 'rose', season: 'off', look: 'classic', own: null, before: null })
    expect([isLook('glass'), isLook('neon'), isLook(null)]).toEqual([true, false, false])
  })

  it('put a person’s own look before the church’s, and give the church’s back', () => {
    writeLookChoice('look', 'glass')
    writeLookChoice('own', 'paper')
    expect(lookShown(readLookChoices())).toBe('paper')
    applyLooks(readLookChoices())
    expect(document.documentElement.dataset.look).toBe('paper')
    writeLookChoice('own', null)
    expect(localStorage.getItem('rim-own-look')).toBeNull()
    expect(lookShown(readLookChoices())).toBe('glass')
  })

  it('are stamped on the page, and the plain ones leave nothing behind', () => {
    const { dataset } = document.documentElement
    applyLooks({ ...PLAIN, palette: 'ocean', season: 'spring', look: 'crisp' })
    expect([dataset.palette, dataset.season, dataset.look]).toEqual(['ocean', 'spring', 'crisp'])
    applyLooks({ ...PLAIN, palette: 'blue', season: 'off' })
    expect([dataset.palette, dataset.season, dataset.look]).toEqual([undefined, undefined, undefined])
  })
})

/*
 * What reaches the eye, worked out from the stylesheets themselves: every
 * rule on :root that matches a set of choices, in order of weight, then
 * var() and color-mix() followed to a colour.
 */
type Choice = { theme: string; palette: string; look: string; season?: string }
type Rgba = [number, number, number, number]

const rules = [indexCss, looksCss].flatMap((css, sheet) =>
  [...css.replace(/\/\*[\s\S]*?\*\//g, '').replace(/@media[^{]*\{(?:[^{}]*\{[^{}]*\})*[^{}]*\}/g, '').matchAll(/([^{};]+)\{([^{}]*)\}/g)].map((m, i) => ({
    selectors: m[1].trim().split(/,(?![^(]*\))/).map((s) => s.trim()),
    body: [...m[2].matchAll(/(--[\w-]+):\s*([^;]+);/g)].map((d) => [d[1], d[2].trim()] as const),
    at: sheet * 1e6 + i,
  })),
)

function weight(selector: string, on: Choice): number | null {
  if (selector === '@theme' || selector === '@theme static') return 0
  if (!/^:root(\[[^\]]+\]|:is\([^)]*\)|:not\([^)]*\))*$/.test(selector)) return null
  const has = (attr: string) => {
    const [, key, value] = attr.match(/data-(\w+)(?:='(\w+)')?/)!
    const now = key === 'palette' ? (on.palette === 'blue' ? '' : on.palette) : key === 'look' ? (on.look === 'classic' ? '' : on.look) : key === 'theme' ? on.theme : key === 'season' ? (on.season ?? '') : ''
    return value ? now === value : now !== ''
  }
  let n = 1
  for (const [part] of selector.matchAll(/:is\([^)]*\)|:not\([^)]*\)|\[[^\]]+\]/g)) {
    const attrs = [...part.matchAll(/\[[^\]]+\]/g)].map((a) => a[0])
    const yes = attrs.some(has)
    if (part.startsWith(':not') ? yes : !yes) return null
    n += 1
  }
  return n
}

function tokens(on: Choice): Record<string, string> {
  const hits = rules.flatMap((r) => {
    const w = Math.max(...r.selectors.map((s) => weight(s, on) ?? -1))
    return w < 0 ? [] : [{ ...r, w }]
  })
  return Object.fromEntries(hits.sort((a, b) => a.w - b.w || a.at - b.at).flatMap((r) => r.body))
}

function colour(value: string, all: Record<string, string>): Rgba {
  const v = value.trim().replace(/var\((--[\w-]+)\)/g, (_, name: string) => all[name] ?? 'missing')
  if (v !== value.trim()) return colour(v, all)
  if (v === 'transparent') return [0, 0, 0, 0]
  if (v.startsWith('#')) return [1, 3, 5].map((i) => parseInt(v.slice(i, i + 2), 16)).concat(1) as Rgba
  const rgb = v.match(/^rgb\((\d+) (\d+) (\d+)(?: \/ ([\d.]+))?\)$/)
  if (rgb) return [Number(rgb[1]), Number(rgb[2]), Number(rgb[3]), Number(rgb[4] ?? 1)]
  const mix = v.match(/^color-mix\(in srgb, (.+) ([\d.]+)%, (.+)\)$/)
  if (!mix) throw new Error(`cannot read the colour ${v}`)
  const [a, b, share] = [colour(mix[1], all), colour(mix[3], all), Number(mix[2]) / 100]
  const alpha = a[3] * share + b[3] * (1 - share)
  return [0, 1, 2].map((i) => (alpha ? (a[i] * a[3] * share + b[i] * b[3] * (1 - share)) / alpha : 0)).concat(alpha) as Rgba
}

const over = (top: Rgba, under: Rgba): Rgba => [0, 1, 2].map((i) => top[i] * top[3] + under[i] * (1 - top[3])).concat(1) as Rgba
function contrast(a: Rgba, b: Rgba) {
  const [x, y] = [a, b].map((c) => {
    const [r, g, bl] = c.slice(0, 3).map((n) => (n / 255 <= 0.04045 ? n / 255 / 12.92 : ((n / 255 + 0.055) / 1.055) ** 2.4))
    return 0.2126 * r + 0.7152 * g + 0.0722 * bl
  })
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05)
}

/** How far apart two colours look, black to white being 1 (OKLab). */
function apart(a: Rgba, b: Rgba) {
  const [x, y] = [a, b].map((c) => {
    const [r, g, bl] = c.slice(0, 3).map((n) => (n / 255 <= 0.04045 ? n / 255 / 12.92 : ((n / 255 + 0.055) / 1.055) ** 2.4))
    const [l, m, s] = [0.4122 * r + 0.5363 * g + 0.0515 * bl, 0.2119 * r + 0.6807 * g + 0.1074 * bl, 0.0883 * r + 0.2817 * g + 0.63 * bl].map(Math.cbrt)
    return [0.2105 * l + 0.7936 * m - 0.0041 * s, 1.978 * l - 2.4286 * m + 0.4506 * s, 0.0259 * l + 0.7828 * m - 0.8087 * s]
  })
  return Math.hypot(...x.map((n, i) => n - y[i]))
}

const COLOURS: string[] = [...PALETTES.map((p) => p.value), ...LOOK_PALETTES]

describe('every colour in every look, light and dark', () => {
  const all = ['dark', 'light'].flatMap((theme) =>
    COLOURS.flatMap((palette) => LOOKS.map((l) => ({ theme, palette, look: l.value as string }))),
  )

  it('reads the stylesheets: the plain app comes out as index.css has it', () => {
    const plain = tokens({ theme: 'dark', palette: 'blue', look: 'classic' })
    expect([plain['--color-primary'], plain['--color-surface-lowest'], plain['--tint']]).toEqual(['#0071e3', '#141418', '0%'])
    const rose = tokens({ theme: 'light', palette: 'rose', look: 'classic' })
    expect(colour('var(--color-primary)', rose)).toEqual([181, 49, 120, 1])
  })

  it.each(all)('can be read: $palette, $look, $theme', (on) => {
    const t = tokens(on)
    const c = (name: string) => colour(`var(--color-${name})`, t)
    const low: string[] = []
    const check = (ink: string, ground: Rgba, where: string) => {
      const got = contrast(over(c(ink), ground), ground)
      if (got < 4.5) low.push(`${ink} on ${where}: ${got.toFixed(2)}`)
    }
    check('on-primary', c('primary'), 'primary')
    for (const name of ['background', 'surface-lowest', 'surface-low', 'surface-container']) {
      const ground = c(name)
      for (const ink of ['on-surface', 'on-surface-variant', 'on-surface-faint', 'accent-blue-soft']) check(ink, ground, name)
      for (const ink of ['accent-green-soft', 'accent-orange-soft', 'accent-red-soft']) if (name !== 'surface-container') check(ink, ground, name)
    }
    const chip = over(c('secondary-container'), c('surface-lowest'))
    check('on-secondary-container', chip, 'its chip')
    const raised = over(c('raised-strong'), c('surface-lowest'))
    check('on-surface', raised, 'a raised row')
    check('on-surface', c('segment'), 'a chosen segment')
    expect(low).toEqual([])
  })

  /*
   * A season and Glass light the ground, and page titles, hints and links lie
   * straight on it. Taken at the light's full strength, which is off the
   * corner of the screen, so nothing on the screen is worse than this; and,
   * through Glass's panes, what a card stands on. Aurora has a mesh of its
   * own up there, season or none.
   */
  const lit = ['dark', 'light'].flatMap((theme) =>
    LOOKS.flatMap(({ value: look }) =>
      ['winter', 'spring', 'summer', 'autumn', undefined].filter((season) => season || look === 'glass' || look === 'aurora').map((season) => ({ theme, palette: 'blue', look: look as string, season })),
    ),
  )
  it.each(lit)('can be read on the light behind it: $season, $look, $theme', (on) => {
    const low: string[] = []
    for (const value of COLOURS) {
      const t = tokens({ ...on, palette: value })
      const c = (name: string) => colour(`var(--color-${name})`, t)
      const lights = on.look === 'aurora' ? [1, 2, 3, 4].map((n) => [`mesh-${n}`, t['--mesh-s']] as const) : (['a', 'b'] as const).map((n) => [`wash-${n}`, t['--wash-s']] as const)
      for (const [wash, strength] of lights) {
        const light = colour(`var(--${wash})`, t)
        const ground = over([light[0], light[1], light[2], (parseFloat(strength) / 100) * (wash === 'wash-b' ? 0.85 : 1)], c('background'))
        const pane = c('surface-lowest')
        const card = on.look === 'glass' ? over([pane[0], pane[1], pane[2], parseFloat(t['--pane']) / 100], ground) : pane
        for (const [where, under] of [['the ground', ground], ['a card', card]] as const) {
          for (const ink of ['on-surface', 'on-surface-variant', 'on-surface-faint', 'accent-blue-soft']) {
            const got = contrast(c(ink), under)
            if (got < 4.5) low.push(`${ink} on ${where}, light ${wash}, ${value}: ${got.toFixed(2)}`)
          }
        }
      }
    }
    expect(low).toEqual([])
  })

  it.each(['dark', 'light'])('keeps the coral of Hearth clear of a refusal and of a warning: %s', (theme) => {
    const t = tokens({ theme, palette: 'hearth', look: 'hearth' })
    const c = (name: string) => colour(`var(--color-${name})`, t)
    const gaps = ['error', 'accent-red', 'accent-orange'].map((name) => apart(c('primary'), c(name)))
    // Waiting and refused, as words on a light page, are 0.077 apart.
    expect(Math.min(...gaps)).toBeGreaterThan(0.09)
  })

  it('leaves the colours that carry a meaning alone', () => {
    for (const name of ['accent-green', 'accent-orange', 'accent-red', 'error']) expect(looksCss).not.toContain(`--color-${name}:`)
  })
})
