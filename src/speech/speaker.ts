import { toSpeech } from '../core/bulgarian'

export interface Voice {
  readonly available: boolean
  /** Resolves when the text has been said, rejects when it could not be. */
  speak(text: string): Promise<void>
  stop(): void
}

export const readingTime = (text: string): number => 700 + text.length * 55

/** Says one thing at a time, with the first voice that works. */
export class Speaker {
  private turn = 0
  private isMuted = false

  constructor(
    private readonly voices: readonly Voice[],
    private readonly wait: (ms: number) => Promise<void>,
  ) {}

  get muted(): boolean { return this.isMuted }
  set muted(value: boolean) {
    this.isMuted = value
    if (value) this.stop()
  }

  stop(): void {
    this.turn++
    for (const voice of this.voices) voice.stop()
  }

  /** True when everything was said; false when something else interrupted it. */
  async say(text: string): Promise<boolean> {
    this.stop()
    const turn = this.turn
    const words = toSpeech(text)
    for (const voice of this.isMuted ? [] : this.voices) {
      if (!voice.available) continue
      try {
        await voice.speak(words)
        return turn === this.turn
      } catch {
        if (turn !== this.turn) return false
      }
    }
    await this.wait(readingTime(text))
    return turn === this.turn
  }
}
