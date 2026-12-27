import type { Rng } from '../core/random'
import { pickProblems, type Problem, type ProblemSpec } from '../lessons/problems'

export type Round =
  /** Put this many apples on the plate. */
  | { readonly kind: 'feed'; readonly target: number }
  | (Problem & { readonly kind: 'calc' })
  /** Which balloon makes `whole` together with `number`? */
  | { readonly kind: 'friend'; readonly whole: 5 | 10; readonly number: number; readonly options: readonly number[] }

export const ROUNDS = 6
export interface Level { readonly title: string; readonly columns: number; build(rng: Rng): Round[] }
export interface Game {
  readonly id: 'feed' | 'rocket' | 'balloons'
  readonly title: string
  readonly intro: string
  readonly levels: readonly Level[]
}

const between = (rng: Rng, low: number, high: number) => low + Math.floor(rng() * (high - low + 1))
function shuffle<T>(list: readonly T[], rng: Rng): T[] {
  const result = [...list]
  for (let i = result.length - 1; i > 0; i--) {
    const j = between(rng, 0, i)
    ;[result[i], result[j]] = [result[j]!, result[i]!]
  }
  return result
}

const feed = (title: string, columns: number, low: number, high: number): Level => ({
  title, columns,
  build(rng) {
    const targets = new Set<number>()
    while (targets.size < ROUNDS) targets.add(between(rng, low, high))
    return [...targets].map((target) => ({ kind: 'feed', target }))
  },
})

const fly = (title: string, columns: number, add: ProblemSpec, subtract: ProblemSpec): Level => ({
  title, columns,
  build: (rng) => shuffle([add, subtract].flatMap((spec) => pickProblems(spec, ROUNDS / 2, rng)), rng)
    .map((problem) => ({ kind: 'calc', ...problem })),
})

const balloons = (title: string, wholes: readonly (5 | 10)[]): Level => ({
  title, columns: 1,
  build: (rng) => {
    const all = shuffle(wholes.flatMap((whole) => Array.from({ length: whole - 1 }, (_, i) => ({ whole, number: i + 1 }))), rng)
    return Array.from({ length: ROUNDS }, (_, i) => {
      const { whole, number } = all[i % all.length]!
      const others = shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9].filter((n) => n !== whole - number && n <= whole), rng).slice(0, 3)
      return { kind: 'friend', whole, number, options: shuffle([whole - number, ...others], rng) }
    })
  },
})

const digit = [1, 9] as const
export const GAMES: readonly Game[] = [
  {
    id: 'feed', title: 'Нахрани приятеля',
    intro: 'Моите приятели са гладни! Сложи им точно толкова ябълки, колкото искат. Всяко топче слага ябълки в чинията.',
    levels: [feed('До 9 ябълки', 1, 1, 9), feed('До 99 ябълки', 2, 10, 99), feed('До 999 ябълки', 3, 100, 999)],
  },
  {
    id: 'rocket', title: 'Ракета до Луната',
    intro: 'Летим до Луната! С всеки верен отговор ракетата се приближава.',
    levels: [
      fly('Лесни задачи', 1,
        { op: '+', start: digit, amount: digit, max: 9, focus: 'direct', allow: [] },
        { op: '-', start: digit, amount: digit, max: 9, focus: 'direct', allow: [] }),
      fly('С малки приятели', 1,
        { op: '+', start: [1, 4], amount: [1, 4], max: 9, focus: 'five', allow: [] },
        { op: '-', start: [5, 8], amount: [1, 4], max: 9, focus: 'five', allow: [] }),
      fly('С големи приятели', 2,
        { op: '+', start: digit, amount: digit, max: 18, focus: 'ten', allow: [] },
        { op: '-', start: [10, 18], amount: digit, max: 18, focus: 'ten', allow: [] }),
    ],
  },
  {
    id: 'balloons', title: 'Балони приятели',
    intro: 'Две числа са приятели, когато заедно правят 5 или 10. Намери балона с приятеля и го пукни.',
    levels: [balloons('Заедно правят 5', [5]), balloons('Заедно правят 10', [10]), balloons('И 5, и 10', [5, 10])],
  },
]

type FriendRound = Extract<Round, { kind: 'friend' }>
export const friendSum = ({ whole, number }: FriendRound): string => `${number} и ${whole - number} правят ${whole}.`

/** First a way to find out, then the answer. */
export function friendHelp(round: FriendRound, asked: number): string {
  if (asked === 0) return `Имаме ${round.number} ${round.number === 1 ? 'пълно кръгче' : 'пълни кръгчета'}. Преброй празните.`
  return `${friendSum(round)} Пукни балона с ${round.whole - round.number}.`
}
