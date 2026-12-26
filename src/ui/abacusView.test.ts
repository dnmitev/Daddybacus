// @vitest-environment jsdom
import { expect, it, vi } from 'vitest'
import { AbacusView } from './abacusView'

const pointer = (type: string, y: number) => Object.assign(new MouseEvent(type, { bubbles: true, clientY: y }), { pointerId: 1 })

it('lets a child push a bead with a finger, and ignores the click that follows', () => {
  const change = vi.fn()
  const view = new AbacusView(1)
  view.onShow = change
  const bead = view.element.querySelector('[data-bead="2"]')!
  bead.dispatchEvent(pointer('pointerdown', 100))
  bead.dispatchEvent(pointer('pointermove', 97))
  expect(view.value).toBe(0)
  bead.dispatchEvent(pointer('pointermove', 80))
  expect(view.value).toBe(3)
  bead.dispatchEvent(pointer('pointerup', 80))
  bead.dispatchEvent(new MouseEvent('click', { bubbles: true }))
  expect(view.value).toBe(3)
  expect(change).toHaveBeenCalledTimes(1)
})
it('works from the keyboard', () => {
  const view = new AbacusView(2)
  view.element.querySelector('[data-column="1"][data-bead="heaven"]')!
    .dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }))
  expect(view.value).toBe(50)
})
it('puts the ones on the right', () => {
  const view = new AbacusView(2)
  const x = (c: number) => Number(/translate\((\d+)/.exec(view.element.querySelector(`[data-rod="${c}"]`)!.getAttribute('transform')!)![1])
  expect(x(0)).toBeGreaterThan(x(1))
})
