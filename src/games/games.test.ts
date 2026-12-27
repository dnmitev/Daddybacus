import { describe, expect, it } from 'vitest'
import { seeded } from '../core/random'
import { solve } from '../core/solver'
import { friendHelp, GAMES, picnicAnswer, picnicTask, ROUNDS, type Round } from './games'

const rounds = (id: string, level: number) => {
  const game = GAMES.find((g) => g.id === id)!
  return Array.from({ length: 30 }, (_, seed) => game.levels[level]!.build(seeded(seed)))
}
const all = <K extends Round['kind']>(kind: K, id: string, level: number) =>
  rounds(id, level).flat().map((r) => { if (r.kind !== kind) throw new Error(r.kind); return r as Extract<Round, { kind: K }> })

it('has games with levels of the same length', () => {
  expect(GAMES.map((g) => g.id)).toEqual(['feed', 'rocket', 'balloons', 'treasure', 'picnic'])
  for (const game of GAMES) for (const level of game.levels) expect(level.build(seeded(1))).toHaveLength(ROUNDS)
})
describe('feeding', () => {
  it.each([[0, 1, 9], [1, 10, 99], [2, 100, 999], [3, 1000, 9999]])('level %i asks for %i to %i, never twice in a row', (level, low, high) => {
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
describe('rocket with big numbers', () => {
  it('has round numbers, then any with thousands', () => {
    for (const r of all('calc', 'rocket', 3)) { expect(r.start % 10).toBe(0); expect(r.start + r.terms[0]!).toBeLessThanOrEqual(9999) }
    expect(Math.max(...all('calc', 'rocket', 3).map((r) => r.start))).toBeGreaterThanOrEqual(1000)
    for (const r of all('calc', 'rocket', 4)) expect(() => solve(r.start, r.terms[0]!, 4)).not.toThrow()
  })
})
describe('treasure', () => {
  it.each([[0, 3], [1, 4], [2, 4]])('level %i tells the code by places', (level, columns) => {
    for (const { parts, target } of all('code', 'treasure', level)) {
      expect(parts.reduce((sum, p) => sum + p.digit * 10 ** p.place, 0)).toBe(target)
      expect(parts.length).toBeGreaterThan(1)
      for (const p of parts) expect(p.digit).toBeGreaterThan(0)
      expect(String(target)).toHaveLength(columns)
    }
  })
  it('mixes the places up only at the last level, where some are missing too', () => {
    const ordered = (r: { parts: readonly { place: number }[] }) => r.parts.every((p, i) => i === 0 || p.place < r.parts[i - 1]!.place)
    expect(all('code', 'treasure', 1).every(ordered)).toBe(true)
    expect(all('code', 'treasure', 2).some((r) => !ordered(r))).toBe(true)
    expect(all('code', 'treasure', 2).some((r) => r.parts.length < 4)).toBe(true)
  })
})
describe('balloons', () => {
  it('goes on to 100 with tens and to 1000 with hundreds', () => {
    for (const [level, whole] of [[3, 100], [4, 1000]] as const) for (const r of all('friend', 'balloons', level)) {
      expect(r.whole).toBe(whole)
      for (const n of [r.number, ...r.options]) { expect(n % (whole / 10)).toBe(0); expect(n).toBeLessThan(whole) }
      expect(r.options.filter((o) => o + r.number === whole)).toHaveLength(1)
    }
    const round = { kind: 'friend', whole: 100, number: 30, options: [] } as const
    expect(friendHelp(round, 0)).toBe('Имаме 3 пълни кръгчета. Всяко е 10. Преброй празните.')
    expect(friendHelp(round, 1)).toBe('30 и 70 правят 100. Пукни балона със 70.')
  })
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
describe('picnic', () => {
  it('multiplies, then divides without anything left, then both', () => {
    for (const [level, low, high] of [[0, 4, 20], [1, 21, 81]] as const) for (const r of all('times', 'picnic', level)) {
      expect(picnicAnswer(r)).toBeGreaterThanOrEqual(low); expect(picnicAnswer(r)).toBeLessThanOrEqual(high)
      expect(picnicTask(r)).toBe(`${r.plates} · ${r.each}`)
    }
    for (const level of [2, 3]) for (const r of all('share', 'picnic', level)) {
      expect(Number.isInteger(picnicAnswer(r))).toBe(true)
      expect(picnicTask(r)).toBe(`${r.apples} : ${r.plates}`)
    }
    for (const level of [4, 5]) for (const game of rounds('picnic', level)) {
      const times = game.filter((r) => r.kind === 'times').length
      expect(times).toBeGreaterThanOrEqual(2); expect(times).toBeLessThanOrEqual(4)
      expect(new Set(game.map((r) => JSON.stringify(r))).size).toBe(ROUNDS)
    }
    for (const r of rounds('picnic', 5).flat()) if (r.kind === 'times' || r.kind === 'share') expect(r.unit).toBeGreaterThan(1)
  })
})
