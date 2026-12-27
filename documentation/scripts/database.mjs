// Writes the database reference: the live structure (facts/database.json) with the
// explanations beside it (notes/<area>.json). Fails when a table, a column or a function has none.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
const at = new URL('../', import.meta.url)
const read = (p) => JSON.parse(readFileSync(new URL(p, at), 'utf8'))
const { tables, functions, read: when, version } = read('facts/database.json')
const areas = [...new Set(tables.map((t) => t.area))].sort()
const out = new URL('src/content/docs/database/areas/', at)
mkdirSync(new URL('functions/', out), { recursive: true })
const cell = (s) => String(s ?? '').replace(/\\?\|/g, '\\|').replace(/\s*\n\s*/g, ' ').trim()
const code = (s) => (s ? `\`${cell(s).replace(/`/g, "'")}\`` : '')
const front = (o) => `---\n${Object.entries(o).map(([k, v]) => `${k}: ${JSON.stringify(v)}`).join('\n')}\n---\n\n`
const gone = { a: 'nothing happens (refused)', r: 'refused while this row is there' }
const missing = []
const need = (v, what) => { if (!v || !String(v).trim()) missing.push(what); return v ?? '' }
const command = { SELECT: 'See', INSERT: 'Add', UPDATE: 'Change', DELETE: 'Delete', ALL: 'Everything', '*': 'Everything' }
const fold = (title, body) => (body ? `<details>\n<summary>${title}</summary>\n\n${body}\n\n</details>\n\n` : '')
// Since 0202 a table tells open pages through one of these triggers, not through the publication (`live` in the facts).
const tellers = ['live_table_changed', 'prayer_changed', 'notification_to_its_owner']
const told = (t) => t.live || (t.trg ?? []).some((g) => tellers.includes(g.f.split('.').pop()))
const list = (rows) => rows.map((r) => `- ${r}`).join('\n')

