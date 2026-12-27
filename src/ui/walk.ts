import type { Stage } from '../core/explain'
import type { AbacusView } from './abacusView'
import { el } from './dom'
import { dots, rows } from './dots'
import type { Teacher } from './teacher'

/** An explanation that stops after every thought and waits for „Нататък“. */
export class Walk {
  private stages: readonly Stage[] = []
  private at = 0
  private running = false
  /** Changes with every step, so that a sentence that ends late moves nothing. */
  private turn = 0
  private whenDone: () => void = () => {}

  private readonly back = el('button', { click: () => this.step(this.at - 1) }, 'Назад')
  private readonly forward = el('button', { class: 'primary', click: () => this.step(this.at + 1) }, 'Нататък')
  private readonly run = el('button', { click: () => this.toggle() }, 'Пусни наведнъж')
  readonly buttons = el('div', { class: 'actions walking' }, this.forward, this.back, this.run)
  /** The sum with its present part lit, and the coin split in price and change. */
  readonly picture = el('div', { class: 'walk' })

  constructor(private readonly view: AbacusView, private readonly teacher: Teacher) { this.end() }

  get active(): boolean { return !this.picture.hidden }

  begin(stages: readonly Stage[], whenDone: () => void): void {
    this.stages = stages
    this.whenDone = whenDone
    this.running = false
    this.picture.hidden = this.buttons.hidden = false
    this.view.lock(true)
    this.step(0)
  }

  /** Puts everything away; the beads stay as they are. */
  end(): void {
    this.turn++
    this.running = false
    this.picture.hidden = this.buttons.hidden = true
    this.teacher.repeat.hidden = false
    this.view.mark()
  }

  private toggle(): void {
    this.running = !this.running
    if (this.running) this.step(this.at + 1)
    else {
      this.turn++
      this.teacher.hush()
      this.controls()
    }
  }

  private controls(): void {
    this.run.textContent = this.running ? 'Спри' : 'Пусни наведнъж'
    this.back.hidden = this.forward.hidden = this.running
    this.back.disabled = this.at === 0
    this.teacher.repeat.hidden = this.running
  }

  private step(to: number): void {
    const stage = this.stages[to]
    if (!stage) return
    this.at = to
    const turn = ++this.turn
    this.view.show(stage.show)
    this.view.mark(stage.mark)
    this.draw(stage)
    this.controls()
    const last = to === this.stages.length - 1
    if (last) {
      this.running = false
      this.buttons.hidden = true
      this.teacher.repeat.hidden = false
      this.whenDone()
    }
    void this.teacher.say(stage.text).then(() => {
      // Goes on also when the sound was switched off in the middle, but not when the child has left.
      if (this.running && turn === this.turn && this.picture.isConnected) this.step(to + 1)
    })
  }

  private draw({ sum, pay, groups }: Stage): void {
    this.picture.replaceChildren(
      ...(sum ? [el('p', { class: 'sum' }, el('span', {}, sum.left), ...(sum.parts.length ? [' = '] : []),
        ...sum.parts.flatMap((part, i) => [i ? ' ' : '', el('span', { class: i === sum.on ? 'on' : '' }, part)]))] : []),
      ...(pay ? [dots(pay.coin, pay.price, pay.unit, 'change')] : []),
      ...(groups ? [rows(groups)] : []))
  }
}
