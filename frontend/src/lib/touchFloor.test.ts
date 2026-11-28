import { describe, expect, it } from 'vitest'

/*
 * `tap` and `tap-square` (index.css) hold a control at least 44px tall on
 * a touch screen, so a finger can land on it. On a control drawn at a
 * fixed size below that — a 32px round button, a 36px swatch — it does
 * not grow the place to press, it stretches the drawing: the circle is
 * drawn 32 wide and 44 tall, an oval, on every phone and never with a
 * mouse. A switch whose knob was placed from the top of a label held to
 * 44 the same way rode 6.5px above its track (the Owner's screenshot,
 * 28 November 2026).
 *
 * Every button and link already reaches 44 on a touch screen with an
 * unseen square centred on it (index.css), so such a control needs
 * neither. This fails on any that is given one.
 */
const files = import.meta.glob(['../**/*.tsx', '!../**/*.test.tsx'], { query: '?raw', import: 'default', eager: true }) as Record<string, string>

const px = (v: string): number | null => {
  if (/^[\d.]+$/.test(v)) return Number(v) * 4
  const m = v.match(/^\[(\d+(?:\.\d+)?)px\]$/)
  return m ? Number(m[1]) : null
}

function stretched(cls: string): string | null {
  if (!/(?:^|\s)tap(?:-square)?(?=\s|$)/.test(cls)) return null
  // Put back to nothing on purpose: an unseen spacer that lines up with a handle.
  if (/!min-h-0/.test(cls)) return null
  const size = cls.match(/(?:^|\s)size-(\[[^\]]+\]|[\d.]+)(?=\s|$)/)
  const h = cls.match(/(?:^|\s)h-(\[[^\]]+\]|[\d.]+)(?=\s|$)/)?.[1] ?? size?.[1]
  const w = cls.match(/(?:^|\s)w-(\[[^\]]+\]|[\d.]+)(?=\s|$)/)?.[1] ?? size?.[1]
  const minW = cls.match(/(?:^|\s)min-w-(\[[^\]]+\]|[\d.]+)(?=\s|$)/)?.[1]
  const hp = h ? px(h) : null
  if (hp === null || hp >= 44) return null
  // A pill with a word in it grows taller and stays a pill; a circle, or a pill
  // only as wide as its own height, becomes an oval.
  const wp = w ? px(w) : minW ? px(minW) : null
  if (wp !== null && Math.abs(wp - hp) < 0.5) return `${hp}px round, drawn 44 tall on a touch screen`
  return null
}

describe('the touch floor never stretches a control drawn at a fixed size', () => {
  it('finds none in the app', () => {
    const found: string[] = []
    for (const [file, src] of Object.entries(files)) {
      for (const m of src.matchAll(/["'`]([^"'`]*\btap(?:-square)?\b[^"'`]*)["'`]/g)) {
        const why = stretched(m[1])
        if (why) found.push(`${file.replace('../', 'src/')}:${src.slice(0, m.index).split('\n').length} — ${why}`)
      }
    }
    expect(found).toEqual([])
  })

  it('knows one when it sees one, and leaves a pill and a spacer alone', () => {
    expect(stretched('tap flex h-8 w-8 rounded-full')).toMatch(/32px round/)
    expect(stretched('tap-square size-9 rounded-full')).toMatch(/36px round/)
    expect(stretched('tap flex h-9 min-w-9 rounded-full px-2.5')).toMatch(/36px round/)
    expect(stretched('tap h-[31px] w-[31px]')).toMatch(/31px round/)
    expect(stretched('flex h-8 w-8 rounded-full')).toBeNull()
    expect(stretched('tap h-10 rounded-full px-3')).toBeNull()
    expect(stretched('tap h-11 w-11 rounded-full')).toBeNull()
    expect(stretched('tap-square invisible h-0 !min-h-0')).toBeNull()
  })
})
