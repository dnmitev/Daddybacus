import type { Stage } from '../core/explain'
import { svg } from './dom'

/** Circles in rows of five: the first `full` are full, the others get `rest` as a class. Each is worth `unit`. */
export function dots(total: number, full: number, unit: number, rest: string): SVGElement {
  const at = (i: number) => [22 + (i % 5) * 44, 22 + Math.floor(i / 5) * 44] as const
  return svg('svg', { class: 'dots', viewBox: `0 0 220 ${total * 8.8}`, 'aria-hidden': 'true' },
    ...Array.from({ length: total }, (_, i) =>
      svg('circle', { cx: `${at(i)[0]}`, cy: `${at(i)[1]}`, r: '17', class: i < full ? 'full' : rest })),
    ...(unit > 1 ? Array.from({ length: total }, (_, i) =>
      svg('text', { x: `${at(i)[0]}`, y: `${at(i)[1] + 5}`, class: i < full ? 'worth' : 'worth missing' }, String(unit))) : []))
}

/** Equal groups, one under the other; what makes no whole group comes last. */
export function rows({ count, each, lit, rest }: NonNullable<Stage['groups']>): SVGElement {
  const lines = count + (rest ? 1 : 0)
  return svg('svg', { class: 'rows', viewBox: `0 0 ${each * 44} ${lines * 44}`, style: `--shape:${each / lines}`, 'aria-hidden': 'true' },
    ...Array.from({ length: count * each + rest }, (_, i) => {
      const row = Math.floor(i / each)
      return svg('circle', { cx: `${22 + (i % each) * 44}`, cy: `${22 + row * 44}`, r: '17', class: row === count ? 'change' : row < lit ? 'full' : 'empty' })
    }))
}
