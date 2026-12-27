import { describe, expect, it } from 'vitest'
import { toNumber } from './abacus'
import { explain, type Stage } from './explain'

const texts = (stages: Stage[]) => stages.map((s) => s.text)
const values = (stages: Stage[]) => stages.map((s) => toNumber(s.show))

describe('explain', () => {
  it('says why the big friend helps when adding: we give 10 and get the change back', () => {
    const stages = explain(8, 7, 2)
    expect(texts(stages)).toEqual([
      'Имаме 8. Искаме да добавим 7.',
      'При единиците има място само за още 1.',
      'Ще добавим 10. Но 10 е с 3 повече от 7.',
      'Връщаме рестото: махаме 3.',
      'И добавяме 10.',
      'Добавихме 10 и върнахме 3. Все едно добавихме 7.',
      '8 + 7 = 15',
    ])
    expect(values(stages)).toEqual([8, 8, 8, 5, 15, 15, 15])
    expect(stages[2]!.sum).toEqual({ left: '8 + 7', parts: ['8', '− 3', '+ 10'] })
    expect(stages[3]!.sum!.on).toBe(1)
    expect(stages[4]!.sum!.on).toBe(2)
    expect(stages[2]!.pay).toEqual({ price: 7, coin: 10, unit: 1 })
    expect(stages[1]!.mark).toEqual({ column: 0, beads: [3] })
  })
  it('and when subtracting', () => {
    expect(texts(explain(12, -8, 2))).toEqual([
      'Имаме 12. Искаме да махнем 8.',
      'При единиците има само 2.',
      'Ще махнем 10. Но 10 е с 2 повече от 8.',
      'Махаме 10.',
      'Връщаме рестото: добавяме 2.',
      'Махнахме 10 и върнахме 2. Все едно махнахме 8.',
      '12 − 8 = 4',
    ])
  })
  it('explains small friends with the red bead', () => {
    expect(texts(explain(3, 4, 1))).toEqual([
      'Имаме 3. Искаме да добавим 4.',
      'Свободно е само 1 жълто топче.',
      'Ще добавим 5 с червеното топче. Но 5 е с 1 повече от 4.',
      'Добавяме 5.',
      'Връщаме рестото: махаме 1.',
      'Добавихме 5 и върнахме 1. Все едно добавихме 4.',
      '3 + 4 = 7',
    ])
    expect(texts(explain(5, -1, 1)).slice(1, 5)).toEqual([
      'Няма вдигнати жълти топчета.',
      'Ще махнем 5 с червеното топче. Но 5 е с 4 повече от 1.',
      'Връщаме рестото: добавяме 4.',
      'И махаме 5.',
    ])
  })
  it('explains the small friend inside the big one', () => {
    const stages = explain(7, 6, 2)
    expect(texts(stages).slice(3, 9)).toEqual([
      'Връщаме рестото: махаме 4.',
      'Вдигнати са само 2 жълти топчета.',
      'Ще махнем 5 с червеното топче. Но 5 е с 1 повече от 4.',
      'Връщаме рестото: добавяме 1.',
      'И махаме 5.',
      'Махнахме 5 и върнахме 1. Все едно махнахме 4.',
    ])
    expect(stages[5]!.sum!.left).toBe('7 − 4')
    expect(stages[9]!.text).toBe('И добавяме 10.')
    expect(stages[9]!.sum!.left).toBe('7 + 6')
  })
  it('just moves the beads where there is room', () => {
    expect(texts(explain(1234, 5010, 4))).toEqual([
      'Имаме 1234. Искаме да добавим 5010.', 'Добавяме 5000.', 'Добавяме 10.', '1234 + 5010 = 6244'])
  })
  it('works at any place', () => {
    expect(texts(explain(2700, 500, 4)).slice(1, 5)).toEqual([
      'При стотиците има място само за още 200.', 'Ще добавим 1000. Но 1000 е с 500 повече от 500.',
      'Връщаме рестото: махаме 500.', 'И добавяме 1000.'])
  })
  it('always ends at the answer, and every line of sums is true', () => {
    for (let a = 0; a <= 99; a++) for (let b = -a; b <= 99; b++) {
      if (!b) continue
      const stages = explain(a, b, 3)
      if (toNumber(stages.at(-1)!.show) !== a + b) throw new Error(`${a} ${b}`)
      for (const { sum } of stages) if (sum?.parts.length) {
        const value = (s: string) => s.replace(/−/g, '-').replace(/\s/g, '').match(/[+-]?\d+/g)!.reduce((x, n) => x + Number(n), 0)
        if (value(sum.left) !== value(sum.parts.join(''))) throw new Error(`${sum.left} = ${sum.parts.join(' ')}`)
      }
    }
  })
  it('says „със“ where Bulgarian needs it', () => {
    expect(texts(explain(9, 3, 2))).toContain('Ще добавим 10. Но 10 е със 7 повече от 3.')
  })
  it('refuses what does not fit', () => {
    expect(() => explain(9, 1, 1)).toThrow()
    expect(explain(5, 0, 1)).toHaveLength(2)
  })
})
