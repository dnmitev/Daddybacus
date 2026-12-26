import type { Voice } from './speaker'
import { splitSentences } from './systemVoice'

/** The same words sound the same: case and punctuation do not matter when looking for a recording. */
export const clipKey = (text: string): string =>
  text.toLowerCase().replace(/[^а-яѝ\s-]/g, ' ').split(/\s+/).filter(Boolean).join(' ')

/** The recordings to play for each sentence, with as few joins as possible; undefined when some word has none. */
export function cutIntoClips(text: string, clips: { has(key: string): boolean }): string[][] | undefined {
  const sentences: string[][] = []
  for (const sentence of splitSentences(text)) {
    const words = clipKey(sentence).split(' ').filter(Boolean)
    // best[i]: the fewest clips that say the words from i to the end.
    const best: (string[] | undefined)[] = Array(words.length).fill(undefined)
    best.push([])
    for (let from = words.length - 1; from >= 0; from--) {
      for (let to = words.length; to > from; to--) {
        const rest = best[to]
        const key = words.slice(from, to).join(' ')
        if (rest && rest.length + 1 < (best[from]?.length ?? Infinity) && clips.has(key)) best[from] = [key, ...rest]
      }
    }
    if (!best[0]) return undefined
    if (best[0].length) sentences.push(best[0])
  }
  return sentences
}

export interface ClipPlayer {
  play(key: string): Promise<void>
  /** A breath between two sentences. */
  pause(): Promise<void>
  stop(): void
}

/** A natural voice, recorded in advance and joined from as long pieces as possible. */
export class RecordedVoice implements Voice {
  private turn = 0
  readonly available = true

  constructor(private readonly clips: { has(key: string): boolean }, private readonly player: ClipPlayer) {}

  async speak(text: string): Promise<void> {
    const turn = ++this.turn
    const sentences = cutIntoClips(text, this.clips)
    if (!sentences) throw new Error(`not recorded: ${text}`)
    const step = async (action: Promise<void>) => {
      await action
      if (turn !== this.turn) throw new Error('interrupted')
    }
    for (const [i, sentence] of sentences.entries()) {
      if (i > 0) await step(this.player.pause())
      for (const key of sentence) await step(this.player.play(key))
    }
  }

  stop(): void {
    this.turn++
    this.player.stop()
  }
}
