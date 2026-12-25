import { describe, expect, it } from 'vitest'
import { seeded } from '../core/random'
import { solve } from '../core/solver'
import { chains, pickProblems, type ProblemSpec } from './problems'

const five: ProblemSpec = { op: '+', start: [1, 4], amount: [1, 4], max: 9, focus: 'five', allow: [] }

describe('pickProblems', () => {
  it('gives different problems that all practise the focus technique', () => {
    const problems = pickProblems(five, 6, seeded(1))
    expect(problems).toHaveLength(6)
    expect(new Set(problems.map((p) => `${p.start}${p.terms}`)).size).toBe(6)
    for (const p of problems) expect(solve(p.start, p.terms[0]!, 1).techniques).toEqual(['five'])
  })
  it('never needs a technique the child has not learnt', () => {
    const spec: ProblemSpec = { op: '+', start: [1, 99], amount: [1, 9], max: 99, focus: 'ten', allow: ['direct'] }
    for (const p of pickProblems(spec, 40, seeded(2))) {
      expect(solve(p.start, p.terms[0]!, 2).techniques.every((t) => t === 'ten' || t === 'direct')).toBe(true)
    }
  })
  it('keeps answers in range when subtracting', () => {
    const spec: ProblemSpec = { op: '-', start: [1, 9], amount: [1, 9], max: 9, focus: 'direct', allow: [] }
    for (const p of pickProblems(spec, 20, seeded(3))) {
      expect(p.terms[0]).toBeLessThan(0)
      expect(p.start + p.terms[0]!).toBeGreaterThanOrEqual(0)
    }
  })
  it('is repeatable with the same seed and says so when there is nothing to pick', () => {
    expect(pickProblems(five, 4, seeded(9))).toEqual(pickProblems(five, 4, seeded(9)))
    expect(() => pickProblems({ ...five, max: 1 }, 1, seeded(1))).toThrow()
  })
})

describe('chains', () => {
  it('makes longer sums that never leave the range', () => {
    for (const { start, terms } of chains({ count: 30, terms: 3, max: 20, amount: [1, 9] }, seeded(4))) {
      expect(terms).toHaveLength(3)
      let value = start
      for (const t of terms) {
        expect(t).not.toBe(0)
        value += t
        expect(value).toBeGreaterThanOrEqual(0)
        expect(value).toBeLessThanOrEqual(20)
      }
    }
  })
  it('never undoes the previous step', () => {
    for (const { terms } of chains({ count: 50, terms: 4, max: 20, amount: [1, 9] }, seeded(5))) {
      terms.slice(1).forEach((t, i) => expect(t + terms[i]!).not.toBe(0))
    }
  })
})
