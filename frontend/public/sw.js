/*
 * Service worker for the RIM app.
 *
 * Hand-written rather than generated, because the one thing that must never
 * happen here is a stale or wrongly-shared answer to a data request: rotas,
 * availability and checklists are read through Supabase with a per-user
 * token, and a cache that served one volunteer another's view would be
 * worse than no offline support at all. So this worker caches exactly two
 * things — the app shell and immutable build assets — and gets out of the
 * way of everything else.
 *
 * Bump CACHE_VERSION to retire every old cache on the next activation.
 */
/*
 * Filled in by the build (see build/swBuildId.ts). Its only job is to be
 * different from the last deploy's: a byte-identical sw.js installs no new
 * worker, and an app that installs no new worker can never say that one is
 * ready. Left as the placeholder here so a dev build reads honestly, and
 * so the build fails loudly if this line is ever lost.
 */
const BUILD_ID = '__RIM_BUILD_ID__'

const CACHE_VERSION = 'v2'
const SHELL_CACHE = `rim-shell-${CACHE_VERSION}`
const ASSET_CACHE = `rim-assets-${CACHE_VERSION}`
const FONT_CACHE = `rim-fonts-${CACHE_VERSION}`
const CURRENT_CACHES = [SHELL_CACHE, ASSET_CACHE, FONT_CACHE]

const SHELL_URL = '/index.html'
const OFFLINE_URL = '/offline.html'
const MANIFEST_URL = '/manifest.webmanifest'

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(SHELL_CACHE)
      // cache: 'reload' so installing a new worker never picks the shell up
      // out of the HTTP cache it is meant to be replacing.
      .then((cache) => cache.addAll([new Request(SHELL_URL, { cache: 'reload' }), OFFLINE_URL])),
  )
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const names = await caches.keys()
      await Promise.all(
        names.filter((n) => n.startsWith('rim-') && !CURRENT_CACHES.includes(n)).map((n) => caches.delete(n)),
      )
      // Navigation preload lets the browser start the network request while
      // the worker boots, so going online-first costs nothing.
      if (self.registration.navigationPreload) await self.registration.navigationPreload.enable()

      // Deliberately no clients.claim(). Claiming a page that is still
      // loading fires controllerchange in the middle of that load, and the
      // page has no way to tell that apart from a real update — which cost
      // the first visit after a deploy a forced reload that aborted the
      // document mid-flight and left a blank screen. The worker takes over
      // on the next navigation instead, which is one visit later and
      // entirely safe.
    })(),
  )
})

// The page asks for the update rather than being reloaded from under the
// user mid-sentence.
self.addEventListener('message', (event) => {
  if (event.data === 'SKIP_WAITING') {
    self.skipWaiting()
    return
  }

  // Which build this worker is. A page that has just been opened after a
  // deploy is already running the new code, and being told to reload onto
  // what it is already running is a prompt that costs trust every time it
  // appears. It asks; this answers; the banner stays away.
  if (event.data && event.data.type === 'BUILD_ID') {
    const port = event.ports && event.ports[0]
    if (port) port.postMessage({ buildId: BUILD_ID })
  }
})

/* ------------------------------------------------------------------ *
 * Notifications
 * ------------------------------------------------------------------ */

// A push that arrives while the app is closed. The payload is the same
// shape the page uses for an in-app notification, so both routes end up
// showing the same thing and clicking either lands in the same place.
self.addEventListener('push', (event) => {
  let payload = {}
  try {
    payload = event.data ? event.data.json() : {}
  } catch {
    // A push with no body, or one that isn't ours. Still worth announcing:
    // userVisibleOnly means the browser will show its own if we don't.
    payload = {}
  }

  const title = payload.title || 'Rehoboth International Ministries'
  event.waitUntil(
    (async () =>
      self.registration.showNotification(title, {
        body: payload.body || 'Something needs you in the app.',
        icon: await notificationIcon(),
        badge: '/badge-96.png',
        // One per kind: ten new posts should be one line and one buzz, not
        // ten of each.
        tag: payload.tag || 'rim',
        data: { href: payload.href || '/' },
      }))(),
  )
})

// Clicking a notification opens the page it came from — focusing a window
// that is already open rather than piling up new ones.
self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  const href = (event.notification.data && event.notification.data.href) || '/'
  const target = new URL(href, self.location.origin)

  event.waitUntil(
    (async () => {
      const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true })
      for (const client of windows) {
        if (new URL(client.url).origin !== target.origin) continue
        await client.focus()
        // navigate() is not implemented everywhere; the page listens for
        // this message and routes itself, which also keeps the SPA's
        // history intact instead of reloading it.
        client.postMessage({ type: 'NOTIFICATION_CLICK', href: target.pathname + target.search + target.hash })
        return
      }
      await self.clients.openWindow(target.href)
    })(),
  )
})

