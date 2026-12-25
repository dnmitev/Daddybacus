import type { Voice } from './speaker'

/** Best Bulgarian voice of this device or browser. Natural (online) voices sound better to a child. */
export function pickBulgarianVoice(voices: readonly SpeechSynthesisVoice[]): SpeechSynthesisVoice | undefined {
  const quality = (v: SpeechSynthesisVoice) =>
    /natural|neural|premium|enhanced|google/i.test(v.name) ? 2 : v.localService ? 0 : 1
  return voices.filter((v) => /^bg\b|^bg_/i.test(v.lang)).sort((a, b) => quality(b) - quality(a))[0]
}

export const splitSentences = (text: string): string[] => text.match(/[^.!?]+[.!?]*/g)?.map((s) => s.trim()).filter(Boolean) ?? []

export class SystemVoice implements Voice {
  /** Kept on the instance: Chrome drops the end event of an utterance nobody refers to. */
  private current: SpeechSynthesisUtterance | undefined
  private turn = 0

  constructor(
    private readonly synth: SpeechSynthesis | undefined,
    private readonly utterance = (text: string) => new SpeechSynthesisUtterance(text),
  ) {
    synth?.getVoices() // asks the browser to start loading its list
  }

  get available(): boolean { return this.voice !== undefined }
  private get voice() { return this.synth && pickBulgarianVoice(this.synth.getVoices()) }

  async speak(text: string): Promise<void> {
    const turn = ++this.turn
    for (const sentence of splitSentences(text)) {
      if (turn !== this.turn) throw new Error('interrupted')
      await this.sentence(sentence)
    }
  }

  stop(): void {
    this.turn++
    this.synth?.cancel()
  }

  private sentence(text: string): Promise<void> {
    return new Promise((resolve, reject) => {
      const u = this.utterance(text)
      const voice = this.voice
      if (!voice || !this.synth) return reject(new Error('no voice'))
      u.voice = voice
      u.lang = 'bg-BG'
      u.rate = 0.9
      const timer = setTimeout(() => {
        this.synth?.cancel()
        reject(new Error('timeout'))
      }, 6000 + text.length * 200)
      u.onend = () => { clearTimeout(timer); resolve() }
      u.onerror = (e) => { clearTimeout(timer); reject(new Error(e.error)) }
      this.current = u
      this.synth.speak(this.current)
    })
  }
}
