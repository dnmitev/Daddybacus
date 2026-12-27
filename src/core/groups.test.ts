import { describe, expect, it } from 'vitest'
import { toNumber } from './abacus'
import { toSpeech } from './bulgarian'
import type { Stage } from './explain'
import { explainDivision, explainTimes } from './groups'

const texts = (stages: Stage[]) => stages.map((s) => s.text)
const values = (stages: Stage[]) => stages.map((s) => toNumber(s.show))
const line = ({ sum }: Stage) => `${sum!.left} = ${sum!.parts.join(' ')}`

describe('multiplying', () => {
  it('is the same number put again and again', () => {
    const stages = explainTimes(3, 4, 4)
    expect(texts(stages)).toEqual(['3 · 4 означава 3 пъти по 4.', 'Слагаме 4.', 'Още 4. Стават 8.', 'Още 4. Стават 12.', '3 · 4 = 12'])
    expect(values(stages)).toEqual([0, 4, 8, 12, 12])
    expect(line(stages[3]!)).toBe('4 + 4 + 4 = 12')
    expect(stages[2]!.groups).toEqual({ count: 3, each: 4, lit: 2, rest: 0 })
  })
  it('goes place by place with bigger numbers', () => {
    const stages = explainTimes(23, 4, 4)
    expect(texts(stages)).toEqual(['Искаме да сметнем 23 · 4.', '2 · 4 = 8. Затова 20 · 4 = 80. Добавяме 80.', '3 · 4 = 12. Добавяме 12.', '23 · 4 = 92'])
    expect(values(stages)).toEqual([0, 80, 92, 92])
    expect(stages[2]!.sum).toEqual({ left: '23 · 4', parts: ['80', '+ 12'], on: 1 })
  })
  it('knows about 0', () => {
    expect(texts(explainTimes(0, 7, 4))).toEqual(['Когато умножаваме с 0, винаги става 0.', '0 · 7 = 0'])
  })
})
describe('dividing', () => {
  it('counts how many times a number can be taken away', () => {
    const stages = explainDivision(12, 4, 4)
    expect(texts(stages)).toEqual(['Имаме 12. Делим на 4.', 'Махаме 4. Остават 8.', 'Махаме 4. Остават 4.', 'Махаме 4. Не остава нищо.', 'Махнахме 3 пъти по 4.', '12 : 4 = 3'])
    expect(values(stages)).toEqual([12, 8, 4, 0, 0, 3])
    expect(line(stages[2]!)).toBe('12 − 4 − 4 = 4')
  })
  it('says what is left over', () => {
    expect(texts(explainDivision(7, 3, 4)).slice(-3)).toEqual(['Махаме 3. Остава 1.', 'Махнахме 2 пъти по 3.', '7 : 3 = 2. Остава 1.'])
  })
  it('takes many at once with bigger numbers', () => {
    const stages = explainDivision(96, 4, 4)
    expect(texts(stages)).toEqual(['Имаме 96. Делим на 4.', 'Махаме 20 пъти по 4. Това е 80. Остават 16.', 'Махаме 4 пъти по 4. Това е 16. Не остава нищо.', 'Събираме: 20 + 4 = 24.', '96 : 4 = 24'])
    expect(values(stages)).toEqual([96, 16, 0, 0, 24])
  })
  it('knows when it does not go even once, and refuses 0', () => {
    expect(texts(explainDivision(3, 5, 4))).toEqual(['Имаме 3. Делим на 5.', '5 е повече от 3. Затова отговорът е 0.', '3 : 5 = 0. Остават 3.'])
    expect(() => explainDivision(3, 0, 4)).toThrow()
  })
})
it('always ends at the answer', () => {
  for (let a = 0; a <= 130; a++) for (let b = 0; b <= 40; b++) {
    if (toNumber(explainTimes(a, b, 4).at(-1)!.show) !== a * b) throw new Error(`${a} · ${b}`)
    if (b && toNumber(explainDivision(a, b, 4).at(-1)!.show) !== Math.floor(a / b)) throw new Error(`${a} : ${b}`)
  }
  expect(() => explainTimes(200, 50, 4)).toThrow()
})
it('is read aloud in proper Bulgarian', () => {
  expect(toSpeech('3 · 4 означава 3 пъти по 4.')).toBe('три по четири означава три пъти по четири.')
  expect(toSpeech('12 : 4 = 3')).toBe('дванадесет делено на четири е равно на три')
  expect(toSpeech('Махнахме 2 пъти по 3. Махнахме 1 път по 3.')).toBe('Махнахме два пъти по три. Махнахме един път по три.')
  expect(toSpeech('Това е 27: 2 десетици')).toBe('Това е двадесет и седем: две десетици')
})
