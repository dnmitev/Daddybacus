import { viteSingleFile } from 'vite-plugin-singlefile'
import { defineConfig } from 'vitest/config'

// One self-contained index.html: open it with a double click, no server and no internet needed.
export default defineConfig({
  base: './',
  build: { chunkSizeWarningLimit: 20_000 }, // the recorded voice is inside
  plugins: [viteSingleFile()],
  test: { include: ['src/**/*.test.ts'] },
})
