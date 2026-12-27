import { withNumber } from '../core/bulgarian'
import type { Rng } from '../core/random'
import { bigProblems, pickProblems, scaled, type Problem, type ProblemSpec } from '../lessons/problems'
import type { Part, Unit, Whole } from './sayings'

export type Round =
  /** Put this many apples on the plate. */
  | { readonly kind: 'feed'; readonly target: number }
  | (Problem & { readonly kind: 'calc' })
  /** Which balloon makes `whole` together with `number`? */
  | { readonly kind: 'friend'; readonly whole: Whole; readonly number: number; readonly options: readonly number[] }
  /** This many plates with `each` apples: how many are they all together? */
  | { readonly kind: 'times'; readonly plates: number; readonly each: number; readonly unit: Unit }
  /** Deal the apples out equally: how many go on each plate? */
  | { readonly kind: 'share'; readonly apples: number; readonly plates: number; readonly unit: Unit }
  /** Open the chest: the number is told by its places. */
  | { readonly kind: 'code'; readonly target: number; readonly parts: readonly Part[] }

export const ROUNDS = 6
export interface Level { readonly title: string; readonly columns: number; build(rng: Rng): Round[] }
export interface Game {
  readonly id: 'feed' | 'rocket' | 'balloons' | 'treasure' | 'picnic'
  readonly title: string
  readonly intro: string
  readonly levels: readonly Level[]
}

const digit = [1, 9] as const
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

/** What one circle in the picture stands for. */
export const unit = (whole: Whole): number => (whole > 10 ? whole / 10 : 1)

const half = (rng: Rng, make: (op: '+' | '-') => Problem[]): Round[] =>
  shuffle([...make('+'), ...make('-')], rng).map((problem) => ({ kind: 'calc', ...problem }))

const flyRound = (title: string): Level => ({
  title, columns: 4,
  build: (rng) => half(rng, (op) => [10, 100, 1000].flatMap((by) =>
    pickProblems({ op, start: digit, amount: digit, max: 9, focus: 'direct', allow: ['five'] }, 1, rng).map((p) => scaled(p, by)))),
})
const flyFar = (title: string): Level => ({
  title, columns: 4,
  build: (rng) => half(rng, (op) => [
    ...bigProblems({ op, columns: 3, parts: 2, carry: false }, 1, rng),
    ...bigProblems({ op, columns: 4, parts: 2, carry: false }, 1, rng),
    ...bigProblems({ op, columns: 4, parts: 1, carry: true }, 1, rng),
  ]),
})

const chest = (title: string, columns: number, mixed: boolean): Level => ({
  title, columns,
  build: (rng) => Array.from({ length: ROUNDS }, () => {
    const places = Array.from({ length: columns }, (_, i) => columns - 1 - i)
    // The highest place is always there; a missing one means a zero.
    const missing = mixed || rng() < 0.3 ? between(rng, 1, columns - 1) : 0
    const parts = places.filter((place) => place !== columns - 1 - missing || missing === 0).map((place) => ({ place, digit: between(rng, 1, 9) }))
    const target = parts.reduce((sum, p) => sum + p.digit * 10 ** p.place, 0)
    return { kind: 'code', target, parts: mixed ? shuffle(parts, rng) : parts }
  }),
})

const balloons = (title: string, wholes: readonly Whole[]): Level => ({
  title, columns: 1,
  build: (rng) => {
    const all = shuffle(wholes.flatMap((whole) => Array.from({ length: Math.min(whole, 10) - 1 }, (_, i) => ({ whole, number: (i + 1) * unit(whole) }))), rng)
    return Array.from({ length: ROUNDS }, (_, i) => {
      const { whole, number } = all[i % all.length]!
      const others = shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => n * unit(whole)).filter((n) => n !== whole - number && n <= whole), rng).slice(0, 3)
      return { kind: 'friend', whole, number, options: shuffle([whole - number, ...others], rng) }
    })
  },
})

