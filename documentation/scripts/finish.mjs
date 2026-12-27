// After the build: every script written into a page becomes a file beside it, so the
// site runs under a rule that allows none of the first kind (frontend/vercel.json).
import { createHash } from 'node:crypto'
import { readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
const at = process.argv.indexOf('--outDir')
const root = resolve(at > 0 ? process.argv[at + 1] : 'dist')
let moved = 0
for (const file of readdirSync(root, { recursive: true }).filter((f) => f.endsWith('.html')).map((f) => join(root, f))) {
  const html = readFileSync(file, 'utf8')
  const now = html.replace(/<script((?![^>]*\bsrc=)(?![^>]*json)[^>]*)>([\s\S]+?)<\/script>/g, (_, attrs, body) => {
    const name = `inline.${createHash('sha256').update(body).digest('hex').slice(0, 10)}.js`
    writeFileSync(join(root, 'assets', name), body)
    moved++
    return `<script${attrs} src="/documentation/assets/${name}"></script>`
  })
  if (now !== html) writeFileSync(file, now)
}
for (const f of readdirSync(join(root, 'pagefind')).filter((f) => /^pagefind-(component|modular|highlight|ui)/.test(f))) rmSync(join(root, 'pagefind', f))
console.log(`${moved} written-in scripts moved into files`)
