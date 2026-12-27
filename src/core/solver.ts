import { applyDelta, fromNumber, rodDigit, type Abacus, type Delta } from './abacus'

/**
 * direct    – just move the beads
 * five      – through the "small friend" (the pair that makes 5)
 * ten       – through the "big friend" (the pair that makes 10)
 * ten-five  – the big friend itself needs a small friend
 */
export type Technique = 'direct' | 'five' | 'ten' | 'ten-five'
export interface Move extends Delta { readonly text: string }
export interface Solution { readonly techniques: Technique[]; readonly moves: Move[] }

export const PLACES = ['единиците', 'десетиците', 'стотиците', 'хилядите'] as const
const UNITS = ['единица', 'десетица', 'стотица', 'хиляда'] as const

const lowerFirst = (s: string) => s.charAt(0).toLowerCase() + s.slice(1)
const lowerBeads = (n: number) => (n === 1 ? '1 жълто топче' : `${n} жълти топчета`)

/** „Добави червеното топче и 2 жълти топчета.“ */
export function beads(sign: 1 | -1, heaven: boolean, earth: number): string {
  const parts = [heaven && 'червеното топче', earth > 0 && lowerBeads(earth)].filter(Boolean)
  return `${sign > 0 ? 'Добави' : 'Махни'} ${parts.join(' и ')}.`
}

/** Names the rod, when there is more than one. */
export const atPlace = (column: number, columns: number, text: string): string =>
  columns > 1 ? `При ${PLACES[column]} ${lowerFirst(text)}` : text

/** The steps for start + amount (amount may be negative), as a teacher would do them. */
export function solve(start: number, amount: number, columns: number): Solution {
  fromNumber(start + amount, columns) // throws when the answer does not fit
  let abacus: Abacus = fromNumber(start, columns)
  const techniques: Technique[] = []
  const moves: Move[] = []

  const move = (column: number, heaven: -1 | 0 | 1, earth: number, text: string) => {
    const delta = { column, heaven, earth }
    abacus = applyDelta(abacus, delta)
    moves.push({ ...delta, text })
  }
  const at = (column: number, text: string) => atPlace(column, columns, text)
  const where = (column: number) => (columns > 1 ? ` при ${PLACES[column]}` : '')

  /** Changes a digit without touching the next rod. Returns whether a small friend was needed. */
  const within = (column: number, digit: number, sign: 1 | -1, say: (text: string) => string): boolean => {
    const rod = abacus[column]!
    const heaven = digit >= 5
    const earth = digit % 5
    if (sign > 0 ? rod.earth + earth <= 4 : rod.earth >= earth) {
      if (!heaven || rod.heaven === sign < 0) {
        move(column, heaven ? sign : 0, sign * earth, say(beads(sign, heaven, earth)))
        return false
      }
    }
    const friend = 5 - digit
    const why = sign > 0
      ? `Не стигат жълти топчета за ${digit}${where(column)}.`
      : `Не можем да махнем ${lowerBeads(digit)}${where(column)}.`
    const intro = `${why} Малкият приятел на ${digit} е ${friend}.`
    if (sign > 0) {
      move(column, 1, 0, `${intro} ${beads(1, true, 0)}`)
      move(column, 0, -friend, beads(-1, false, friend))
    } else {
      move(column, 0, friend, `${intro} ${beads(1, false, friend)}`)
      move(column, -1, 0, beads(-1, true, 0))
    }
    return true
  }

  /** Runs `action` and puts `intro` in front of the first explanation it produced. */
  const introduce = (intro: string, action: () => void) => {
    const first = moves.length
    action()
    moves[first] = { ...moves[first]!, text: `${intro} ${moves[first]!.text}` }
  }

  /** Adds or removes one digit; returns its technique followed by any the carry needed. */
  const change = (column: number, digit: number, sign: 1 | -1, say: (text: string) => string): Technique[] => {
    const result = rodDigit(abacus[column]!) + sign * digit
    if (result >= 0 && result <= 9) return [within(column, digit, sign, say) ? 'five' : 'direct']

    const friend = 10 - digit
    const friendText = `Големият приятел на ${digit} е ${friend}.`
    const unit = `${sign > 0 ? 'Добави' : 'Махни'} 1 ${UNITS[column + 1]}.`
    let carry: Technique[] = []
    const carryOver = () => {
      const first = moves.length
      carry = change(column + 1, 1, sign, () => unit).filter((t) => t !== 'direct')
      if (carry.length) moves[first] = { ...moves[first]!, text: `${unit} ${moves[first]!.text}` }
    }
    let small = false
    if (sign > 0) {
      introduce(`Няма място за ${digit} при ${PLACES[column]}. ${friendText}`, () => {
        small = within(column, friend, -1, (t) => t)
      })
      carryOver()
    } else {
      introduce(`Не стигат топчета при ${PLACES[column]}, за да махнем ${digit}. ${friendText}`, carryOver)
      small = within(column, friend, 1, (t) => at(column, t))
    }
    return [small ? 'ten-five' : 'ten', ...carry]
  }

  const sign = amount < 0 ? -1 : 1
  for (let column = columns - 1; column >= 0; column--) {
    const digit = Math.floor(Math.abs(amount) / 10 ** column) % 10
    if (digit) techniques.push(...change(column, digit, sign, (t) => at(column, t)))
  }
  return { techniques, moves }
}
