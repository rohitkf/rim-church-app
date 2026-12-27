import { copyFileSync, readFileSync } from 'node:fs'
import { defineConfig } from 'astro/config'
import starlight from '@astrojs/starlight'

const pictures = JSON.parse(readFileSync(new URL('pictures.json', import.meta.url), 'utf8'))
const areas = Object.keys(JSON.parse(readFileSync(new URL('facts/database.json', import.meta.url), 'utf8')).tables.reduce((a, t) => ({ ...a, [t.area]: 1 }), {})).sort()
// Mermaid's own finished file, so the site holds one script and not a hundred.
copyFileSync(new URL('node_modules/mermaid/dist/mermaid.min.js', import.meta.url), new URL('public/mermaid.min.js', import.meta.url))

const base = '/documentation'
const plain = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;')
/** Turns ```mermaid into a flowchart, and puts a page's pictures under its first paragraph. */
const extras = () => (tree, file) => {
  let drawn = false
  const walk = (n) => n.children?.forEach((c, i) => {
    // Links are written /screens/calendar#a-heading; the page is /documentation/screens/calendar.html.
    if (c.type === 'link' && c.url.startsWith('/')) c.url = base + c.url.replace(/^([^#]*[^#/])(#|$)/, '$1.html$2')
    if (c.type === 'code' && c.lang === 'mermaid') { drawn = true; n.children[i] = { type: 'html', value: `<pre class="mermaid" tabindex="0">${plain(c.value)}</pre>` } } else walk(c)
  })
  walk(tree)
  const page = file.path?.replace(/\\/g, '/').match(/content\/docs\/(.*)\.md$/)?.[1]
  const shots = pictures[page]
  if (shots) tree.children.splice(Math.min(1, tree.children.length), 0, { type: 'html', value: shots.map((s) => `<figure class="shots"><div><a href="${base}/shots/${s}-desktop.webp"><img loading="lazy" src="${base}/shots/${s}-desktop.webp" alt="The page on a computer"></a></div><div><a href="${base}/shots/${s}-phone.webp"><img loading="lazy" src="${base}/shots/${s}-phone.webp" alt="The page on a phone"></a></div><figcaption>As the Owner sees it, on a computer and on a phone, with made-up people. Scroll inside a picture for the rest of it.</figcaption></figure>`).join('') })
  if (drawn) tree.children.push({ type: 'html', value: `<script src="${base}/mermaid.min.js"></script><script src="${base}/diagrams.js"></script>` })
}
const folder = (label, directory, collapsed = true) => ({ label, collapsed, items: [{ autogenerate: { directory } }] })

export default defineConfig({
  base,
  build: { format: 'file', assets: 'assets' },
  devToolbar: { enabled: false },
  markdown: { remarkPlugins: [extras] },
  integrations: [starlight({
    title: 'Church app documentation',
    customCss: ['./src/styles/site.css'],
    tableOfContents: { minHeadingLevel: 2, maxHeadingLevel: 3 },
    components: { SiteTitle: './src/SiteTitle.astro' },
    head: [{ tag: 'meta', attrs: { name: 'robots', content: 'noindex' } }],
    sidebar: [
      folder('Start here', 'start', false),
      folder('Every page', 'screens'),
      folder('Every Settings room', 'settings'),
      folder('Who may do what', 'access'),
      folder('Emails and notifications', 'messages'),
      folder('Data: kept, cleared, growing', 'data'),
      { label: 'Database', collapsed: true, items: [
        ...['overview', 'timed-jobs', 'live-updates', 'file-rules', 'settings-table', 'values'].map((s) => ({ slug: `database/${s}` })),
        { label: 'Tables, by area', collapsed: true, items: areas.map((a) => ({ slug: `database/${a}` })) },
        { label: 'Functions, by area', collapsed: true, items: areas.map((a) => ({ slug: `database/functions/${a}` })) },
      ] },
      folder('How it is built', 'build'),
    ],
  })],
})
