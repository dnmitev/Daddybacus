import { PLACES } from '../core/solver'
import { answerOf, isExercise, type Step } from './lessons'

export interface Verdict { readonly correct: boolean; readonly text: string }
export interface Score { readonly points: number; readonly total: number; readonly stars: 1 | 2 | 3 }

export const PRAISE = ['Браво!', 'Точно така!', 'Чудесно!', 'Вярно!', 'Страхотно!'] as const

/** One walk through a lesson: which step we are on, what counts, and what to say. */
export class Session {
  private index = 0
  private points = 0
  private mistakes = 0
  private revealed = false
  private solved = false
  private helped = false

  constructor(readonly steps: readonly Step[], private readonly columns: number) {}

  get position(): number { return this.index }
  get finished(): boolean { return this.index >= this.steps.length }
  get step(): Step {
    const step = this.steps[this.index]
    if (!step) throw new Error('the lesson is over')
    return step
  }
  get canContinue(): boolean {
    return !this.finished && (!isExercise(this.step) || this.solved || this.revealed)
  }

  check(answer: number): Verdict {
    const step = this.step
    if (!isExercise(step)) throw new Error('nothing to check')
    const expected = answerOf(step)
    if (answer === expected) {
      if (!this.solved && !this.revealed && !this.helped && this.mistakes === 0) this.points++
      this.solved = true
      const praise = PRAISE[this.index % PRAISE.length]!
      return { correct: true, text: 'terms' in step ? `${praise} Отговорът е ${expected}.` : praise }
    }
    this.mistakes++
    const byHand = step.kind === 'set' || step.kind === 'calc'
    const seen = byHand ? `Сметалото показва ${answer}.` : `Не е ${answer}.`
    const help = this.mistakes > 1 ? `Опитай пак или натисни „${byHand ? 'Помогни ми' : 'Покажи ми'}“.` : 'Опитай пак.'
    return { correct: false, text: [seen, wrongPlace(answer, expected, this.columns), help].filter(Boolean).join(' ') }
  }

  /** The child asked to see the answer: fine, but no point for this one. */
  reveal(): void { this.revealed = true }

  /** The child asked for the next move: she still answers herself, but it was not without help. */
  help(): void { this.helped = true }

  next(): void {
    if (!this.canContinue) throw new Error('solve the exercise first')
    this.index++
    this.mistakes = 0
    this.revealed = this.solved = this.helped = false
  }

  get score(): Score {
    const total = this.steps.filter(isExercise).length
    const share = total ? this.points / total : 1
    return { points: this.points, total, stars: share >= 0.9 ? 3 : share >= 0.6 ? 2 : 1 }
  }
}

/** Names the highest rod that is not right yet. */
export function wrongPlace(answer: number, expected: number, columns: number): string {
  if (columns === 1) return ''
  const digit = (n: number, place: number) => Math.floor(n / 10 ** place) % 10
  for (let place = columns - 1; place >= 0; place--) {
    if (digit(answer, place) !== digit(expected, place)) return `Провери ${PLACES[place]}.`
  }
  return ''
}
