/*
 * What a page looks like, measured: the defects a screenshot shows and a
 * test does not.
 *
 * The Owner, 28 November 2026, with a screenshot of a switch whose knob
 * sat above its track on a phone: "I don't wanna see any visual defects
 * in this app". The sweep had passed the same page, because it looked for
 * crashes and sideways scroll and nothing else, and because it ran with a
 * mouse: the rules that size things for a finger (`@media (pointer:
 * coarse)` in index.css) never applied. So the sweep now runs as a touch
 * screen too, and on every page runs `detect` below, which reports:
 *
 *   - a switch whose knob is not on its track, or a switch pulled out of shape;
 *   - text cut off by a box that clips it, or running out of its own pill,
 *     button or card;
 *   - text drawn over other text;
 *   - text squeezed into a column a few letters wide;
 *   - anything that runs off the side of the screen;
 *   - a round thing (an avatar, a dot, an icon button) drawn as an oval;
 *   - an image that did not load.
 *
 * `detect` runs in the page (page.evaluate), so it uses nothing from here.
 * Each finding is { kind, what, detail }. A finding that is meant to be so
 * is marked where it is drawn with `data-defects-ok="<why>"`, which this
 * skips along with everything inside it — say why, so the next person can
 * tell a choice from a mistake.
 */
