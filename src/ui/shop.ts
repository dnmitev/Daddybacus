import type { Shop } from '../lessons/lessons'
import { el, svg } from './dom'

const coin = (value: number, className: string) => svg('svg', { viewBox: '0 0 100 100', class: `coin ${className}`, 'aria-hidden': 'true' },
  svg('circle', { cx: '50', cy: '50', r: '48', fill: '#e79f00' }), svg('circle', { cx: '50', cy: '50', r: '39', fill: '#ffc928' }),
  svg('text', { x: '50', y: value > 9 ? '67' : '68' }, String(value)))
const toy = (price: number) => svg('svg', { viewBox: '0 0 170 150', class: 'toy', 'aria-hidden': 'true' },
  svg('path', { d: 'M30 92Q14 60 34 44Q26 18 46 18Q58 18 60 34H84Q86 18 98 18Q118 18 110 44Q130 60 114 92Q110 144 72 144T30 92Z', fill: '#a5672f' }),
  svg('ellipse', { cx: '72', cy: '78', rx: '20', ry: '15', fill: '#ffe9a8' }), svg('path', { d: 'M64 70H80L72 79Z', fill: '#14224a' }),
  svg('circle', { cx: '54', cy: '56', r: '6', fill: '#14224a' }), svg('circle', { cx: '90', cy: '56', r: '6', fill: '#14224a' }),
  svg('path', { d: 'M108 88L124 72H166V120H124L108 104Z', fill: '#fff' }), svg('text', { x: '143', y: '108' }, String(price)))

/** A toy with its price, the coin we pay with, and the change. */
export const shop = ({ coin: paid, price }: Shop, change: boolean): HTMLElement => el('div', { class: 'shop' },
  el('div', { class: 'counter' }, price !== undefined && toy(price), coin(paid, 'paid')),
  el('div', { class: 'back' }, ...(change && price !== undefined ? Array.from({ length: paid - price }, () => coin(1, 'change')) : [])))
