import type { Extra, Friend } from '../games/friends'
import { svg } from './dom'

/** Топчо, the talking red bead. */
export const topcho = (): SVGElement =>
  svg('svg', { class: 'topcho', viewBox: '0 0 140 100', 'aria-hidden': 'true' },
    svg('rect', { class: 'stick', x: '66', y: '0', width: '8', height: '100' }),
    svg('path', { class: 'upper', d: 'M42 8 H98 Q106 8 111 14 L136 50 H4 L29 14 Q34 8 42 8 Z' }),
    svg('path', { class: 'lower', d: 'M4 49 H136 L111 86 Q106 92 98 92 H42 Q34 92 29 86 Z' }),
    svg('g', { class: 'eyes' },
      svg('ellipse', { cx: '52', cy: '39', rx: '12', ry: '13', fill: '#fff' }),
      svg('ellipse', { cx: '88', cy: '39', rx: '12', ry: '13', fill: '#fff' }),
      svg('circle', { cx: '55', cy: '41', r: '6', fill: '#14224a' }),
      svg('circle', { cx: '85', cy: '41', r: '6', fill: '#14224a' })),
    svg('path', { class: 'smile', d: 'M54 63 Q70 80 86 63 Z' }))

const EXTRAS: Record<Extra, string[][]> = {
  // [path, colour]; the bead's top edge is at y = 8, from x = 42 to 98.
  bow: [['M70 4L46-10V16ZM70 4L94-10V16Z', '#e5344b'], ['M64-3H76V11H64Z', '#b81d35']],
  hat: [['M34 10H106V2H34ZM48 2H92V-28H48Z', '#14224a'], ['M48-4H92V-10H48Z', '#e5344b']],
  crown: [['M44 10V-22L58-6L70-28L82-6L96-22V10Z', '#ffc928'], ['M70-4L75 2L70 8L65 2Z', '#e5344b']],
  glasses: [['M36 24H68V54H36ZM41 29V49H63V29ZM72 24H104V54H72ZM77 29V49H99V29ZM68 34H72V40H68Z', '#14224a']],
  flower: [['M98-14a8 8 0 1 1 0 .1ZM112-4a8 8 0 1 1 0 .1ZM107 12a8 8 0 1 1 0 .1ZM89 12a8 8 0 1 1 0 .1ZM84-4a8 8 0 1 1 0 .1Z', '#fff'], ['M98 2a7 7 0 1 1 0 .1Z', '#ffc928']],
  antennas: [['M50 10L38-18L43-20L56 8ZM90 10L102-18L97-20L84 8Z', '#14224a'], ['M40-29a8 8 0 1 1 0 .1ZM100-29a8 8 0 1 1 0 .1Z', '#ffc928']],
  cap: [['M36 10Q38-20 70-20T104 10Z', '#e5344b'], ['M92 10H132Q128 0 100 2Z', '#b81d35']],
  ears: [['M30 14L34-22L62 8ZM110 14L106-22L78 8Z', '#7d4cc0'], ['M37 8L39-10L52 6ZM103 8L101-10L88 6Z', '#ffc0dc']],
  leaf: [['M70 10Q40 4 38-22Q68-20 70 10ZQ72-24 102-22Q100 4 70 10Z', '#3f9b46']],
  star: [['M70-32L76-18L92-16L80-6L84 10L70 2L56 10L60-6L48-16L64-18Z', '#e5344b']],
  headphones: [['M22 50Q14-22 70-22T118 50H110Q116-14 70-14T30 50Z', '#14224a'], ['M10 34H28V64H10ZM112 34H130V64H112Z', '#e5344b']],
  curl: [['M68 10Q60-20 84-28Q80-20 90-18Q74-12 78 10Z', '#3f9b46']],
}

/** One of Topcho's friends: the same bead in another colour, with something of its own. */
export const friend = ({ light, dark, extra }: Friend): SVGElement => {
  const body = topcho()
  body.setAttribute('class', 'pal')
  body.setAttribute('viewBox', '0 -36 140 136')
  body.setAttribute('style', `--red:${light};--red-deep:${dark}`)
  body.querySelector('.stick')!.remove()
  body.append(...EXTRAS[extra].map(([d, fill]) => svg('path', { d: d!, fill: fill!, 'fill-rule': 'evenodd' })))
  return body
}
