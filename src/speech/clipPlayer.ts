import type { ClipPlayer } from './recordedVoice'

export type ClipIndex = Record<string, readonly [offset: number, length: number]>
const BREATH = 220

/** Plays pieces of one long recording. */
export class AudioClipPlayer implements ClipPlayer {
  private context: AudioContext | undefined
  private source: AudioBufferSourceNode | undefined
  private bytes: Uint8Array | undefined
  private readonly decoded = new Map<string, Promise<AudioBuffer>>()

  /** `recording` is a data: address, so that the app stays a single file. */
  constructor(private readonly index: ClipIndex, private readonly recording: string) {}

  has(key: string): boolean { return Object.hasOwn(this.index, key) }

  async play(key: string): Promise<void> {
    this.context ??= new AudioContext()
    const context = this.context
    // Not awaited: without a tap from the user this may stay pending for ever.
    if (context.state !== 'running') void context.resume()
    let cancelled = false
    this.cancel = () => { cancelled = true }
    const buffer = await this.decode(context, key)
    if (cancelled) return
    await new Promise<void>((resolve) => {
      const source = context.createBufferSource()
      source.buffer = buffer
      source.connect(context.destination)
      const timer = setTimeout(resolve, buffer.duration * 1000 + 1500)
      source.onended = () => { clearTimeout(timer); resolve() }
      source.start()
      this.source = source
    })
  }

  pause(): Promise<void> { return new Promise((done) => setTimeout(done, BREATH)) }

  stop(): void {
    this.cancel()
    this.source?.stop()
    this.source = undefined
  }

  private cancel = () => {}

  private decode(context: AudioContext, key: string): Promise<AudioBuffer> {
    let result = this.decoded.get(key)
    if (!result) {
      this.bytes ??= Uint8Array.from(atob(this.recording.slice(this.recording.indexOf(',') + 1)), (c) => c.charCodeAt(0))
      const [offset, length] = this.index[key]!
      result = context.decodeAudioData(this.bytes.slice(offset, offset + length).buffer)
      this.decoded.set(key, result)
    }
    return result
  }
}
