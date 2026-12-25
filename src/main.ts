import './style.css'
import { Progress } from './lessons/progress'
import { AudioClipPlayer, type ClipIndex } from './speech/clipPlayer'
import { RecordedVoice } from './speech/recordedVoice'
import clipIndex from './speech/recording/voice.json'
import recording from './speech/recording/voice.mp3?inline'
import { Speaker } from './speech/speaker'
import { SystemVoice } from './speech/systemVoice'
import { mountApp } from './ui/app'

function storage(): Storage | undefined {
  try { return window.localStorage } catch { return undefined }
}

const clips = new AudioClipPlayer(clipIndex as unknown as ClipIndex, recording)
// A natural voice of the browser knows whole sentences best; otherwise our own recording, which always works.
const speaker = new Speaker(
  [
    new SystemVoice('speechSynthesis' in window ? window.speechSynthesis : undefined),
    new RecordedVoice(clips, clips),
  ],
  (ms) => new Promise((done) => setTimeout(done, ms)),
)

mountApp(document.querySelector<HTMLElement>('#app')!, { speaker, progress: new Progress(storage()), rng: Math.random })
