import { describe, expect, it } from 'vitest'
import { applyDelta, fromNumber, toNumber } from './abacus'
import { nextStep, touched } from './guide'

const follow = (from: number, goal: Parameters<typeof nextStep>[1], columns: number) => {
  let abacus = fromNumber(from, columns)
  const texts: string[] = []
  for (let step = nextStep(abacus, goal); step; step = nextStep(abacus, goal)) {
    if (step.kind === 'lost') throw new Error('lost')
    texts.push(step.text)
    abacus = applyDelta(abacus, step.move)
    if (texts.length > 20) throw new Error('never ends')
  }
  return { value: toNumber(abacus), texts }
}

describe('nextStep', () => {
  it('leads from any number to any other', () => {
    for (let a = 0; a <= 99; a++) for (let b = 0; b <= 99; b++) {
      if (follow(a, { kind: 'set', target: b }, 2).value !== b) throw new Error(`${a} to ${b}`)
    }
  })
  it('explains how to build a number, biggest place first', () => {
    expect(follow(0, { kind: 'set', target: 27 }, 2).texts).toEqual([
      'При десетиците добави 2 жълти топчета.', 'При единиците добави червеното топче и 2 жълти топчета.'])
    expect(follow(4, { kind: 'set', target: 5 }, 1).texts).toEqual(['Махни 4 жълти топчета.', 'Добави червеното топче.'])
  })
  it('teaches a calculation move by move, with the reason', () => {
    const { value, texts } = follow(3, { kind: 'calc', start: 3, terms: [4] }, 1)
    expect(value).toBe(7)
    expect(texts).toEqual([
      'Не стигат жълти топчета за 4. Малкият приятел на 4 е 1. Добави червеното топче.', 'Махни 1 жълто топче.'])
  })
  it('goes on from a half-made move, asking only for the beads that are left', () => {
    const step = nextStep(fromNumber(2, 1), { kind: 'calc', start: 1, terms: [3] })
    expect(step).toMatchObject({ kind: 'move', text: 'Добави 2 жълти топчета.', move: { earth: 2 } })
  })
  it('says so when the beads are not on the way to the answer', () => {
    expect(nextStep(fromNumber(9, 1), { kind: 'calc', start: 3, terms: [4] })).toEqual({ kind: 'lost' })
  })
  it('has nothing to add at the answer', () => {
    expect(nextStep(fromNumber(7, 1), { kind: 'calc', start: 3, terms: [4] })).toBeUndefined()
  })
})

it('knows which beads a move touches', () => {
  expect(touched(fromNumber(1, 1), { column: 0, heaven: 1, earth: 2 })).toEqual(['heaven', 1, 2])
  expect(touched(fromNumber(4, 1), { column: 0, heaven: 0, earth: -3 })).toEqual([1, 2, 3])
})

describe('adding the same number many times', () => {
  it('leads to the end one bead at a time, never in a circle and never skipping', () => {
    for (let each = 1; each <= 9; each++) for (let count = 2; count <= 9; count++) {
      const goal = { kind: 'calc', start: 0, terms: Array<number>(count).fill(each) } as const
      let abacus = fromNumber(0, 2)
      let since = 0
      const first = nextStep(abacus, goal, since)
      if (first?.kind !== 'move') throw new Error()
      expect(toNumber(applyDelta(abacus, first.move))).toBe(each)
      for (let taps = 0; toNumber(abacus) !== each * count; taps++) {
        const step = nextStep(abacus, goal, since)
        if (step?.kind !== 'move' || taps > 100) throw new Error(`${count} times ${each}: stuck at ${toNumber(abacus)}`)
        since = step.at
        // Yellow beads first, then the red one: half of a move is a place to be led on from.
        const { column, earth, heaven } = step.move
        abacus = applyDelta(abacus, earth ? { column, earth, heaven: 0 } : { column, earth: 0, heaven })
      }
    }
  })
})
