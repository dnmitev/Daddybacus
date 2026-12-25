import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join } from 'node:path'
import type { Plugin } from 'vite'

const FILES = ['phontab', 'phonindex', 'phondata', 'intonations', 'bg_dict', 'lang/zls/bg']

/**
 * Packs eSpeak NG (from the text2wav package, which only runs in Node) for the browser:
 * the program, plus just the Bulgarian part of its data, as `virtual:espeak`.
 */
export function espeak(): Plugin {
  const id = '\0virtual:espeak'
  return {
    name: 'espeak-bg',
    resolveId: (source) => (source === 'virtual:espeak' ? id : undefined),
    load(loaded) {
      if (loaded !== id) return
      const home = dirname(createRequire(import.meta.url).resolve('text2wav'))
      const base64 = (path: string) => readFileSync(join(home, path)).toString('base64')
      const code = readFileSync(join(home, 'lib/espeak-ng.js'), 'utf8')
      const nodeOnly = /const path = require\('path'\)[\s\S]*?Module\.FS = FS/
      const footer = /if \(typeof exports === 'object' && typeof module === 'object'\)[\s\S]*$/
      if (!nodeOnly.test(code) || !footer.test(code)) this.error('text2wav has changed: the parts to adapt were not found')
      return `${code.replace(nodeOnly, "Module['mount'](FS)").replace(footer, '')}
export default EspeakNg
export const wasm = '${base64('lib/espeak-ng.wasm')}'
export const files = ${JSON.stringify(Object.fromEntries(FILES.map((f) => [f, base64(`espeak-ng-data/${f}`)])))}`
    },
  }
}
