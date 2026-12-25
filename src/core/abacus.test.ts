import { describe, expect, it } from 'vitest'
import { applyDelta, fromNumber, moveBead, toNumber, toggleBead } from './abacus'

describe('abacus', () => {
  it('shows every number up to 999 and reads it back', () => {
    for (let n = 0; n <= 999; n++) expect(toNumber(fromNumber(n, 3))).toBe(n)
  })
  it('uses the upper bead for 5 and lower beads for ones', () => {
    expect(fromNumber(7, 1)).toEqual([{ heaven: true, earth: 2 }])
    expect(fromNumber(5, 1)).toEqual([{ heaven: true, earth: 0 }])
  })
  it('stores ones first', () => {
    expect(fromNumber(12, 2)).toEqual([{ heaven: false, earth: 2 }, { heaven: false, earth: 1 }])
  })
  it('rejects numbers that do not fit', () => {
    expect(() => fromNumber(10, 1)).toThrow(RangeError)
    expect(() => fromNumber(-1, 1)).toThrow(RangeError)
    expect(() => fromNumber(1.5, 1)).toThrow(RangeError)
  })

  it('pushes the beads nearer the beam along with the touched one', () => {
    expect(toNumber(toggleBead(fromNumber(0, 1), 0, 2))).toBe(3)
  })
  it('drops the beads further from the beam along with the touched one', () => {
    expect(toNumber(toggleBead(fromNumber(4, 1), 0, 1))).toBe(1)
  })
  it('toggles the upper bead only', () => {
    const seven = toggleBead(fromNumber(2, 1), 0, 'heaven')
    expect(toNumber(seven)).toBe(7)
    expect(toNumber(toggleBead(seven, 0, 'heaven'))).toBe(2)
  })
  it('does not change the abacus it was given', () => {
    const a = fromNumber(0, 2)
    toggleBead(a, 1, 3)
    expect(toNumber(a)).toBe(0)
  })

  it('swipes a bead only in the direction it can go', () => {
    expect(toNumber(moveBead(fromNumber(0, 1), 0, 1, 'up'))).toBe(2)
    expect(toNumber(moveBead(fromNumber(2, 1), 0, 1, 'up'))).toBe(2)
    expect(toNumber(moveBead(fromNumber(2, 1), 0, 0, 'down'))).toBe(0)
    expect(toNumber(moveBead(fromNumber(0, 1), 0, 'heaven', 'down'))).toBe(5)
    expect(toNumber(moveBead(fromNumber(0, 1), 0, 'heaven', 'up'))).toBe(0)
  })

  it('refuses impossible deltas', () => {
    expect(() => applyDelta(fromNumber(4, 1), { column: 0, heaven: 0, earth: 1 })).toThrow(RangeError)
    expect(() => applyDelta(fromNumber(5, 1), { column: 0, heaven: 1, earth: 0 })).toThrow(RangeError)
    expect(() => applyDelta(fromNumber(5, 1), { column: 1, heaven: 1, earth: 0 })).toThrow(RangeError)
  })
})
