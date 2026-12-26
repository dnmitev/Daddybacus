import { readFileSync } from 'node:fs'
import { beforeEach, expect, it, vi } from 'vitest'

const ROOT = 'https://example.org/Daddybacus/'
const code = readFileSync(new URL('../../pwa/sw.js', import.meta.url), 'utf8')
let stores: Map<string, Map<string, Response>>
let network: ReturnType<typeof vi.fn>

const caches = {
  open: async (name: string) => {
    if (!stores.has(name)) stores.set(name, new Map())
    const store = stores.get(name)!
    return {
      put: async (url: string, r: Response) => void store.set(new URL(url, ROOT).href, r),
      match: async (url: string) => store.get(new URL(url, ROOT).href)?.clone(),
    }
  },
  match: async (url: string) => {
    for (const s of stores.values()) { const hit = s.get(new URL(url, ROOT).href); if (hit) return hit.clone() }
  },
  keys: async () => [...stores.keys()],
  delete: async (name: string) => stores.delete(name),
}

/** Starts a worker for one release, as the browser would. */
function worker(version: string, files: [string, boolean][]) {
  const listeners: Record<string, (e: unknown) => void> = {}
  const self = {
    addEventListener: (type: string, f: (e: unknown) => void) => { listeners[type] = f },
    registration: { scope: ROOT }, location: new URL(`${ROOT}sw.js`), clients: { claim: vi.fn() },
  }
  const source = code.replace('__VERSION__', JSON.stringify(version)).replace('__FILES__', JSON.stringify(files))
  new Function('self', 'caches', 'fetch', source)(self, caches, network)
  const wait = async (type: string) => {
    let work: Promise<unknown> = Promise.resolve()
    listeners[type]!({ waitUntil: (p: Promise<unknown>) => { work = p } })
    await work
  }
  const get = async (url: string, over: object = {}) => {
    let answer: Promise<Response> | undefined
    listeners.fetch!({ request: { method: 'GET', mode: 'cors', url, ...over }, respondWith: (p: Promise<Response>) => { answer = p } })
    return answer && (await answer).text()
  }
  return { install: () => wait('install'), activate: () => wait('activate'), get }
}
const asked = () => network.mock.calls.map(([url]) => String(url).replace(ROOT, ''))

beforeEach(() => {
  stores = new Map()
  network = vi.fn(async (url: string) => new Response(`net ${String(url).replace(ROOT, '')}`))
})

const one: [string, boolean][] = [['index.html', false], ['assets/voice-1.mp3', true]]

it('works without internet after the first visit', async () => {
  const sw = worker('1', one)
  await sw.install(); await sw.activate()
  network.mockRejectedValue(new Error('offline'))
  expect(await sw.get(ROOT, { mode: 'navigate' })).toBe('net index.html')
  expect(await sw.get(`${ROOT}?from=home`, { mode: 'navigate' })).toBe('net index.html')
  expect(await sw.get(`${ROOT}assets/voice-1.mp3`)).toBe('net assets/voice-1.mp3')
})
it('downloads the voice once, even when the app is updated', async () => {
  await worker('1', one).install()
  network.mockClear()
  const next = worker('2', [['index.html', false], ['assets/app-2.js', true], ['assets/voice-1.mp3', true]])
  await next.install(); await next.activate()
  expect(asked()).toEqual(['index.html', 'assets/app-2.js'])
  expect(await next.get(`${ROOT}assets/voice-1.mp3`)).toBe('net assets/voice-1.mp3')
})
it('removes only its own old versions, since other sites share the address', async () => {
  stores.set('someone-else', new Map())
  await worker('1', one).install()
  const next = worker('2', one)
  await next.install(); await next.activate()
  expect([...stores.keys()]).toEqual(['someone-else', 'daddybacus-2'])
})
it('does not accept a broken download as an update', async () => {
  network.mockImplementation(async () => new Response('missing', { status: 404 }))
  await expect(worker('1', one).install()).rejects.toThrow('404')
})
it('leaves everything else to the browser', async () => {
  const sw = worker('1', one)
  await sw.install()
  expect(await sw.get('https://other.example/x')).toBeUndefined()
  expect(await sw.get(ROOT, { method: 'POST' })).toBeUndefined()
  expect(await sw.get(`${ROOT}unknown.txt`)).toBeUndefined()
})
