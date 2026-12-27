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