type Picnic = Extract<Round, { kind: 'times' | 'share' }>
/** What the child has to show on the abacus. */
export const picnicAnswer = (round: Picnic): number => (round.kind === 'times' ? round.plates * round.each : round.apples / round.plates)
export const picnicTask = (round: Picnic): string =>
  round.kind === 'times' ? `${round.plates} · ${round.each}` : `${round.apples} : ${round.plates}`

const picnic = (title: string, columns: number, kinds: readonly Picnic['kind'][], low: number, high: number, units: readonly Unit[] = [1]): Level => ({
  title, columns,
  build(rng) {
    const pairs: [plates: number, each: number][] = []
    for (let plates = 2; plates <= 9; plates++) for (let each = 2; each <= 9; each++) {
      if (plates * each >= low && plates * each <= high) pairs.push([plates, each])
    }
    return shuffle(shuffle(pairs, rng).slice(0, ROUNDS).map(([plates, n], i): Round => {
      const unit = units[i % units.length]!
      return kinds[Math.floor(i / units.length) % kinds.length] === 'times'
        ? { kind: 'times', plates, each: n * unit, unit } : { kind: 'share', apples: plates * n * unit, plates, unit }
    }), rng)
  },
})

export const GAMES: readonly Game[] = [
  {
    id: 'feed', title: 'Нахрани приятеля',
    intro: 'Моите приятели са гладни! Сложи им точно толкова ябълки, колкото искат. Всяко топче слага ябълки в чинията.',
    levels: [feed('До 9 ябълки', 1, 1, 9), feed('До 99 ябълки', 2, 10, 99), feed('До 999 ябълки', 3, 100, 999), feed('До 9999 ябълки', 4, 1000, 9999)],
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
      flyRound('С кръгли числа'),
      flyFar('С големи числа'),
    ],
  },
  {
    id: 'balloons', title: 'Балони приятели',
    intro: 'Две числа са приятели, когато заедно правят 5, 10, 100 или 1000. Намери балона с приятеля и го пукни.',
    levels: [balloons('Заедно правят 5', [5]), balloons('Заедно правят 10', [10]), balloons('И 5, и 10', [5, 10]),
      balloons('Заедно правят 100', [100]), balloons('Заедно правят 1000', [1000])],
  },
  {
    id: 'treasure', title: 'Съкровище',
    intro: 'Намерихме сандък със съкровище! Подреди кода на сметалото и сандъкът ще се отвори.',
    levels: [chest('Със стотици', 3, false), chest('С хиляди', 4, false), chest('Разбъркан код', 4, true)],
  },
  {
    id: 'picnic', title: 'Пикник',
    intro: 'Отиваме на пикник! Ще броим ябълките в чиниите и ще ги раздаваме поравно.',
    levels: [picnic('Умножение до 20', 2, ['times'], 4, 20), picnic('Умножение до 81', 2, ['times'], 21, 81),
      picnic('Деление до 20', 2, ['share'], 4, 20), picnic('Деление до 81', 2, ['share'], 21, 81),
      picnic('Умножение и деление', 2, ['times', 'share'], 4, 81),
      picnic('С десетици и стотици', 4, ['times', 'share'], 4, 81, [10, 100])],
  },
]

type FriendRound = Extract<Round, { kind: 'friend' }>
export const friendSum = ({ whole, number }: Pick<FriendRound, 'whole' | 'number'>): string => `${number} и ${whole - number} правят ${whole}.`

/** First a way to find out, then the answer. */
export function friendHelp(round: FriendRound, asked: number): string {
  if (asked === 0) {
    const one = unit(round.whole)
    const full = round.number / one
    return `Имаме ${full} ${full === 1 ? 'пълно кръгче' : 'пълни кръгчета'}.${one > 1 ? ` Всяко е ${one}.` : ''} Преброй празните.`
  }
  return `${friendSum(round)} Пукни балона ${withNumber(round.whole - round.number)}.`
}
