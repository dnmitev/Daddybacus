import './style.css'
import { Progress } from './lessons/progress'
import { RobotVoice } from './speech/robotVoice'
import { Speaker } from './speech/speaker'
import { SystemVoice } from './speech/systemVoice'
import { mountApp } from './ui/app'

function storage(): Storage | undefined {
  try { return window.localStorage } catch { return undefined }
}

const synth = 'speechSynthesis' in window ? window.speechSynthesis : undefined
const device = new SystemVoice(synth)
const speaker = new Speaker([device, new RobotVoice()], (ms) => new Promise((done) => setTimeout(done, ms)))

const app = mountApp(document.querySelector<HTMLElement>('#app')!, {
  speaker,
  progress: new Progress(storage()),
  rng: Math.random,
  hasDeviceVoice: () => device.available,
})
// Browsers load their list of voices late; the note for parents depends on it.
let known = device.available
synth?.addEventListener?.('voiceschanged', () => {
  if (device.available !== known) {
    known = device.available
    app.refresh()
  }
})
