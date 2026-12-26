import { fileURLToPath } from 'node:url'
import { viteSingleFile } from 'vite-plugin-singlefile'
import { defineConfig } from 'vitest/config'
import { installable } from './vite-site.ts'

// Two builds of the same app:
// - by default, one self-contained dist/index.html: open it with a double click, no server and no internet needed;
// - with --mode site, a small page with the voice beside it, which can be installed on a phone.
export default defineConfig(({ mode }) => {
  const site = mode === 'site'
  return {
    base: './',
    publicDir: site ? 'public' : false,
    plugins: [site ? installable() : viteSingleFile()],
    resolve: {
      alias: site ? [{ find: './speech/recording/inside', replacement: fileURLToPath(new URL('src/speech/recording/separate.ts', import.meta.url)) }] : [],
    },
    build: { outDir: site ? 'dist-site' : 'dist', chunkSizeWarningLimit: 20_000 }, // the recorded voice is inside dist
    test: { include: ['src/**/*.test.ts'] },
  }
})