export function detect() {
  const out = []
  const vw = document.documentElement.clientWidth
  const say = (el) => {
    const label = (el.getAttribute?.('aria-label') || el.textContent || el.getAttribute?.('title') || '').trim().replace(/\s+/g, ' ').slice(0, 60)
    const tag = el.tagName ? el.tagName.toLowerCase() : '#text'
    return `${tag}${label ? ` "${label}"` : ''}`
  }
  const excused = (el) => !!el?.closest?.('[data-defects-ok]')
  // The browser's own answer: not inside a closed <details>, display:none,
  // visibility:hidden or a see-through ancestor.
  const shown = (el) => {
    const r = el.getBoundingClientRect()
    if (r.width < 2 || r.height < 2) return false
    if (el.checkVisibility && !el.checkVisibility({ opacityProperty: true, visibilityProperty: true, contentVisibilityAuto: true })) return false
    for (let e = el; e && e.nodeType === 1; e = e.parentElement) if (Number(getComputedStyle(e).opacity) < 0.05) return false
    return true
  }
  // What of a box can be seen: inside every ancestor that clips.
  const clipOf = (el) => {
    let c = { left: -1e9, top: -1e9, right: 1e9, bottom: 1e9 }
    for (let e = el.parentElement; e && e !== document.documentElement; e = e.parentElement) {
      const cs = getComputedStyle(e)
      if (cs.overflowX === 'visible' && cs.overflowY === 'visible') continue
      const r = e.getBoundingClientRect()
      if (cs.overflowX !== 'visible') c = { ...c, left: Math.max(c.left, r.left), right: Math.min(c.right, r.right) }
      if (cs.overflowY !== 'visible') c = { ...c, top: Math.max(c.top, r.top), bottom: Math.min(c.bottom, r.bottom) }
    }
    return c
  }
  const cut = (r, c) => {
    const left = Math.max(r.left, c.left), right = Math.min(r.right, c.right), top = Math.max(r.top, c.top), bottom = Math.min(r.bottom, c.bottom)
    return right - left > 0.5 && bottom - top > 0.5 ? { left, right, top, bottom, width: right - left, height: bottom - top } : null
  }
  const alpha = (c) => {
    if (!c || c === 'transparent') return 0
    const m = c.match(/rgba?\(([^)]+)\)/) || c.match(/oklab\(([^)]+)\)/) || c.match(/oklch\(([^)]+)\)/) || c.match(/color\(([^)]+)\)/)
    if (!m) return 1
    const slash = m[1].split('/')
    if (slash.length > 1) return parseFloat(slash[1])
    const parts = m[1].split(',')
    return parts.length === 4 ? parseFloat(parts[3]) : 1
  }
  const painted = (el) => {
    const cs = getComputedStyle(el)
    return alpha(cs.backgroundColor) > 0.04 || cs.backgroundImage !== 'none' || parseFloat(cs.borderTopWidth) > 0 || parseFloat(cs.borderLeftWidth) > 0 || (cs.boxShadow !== 'none' && /inset/.test(cs.boxShadow))
  }
  const layer = (el) => {
    for (let e = el; e && e !== document.documentElement; e = e.parentElement) {
      const p = getComputedStyle(e).position
      if (p === 'fixed' || p === 'sticky') return e
    }
    return null
  }
  const scrolls = (el) => {
    const cs = getComputedStyle(el)
    return /(auto|scroll)/.test(cs.overflowX) || /(auto|scroll)/.test(cs.overflowY)
  }
  const rectsOf = (node) => {
    const range = document.createRange()
    range.selectNodeContents(node)
    return [...range.getClientRects()].filter((r) => r.width > 0.5 && r.height > 0.5)
  }
  const add = (kind, el, detail) => {
    if (excused(el)) return
    const key = kind + '|' + say(el)
    if (out.some((o) => o.key === key)) return
    out.push({ key, kind, what: say(el), detail })
  }

  /* -- switches ------------------------------------------------------------ */
  for (const input of document.querySelectorAll('input[role="switch"], input[type="checkbox"][role="switch"]')) {
    const label = input.closest('label')
    if (!label || !shown(label)) continue
    const parts = [...label.children].filter((c) => c.tagName === 'SPAN' && c.getAttribute('aria-hidden') === 'true')
    if (parts.length < 2) continue
    const t = parts[0].getBoundingClientRect(), k = parts[1].getBoundingClientRect()
    const dy = (k.top + k.bottom) / 2 - (t.top + t.bottom) / 2
    const inside = k.left >= t.left - 0.75 && k.right <= t.right + 0.75 && k.top >= t.top - 0.75 && k.bottom <= t.bottom + 0.75
    if (!inside || Math.abs(dy) > 1) add('switch knob off its track', input, `knob ${dy > 0 ? dy.toFixed(1) + 'px below' : (-dy).toFixed(1) + 'px above'} the middle of the track`)
  }
  for (const sw of document.querySelectorAll('button[role="switch"], [role="switch"]:not(input)')) {
    if (!shown(sw)) continue
    const r = sw.getBoundingClientRect()
    const knob = sw.querySelector('span[aria-hidden="true"]')
    if (r.height > r.width * 0.75) add('switch pulled out of shape', sw, `${r.width.toFixed(0)}×${r.height.toFixed(0)}: a switch is wider than it is tall`)
    if (knob) {
      const k = knob.getBoundingClientRect()
      const dy = (k.top + k.bottom) / 2 - (r.top + r.bottom) / 2
      if (k.left < r.left - 0.75 || k.right > r.right + 0.75 || k.top < r.top - 0.75 || k.bottom > r.bottom + 0.75 || Math.abs(dy) > 1)
        add('switch knob off its track', sw, `knob ${dy.toFixed(1)}px from the middle`)
    }
  }

  /* -- text ------------------------------------------------------------------ */
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, {
    acceptNode: (n) => (n.textContent.trim() ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT),
  })
  const texts = []
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    const el = n.parentElement
    if (!el || excused(el) || ['SCRIPT', 'STYLE', 'NOSCRIPT', 'OPTION', 'TEXTAREA'].includes(el.tagName)) continue
    if (!shown(el)) continue
    const cs = getComputedStyle(el)
    // Screen-reader-only text is a 1px box that clips on purpose.
    if (cs.position === 'absolute' && parseFloat(cs.width) <= 1) continue
    if (cs.clip && cs.clip !== 'auto') continue
    if (alpha(cs.color) < 0.05) continue
    // Moving as it is measured (a countdown's digit rolling to the next): half in its window on purpose.
    // Only a move counts: a glow or a fade round a card does not shift its words.
    const moves = (x) => {
      if (x.playState !== 'running') return false
      if (x.transitionProperty) return /transform|translate|top|left|margin|height|width/.test(x.transitionProperty)
      const frames = x.effect?.getKeyframes?.() ?? []
      return frames.some((f) => 'transform' in f || 'translate' in f || 'top' in f || 'left' in f)
    }
    let moving = false
    for (let e = el; e && e !== document.body && !moving; e = e.parentElement) moving = e.getAnimations().some(moves)
    if (moving) continue
    const all = rectsOf(n)
    if (!all.length) continue
    // Only what can be seen counts: a fold shut to no height hides its words on purpose.
    const clip = clipOf(el)
    // Seen only where more than the empty room above and below its letters shows.
    const room = Math.max(2, parseFloat(cs.fontSize) * 0.22)
    const seen = all.map((r) => cut(r, clip)).filter((r) => r && r.height > room)
    if (!seen.length) continue
    texts.push({ n, el, rects: all, seen, layer: layer(el), font: parseFloat(cs.fontSize) })
  }

  for (const t of texts) {
    // A run of text is measured from the top of its tallest accent to the
    // bottom of its lowest tail, about 1.2 times its size; the letters
    // drawn sit inside that. So a box may clip, or a neighbour may touch,
    // a fifth of the size above and below without a letter being touched
    // (the rolling digits of a countdown stack them exactly so).
    const slack = Math.max(2, t.font * 0.22)
    const box = {
      left: Math.min(...t.rects.map((r) => r.left)), right: Math.max(...t.rects.map((r) => r.right)),
      top: Math.min(...t.rects.map((r) => r.top)), bottom: Math.max(...t.rects.map((r) => r.bottom)),
    }
    // Shortened with "…" on purpose: what shows is what is inside the box
    // that shortens it. Fine while most of it can be read; not when a label
    // is down to a few letters ("Ev…").
    let short = null
    for (let e = t.el; e && e !== document.body; e = e.parentElement) {
      const cs = getComputedStyle(e)
      if (cs.textOverflow === 'ellipsis' && cs.overflowX !== 'visible') { short = e; break }
    }
    if (short) {
      // Measured from the words, not scrollWidth: a button's unseen 44px
      // square for a finger counts in scrollWidth and is not text.
      const cs = getComputedStyle(short)
      const room = short.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight)
      const range = document.createRange()
      range.selectNodeContents(short)
      const needs = range.getBoundingClientRect().width
      if (needs > room + 1) {
        const r = short.getBoundingClientRect()
        box.left = Math.max(box.left, r.left)
        box.right = Math.min(box.right, r.right)
        const shown = room / needs
        if (shown < 0.6 || room < t.font * 3.5)
          add('text cut short', short, `only ${Math.round(shown * 100)}% of "${short.textContent.trim().slice(0, 40)}" shows`)
      }
    }
    // Cut off: a box between it and the page clips it, and does not scroll.
    let clipped = null
    let ellipsis = false
    for (let e = t.el; e && e !== document.body; e = e.parentElement) {
      const cs = getComputedStyle(e)
      if (cs.textOverflow === 'ellipsis') ellipsis = true
      const cx = cs.overflowX === 'hidden' || cs.overflowX === 'clip'
      const cy = cs.overflowY === 'hidden' || cs.overflowY === 'clip'
      if (scrolls(e)) break
      if (!cx && !cy) continue
      const r = e.getBoundingClientRect()
      const bl = parseFloat(cs.borderLeftWidth), br = parseFloat(cs.borderRightWidth), bt = parseFloat(cs.borderTopWidth), bb = parseFloat(cs.borderBottomWidth)
      const outX = cx && (box.left < r.left + bl - 1.5 || box.right > r.right - br + 1.5)
      const outY = cy && (box.top < r.top + bt - slack || box.bottom > r.bottom - bb + slack) && cs.webkitLineClamp === 'none'
      if ((outX && !ellipsis) || outY) { clipped = { e, axis: outX ? 'at the side' : 'at the bottom' }; break }
    }
    if (clipped) add('text cut off', t.el, `"${t.n.textContent.trim().slice(0, 40)}" is cut off ${clipped.axis} by ${say(clipped.e).slice(0, 50)}`)

    // Out of its own box: the nearest pill, button or card it is drawn in.
    for (let e = t.el; e && e !== document.body; e = e.parentElement) {
      if (!painted(e)) continue
      const r = e.getBoundingClientRect()
      if (r.width > vw * 0.98 && r.height > 300) break
      if (box.left < r.left - 1.5 || box.right > r.right + 1.5 || box.top < r.top - slack || box.bottom > r.bottom + slack)
        add('text runs out of its box', t.el, `"${t.n.textContent.trim().slice(0, 40)}" runs ${box.right > r.right + 1.5 ? (box.right - r.right).toFixed(0) + 'px past the right' : box.bottom > r.bottom + slack ? (box.bottom - r.bottom).toFixed(0) + 'px past the bottom' : 'past the edge'} of ${say(e).slice(0, 50)}`)
      break
    }

    // Off the screen.
    if (!t.layer && (box.right > vw + 1 || box.left < -1)) {
      let inScroller = false
      for (let e = t.el; e && e !== document.body; e = e.parentElement) if (scrolls(e) && e.scrollWidth > e.clientWidth) inScroller = true
      if (!inScroller) add('off the side of the screen', t.el, `"${t.n.textContent.trim().slice(0, 40)}" reaches ${box.right.toFixed(0)}px of ${vw}`)
    }

    // Squeezed: three lines or more, each only a few letters wide.
    // A single word broken letter by letter ("W / o / r / s") is squeezed too.
    const tops = new Set(t.rects.map((r) => Math.round(r.top)))
    const words = t.n.textContent.trim().split(/\s+/).length
    const chars = t.n.textContent.trim().length
    if (tops.size >= 3 && box.right - box.left < t.font * 3.2 && (words >= 2 || chars >= tops.size))
      add('text squeezed', t.el, `${tops.size} lines in ${(box.right - box.left).toFixed(0)}px`)
  }

  // On top of each other: two runs of text from different places, in the same layer.
  const flat = []
  for (const t of texts) for (const r of t.seen) flat.push({ t, r })
  flat.sort((a, b) => a.r.top - b.r.top)
  for (let i = 0; i < flat.length; i++) {
    const a = flat[i]
    for (let j = i + 1; j < flat.length && flat[j].r.top < a.r.bottom; j++) {
      const b = flat[j]
      if (a.t.el === b.t.el || a.t.layer !== b.t.layer) continue
      if (a.t.el.contains(b.t.el) || b.t.el.contains(a.t.el)) continue
      const w = Math.min(a.r.right, b.r.right) - Math.max(a.r.left, b.r.left)
      const h = Math.min(a.r.bottom, b.r.bottom) - Math.max(a.r.top, b.r.top)
      // The same headroom: two lines set tight touch where their letters do not.
      if (w <= 1 || h <= Math.max(2, Math.min(a.t.font, b.t.font) * 0.44)) continue
      const small = Math.min(a.r.width * a.r.height, b.r.width * b.r.height)
      if (w * h > Math.max(12, small * 0.2)) add('text over text', a.t.el, `overlaps ${say(b.t.el).slice(0, 50)} by ${w.toFixed(0)}×${h.toFixed(0)}`)
    }
  }

  /* -- fields: what is typed is not text the walk above can see -------------- */
  // A session's name in a box 28px wide was "W / o / r / s / h / i / p".
  for (const f of document.querySelectorAll('textarea, input:not([type]), input[type="text"], input[type="search"], input[type="email"], input[type="tel"], input[type="number"], input[type="url"]')) {
    if (excused(f) || !shown(f)) continue
    const cs = getComputedStyle(f)
    const font = parseFloat(cs.fontSize)
    const room = f.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight)
    const words = (f.value || f.placeholder || '').trim()
    if (!words) continue
    if (room < font * 4.5 && words.length > 4) add('field too narrow for its words', f, `${Math.round(room)}px for "${words.slice(0, 30)}"`)
  }

  /* -- shapes ------------------------------------------------------------------ */
  for (const el of document.querySelectorAll('body *')) {
    if (excused(el)) continue
    const cs = getComputedStyle(el)
    const r = el.getBoundingClientRect()
    if (r.width < 6 || r.height < 6 || r.width > 96 || r.height > 96) continue
    const radius = parseFloat(cs.borderTopLeftRadius)
    if (!(radius >= Math.min(r.width, r.height) / 2 - 0.5)) continue
    if (!painted(el) || !shown(el)) continue
    // A round thing with nothing but an icon, a picture or a letter or two in it is a circle.
    // Meant to be round: drawn with the same height and width (an avatar, a
    // dot, a round button). A pill or a bar is wider than tall on purpose,
    // so only a round thing drawn out of round is one: the touch floor
    // stretching a 32px circle to 44 tall did exactly that.
    const cls = typeof el.className === 'string' ? el.className : ''
    const h = cls.match(/(?:^|\s)h-(\[[^\]]+\]|[\d.]+)(?=\s|$)/), w = cls.match(/(?:^|\s)w-(\[[^\]]+\]|[\d.]+)(?=\s|$)/)
    const square = /(?:^|\s)size-/.test(cls) || (h && w && h[1] === w[1]) || cs.aspectRatio === '1 / 1'
    if (!square) continue
    if (el.closest('[role="switch"]') || el.closest('label')?.querySelector('input[role="switch"]')) continue
    const ratio = Math.max(r.width, r.height) / Math.min(r.width, r.height)
    if (ratio > 1.06 && ratio < 1.8) add('circle drawn as an oval', el, `${r.width.toFixed(1)}×${r.height.toFixed(1)}`)
  }

  /* -- off the side, things that are not text --------------------------------- */
  for (const el of document.querySelectorAll('body *')) {
    if (excused(el) || layer(el)) continue
    const r = el.getBoundingClientRect()
    if (r.width < 2 || r.height < 2 || !(r.right > vw + 1 || r.left < -1)) continue
    if (!painted(el) && el.tagName !== 'IMG' && el.tagName !== 'svg') continue
    if (!shown(el)) continue
    let inScroller = false, cut = false
    for (let e = el.parentElement; e && e !== document.body; e = e.parentElement) {
      if (scrolls(e)) inScroller = true
      const cs = getComputedStyle(e)
      if (cs.overflowX === 'hidden' || cs.overflowX === 'clip') { const pr = e.getBoundingClientRect(); if (pr.right <= vw + 1 && pr.left >= -1) cut = true }
    }
    if (!inScroller && !cut) add('off the side of the screen', el, `reaches ${r.right.toFixed(0)}px of ${vw}`)
  }

  /* -- pictures ---------------------------------------------------------------- */
  for (const img of document.querySelectorAll('img')) {
    if (img.complete && img.naturalWidth === 0 && shown(img) && !excused(img)) add('image did not load', img, img.getAttribute('src')?.slice(0, 60) ?? '')
  }

  return out.map(({ kind, what, detail }) => ({ kind, what, detail }))
}
