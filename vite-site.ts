import { createHash } from 'node:crypto'
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import type { Plugin } from 'vite'

/** Makes the site installable: links the manifest and writes a service worker that knows every file. */
export function installable(): Plugin {
  let publicDir = ''
  return {
    name: 'installable',
    configResolved: (config) => { publicDir = config.publicDir },
    transformIndexHtml: () => [
      { tag: 'link', attrs: { rel: 'manifest', href: './manifest.webmanifest' }, injectTo: 'head' },
      { tag: 'link', attrs: { rel: 'apple-touch-icon', href: './icons/180.png' }, injectTo: 'head' },
      { tag: 'meta', attrs: { name: 'theme-color', content: '#52c5bd' }, injectTo: 'head' },
    ],
    generateBundle: {
      order: 'post',
      handler(_, bundle) {
        const worker = readFileSync('pwa/sw.js', 'utf8')
        const hash = createHash('sha256').update(worker)
        const files: [path: string, permanent: boolean][] = []
        for (const [path, item] of Object.entries(bundle).sort(([a], [b]) => a.localeCompare(b))) {
          hash.update(path).update(item.type === 'chunk' ? item.code : item.source)
          files.push([path, path.startsWith('assets/')])
        }
        for (const path of (readdirSync(publicDir, { recursive: true }) as string[]).sort()) {
          if (!/\.(png|webmanifest)$/.test(path)) continue
          hash.update(path).update(readFileSync(join(publicDir, path)))
          files.push([path.replaceAll('\\', '/'), false])
        }
        this.emitFile({
          type: 'asset', fileName: 'sw.js',
          source: worker.replace('__VERSION__', JSON.stringify(hash.digest('hex').slice(0, 12))).replace('__FILES__', JSON.stringify(files)),
        })
      },
    },
  }
}
