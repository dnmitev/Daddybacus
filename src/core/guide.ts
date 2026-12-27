import { applyDelta, fromNumber, rodDigit, toNumber, type Abacus, type Bead, type Delta } from './abacus'
import { atPlace, beads, solve, type Move } from './solver'

export type Goal =
  | { readonly kind: 'set'; readonly target: number }
  | { readonly kind: 'calc'; readonly start: number; readonly terms: readonly number[] }
export type NextStep =
  | { readonly kind: 'move'; readonly move: Delta; readonly text: string; /** Which move of the whole way this is. */ readonly at: number }
  /** The beads are not on the way to the answer: start again. */
  | { readonly kind: 'lost' }

/**
 * Only the next move towards the goal, from wherever the child is now; undefined when there.
 * The same beads can come up twice on a long way, so `since` tells which move she has already reached.
 */
export function nextStep(abacus: Abacus, goal: Goal, since = 0): NextStep | undefined {
  return goal.kind === 'set' ? towards(abacus, fromNumber(goal.target, abacus.length)) : along(abacus, goal.start, goal.terms, since)
}

function towards(from: Abacus, to: Abacus, at = 0): NextStep | undefined {
  for (let column = from.length - 1; column >= 0; column--) {
    const heaven = Number(to[column]!.heaven) - Number(from[column]!.heaven)
    const earth = to[column]!.earth - from[column]!.earth
    if (!heaven && !earth) continue
    // Taking away comes first, so that the child never holds more than she needs.
    const sign = heaven < 0 || earth < 0 ? -1 : 1
    const move = {
      column,
      heaven: (heaven === sign ? sign : 0) as Delta['heaven'],
      earth: Math.sign(earth) === sign ? earth : 0,
    }
    return { kind: 'move', at, move, text: atPlace(column, from.length, beads(sign, move.heaven !== 0, Math.abs(move.earth))) }
  }
  return undefined
}

function along(abacus: Abacus, start: number, terms: readonly number[], since: number): NextStep | undefined {
  const moves: Move[] = []
  let value = start
  for (const term of terms) {
    moves.push(...solve(value, term, abacus.length).moves)
    value += term
  }
  const now = toNumber(abacus)
  if (now === value) return undefined
  const path = [fromNumber(start, abacus.length)]
  for (const move of moves) path.push(applyDelta(path.at(-1)!, move))

  const at = path.findIndex((state, i) => i >= since && toNumber(state) === now)
  if (at >= 0) return { kind: 'move', at, move: moves[at]!, text: moves[at]!.text }
  const half = moves.findIndex((_, i) => i >= since && between(abacus, path[i]!, path[i + 1]!))
  if (half >= 0) return towards(abacus, path[half + 1]!, half)
  // She may have gone back: look at the whole way again.
  return since > 0 ? along(abacus, start, terms, 0) : { kind: 'lost' }
}

const between = (abacus: Abacus, a: Abacus, b: Abacus): boolean =>
  abacus.every((rod, c) => {
    const [low, high] = [a[c]!, b[c]!].sort((x, y) => rodDigit(x) - rodDigit(y)) as [Abacus[number], Abacus[number]]
    return rod.earth >= low.earth && rod.earth <= high.earth && Number(rod.heaven) >= Number(low.heaven) && Number(rod.heaven) <= Number(high.heaven)
  })

/** The beads that a move pushes. */
export function touched(abacus: Abacus, { column, heaven, earth }: Delta): Bead[] {
  const now = abacus[column]!.earth
  const lower = ([0, 1, 2, 3] as const).filter((bead) => (earth > 0 ? bead >= now && bead < now + earth : bead >= now + earth && bead < now))
  return heaven ? ['heaven', ...lower] : lower
}
