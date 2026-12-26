// Keeps the whole app on the device, so that it opens without internet.
// The build fills in the two constants: a new version for every change, and [address, never changes] for each file.
const VERSION = __VERSION__
const FILES = __FILES__

const PREFIX = 'daddybacus-'
const CACHE = PREFIX + VERSION
const address = (path) => new URL(path, self.registration.scope).href
const HOME = address('index.html')
const KNOWN = new Set(FILES.map(([path]) => address(path)))

async function store([path, permanent]) {
  const cache = await caches.open(CACHE)
  const url = address(path)
  // Files with a fingerprint in the name, like the voice, are taken over from the previous version.
  const kept = permanent && (await caches.match(url))
  if (kept) return cache.put(url, kept)
  const response = await fetch(url, permanent ? {} : { cache: 'no-cache' })
  if (!response.ok) throw new Error(`${response.status} for ${url}`)
  return cache.put(url, response)
}

async function answer(url) {
  const cache = await caches.open(CACHE)
  return (await cache.match(url)) ?? fetch(url)
}

self.addEventListener('install', (event) => event.waitUntil(Promise.all(FILES.map(store))))

// A new version takes over when the app is next opened, never in the middle of a lesson.
self.addEventListener('activate', (event) => event.waitUntil((async () => {
  const names = await caches.keys()
  await Promise.all(names.filter((name) => name.startsWith(PREFIX) && name !== CACHE).map((name) => caches.delete(name)))
  await self.clients.claim()
})()))

self.addEventListener('fetch', (event) => {
  const { method, mode, url } = event.request
  if (method !== 'GET') return
  if (mode === 'navigate') event.respondWith(answer(HOME))
  else if (KNOWN.has(url)) event.respondWith(answer(url))
})
