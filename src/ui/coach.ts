import { applyDelta, toNumber } from '../core/abacus'
import { nextStep, type Goal } from '../core/guide'
import { AGAIN, DONE, WRONG_BEAD } from '../games/sayings'
import type { AbacusView } from './abacusView'
import type { Teacher } from './teacher'

/** Explains one move at a time and waits for the child to make it. */
export class Coach {
  private goal: Goal | undefined
  private expected = 0

  constructor(
    private readonly view: AbacusView,
    private readonly teacher: Teacher,
    private readonly chime?: (kind: 'step' | 'right') => void,
  ) {
    view.onMove = () => this.moved()
  }

  async help(goal: Goal): Promise<void> {
    const step = nextStep(this.view.state, goal)
    if (step?.kind === 'lost' && goal.kind === 'calc') {
      this.stop()
      this.view.value = goal.start
      if (await this.teacher.say(AGAIN)) await this.help(goal)
      return
    }
    if (step?.kind !== 'move') {
      this.stop()
      await this.teacher.say(DONE)
      return
    }
    this.goal = goal
    this.expected = toNumber(applyDelta(this.view.state, step.move))
    this.view.hint(step.move)
    await this.teacher.say(step.text)
  }

  stop(): void {
    this.goal = undefined
    this.view.hint()
  }

  private moved(): void {
    const { goal } = this
    if (!goal) return
    if (this.view.value === this.expected) {
      this.chime?.('step')
      void this.help(goal)
      return
    }
    const step = nextStep(this.view.state, goal)
    if (step?.kind === 'lost') {
      this.stop()
      void this.teacher.say(WRONG_BEAD)
    } else if (step) {
      // Part of the move is made: point at what is left, without talking over the explanation.
      this.expected = toNumber(applyDelta(this.view.state, step.move))
      this.view.hint(step.move)
    } else void this.help(goal)
  }
}
