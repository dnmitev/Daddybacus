import { describe, expect, it } from 'vitest'
import { seeded } from '../core/random'
import { solve } from '../core/solver'
import { friendHelp, GAMES, ROUNDS, type Round } from './games'

const rounds = (id: string, level: number) => {
  const game = GAMES.find((g) => g.id === id)!
  return Array.from({ length: 30 }, (_, seed) => game.levels[level]!.build(seeded(seed)))
}
const all = <K extends Round['kind']>(kind: K, id: string, level: number) =>
  rounds(id, level).flat().map((r) => { if (r.kind !== kind) throw new Error(r.kind); return r as Extract<Round, { kind: K }> })

it('has three games with levels of the same length', () => {
  expect(GAMES.map((g) => g.id)).toEqual(['feed', 'rocket', 'balloons'])
  for (const game of GAMES) for (const level of game.levels) expect(level.build(seeded(1))).toHaveLength(ROUNDS)
})
describe('feeding', () => {
  it.each([[0, 1, 9], [1, 10, 99], [2, 100, 999]])('level %i asks for %i to %i, never twice in a row', (level, low, high) => {
    for (const { target } of all('feed', 'feed', level)) { expect(target).toBeGreaterThanOrEqual(low); expect(target).toBeLessThanOrEqual(high) }
    for (const game of rounds('feed', level)) game.slice(1).forEach((r, i) => expect(r).not.toEqual(game[i]))
  })
})
describe('rocket', () => {
  it.each([[0, ['direct'], 1], [1, ['five'], 1], [2, ['ten'], 2]] as const)('level %i practises %s, adding and subtracting', (level, techniques, columns) => {
    for (const r of all('calc', 'rocket', level)) expect(solve(r.start, r.terms[0]!, columns).techniques).toEqual(techniques)
    for (const game of rounds('rocket', level)) {
      const adding = game.filter((r) => r.kind === 'calc' && r.terms[0]! > 0).length
      expect(adding).toBe(ROUNDS / 2)
    }
  })
})
describe('balloons', () => {
  it.each([0, 1, 2])('level %i has exactly one right balloon', (level) => {
    for (const r of all('friend', 'balloons', level)) {
      expect(new Set(r.options).size).toBe(4)
      expect(r.options.filter((o) => o + r.number === r.whole)).toHaveLength(1)
      for (const o of r.options) { expect(o).toBeGreaterThan(0); expect(o).toBeLessThan(10) }
    }
  })
  it('helps first by counting, then with the answer', () => {
    const round = { kind: 'friend', whole: 10, number: 7, options: [3, 4, 5, 6] } as const
    expect(friendHelp(round, 0)).toBe('Имаме 7 пълни кръгчета. Преброй празните.')
    expect(friendHelp(round, 1)).toBe('7 и 3 правят 10. Пукни балона с 3.')
    expect(friendHelp(round, 5)).toBe('7 и 3 правят 10. Пукни балона с 3.')
  })
})