function isFontRequest(url) {
  return url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com'
}

/** Immutable build output: the filename changes whenever the bytes do. */
function isHashedAsset(url) {
  return url.origin === self.location.origin && url.pathname.startsWith('/assets/')
}

async function cacheFirst(request, cacheName) {
  const cache = await caches.open(cacheName)
  const hit = await cache.match(request)
  if (hit) return hit
  const response = await fetch(request)
  // Opaque responses (no-cors fonts) report status 0 and are still worth
  // keeping; anything that actually failed is not.
  if (response && (response.ok || response.type === 'opaque')) {
    cache.put(request, response.clone())
  }
  return response
}

/** The network's answer when there is one; the last one kept when there is not. */
async function networkFirst(request, cacheName) {
  const cache = await caches.open(cacheName)
  try {
    const response = await fetch(request)
    if (response && response.ok) cache.put(request, response.clone())
    return response
  } catch {
    return (await cache.match(request)) ?? Response.error()
  }
}

/**
 * The picture beside a notification: the church's own icon when the
 * manifest last read names one (the App Logo, see api/_appIcon.js), the
 * app's own otherwise. Read from the kept copy, never the network: a push
 * has to be shown at once, with or without a connection.
 */
async function notificationIcon() {
  try {
    const cache = await caches.open(ASSET_CACHE)
    const kept = await cache.match(MANIFEST_URL)
    const manifest = kept ? await kept.json() : null
    const icons = manifest && Array.isArray(manifest.icons) ? manifest.icons : []
    const own = icons.find((icon) => icon && icon.sizes === '192x192' && typeof icon.src === 'string')
    if (own && own.src.startsWith('/app-icon/')) return own.src
  } catch {
    // No kept copy, or one that is not a manifest. The app's own icon.
  }
  return '/icon-192.png'
}

/**
 * Keep the offline shell pointing at the build that is actually deployed.
 *
 * The shell was cached once, at install, and a worker only installs when
 * sw.js itself changes — so after a few deploys the cached /index.html
 * names hashed assets that no longer exist. Served offline, that shell
 * asks for files nothing has and nothing can fetch, and the result is a
 * blank screen rather than an offline one. Refreshing it after every
 * successful navigation costs one cache write and keeps the fallback
 * honest.
 */
async function refreshShell(response) {
  try {
    const cache = await caches.open(SHELL_CACHE)
    await cache.put(SHELL_URL, response)
  } catch {
    // A full cache or a private-mode quota error. Nothing here is worth
    // failing a navigation over.
  }
}

async function handleNavigation(event) {
  try {
    const preloaded = await event.preloadResponse
    const response = preloaded || (await fetch(event.request))
    // Only a real, complete HTML answer is worth keeping: a 404 or a 500
    // page cached as the shell would be served to every offline route.
    if (response && response.ok && response.type === 'basic') {
      event.waitUntil(refreshShell(response.clone()))
    }
    return response
  } catch {
    // Offline. The app is a single-page app, so any route is served by the
    // one cached shell and the router takes it from there.
    const cache = await caches.open(SHELL_CACHE)
    return (await cache.match(SHELL_URL)) ?? (await cache.match(OFFLINE_URL)) ?? Response.error()
  }
}

self.addEventListener('fetch', (event) => {
  const { request } = event

  // Only ever touch plain GETs. A POST to Supabase, an auth refresh, a
  // realtime upgrade — none of that belongs in a cache.
  if (request.method !== 'GET') return

  const url = new URL(request.url)

  // The documentation is a site of its own, for the Owner. Kept as the app's
  // shell, a page of it is what the app would open as with no signal.
  if (url.origin === self.location.origin && /^\/documentation(\/|$)/.test(url.pathname)) return

  if (request.mode === 'navigate') {
    event.respondWith(handleNavigation(event))
    return
  }

  if (isHashedAsset(url)) {
    event.respondWith(cacheFirst(request, ASSET_CACHE))
    return
  }

  if (isFontRequest(url)) {
    event.respondWith(cacheFirst(request, FONT_CACHE))
    return
  }

  // The manifest names the church's own icon, and that changes when the
  // logo does (api/manifest.js). Asked for fresh every time; the copy kept
  // is for when there is no network, and for the notification's icon.
  if (url.origin === self.location.origin && url.pathname === MANIFEST_URL) {
    event.respondWith(networkFirst(request, ASSET_CACHE))
    return
  }

  if (url.origin === self.location.origin && /\.(png|svg|webmanifest|ico)$/.test(url.pathname)) {
    event.respondWith(cacheFirst(request, ASSET_CACHE))
    return
  }

  // Everything else — every Supabase call included — goes straight to the
  // network, untouched and uncached.
})
