// Records everything Topcho can say (src/speech/phrases.ts) with a neural Bulgarian voice.
// Adds only what is not recorded yet; with --all, records everything again.
// Usage: npm run record -- path/to/voice.onnx [--all]      Needs: pip install piper-tts, and ffmpeg.
import { spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createServer } from 'vite'

const model = process.argv[2]
if (!model) throw new Error('Give the path to a Piper voice (.onnx, with its .onnx.json next to it)')
const server = await createServer({ server: { middlewareMode: true, ws: false }, logLevel: 'error' })
const { recordings } = await server.ssrLoadModule('/src/speech/phrases.ts')
const { clipKey } = await server.ssrLoadModule('/src/speech/recordedVoice.ts')
await server.close()

const work = mkdtempSync(join(tmpdir(), 'record-'))
const script = join(work, 'script.json')
writeFileSync(script, JSON.stringify(recordings().map((text) => ({ key: clipKey(text), text }))))
mkdirSync('src/speech/recording', { recursive: true })
const { status } = spawnSync(process.env.PYTHON ?? 'python3', ['scripts/record.py', script, model, 'src/speech/recording', ...process.argv.slice(3)], { stdio: 'inherit' })
rmSync(work, { recursive: true })
process.exit(status ?? 1)
