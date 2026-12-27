import { describe, expect, it } from 'vitest'
import { toSpeech } from '../core/bulgarian'
import { seeded } from '../core/random'
import { solve } from '../core/solver'
import { answerOf, CHAPTERS, isExercise, LESSONS } from './lessons'

describe('lessons', () => {
  it('go from meeting the abacus to mental arithmetic', () => {
    expect(LESSONS).toHaveLength(20)
    expect(CHAPTERS.map((c) => c.lessons.length)).toEqual([4, 4, 5, 4, 3])
    expect(new Set(LESSONS.map((l) => l.id)).size).toBe(20)
  })

  it('teaches hundreds and thousands, zeros included', () => {
    const steps = (id: string) => Array.from({ length: 40 }, (_, i) => LESSONS.find((l) => l.id === id)!.build(seeded(i))).flat().filter(isExercise)
    const numbers = steps('thousands').map(answerOf)
    expect(Math.max(...numbers)).toBeGreaterThan(5000)
    expect(numbers.some((n) => n > 1000 && String(n).includes('0'))).toBe(true)
    for (const step of steps('round')) expect(answerOf(step) % 10).toBe(0)
    for (const id of ['big-add', 'big-subtract']) expect(steps(id).some((s) => 'terms' in s && s.start > 1000)).toBe(true)
  })

  it('explains the big friend as the change from a coin of 10, right before it is needed', () => {
    const at = LESSONS.findIndex((l) => l.id === 'coin')
    expect(LESSONS[at + 1]!.id).toBe('ten-add')
    const steps = LESSONS[at]!.build(seeded(1))
    expect(steps[0]).toMatchObject({ kind: 'tell', shop: { coin: 10 } })
    const change = steps.filter((s) => s.kind === 'change')
    expect(change.length).toBeGreaterThanOrEqual(4)
    for (const s of change) expect(answerOf(s) + s.price).toBe(10)
    expect(steps.some((s) => s.kind === 'watch')).toBe(true)
  })

  describe.each(LESSONS.map((l) => [l.title, l] as const))('%s', (_, lesson) => {
    const seeds = Array.from({ length: 25 }, (_, i) => lesson.build(seeded(i)))

    it('starts by explaining and then lets the child practise at least 5 times', () => {
      for (const steps of seeds) {
        expect(steps[0]!.kind).toBe('tell')
        expect(steps.filter(isExercise).length).toBeGreaterThanOrEqual(5)
      }
    })
    it('only has exercises that fit on its abacus', () => {
      for (const step of seeds.flat()) {
        if (step.kind === 'tell') { expect(step.show).toBeLessThan(10 ** lesson.columns); continue }
        expect(answerOf(step)).toBeGreaterThanOrEqual(0)
        expect(answerOf(step)).toBeLessThan(10 ** lesson.columns)
        if ('terms' in step) {
          let value = step.start
          for (const t of step.terms) { expect(() => solve(value, t, lesson.columns)).not.toThrow(); value += t }
        }
      }
    })
    it('can be said aloud entirely in Bulgarian words', () => {
      for (const step of seeds.flat()) expect(toSpeech(step.text)).toMatch(/^[а-яА-ЯѝЍ ,.!?:„“–-]+$/)
    })
  })
})
