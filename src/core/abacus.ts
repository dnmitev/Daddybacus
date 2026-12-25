/** One rod: the upper bead is worth 5, each lower bead is worth 1. */
export interface Rod { readonly heaven: boolean; readonly earth: number }
/** Rods from ones upwards: index 0 is the ones, index 1 the tens... */
export type Abacus = readonly Rod[]
/** Lower beads are numbered from the beam: 0 is the closest one. */
export type Bead = 'heaven' | 0 | 1 | 2 | 3
export interface Delta { readonly column: number; readonly heaven: -1 | 0 | 1; readonly earth: number }

export function fromNumber(n: number, columns: number): Abacus {
  if (!Number.isInteger(n) || n < 0 || n >= 10 ** columns) {
    throw new RangeError(`${n} does not fit on ${columns} rods`)
  }
  return Array.from({ length: columns }, (_, c) => {
    const digit = Math.floor(n / 10 ** c) % 10
    return { heaven: digit >= 5, earth: digit % 5 }
  })
}

export const rodDigit = (rod: Rod): number => (rod.heaven ? 5 : 0) + rod.earth

export const toNumber = (abacus: Abacus): number =>
  abacus.reduce((sum, rod, c) => sum + rodDigit(rod) * 10 ** c, 0)

export const isActive = (rod: Rod, bead: Bead): boolean =>
  bead === 'heaven' ? rod.heaven : bead < rod.earth

export function toggleBead(abacus: Abacus, column: number, bead: Bead): Abacus {
  return abacus.map((rod, c) => {
    if (c !== column) return rod
    if (bead === 'heaven') return { ...rod, heaven: !rod.heaven }
    return { ...rod, earth: isActive(rod, bead) ? bead : bead + 1 }
  })
}

export function moveBead(abacus: Abacus, column: number, bead: Bead, direction: 'up' | 'down'): Abacus {
  const wantsActive = bead === 'heaven' ? direction === 'down' : direction === 'up'
  const rod = abacus[column]
  if (!rod || isActive(rod, bead) === wantsActive) return abacus
  return toggleBead(abacus, column, bead)
}

export function applyDelta(abacus: Abacus, delta: Delta): Abacus {
  const rod = abacus[delta.column]
  if (!rod) throw new RangeError(`no rod ${delta.column}`)
  const heaven = Number(rod.heaven) + delta.heaven
  const earth = rod.earth + delta.earth
  if (heaven < 0 || heaven > 1 || earth < 0 || earth > 4) throw new RangeError('not enough beads')
  return abacus.map((r, c) => (c === delta.column ? { heaven: heaven === 1, earth } : r))
}
