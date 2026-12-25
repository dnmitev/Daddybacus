import { synthesize } from './espeak'
import type { Voice } from './speaker'

/** The voice that comes with the app, for devices without a Bulgarian one. */
export class RobotVoice implements Voice {
  private context: AudioContext | undefined
  private source: AudioBufferSourceNode | undefined
  private turn = 0

  get available(): boolean { return typeof AudioContext === 'function' && typeof WebAssembly === 'object' }

  async speak(text: string): Promise<void> {
    const turn = ++this.turn
    this.context ??= new AudioContext()
    const context = this.context
    // Not awaited: without a tap from the user this may stay pending for ever.
    if (context.state !== 'running') void context.resume()
    const wav = await synthesize(text)
    const audio = await context.decodeAudioData(wav.slice().buffer as ArrayBuffer)
    if (turn !== this.turn) throw new Error('interrupted')
    await new Promise<void>((resolve) => {
      const source = context.createBufferSource()
      source.buffer = audio
      source.connect(context.destination)
      const timer = setTimeout(resolve, audio.duration * 1000 + 1500)
      source.onended = () => { clearTimeout(timer); resolve() }
      source.start()
      this.source = source
    })
  }

  stop(): void {
    this.turn++
    this.source?.stop()
    this.source = undefined
  }
}
