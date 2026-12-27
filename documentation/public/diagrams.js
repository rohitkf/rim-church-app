// Draws every flowchart on the page, in the page's own light or dark, and again when that changes.
(() => {
  const boxes = [...document.querySelectorAll('pre.mermaid')]
  if (!boxes.length) return
  // Sequence and state charts draw the quotes round a label as part of it; the other kinds need them.
  const bare = (w) =>
    /^\s*sequenceDiagram/.test(w) ? w.replaceAll('"', '') : /^\s*stateDiagram/.test(w) ? w.replace(/: *"(.*)" *$/gm, ': $1') : w
  const words = boxes.map((b) => bare(b.textContent))
  let turn = 0
  const draw = async () => {
    const mine = ++turn
    mermaid.initialize({ startOnLoad: false, theme: document.documentElement.dataset.theme === 'dark' ? 'dark' : 'neutral', securityLevel: 'strict' })
    for (let i = 0; i < boxes.length && mine === turn; i++) {
      try {
        boxes[i].innerHTML = (await mermaid.render(`diagram-${mine}-${i}`, words[i])).svg
        // Never drawn so small that it cannot be read: a wide one is slid sideways inside its box.
        const svg = boxes[i].firstElementChild
        svg.style.minWidth = `${svg.viewBox.baseVal.width * 0.8}px`
        if (boxes[i].scrollWidth > boxes[i].clientWidth) boxes[i].tabIndex = 0
      } catch (e) { console.error('Diagram', i, e) }
    }
  }
  draw()
  new MutationObserver(draw).observe(document.documentElement, { attributeFilter: ['data-theme'] })
})()
