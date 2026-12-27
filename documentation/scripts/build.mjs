// Database pages, checks, site, finishing touches: in that order, stopping at the first that fails.
import { spawnSync } from 'node:child_process'
const passed = process.argv.slice(2)
for (const [what, ...args] of [['scripts/database.mjs'], ['scripts/check.mjs'], ['node_modules/astro/bin/astro.mjs', 'build', ...passed], ['scripts/finish.mjs', ...passed]]) {
  const { status } = spawnSync(process.execPath, [what, ...args], { stdio: 'inherit' })
  if (status) process.exit(status)
}
