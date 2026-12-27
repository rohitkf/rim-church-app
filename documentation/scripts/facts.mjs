// Turns the answer to facts.sql into facts/database.json, adding what the repository knows:
// which migration wrote a thing, and where the app asks for it. A table or a function
// belongs to the area whose notes explain it, so a new one is explained there first.
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
const at = new URL('../', import.meta.url), repo = new URL('../', at)
const read = (p, from = repo) => readFileSync(new URL(p, from), 'utf8')
let facts = JSON.parse(readFileSync(process.argv[2], 'utf8'))
while (facts && !facts.tables) facts = Array.isArray(facts) ? facts[0] : facts.facts
const home = { tables: {}, functions: {} }
for (const f of readdirSync(new URL('notes/', at))) for (const kind of ['tables', 'functions']) for (const n of Object.keys(JSON.parse(read(`notes/${f}`, at))[kind] ?? {})) home[kind][n] = f.replace('.json', '')
const lost = ['tables', 'functions'].flatMap((k) => facts[k].filter((x) => !home[k][x.name]).map((x) => `${k}: ${x.name}`))
if (lost.length) { console.error(`Explain these in a notes/<area>.json first:\n${[...new Set(lost)].join('\n')}`); process.exit(1) }

const migrations = readdirSync(new URL('supabase/migrations/', repo)).filter((f) => f.endsWith('.sql')).sort().map((f) => [f, read(`supabase/migrations/${f}`)])
const code = ['frontend/src', 'frontend/api', 'supabase/functions', 'backend/app'].flatMap((d) => readdirSync(new URL(`${d}/`, repo), { recursive: true }).map((f) => `${d}/${f.replace(/\\/g, '/')}`)).filter((f) => /\.(tsx?|js|py)$/.test(f) && !/test/.test(f)).sort().map((f) => [f, read(f)])
const collect = (from, re) => { const by = {}; for (const [f, text] of from) for (const m of text.matchAll(re)) (by[m[1].toLowerCase()] ??= new Set()).add(f); return (n) => [...(by[n] ?? [])] }
const wrote = collect(migrations, /create\s+(?:or\s+replace\s+)?function\s+(?:public\.)?"?(\w+)/gi)
const shaped = collect(migrations, /(?:create|alter)\s+table\s+(?:if\s+(?:not\s+)?exists\s+)?(?:only\s+)?(?:public\.)?"?(\w+)/gi)
const calls = collect(code, /rpc\(\s*['"`](\w+)/g), reads = collect(code, /from\(\s*['"`](\w+)/g)
const names = facts.tables.map((t) => t.name).sort()
const out = {
  read: new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }),
  version: String(facts.version).padStart(4, '0'),
  tables: facts.tables.map((t) => ({ ...t, area: home.tables[t.name], migrations: shaped(t.name), reads: reads(t.name) })),
  functions: facts.functions.map(({ src, ...f }) => {
    const words = new Set(`${f.args} ${f.res} ${src.replace(/--.*/g, '')}`.match(/\w+/g))
    return { ...f, tables: names.filter((n) => words.has(n)), area: home.functions[f.name], on: names.filter((n) => facts.tables.find((t) => t.name === n).trg?.some((g) => g.f.split('.').pop() === f.name)), newest: wrote(f.name).pop(), calls: calls(f.name) }
  }),
}
writeFileSync(new URL('facts/database.json', at), JSON.stringify(out, null, 0).replace(/\},\{"name"/g, '},\n{"name"') + '\n')
console.log(`${out.tables.length} tables and ${out.functions.length} functions, version ${out.version}`)
