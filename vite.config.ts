import { viteSingleFile } from 'vite-plugin-singlefile'
import { defineConfig } from 'vitest/config'
import { espeak } from './vite-espeak.ts'

// One self-contained index.html: open it with a double click, no server and no internet needed.
export default defineConfig({
  base: './',
  plugins: [espeak(), viteSingleFile()],
  test: { include: ['src/**/*.test.ts'] },
})
