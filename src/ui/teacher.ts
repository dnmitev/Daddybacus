import { el } from './dom'
import { topcho } from './topcho'

export interface Speech { muted: boolean; say(text: string): Promise<boolean>; stop(): void }

/** Topcho and his words. Whatever is written is also said. */
export class Teacher {
  readonly bubble = el('p', { class: 'bubble' })
  /** Hidden during a solution, which repeating one sentence would cut short. */
  readonly repeat = el('button', { class: 'quiet', click: () => void this.say(this.text) }, 'Чуй пак')
  private readonly face = topcho()
  readonly element = el('div', { class: 'teacher' }, this.face,
    el('div', { class: 'words' }, this.bubble, this.repeat))
  private talking = 0
  text = ''

  constructor(private readonly speaker: Speech) {}

  write(text: string): void {
    this.text = text
    // A sum like „28 : 7“ stays on one line.
    this.bubble.replaceChildren(...text.split(/(\d+ [·:] \d+)/).map((part, i) => (i % 2 ? el('span', {}, part) : part)))
  }
  /** False when something else was said meanwhile. */
  async say(text: string): Promise<boolean> {
    this.write(text)
    return this.sayOnly(text)
  }
  async sayOnly(text: string): Promise<boolean> {
    const turn = ++this.talking
    this.face.classList.add('talking')
    const done = await this.speaker.say(text)
    if (turn === this.talking) this.face.classList.remove('talking')
    return done && turn === this.talking
  }
  hush(): void {
    this.talking++
    this.face.classList.remove('talking')
    this.speaker.stop()
  }
}
