import { explain, type Stage } from '../core/explain'
import type { Rng } from '../core/random'
import { solve, type Technique } from '../core/solver'

/** start, followed by signed terms: 3 + 4 − 2 is { start: 3, terms: [4, -2] } */
export interface Problem { readonly start: number; readonly terms: readonly number[] }
type Range = readonly [from: number, to: number]

export interface ProblemSpec {
  op: '+' | '-'
  start: Range
  amount: Range
  /** The largest number that may appear on the abacus. */
  max: number
  /** Every problem needs this technique... */
  focus: Technique
  /** ...and nothing beyond it except these. */
  allow: readonly Technique[]
}

const pools = new Map<string, readonly Problem[]>()

/** Everything that fits the spec. Remembered, because two-digit lessons try thousands of pairs. */
function allProblems(spec: ProblemSpec): readonly Problem[] {
  const key = JSON.stringify(spec)
  const known = pools.get(key)
  if (known) return known
  const pool: Problem[] = []
  const columns = String(spec.max).length
  for (let start = spec.start[0]; start <= spec.start[1]; start++) {
    for (let size = spec.amount[0]; size <= spec.amount[1]; size++) {
      const amount = spec.op === '+' ? size : -size
      if (start > spec.max || start + amount < 0 || start + amount > spec.max) continue
      const { techniques } = solve(start, amount, columns)
      if (techniques.includes(spec.focus) && techniques.every((t) => t === spec.focus || spec.allow.includes(t))) {
        pool.push({ start, terms: [amount] })
      }
    }
  }
  pools.set(key, pool)
  return pool
}

export function pickProblems(spec: ProblemSpec, count: number, rng: Rng): Problem[] {
  const pool = [...allProblems(spec)]
  if (pool.length < count) throw new Error(`only ${pool.length} problems for ${JSON.stringify(spec)}`)
  for (let i = 0; i < count; i++) {
    const j = i + Math.floor(rng() * (pool.length - i))
    ;[pool[i], pool[j]] = [pool[j]!, pool[i]!]
  }
  return pool.slice(0, count)
}

/** The same problem with tens, hundreds or thousands: 3 + 4 becomes 300 + 400. */
export const scaled = ({ start, terms }: Problem, by: number): Problem => ({ start: start * by, terms: terms.map((t) => t * by) })

export interface BigSpec {
  op: '+' | '-'
  columns: number
  /** How many places the second number touches. Fewer means fewer moves. */
  parts: number
  /** Exactly one big friend, or none. */
  carry: boolean
}

/** Problems that start with a number filling the whole abacus. Tried at random: there are too many to list. */
export function bigProblems({ op, columns, parts, carry }: BigSpec, count: number, rng: Rng): Problem[] {
  const below = (n: number) => Math.floor(rng() * n)
  const found = new Map<string, Problem>()
  while (found.size < count) {
    const start = 10 ** (columns - 1) + below(9 * 10 ** (columns - 1))
    const places = Array.from({ length: columns }, (_, i) => i)
    let size = 0
    for (let i = 0; i < parts; i++) size += (1 + below(9)) * 10 ** places.splice(below(places.length), 1)[0]!
    const amount = op === '+' ? size : -size
    if (start + amount < 0 || start + amount >= 10 ** columns) continue
    const carries = solve(start, amount, columns).techniques.filter((t) => t.startsWith('ten')).length
    if (carries === (carry ? 1 : 0)) found.set(`${start}${amount}`, { start, terms: [amount] })
  }
  return [...found.values()]
}

export interface ChainSpec { count: number; terms: number; max: number; amount: Range }

export function chains({ count, terms, max, amount: [low, high] }: ChainSpec, rng: Rng): Problem[] {
  const between = (from: number, to: number) => from + Math.floor(rng() * (to - from + 1))
  return Array.from({ length: count }, () => {
    const start = between(1, Math.min(9, max))
    let value = start
    const list: number[] = []
    while (list.length < terms) {
      const options: number[] = []
      for (let size = low; size <= high; size++) {
        for (const t of [size, -size]) {
          if (value + t >= 0 && value + t <= max && t !== -(list.at(-1) ?? 0)) options.push(t)
        }
      }
      const term = options[between(0, options.length - 1)]!
      list.push(term)
      value += term
    }
    return { start, terms: list }
  })
}

export const expression = ({ start, terms }: Problem): string =>
  terms.reduce<string>((text, t) => `${text} ${t < 0 ? '−' : '+'} ${Math.abs(t)}`, String(start))

/** The explanation of all its terms, one after the other. */
export function stagesOf({ start, terms }: Problem, columns: number): Stage[] {
  let value = start
  return terms.flatMap((term) => {
    const stages = explain(value, term, columns)
    value += term
    return stages
  })
}

export const total = ({ start, terms }: Problem): number => terms.reduce((sum, t) => sum + t, start)
