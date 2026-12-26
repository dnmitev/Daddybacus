import { describe, expect, it } from 'vitest'
import { applyDelta, fromNumber, toNumber } from './abacus'
import { solve } from './solver'

const replay = (start: number, amount: number, columns: number) =>
  toNumber(solve(start, amount, columns).moves.reduce(applyDelta, fromNumber(start, columns)))

const deltas = (start: number, amount: number, columns = 2) =>
  solve(start, amount, columns).moves.map((m) => [m.column, m.heaven, m.earth])

describe('solver', () => {
  it('reaches the right answer with legal moves for all sums up to 99 + 99', () => {
    for (let a = 0; a <= 99; a++) for (let b = 0; b <= 99; b++) {
      if (replay(a, b, 3) !== a + b) throw new Error(`${a} + ${b}`)
    }
  })
  it('reaches the right answer with legal moves for all differences up to 199', () => {
    for (let a = 0; a <= 199; a++) for (let b = 0; b <= a; b++) {
      if (replay(a, -b, 3) !== a - b) throw new Error(`${a} - ${b}`)
    }
  })

  it('adds directly when there are enough beads', () => {
    expect(solve(1, 7, 1).techniques).toEqual(['direct'])
    expect(deltas(1, 7, 1)).toEqual([[0, 1, 2]])
  })
  it('uses the friend of 5: 3 + 4 is +5 then −1', () => {
    expect(solve(3, 4, 1).techniques).toEqual(['five'])
    expect(deltas(3, 4, 1)).toEqual([[0, 1, 0], [0, 0, -1]])
  })
  it('uses the friend of 5 backwards: 7 − 4 is +1 then −5', () => {
    expect(solve(7, -4, 1).techniques).toEqual(['five'])
    expect(deltas(7, -4, 1)).toEqual([[0, 0, 1], [0, -1, 0]])
  })
  it('uses the friend of 10: 4 + 8 is −2 then +10', () => {
    expect(solve(4, 8, 2).techniques).toEqual(['ten'])
    expect(deltas(4, 8)).toEqual([[0, 0, -2], [1, 0, 1]])
  })
  it('uses the friend of 10 backwards: 12 − 8 is −10 then +2', () => {
    expect(solve(12, -8, 2).techniques).toEqual(['ten'])
    expect(deltas(12, -8)).toEqual([[1, 0, -1], [0, 0, 2]])
  })
  it('recognises both friends together: 7 + 6 and 13 − 6', () => {
    expect(solve(7, 6, 2).techniques).toEqual(['ten-five'])
    expect(solve(13, -6, 2).techniques).toEqual(['ten-five'])
  })
  it('reports extra techniques needed by the carry', () => {
    expect(solve(49, 1, 2).techniques).toEqual(['ten', 'five'])
    expect(solve(99, 1, 3).techniques).toEqual(['ten', 'ten'])
  })
  it('works from the biggest place to the ones', () => {
    expect(solve(11, 22, 2).moves.map((m) => m.column)).toEqual([1, 0])
  })
  it('throws when the answer does not fit', () => {
    expect(() => solve(9, 1, 1)).toThrow(RangeError)
    expect(() => solve(1, -2, 1)).toThrow(RangeError)
  })

  it('explains every move in Bulgarian', () => {
    expect(solve(1, 7, 1).moves[0]!.text).toBe('Добави червеното топче и 2 жълти топчета.')
    expect(solve(3, 4, 1).moves.map((m) => m.text)).toEqual([
      'Не стигат жълти топчета за 4. Малкият приятел на 4 е 1. Добави червеното топче.',
      'Махни 1 жълто топче.',
    ])
    expect(solve(4, 8, 2).moves.map((m) => m.text)).toEqual([
      'Няма място за 8 при единиците. Големият приятел на 8 е 2. Махни 2 жълти топчета.',
      'Добави 1 десетица.',
    ])
    expect(solve(12, -8, 2).moves.map((m) => m.text)).toEqual([
      'Не стигат топчета при единиците, за да махнем 8. Големият приятел на 8 е 2. Махни 1 десетица.',
      'При единиците добави 2 жълти топчета.',
    ])
  })
})
