import { describe, expect, it } from 'vitest'
import type { Step } from './lessons'
import { Session } from './session'

const steps: Step[] = [
  { kind: 'tell', text: 'Здравей', show: 0 },
  { kind: 'set', text: 'Направи 3', target: 3 },
  { kind: 'calc', text: 'Колко е 3 + 4?', start: 3, terms: [4] },
]

describe('Session', () => {
  it('walks through explanations freely but holds on exercises until solved', () => {
    const s = new Session(steps, 1)
    expect(s.canContinue).toBe(true)
    s.next()
    expect(s.canContinue).toBe(false)
    expect(() => s.next()).toThrow()
    expect(s.check(3).correct).toBe(true)
    s.next()
    expect(s.step).toBe(steps[2])
  })
  it('tells what the abacus shows when the answer is wrong, without giving the answer away', () => {
    const s = new Session(steps, 1)
    s.next(); s.check(3); s.next()
    const wrong = s.check(8)
    expect(wrong.correct).toBe(false)
    expect(wrong.text).toContain('8')
    expect(wrong.text).not.toContain('7')
    expect(s.canContinue).toBe(false)
  })
  it('gives no point after step-by-step help, but still asks for the answer', () => {
    const s = new Session([steps[1]!], 1)
    s.help()
    expect(s.canContinue).toBe(false)
    expect(s.check(3).correct).toBe(true)
    s.next()
    expect(s.score.points).toBe(0)
  })
  it('points at the wrong place on a bigger abacus', () => {
    const s = new Session([{ kind: 'set', text: '', target: 47 }], 2)
    expect(s.check(37).text).toContain('десетиците')
    expect(s.check(48).text).toContain('единиците')
  })
  it('offers help after a second mistake', () => {
    const s = new Session([steps[2]!], 1)
    expect(s.check(1).text).not.toContain('Помогни ми')
    expect(s.check(2).text).toContain('Помогни ми')
  })
  it('lets the child move on after seeing the answer, but gives no point for it', () => {
    const s = new Session([steps[1]!], 1)
    s.reveal()
    expect(s.canContinue).toBe(true)
    s.check(3)
    s.next()
    expect(s.finished).toBe(true)
    expect(s.score).toEqual({ points: 0, total: 1, stars: 1 })
  })
  it.each([[10, 3], [9, 3], [8, 2], [6, 2], [5, 1], [0, 1]])('%i of 10 first-time answers give %i stars', (good, stars) => {
    const s = new Session(Array.from({ length: 10 }, () => steps[1]!), 1)
    for (let i = 0; i < 10; i++) { if (i >= good) s.check(9); s.check(3); s.next() }
    expect(s.finished).toBe(true)
    expect(s.score).toEqual({ points: good, total: 10, stars })
  })
})
