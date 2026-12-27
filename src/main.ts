import './style.css'
import { Progress } from './lessons/progress'
import { Installer } from './pwa/installer'
import { chime } from './speech/chime'
import { AudioClipPlayer, type ClipIndex } from './speech/clipPlayer'
import { RecordedVoice } from './speech/recordedVoice'
import clipIndex from './speech/recording/voice.json'
import { loadRecording } from './speech/recording/inside'
import { Speaker } from './speech/speaker'
import { SystemVoice } from './speech/systemVoice'
import { mountApp } from './ui/app'

function storage(): Storage | undefined {
  try { return window.localStorage } catch { return undefined }
}

const clips = new AudioClipPlayer(clipIndex as unknown as ClipIndex, loadRecording)
// A natural voice of the browser knows whole sentences best; otherwise our own recording, which always works.
const speaker = new Speaker(
  [
    new SystemVoice('speechSynthesis' in window ? window.speechSynthesis : undefined),
    new RecordedVoice(clips, clips),
  ],
  (ms) => new Promise((done) => setTimeout(done, ms)),
)

mountApp(document.querySelector<HTMLElement>('#app')!, { speaker, progress: new Progress(storage()), rng: Math.random, installer: new Installer(window), chime: (kind) => { if (!speaker.muted) chime(kind) } })

if (import.meta.env.MODE === 'site') {
  // Keep the app for offline use once the voice is here, so that the two do not download it twice.
  void clips.prepare().catch(() => {}).then(() => navigator.serviceWorker?.register('./sw.js')).catch(() => {})
}
