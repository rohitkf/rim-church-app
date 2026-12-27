import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { resolveBuildId, serviceWorkerBuildId } from './build/swBuildId.ts'
import { manifestFromFunction } from './build/manifestFromFunction.ts'
import { releasesFile } from './build/releasesFile.ts'

// One id, spent in two places: stamped into the service worker so the file
// differs between deploys, and handed to the app so a page can tell whether
// the worker that just installed is the build it is already running.
const buildId = resolveBuildId()

export default defineConfig({
  plugins: [react(), tailwindcss(), serviceWorkerBuildId(buildId), manifestFromFunction(), releasesFile()],
  define: { __RIM_BUILD_ID__: JSON.stringify(buildId) },
  // The project root, the edge functions, the migrations, and nothing
  // more of the repo: a test reads push-notify's copy of the notification
  // map to hold it to the app's (src/lib/notificationLink.test.ts),
  // another reads the page-access rules out of migration 0123 to hold
  // them to lib/pageAccess, a third runs the code that checks Resend's
  // signature and holds the two registration-email functions to one tag
  // (src/lib/registrationEmailNews.test.ts), and a fourth holds every
  // function's imports to an exact version
  // (src/lib/functionImports.test.ts). The dev server serves what this
  // allows, so it names those folders rather than the parent (a single
  // file is not accepted, or the migrations would be one file).
  server: {
    fs: {
      allow: ['.', '../supabase/functions', '../supabase/migrations'],
    },
  },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./src/test/setup.ts'],
    // Styles are left out of the tests, but for a stylesheet read as text (lib/looks.test.ts).
    css: { include: [/\.css\?raw$/] },
    // The edge functions name their client as Deno does; lib/inviteFunction.test.ts runs one with a pretend client.
    alias: [{ find: /^jsr:@supabase\/supabase-js@.*$/, replacement: fileURLToPath(new URL('./node_modules/@supabase/supabase-js/dist/index.mjs', import.meta.url)) }],
  },
})
