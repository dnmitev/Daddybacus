import { applyDelta } from '../core/abacus'
import { solve } from '../core/solver'
import { expression, type Problem } from '../lessons/problems'
import { signed } from '../lessons/sayings'
import type { AbacusView } from './abacusView'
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
    this.bubble.textContent = text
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
  /** Solves a problem on the abacus, saying each move. False when interrupted. */
  async solve(view: AbacusView, { start, terms }: Problem): Promise<boolean> {
    view.value = start
    let value = start
    for (const term of terms) {
      if (terms.length > 1 && !(await this.say(`${value} ${signed(term)}`))) return false
      for (const move of solve(value, term, view.columns).moves) {
        this.write(move.text)
        view.show(applyDelta(view.state, move))
        if (!(await this.sayOnly(move.text))) return false
      }
      value += term
    }
    return this.say(`${expression({ start, terms })} = ${value}`)
  }
}
