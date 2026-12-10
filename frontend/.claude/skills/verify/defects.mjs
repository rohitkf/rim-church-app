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
 *   - an image that did not load;
 *   - a control's label wrapping on to a second line, or cut short at all;
 *   - two controls on top of each other;
 *   - a control, a picture or an icon sticking out of its card, or cut off by it;
 *   - an icon not lined up with the line of text beside it;
 *   - text with no room either side inside its pill;
 *   - the end of the page hidden under the bottom bar;
 *   - a two-ended row that has wrapped, its far end starting off the line of
 *     everything above it;
 *   - a control with no fill whose words start inset from what is above it.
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
  // The app's faintest fill is `raised`, black at 3.5% in the light scheme: a row drawn with it has a box
  // that can be seen, and 0.04 read it as having none (the Page by Page links, the Feedback kinds).
  const painted = (el) => {
    const cs = getComputedStyle(el)
    return alpha(cs.backgroundColor) > 0.03 || cs.backgroundImage !== 'none' || parseFloat(cs.borderTopWidth) > 0 || parseFloat(cs.borderLeftWidth) > 0 || (cs.boxShadow !== 'none' && /inset/.test(cs.boxShadow))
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
    // A box that clamps its text to whole lines hides the rest on purpose, with its "…". The lines it hid
    // are still laid out below it, and were measured as text cut off by whatever the box sits in.
    let clamps = null
    for (let e = el; e && e !== document.body && !clamps; e = e.parentElement) {
      const s = getComputedStyle(e)
      if (s.webkitLineClamp !== 'none' && (s.overflowY === 'hidden' || s.overflowY === 'clip')) clamps = e.getBoundingClientRect()
    }
    const all = rectsOf(n).filter((r) => !clamps || r.top < clamps.bottom - 1)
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
        // A control says what it does: its label is never cut, whatever is left of it.
        const control = short.closest('button, a[href], [role="tab"], [role="radio"], [role="button"]')
        const picker = short.closest('[role="combobox"]')
        if (control && !picker) add('label cut short in a control', control, `only ${Math.round(shown * 100)}% of "${short.textContent.trim().slice(0, 40)}" shows`)
        else if (shown < 0.6 || room < t.font * 3.5)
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
      // And a very large figure under a line of text: its box starts at the
      // font's ascent, a fifth of a letter above where the digits begin.
      if (w <= 1 || h <= Math.max(2, Math.min(a.t.font, b.t.font) * 0.44, Math.max(a.t.font, b.t.font) * 0.2)) continue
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

  /* -- controls: whole labels, one line, room inside, not on top of each other -- */
  const isPill = (el, r) => parseFloat(getComputedStyle(el).borderTopLeftRadius) >= r.height / 2 - 1
  const controls = [...document.querySelectorAll('button, a[href], [role="tab"], [role="radio"], [role="button"], [role="switch"], input:not([type="hidden"]), select, textarea')]
    .filter((el) => !excused(el) && shown(el))
  for (const c of controls) {
    if (!['BUTTON', 'A'].includes(c.tagName) && !['tab', 'radio', 'button'].includes(c.getAttribute('role') ?? '')) continue
    const r = c.getBoundingClientRect()
    const words = c.textContent.trim()
    if (!words || words.length > 40) continue
    const clamp = (() => { for (let e = c; e; e = e.parentElement) if (getComputedStyle(e).webkitLineClamp !== 'none') return true; for (const k of c.querySelectorAll('*')) if (getComputedStyle(k).webkitLineClamp !== 'none') return true; return false })()
    if (clamp || c.getAttribute('role') === 'combobox') continue
    const range = document.createRange(); range.selectNodeContents(c)
    // Lines told apart by more than half a letter's height: a "+" and the word after it at a hair's difference are one line.
    const font = parseFloat(getComputedStyle(c).fontSize)
    const mids = [...range.getClientRects()].filter((x) => x.width > 1 && x.height > 4).map((x) => x.top + x.height / 2).sort((p, q) => p - q)
    const lines = mids.reduce((n, m, i) => (i === 0 || m - mids[i - 1] > font * 0.5 ? n + 1 : n), 0)
    const painted_ = painted(c)
    // A pill, a chip, a tab or a segment is one line; a text link in a sentence may wrap, and so may a card that is a button.
    const segment = (c.getAttribute('role') === 'tab' || c.getAttribute('role') === 'radio') && r.height < 48
    if (lines >= 2 && painted_ && (isPill(c, r) || segment))
      add('label wraps in its control', c, `"${words.slice(0, 40)}" is on ${lines} lines in ${r.width.toFixed(0)}px`)
    // Room either side of the words inside a pill.
    if (painted_ && isPill(c, r) && lines === 1) {
      const t = range.getBoundingClientRect()
      const left = t.left - r.left, right = r.right - t.right
      if (t.width > 0 && (left < 3 || right < 3) && r.width > t.width + 2) add('no room inside its pill', c, `${left.toFixed(0)}px to the left and ${right.toFixed(0)}px to the right of "${words.slice(0, 30)}"`)
    }
  }
  // Two controls on top of each other, in the same layer.
  // What of each can be seen: a column scrolled out of its table is not over anything.
  const seenOf = new Map(controls.map((c) => [c, cut(c.getBoundingClientRect(), clipOf(c))]))
  // A wordless button laid over the whole of its box, behind what is in it —
  // a calendar day that starts a service, with the day's own chips on top —
  // is the box itself made pressable, not a second control in the way.
  const backdrop = (el) => {
    if (el.textContent.trim() || getComputedStyle(el).position !== 'absolute' || !el.parentElement) return false
    const r = el.getBoundingClientRect(), p = el.parentElement.getBoundingClientRect()
    return Math.abs(r.width - p.width) < 2 && Math.abs(r.height - p.height) < 2
  }
  for (let i = 0; i < controls.length; i++) {
    const a = controls[i], ra = seenOf.get(a), la = layer(a)
    if (!ra) continue
    for (let j = i + 1; j < controls.length; j++) {
      const b = controls[j]
      if (a.contains(b) || b.contains(a) || la !== layer(b)) continue
      if ((backdrop(a) && a.parentElement.contains(b)) || (backdrop(b) && b.parentElement.contains(a))) continue
      const rb = seenOf.get(b)
      if (!rb) continue
      const w = Math.min(ra.right, rb.right) - Math.max(ra.left, rb.left)
      const h = Math.min(ra.bottom, rb.bottom) - Math.max(ra.top, rb.top)
      // A label wrapping its own field, or a field and the button that opens it, are one control.
      if (a.tagName === 'LABEL' || b.tagName === 'LABEL' || a.closest('label') === b.closest('label') && a.closest('label')) continue
      // One drawn behind the other on purpose, side by side in the same box and on a lower z-index, and still
      // showing above, below or beside it: free time in a diary, behind what somebody has asked for in it.
      const za = Number(getComputedStyle(a).zIndex), zb = Number(getComputedStyle(b).zIndex)
      if (a.parentElement === b.parentElement && Number.isFinite(za) && Number.isFinite(zb) && za !== zb) {
        const under = za < zb ? ra : rb, over = za < zb ? rb : ra
        if (under.left < over.left - 6 || under.top < over.top - 20 || under.bottom > over.bottom + 20) continue
      }
      if (w > 2 && h > 2 && w * h > 16) add('controls on top of each other', a, `overlaps ${say(b).slice(0, 50)} by ${w.toFixed(0)}×${h.toFixed(0)}`)
    }
  }

  /* -- inside its card ----------------------------------------------------------- */
  for (const card of document.querySelectorAll('body *')) {
    const r = card.getBoundingClientRect()
    if (r.width < 120 || r.height < 60) continue
    const cs = getComputedStyle(card)
    if (parseFloat(cs.borderTopLeftRadius) < 8 || !painted(card) || excused(card) || !shown(card)) continue
    if (card.scrollWidth > card.clientWidth + 1 && /(auto|scroll)/.test(cs.overflowX)) continue
    const clips = cs.overflowX !== 'visible' || cs.overflowY !== 'visible'
    for (const k of card.querySelectorAll('button, a[href], input:not([type="hidden"]), select, textarea, img, svg, [role="switch"]')) {
      if (excused(k) || !shown(k) || k.closest('svg') !== k && k.tagName !== 'svg' && k.closest('svg')) continue
      // Something positioned on purpose over the edge (a badge on a corner) is drawn so; whatever scrolls inside is the scroller's.
      let inner = false
      for (let e = k.parentElement; e && e !== card; e = e.parentElement) { const ec = getComputedStyle(e); if (/(auto|scroll)/.test(ec.overflowX) || /(auto|scroll)/.test(ec.overflowY) || ec.position === 'fixed') inner = true }
      if (inner) continue
      const kr = k.getBoundingClientRect()
      if (kr.width < 2 || kr.height < 2) continue
      const out = Math.max(r.left - kr.left, kr.right - r.right, r.top - kr.top, kr.bottom - r.bottom)
      if (out > 1.5) add(clips ? 'cut off by its card' : 'sticks out of its card', k, `${out.toFixed(0)}px past the edge of ${say(card).slice(0, 40)}`)
    }
  }

  /* -- an icon on the line it belongs to ---------------------------------------- */
  for (const svg of document.querySelectorAll('svg')) {
    if (excused(svg) || !shown(svg)) continue
    const sr = svg.getBoundingClientRect()
    if (sr.width > 32 || sr.height > 32 || sr.width < 8) continue
    // The icon, or the small box it sits in, and the text beside it in the same row.
    let holder = svg
    while (holder.parentElement && holder.parentElement.children.length === 1 && holder.parentElement.getBoundingClientRect().height <= sr.height + 12) holder = holder.parentElement
    const row = holder.parentElement
    if (!row) continue
    const rs = getComputedStyle(row)
    if (rs.display.indexOf('flex') < 0 || rs.flexDirection.indexOf('row') < 0) continue
    if (rs.alignItems === 'center' || rs.alignItems === 'baseline') continue
    const sib = [...row.children].find((c) => c !== holder && c.textContent.trim() && !c.querySelector('svg') && shown(c))
    if (!sib) continue
    const range = document.createRange(); range.selectNodeContents(sib)
    const first = [...range.getClientRects()].filter((x) => x.width > 1 && x.height > 4).sort((a, b) => a.top - b.top)[0]
    if (!first) continue
    const hr = holder.getBoundingClientRect()
    const dy = (hr.top + hr.bottom) / 2 - (first.top + first.bottom) / 2
    if (Math.abs(dy) > 3) add('icon not lined up with its text', svg, `${Math.abs(dy).toFixed(0)}px ${dy > 0 ? 'below' : 'above'} the middle of "${sib.textContent.trim().slice(0, 30)}"`)
  }

  /* -- lined up: what a row or a card draws starts where the rest of it does ---- */
  // The Owner, 9 December 2026, with a screenshot of the Dashboard's Celebrations card: "Fix these
  // kinda of broken alignments etc everywhere in the app". A row of two ends (a name at the left,
  // a date and a button at the right) had wrapped on a phone, and its right end landed on a line of
  // its own starting nowhere in particular; a button with no fill started its word inset by its
  // padding from everything above it. (It also sat in a box in a box in a card. A check for that
  // was tried and dropped: every other box in a box it found was a callout or a preview drawn so on
  // purpose, and it found nothing the eye had not.)
  //
  // Where ink starts: the leftmost letter, icon, picture or filled box inside an element.
  const inkLeft = (el) => {
    let left = Infinity
    const consider = (r) => { if (r.width > 0.5 && r.height > 0.5) left = Math.min(left, r.left) }
    const tw = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, { acceptNode: (n) => (n.textContent.trim() ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT) })
    for (let n = tw.nextNode(); n; n = tw.nextNode()) if (n.parentElement && shown(n.parentElement)) rectsOf(n).forEach(consider)
    for (const e of [el, ...el.querySelectorAll('svg, img, input, select, textarea, button, [role="switch"], span, div, a')]) {
      if (e.closest('svg') && e.tagName.toLowerCase() !== 'svg') continue
      if (!shown(e)) continue
      if (e.tagName === 'svg' || e.tagName === 'IMG' || painted(e)) consider(e.getBoundingClientRect())
    }
    return left
  }
  // Whether a box shows an edge at all: a fill, a border, or a ring drawn as a shadow.
  const edged = (el) => {
    if (painted(el)) return true
    const cs = getComputedStyle(el)
    // Tailwind's ring is a stack of shadows, most of them see-through: a layer counts when it can be seen.
    const layers = cs.boxShadow === 'none' ? [] : cs.boxShadow.split(/,(?![^(]*\))/)
    const ringed = layers.some((l) => {
      const colour = (l.match(/(rgba?|oklab|oklch|color)\([^)]*\)/) || [])[0]
      const sizes = l.replace(colour ?? '', '').match(/-?[\d.]+px/g)?.map(parseFloat) ?? []
      return alpha(colour) > 0.04 && sizes.slice(2).some((n) => n !== 0)
    })
    return ringed || (cs.outlineStyle !== 'none' && parseFloat(cs.outlineWidth) > 0)
  }
  // A control with no fill and no edge whose words start well inside its own box.
  const unpaintedInset = (el) => {
    if (!el.matches('button, a[href], [role="button"]') || edged(el)) return 0
    // Its first ink: a filled tile inside it (a logo) is where it visibly starts, not the words in the tile.
    const left = inkLeft(el)
    return Number.isFinite(left) ? left - el.getBoundingClientRect().left : 0
  }
  for (const row of document.querySelectorAll('body *')) {
    if (excused(row) || !shown(row)) continue
    const cs = getComputedStyle(row)
    if (!cs.display.includes('flex') || !cs.flexDirection.startsWith('row') || cs.flexWrap !== 'wrap') continue
    const kids = [...row.children].filter((k) => shown(k) && getComputedStyle(k).position !== 'absolute')
    if (kids.length < 2) continue
    const first = kids[0].getBoundingClientRect()
    // Laid out as two ends: space between, or the last pushed over by an auto margin.
    const ends = cs.justifyContent === 'space-between' || getComputedStyle(kids[kids.length - 1]).marginLeft === 'auto'
    if (!ends) continue
    const wrapped = kids.filter((k) => k.getBoundingClientRect().top >= first.bottom - 1)
    if (!wrapped.length) continue
    // The columns the first line starts things at: where its ink starts, and where its words start.
    // Every run of words in it counts: the first may be a grip's dots, and the name after it is the column.
    const cols = [inkLeft(kids[0])]
    const tw = document.createTreeWalker(kids[0], NodeFilter.SHOW_TEXT, { acceptNode: (n) => (n.textContent.trim() ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT) })
    for (let n = tw.nextNode(); n; n = tw.nextNode()) { const r = rectsOf(n)[0]; if (r) cols.push(r.left) }
    for (const k of wrapped) {
      if (k.getBoundingClientRect().left > row.getBoundingClientRect().left + parseFloat(cs.paddingLeft) + 2) continue
      const ink = inkLeft(k)
      if (!Number.isFinite(ink)) continue
      const off = Math.min(...cols.map((c) => Math.abs(c - ink)))
      if (off > 3) add('wrapped row out of line', k, `the end of a two-ended row fell to its own line and starts ${off.toFixed(0)}px off anything above it in ${say(row).slice(0, 40)}`)
    }
  }
  // A control with no fill at the start of a line, under or over something that starts where its box does.
  for (const c of document.querySelectorAll('button, a[href], [role="button"]')) {
    if (excused(c) || !shown(c)) continue
    const inset = unpaintedInset(c)
    if (inset < 6) continue
    const cr = c.getBoundingClientRect()
    let frame = c.parentElement
    while (frame && frame !== document.body && !painted(frame)) frame = frame.parentElement
    if (!frame) continue
    // Only a control with words in it: an icon in a round button is centred in it on purpose.
    if (!c.textContent.trim() || c.getAttribute('aria-label') && !c.textContent.trim()) continue
    const others = [...frame.querySelectorAll('*')].filter((e) => e !== c && !c.contains(e) && !e.contains(c) && e.children.length === 0 && e.textContent.trim() && shown(e))
    // The line just above or just below it, not something a screen away that happens to share an edge.
    const lined = others.find((e) => {
      const range = document.createRange(); range.selectNodeContents(e)
      const r = [...range.getClientRects()][0]
      if (!r || Math.abs(r.left - cr.left) > 2) return false
      const above = r.bottom <= cr.top + 2 && cr.top - r.bottom < 28
      const below = r.top >= cr.bottom - 2 && r.top - cr.bottom < 28
      return above || below
    })
    if (lined) add('words inset from the line', c, `a control with no fill starts its words ${inset.toFixed(0)}px in from "${lined.textContent.trim().slice(0, 30)}", which starts where its box does`)
  }
  /* -- pictures ---------------------------------------------------------------- */
  for (const img of document.querySelectorAll('img')) {
    if (img.complete && img.naturalWidth === 0 && shown(img) && !excused(img)) add('image did not load', img, img.getAttribute('src')?.slice(0, 60) ?? '')
  }

  /* -- the end of the page, clear of the bottom bar ------------------------------ */
  {
    const dock = [...document.querySelectorAll('body *')].find((e) => {
      const cs = getComputedStyle(e); const r = e.getBoundingClientRect()
      return cs.position === 'fixed' && r.bottom >= innerHeight - 40 && r.width > innerWidth * 0.4 && r.height < 140 && shown(e)
    })
    if (dock) {
      const was = scrollY
      scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' })
      const top = dock.getBoundingClientRect().top
      let last = null, lastBottom = -1
      for (const t of document.querySelectorAll('main *')) {
        if (layer(t) || !t.textContent.trim() || t.children.length > 0 || !shown(t)) continue
        // Only what can be seen: a countdown's digits below its window are not the end of the page.
        const seen = cut(t.getBoundingClientRect(), clipOf(t))
        if (!seen || seen.height < 4) continue
        const b = seen.bottom
        if (b > lastBottom) { lastBottom = b; last = t }
      }
      if (last && lastBottom > top + 2) add('hidden under the bottom bar', last, `the page ends ${(lastBottom - top).toFixed(0)}px under the bar`)
      scrollTo({ top: was, behavior: 'instant' })
    }
  }

  return out.map(({ kind, what, detail }) => ({ kind, what, detail }))
}