areas.forEach((area, i) => {
  const file = `notes/${area}.json`
  if (!existsSync(new URL(file, at))) { missing.push(file); return }
  const note = read(file)
  const mine = tables.filter((t) => t.area === area)
  const fns = functions.filter((f) => f.area === area).sort((a, b) => a.name.localeCompare(b.name))
  let md = front({ title: note.title, description: note.description, sidebar: { order: i + 1 }, slug: `database/${area}` })
  md += `${need(note.intro, `${area}: intro`)}\n\n**In this area:** ${mine.map((t) => `[\`${t.name}\`](/database/${area}#${t.name})`).join(', ')}.\n\nThe functions that work on them are on [their own page](/database/functions/${area}).\n\n`
  for (const t of mine) {
    const n = note.tables?.[t.name] ?? {}
    md += `## ${t.name}\n\n${need(n.what, t.name)}\n\n| | |\n| --- | --- |\n`
    for (const [k, h] of [['made', 'Made and changed by'], ['read', 'Who can see it'], ['write', 'Who can change it'], ['kept', 'How long it is kept'], ['grows', 'How it grows']]) md += `| **${h}** | ${cell(need(n[k], `${t.name}.${k}`))} |\n`
    md += `| **Arrives live** | ${told(t) ? 'Yes: open pages are told when it changes' : 'Not by itself'} |\n\n`
    const key = Object.fromEntries((t.cons ?? []).filter((c) => c.k === 'p').flatMap((c) => c.d.match(/\((.*)\)/)[1].split(', ').map((x) => [x, 1])))
    md += `| Column | Kind | Needed | Starts as | What it means |\n| --- | --- | --- | --- | --- |\n`
    for (const c of t.cols) md += `| \`${c.n}\`${key[c.n] ? ' (key)' : ''} | ${cell(c.t)} | ${c.nn ? 'Yes' : 'No'} | ${code(c.d ?? (c.g ? `worked out: ${c.g}` : ''))} | ${cell(need(n.columns?.[c.n], `${t.name}.${c.n}`))} |\n`
    md += '\n'
    const links = (t.cons ?? []).filter((c) => c.k === 'f').map((c) => `${code(c.d.replace('FOREIGN KEY ', '').replace(/ ON (DELETE|UPDATE).*/, ''))}: ${/ON DELETE CASCADE/.test(c.d) ? 'deleted with it' : /ON DELETE SET NULL/.test(c.d) ? 'emptied when it is deleted' : gone.r}`)
    md += fold(`Joined to (${links.length})`, links.length && list(links))
    const checks = (t.cons ?? []).filter((c) => !['p', 'f'].includes(c.k)).map((c) => `\`${c.n}\`: ${code(c.d)}`)
    md += fold(`Limits the database holds it to (${checks.length})`, checks.length && list(checks))
    md += fold(`Row rules, word for word (${t.pol?.length ?? 0})`, t.pol?.length && `| Rule | What for | Which rows | What may be written |\n| --- | --- | --- | --- |\n${t.pol.map((p) => `| \`${p.n}\` | ${command[p.cmd] ?? p.cmd}${p.perm === 'RESTRICTIVE' ? ' (must also pass)' : ''} | ${code(p.q)} | ${code(p.w)} |`).join('\n')}`)
    md += fold(`What happens by itself when it changes (${t.trg?.length ?? 0})`, t.trg?.length && list(t.trg.map((g) => `\`${g.n}\` (${cell(g.d.match(/(BEFORE|AFTER|INSTEAD OF) (.*?) ON /)?.[0].replace(/ ON $/, '').toLowerCase())}) runs [\`${g.f.split('.').pop()}\`](/database/functions/${functions.find((f) => f.name === g.f.split('.').pop())?.area ?? area}#${g.f.split('.').pop()})`)))
    const grants = [...(t.grants ?? []).filter((g) => g.g !== 'service_role').map((g) => `${{ authenticated: 'Signed in', anon: 'Signed out' }[g.g] ?? g.g}: ${g.p.toLowerCase()}`), ...(t.colgrants ?? []).filter((g) => g.g !== 'service_role').map((g) => `${{ authenticated: 'Signed in', anon: 'Signed out' }[g.g] ?? g.g}: ${String(g.p).toLowerCase()} on ${code(g.c ?? g.cols ?? '')}`)]
    md += fold('What may be asked for at all, before the row rules', list(grants.length ? grants : ['Nothing directly: only through functions.']))
    md += fold(`Indexes (${t.idx?.length ?? 0})`, t.idx?.length && list(t.idx.map((x) => code(x.d.replace(/^CREATE (UNIQUE )?INDEX (\S+) ON public\.\S+ /, (_, u, nm) => `${nm}: ${u ? 'one of each, ' : ''}`)))))
    md += fold('In the code', list([...(t.reads ?? []).map((r) => `\`${r}\``), ...(t.migrations ?? []).map((m) => `\`supabase/migrations/${m}\``)]))
  }
  writeFileSync(new URL(`${area}.md`, out), md)
  let fm = front({ title: `Functions: ${note.title}`, description: `Every database function for ${note.title.toLowerCase()}, and who may call it.`, sidebar: { order: i + 1, label: note.title }, slug: `database/functions/${area}` })
  fm += `A function is a job the database does itself, with its own checks. The app calls some by name; others run by themselves when a row changes (a trigger) or at a set time; others only help the rest.\n\n`
  const seen = new Set()
  for (const f of fns) {
    if (!seen.has(f.name)) { seen.add(f.name); fm += `### ${f.name}\n\n${need(note.functions?.[f.name], `${f.name}()`)}\n\n` }
    fm += `- **Given:** ${f.args ? code(f.args) : 'nothing'}\n- **Answers:** ${code(f.res)}\n- **Who may call it:** ${f.res === 'trigger' ? 'nobody; it runs by itself' : f.anon ? 'anybody, signed in or not' : f.auth ? 'anybody signed in (it checks for itself who may)' : 'only the server and other functions'}\n`
    if (f.on.length) fm += `- **Runs when these change:** ${f.on.map((t) => `[\`${t}\`](/database/${tables.find((x) => x.name === t)?.area}#${t})`).join(', ')}\n`
    if (f.tables.length) fm += `- **Touches:** ${f.tables.map((t) => `\`${t}\``).join(', ')}\n`
    if (f.calls.length) fm += `- **Called from:** ${f.calls.map((c) => `\`${c}\``).join(', ')}\n`
    fm += `- **Written in:** \`${f.newest}\`\n\n`
  }
  writeFileSync(new URL(`functions/${area}.md`, out), fm)
})
console.log(`Database reference: ${tables.length} tables, ${tables.reduce((n, t) => n + t.cols.length, 0)} columns, ${functions.length} functions, as read on ${when} (version ${version}).`)
if (missing.length) { console.error(`${missing.length} without an explanation: ${missing.slice(0, 40).join(', ')}`); if (!process.argv.includes('--draft')) process.exit(1) }
