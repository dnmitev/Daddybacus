import type { Voice } from './speaker'

/** A neural Bulgarian voice of this browser, if any. Plain ones sound more robotic than our recording. */
export const pickNaturalVoice = (voices: readonly SpeechSynthesisVoice[]): SpeechSynthesisVoice | undefined =>
  voices.find((v) => /^bg\b|^bg_/i.test(v.lang) && /natural|neural|premium|enhanced/i.test(v.name))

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
  private get voice() { return this.synth && pickNaturalVoice(this.synth.getVoices()) }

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
