import { z } from 'zod'

/**
 * Zod checks whether it may build its checks as code (`new Function`) the
 * first time it reads an object. The page's content policy says no, as it
 * should, and some browsers then report the refusal as a content-policy
 * error even though Zod catches it and carries on: five Android phones sent
 * "Blocked by the content policy: script-src eval" to App Health between 27
 * November and 13 December 2026. `jitless` tells Zod not to ask, so nothing
 * is refused; it reads every answer the plain way, as it already did here.
 * Imported first in main.tsx, before anything reads an answer.
 */
z.config({ jitless: true })
