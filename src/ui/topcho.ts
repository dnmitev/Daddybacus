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
