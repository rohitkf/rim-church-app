// Fails on a link to a page or a heading that is not there, a flowchart that cannot be drawn,
// anything that looks like somebody's email address, phone number or a secret, and
// a page, a right, a notification, a job or a table the app has and the documentation never names.
import { readdirSync, readFileSync } from 'node:fs'
import { join, relative } from 'node:path'
import GithubSlugger from 'github-slugger'
import { JSDOM } from 'jsdom'
const { window } = new JSDOM('')
Object.assign(globalThis, { window, document: window.document })
const { default: mermaid } = await import('mermaid')
const root = new URL('../src/content/docs/', import.meta.url).pathname.replace(/^\/(\w:)/, '$1')
const files = readdirSync(root, { recursive: true }).filter((f) => f.endsWith('.md'))
const pages = new Map(), problems = []
for (const f of files) {
  const text = readFileSync(join(root, f), 'utf8').replace(/\r/g, '')
  const [, front = ''] = text.match(/^---\n([\s\S]*?)\n---/) ?? []
  const slug = front.match(/^slug: "?([^"\n]*)/m)?.[1] ?? relative('.', f).replace(/\\/g, '/').replace(/\.md$/, '').replace(/^index$/, '')
  const body = text.slice(front.length + 8), plain = body.replace(/^```[\s\S]*?^```/gm, '')
  const s = new GithubSlugger()
  pages.set('/' + slug, { f, text, body, plain, heads: new Set([...plain.matchAll(/^#{2,6} (.+)$/gm)].map((m) => s.slug(m[1].replace(/\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/[`*]/g, '')))) })
  if (!/^title: /m.test(front) || !/^description: /m.test(front)) problems.push(`${f}: no title or description`)
}
let links = 0, drawings = 0
for (const [, p] of pages) {
  for (const m of p.plain.matchAll(/\]\((\/[^)\s]*)\)/g)) {
    links++
    const [to, head] = m[1].split('#'), page = pages.get(to.replace(/\/$/, '') || '/')
    if (!page) problems.push(`${p.f}: no page ${to}`)
    else if (head && !page.heads.has(head)) problems.push(`${p.f}: no heading ${m[1]}`)
  }
  for (const m of p.body.matchAll(/^```mermaid\n([\s\S]*?)^```/gm)) {
    drawings++
    try { await mermaid.parse(m[1]) } catch (e) { problems.push(`${p.f}: flowchart ${String(e.message).split('\n').slice(0, 3).join(' ')}`) }
  }
  for (const [kind, re] of [['email', /[\w.+-]+@(?!example\.|removed\.invalid|[\w-]*\.?example|supabase|astrojs|2x)[\w-]+\.[a-z]{2,}/gi], ['phone', /(?<![\d.])(?:\+44|07\d{3})[\s\d]{8,}/g], ['secret', /\b(?:eyJ[\w-]{20,}|sbp_\w{10,}|re_\w{15,}|sk-[\w-]{15,})/g]]) for (const m of p.text.matchAll(re)) problems.push(`${p.f}: looks like a ${kind}: ${m[0].slice(0, 6)}…`)
}
// What the code has, the documentation names. Each list is read from the code, so a new one fails here until it is written about.
const repo = (p) => readFileSync(new URL(`../../${p}`, import.meta.url), 'utf8')
const words = (where) => [...pages].filter(([slug]) => slug.startsWith(where)).map(([, p]) => p.text).join('\n')
const between = (text, from, to) => text.slice(text.indexOf(from), text.indexOf(to, text.indexOf(from)))
const app = repo('frontend/src/App.tsx'), all = words('/')
const counted = []
const named = (what, list, text, how = (n) => '`' + n) => {
  counted.push(`${list.length} ${what}s`)
  if (!list.length) problems.push(`no ${what} found in the code: this check needs mending`)
  list.filter((n) => !text.includes(how(n))).forEach((n) => problems.push(`not written about: ${what} ${n}`))
}
named('address', [...app.matchAll(/<Route path="(\/[^"]*)"/g)].map((m) => m[1]), all, (n) => '`' + n.replace(/:.*/, ''))
named('Settings room', [...repo('frontend/src/lib/settingsSections.ts').matchAll(/to: '(\/settings\/[\w-]+)'/g)].map((m) => m[1]), words('/settings'), (n) => '`' + n + '`')
named('right', [...between(repo('frontend/src/lib/permissions.ts'), 'export const CATALOG', 'export type CapabilityKey').matchAll(/^ {2}'([\w.]+)':/gm)].map((m) => m[1]), words('/access'))
named('notification', [...between(repo('frontend/src/lib/notificationLink.ts'), 'export const NOTIFICATION_TYPES', ']').matchAll(/'(\w+)'/g)].map((m) => m[1]), words('/messages'))
named('server function', readdirSync(new URL('../../supabase/functions/', import.meta.url), { withFileTypes: true }).filter((d) => d.isDirectory() && !d.name.startsWith('_')).map((d) => d.name), words('/build'))
const facts = JSON.parse(readFileSync(new URL('../facts/database.json', import.meta.url), 'utf8')), known = new Set(facts.tables.map((t) => t.name))
for (const f of readdirSync(new URL('../../supabase/migrations/', import.meta.url)).filter((n) => n.slice(0, 4) > facts.version)) {
  for (const m of repo(`supabase/migrations/${f}`).matchAll(/create table (?:if not exists )?(?:public\.)?(\w+)/gi)) if (!known.has(m[1])) problems.push(`not written about: table ${m[1]} (${f}); read the facts again, README.md`)
}
console.log(`${pages.size} pages, ${links} links between them, ${drawings} flowcharts; named: ${counted.join(', ')}`)
if (problems.length) { console.error(problems.join('\n')); console.error(`${problems.length} problems`); process.exit(1) }
