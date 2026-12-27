// Built into dist/sw.js by vite.config.ts, which fills in the two placeholders.
const PREFIX = 'nato-speller-' // caches are shared by every site on this domain
const CACHE = PREFIX + __VERSION__
const FILES = __FILES__

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE)
    // 'reload' skips the HTTP cache, so files from two versions never mix.
    await cache.addAll(FILES.map((file) => new Request(file, { cache: 'reload' })))
    await self.skipWaiting()
  })())
})

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) {
      if (key.startsWith(PREFIX) && key !== CACHE) await caches.delete(key)
    }
    await self.clients.claim()
  })())
})

// Saved copy first, so it opens instantly; a new version shows on the next open.
self.addEventListener('fetch', (event) => {
  const { request } = event
  if (request.method !== 'GET' || !request.url.startsWith(self.registration.scope)) return
  event.respondWith((async () => {
    const cache = await caches.open(CACHE)
    const saved = await cache.match(request.mode === 'navigate' ? './' : request, {
      ignoreSearch: true,
      ignoreVary: true,
    })
    return saved ?? fetch(request)
  })())
})
