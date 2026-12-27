import { fromNumber, isActive, moveBead, rodDigit, toNumber, toggleBead, type Abacus, type Bead, type Delta } from '../core/abacus'
import { touched } from '../core/guide'
import { PLACES } from '../core/solver'
import type { Part } from '../lessons/lessons'
import { svg } from './dom'

const ROD = 120
const BEAD = 48
const BEAM = 14
const TOP = 16
const BEAM_Y = TOP + BEAD * 2
const LOWER = BEAM_Y + BEAM
const HEIGHT = LOWER + BEAD * 5 + 16
const DIGITS = 52
const PAD = 26
const SWIPE = 10
const BEADS: readonly Bead[] = ['heaven', 0, 1, 2, 3]

/** The abacus on screen. Beads can be tapped, swiped or used from the keyboard. */
export class AbacusView {
  readonly element: SVGElement
  /** Called whenever the beads may have changed, by hand or by the teacher. */
  onShow: () => void = () => {}
  /** Called only when the child has moved a bead. */
  onMove: () => void = () => {}
  private abacus: Abacus
  private locked = false
  private readonly beads = new Map<string, SVGElement>()
  private readonly digits: SVGElement[] = []

  constructor(readonly columns: number, showDigits = false) {
    this.abacus = fromNumber(0, columns)
    const width = columns * ROD + PAD * 2
    this.element = svg('svg', {
      class: 'abacus', role: 'group',
      viewBox: `0 0 ${width} ${HEIGHT + (showDigits ? DIGITS : 0)}`,
      style: `--rods:${columns}`,
    },
      svg('rect', { class: 'frame', x: '7', y: '7', width: `${width - 14}`, height: `${HEIGHT - 14}`, rx: '16' }),
      ...Array.from({ length: columns }, (_, c) => this.rod(c)),
      svg('rect', { class: 'beam', 'data-part': 'beam', x: '7', y: `${BEAM_Y}`, width: `${width - 14}`, height: `${BEAM}` }),
      // Every third rod has a dot, like on a real soroban, to find the ones quickly.
      svg('circle', { class: 'dot', cx: `${width - PAD - ROD / 2}`, cy: `${BEAM_Y + BEAM / 2}`, r: '3.5' }),
    )
    if (showDigits) {
      for (let c = 0; c < columns; c++) {
        const digit = svg('text', { class: 'digit', x: `${this.x(c) + ROD / 2}`, y: `${HEIGHT + 40}` })
        this.digits.push(digit)
        this.element.append(digit)
      }
    }
    this.draw()
  }

  get value(): number { return toNumber(this.abacus) }
  set value(n: number) { this.show(fromNumber(n, this.columns)) }
  get state(): Abacus { return this.abacus }
  show(abacus: Abacus): void {
    this.abacus = abacus
    this.draw()
  }

  lock(locked: boolean): void {
    this.locked = locked
    this.element.classList.toggle('locked', locked)
    for (const bead of this.beads.values()) {
      if (locked) bead.setAttribute('aria-disabled', 'true')
      else bead.removeAttribute('aria-disabled')
    }
  }
  /** An empty abacus to imagine beads on. */
  ghost(on: boolean): void {
    this.element.classList.toggle('ghost', on)
    this.draw()
  }
  get isGhost(): boolean { return this.element.classList.contains('ghost') }
  /** Marks the beads to push next. */
  hint(delta?: Delta): void {
    const marked = delta ? touched(this.abacus, delta).map((bead) => `${delta.column}:${bead}`) : []
    for (const [key, bead] of this.beads) bead.classList.toggle('hint', marked.includes(key))
  }
  /** Marks the beads an explanation is about. */
  mark(what?: { readonly column: number; readonly beads: readonly Bead[] }): void {
    const marked = what ? what.beads.map((bead) => `${what.column}:${bead}`) : []
    for (const [key, bead] of this.beads) bead.classList.toggle('mark', marked.includes(key))
  }
  point(part: Part | undefined): void {
    if (part) this.element.setAttribute('data-point', part)
    else this.element.removeAttribute('data-point')
  }

  private x(column: number): number { return PAD + (this.columns - 1 - column) * ROD }

  private rod(column: number): SVGElement {
    return svg('g', { 'data-rod': `${column}`, transform: `translate(${this.x(column)} 0)` },
      svg('rect', { class: 'stick', x: `${ROD / 2 - 4}`, y: '12', width: '8', height: `${HEIGHT - 24}` }),
      ...BEADS.map((bead) => this.bead(column, bead)))
  }

  private bead(column: number, bead: Bead): SVGElement {
    const kind = bead === 'heaven' ? 'heaven' : 'earth'
    const place = this.columns > 1 ? ` при ${PLACES[column]}` : ''
    let from: number | undefined
    let swiped = false
    const change = (next: Abacus) => {
      if (this.locked || next === this.abacus) return
      this.show(next)
      this.onMove()
    }
    const node = svg('g', {
      class: `bead ${kind}`, role: 'button', tabindex: '0', 'data-part': kind,
      'data-column': `${column}`, 'data-bead': `${bead}`,
      'aria-label': (bead === 'heaven' ? 'Червено топче' : `Жълто топче ${bead + 1}`) + place,
      pointerdown: (e) => {
        from = (e as PointerEvent).clientY
        swiped = false
        if ('setPointerCapture' in node) try { node.setPointerCapture((e as PointerEvent).pointerId) } catch { /* no such pointer */ }
      },
      pointermove: (e) => {
        if (from === undefined) return
        const dy = (e as PointerEvent).clientY - from
        if (Math.abs(dy) < SWIPE) return
        from = undefined
        swiped = true
        change(moveBead(this.abacus, column, bead, dy < 0 ? 'up' : 'down'))
      },
      pointerup: () => { from = undefined },
      pointercancel: () => { from = undefined },
      click: () => {
        if (!swiped) change(toggleBead(this.abacus, column, bead))
        swiped = false
      },
      keydown: (e) => {
        const key = (e as KeyboardEvent).key
        if (key !== 'Enter' && key !== ' ') return
        e.preventDefault()
        change(toggleBead(this.abacus, column, bead))
      },
    },
      // The full cell is touchable, so small fingers do not miss.
      svg('rect', { class: 'touch', x: '0', y: '0', width: `${ROD}`, height: `${BEAD}` }),
      svg('path', { class: 'upper', d: 'M36 2 H84 Q90 2 94 7 L114 24 H6 L26 7 Q30 2 36 2 Z' }),
      svg('path', { class: 'lower', d: 'M6 23 H114 L94 41 Q90 46 84 46 H36 Q30 46 26 41 Z' }),
    )
    this.beads.set(`${column}:${bead}`, node)
    return node
  }

  private draw(): void {
    this.abacus.forEach((rod, column) => {
      for (const bead of BEADS) {
        const active = isActive(rod, bead)
        const y = bead === 'heaven' ? TOP + (active ? BEAD : 0) : LOWER + (bead + (active ? 0 : 1)) * BEAD
        const node = this.beads.get(`${column}:${bead}`)!
        node.style.transform = `translateY(${y}px)`
        node.setAttribute('aria-pressed', String(active))
      }
      if (this.digits[column]) this.digits[column].textContent =
        column > 0 && this.value < 10 ** column ? '' : String(rodDigit(rod)) // no zeros in front
    })
    this.element.setAttribute('data-value', String(this.value))
    this.element.setAttribute('aria-label',
      this.isGhost ? 'Празно сметало, представи си топчетата' : `Сметало, показва ${this.value}`)
    this.onShow()
  }
}
