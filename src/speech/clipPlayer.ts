import type { ClipPlayer } from './recordedVoice'

export type ClipIndex = Record<string, readonly [offset: number, length: number]>
const BREATH = 220

/** Plays pieces of one long recording. */
export class AudioClipPlayer implements ClipPlayer {
  private context: AudioContext | undefined
  private source: AudioBufferSourceNode | undefined
  private bytes: Promise<Uint8Array> | undefined
  private readonly decoded = new Map<string, AudioBuffer>()

  constructor(private readonly index: ClipIndex, private readonly load: () => Promise<Uint8Array>) {}

  /** Fetches the recording ahead of the first word. A failed download is tried again next time. */
  prepare(): Promise<Uint8Array> {
    this.bytes ??= this.load().catch((error: unknown) => {
      this.bytes = undefined
      throw error
    })
    return this.bytes
  }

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

  private async decode(context: AudioContext, key: string): Promise<AudioBuffer> {
    let result = this.decoded.get(key)
    if (!result) {
      const [offset, length] = this.index[key]!
      result = await context.decodeAudioData((await this.prepare()).slice(offset, offset + length).buffer as ArrayBuffer)
      this.decoded.set(key, result)
    }
    return result
  }
}
