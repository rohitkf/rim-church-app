import { supabaseEnv } from './api/_appIcon.js'
import { guard } from './api/_documentation.js'

/* The documentation is the Owner's to read (api/_documentation.js). Nothing else in the app comes through here. */
export const config = { runtime: 'nodejs', matcher: ['/documentation', '/documentation/:path*'] }

export default function middleware(request) {
  return guard(request, supabaseEnv())
}
