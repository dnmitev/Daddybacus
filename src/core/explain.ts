import { applyDelta, fromNumber, rodDigit, toNumber, type Abacus, type Bead } from './abacus'
import { withNumber } from './bulgarian'
import { touched } from './guide'
import { PLACES } from './solver'

/** One thought of an explanation. The next one comes only when the child is ready. */
export interface Stage {
  readonly text: string
  readonly show: Abacus
  /** The beads this thought is about. */
  readonly mark?: { readonly column: number; readonly beads: readonly Bead[] }
  /** „8 + 7 = 8 − 3 + 10“; `on` is the part being done now. No parts until the idea is told. */
  readonly sum?: { readonly left: string; readonly parts: readonly string[]; readonly on?: number }
  /** Equal groups: `lit` of them are done, `rest` is what makes no whole group. */
  readonly groups?: { readonly count: number; readonly each: number; readonly lit: number; readonly rest: number }
  /** We need `price` but pay with `coin`: the friend is the change. Counted in `unit`s. */
  readonly pay?: { readonly price: number; readonly coin: 5 | 10; readonly unit: number }
}

type Sign = 1 | -1
const WORDS = {
  1: { want: 'добавим', now: 'добавяме', did: 'добавихме', op: '+' },
  [-1]: { want: 'махнем', now: 'махаме', did: 'махнахме', op: '−' },
} as const
const capital = (word: string) => word.charAt(0).toUpperCase() + word.slice(1)
const beads = (n: number) => (n === 1 ? '1 жълто топче' : `${n} жълти топчета`)
const BEADS = ['heaven', 0, 1, 2, 3] as const

/** Not only which beads to move, but why, in steps small enough to stop and think at each. */
export function explain(start: number, amount: number, columns: number): Stage[] {
  fromNumber(start + amount, columns) // throws when the answer does not fit
  let abacus: Abacus = fromNumber(start, columns)
  const stages: Stage[] = []
  const add = (text: string, more: Omit<Stage, 'text' | 'show'> = {}) => { stages.push({ text, show: abacus, ...more }) }

  const has = (column: number, bead: Bead) => bead === 'heaven' ? abacus[column]!.heaven : bead < abacus[column]!.earth
  const pick = (column: number, active: boolean, withHeaven: boolean) =>
    ({ column, beads: BEADS.filter((bead) => has(column, bead) === active && (withHeaven || bead !== 'heaven')) })

  /** `lead` names a change that is part of a bigger one; `context` is what that bigger one shows. */
  const change = (column: number, digit: number, sign: Sign, lead: string | undefined, context: Omit<Stage, 'text' | 'show'>) => {
    const unit = 10 ** column
    const value = digit * unit
    const rod = abacus[column]!
    const heaven = digit >= 5
    const earth = digit % 5
    const result = rodDigit(rod) + sign * digit
    const inside = result >= 0 && result <= 9
    if (inside && (sign > 0 ? rod.earth + earth <= 4 : rod.earth >= earth) && (!heaven || rod.heaven === sign < 0)) {
      const delta = { column, heaven: (heaven ? sign : 0) as -1 | 0 | 1, earth: sign * earth }
      const moved = touched(abacus, delta)
      abacus = applyDelta(abacus, delta)
      add(lead ?? `${capital(WORDS[sign].now)} ${value}.`, { ...context, mark: { column, beads: moved } })
      return
    }

    if (lead) add(lead, context)
    const now = toNumber(abacus)
    const left = `${now} ${WORDS[sign].op} ${value}`
    const coin = inside ? 5 : 10
    const back = coin - digit
    const where = `При ${PLACES[column]}`
    const free = sign > 0
    if (coin === 10) {
      const room = free ? 9 - rodDigit(rod) : rodDigit(rod)
      add(room ? `${where} има ${free ? 'място само за още' : 'само'} ${room * unit}.` : `${where} няма ${free ? 'повече място' : 'нищо'}.`,
        { sum: { left, parts: [] }, mark: pick(column, !free, true) })
    } else {
      const room = free ? 4 - rod.earth : rod.earth
      const adjective = free ? 'Свободн' : 'Вдигнат'
      add(room === 0 ? (free ? 'Жълтите топчета свършиха.' : 'Няма вдигнати жълти топчета.')
        : `${adjective}${room === 1 ? 'о е' : 'и са'} само ${beads(room)}.`,
      { sum: { left, parts: [] }, mark: pick(column, !free, false) })
    }

    const other: Sign = free ? -1 : 1
    const pay = { price: digit, coin, unit } as const
    const whole = `${WORDS[sign].op} ${coin * unit}`
    const rest = `${WORDS[other].op} ${back * unit}`
    // The hand makes room first: before adding a ten, and before taking the red bead away.
    const backFirst = (coin === 10) === free
    const parts = [String(now), ...(backFirst ? [rest, whole] : [whole, rest])]
    add(`Ще ${WORDS[sign].want} ${coin * unit}${coin === 5 ? ' с червеното топче' : ''}. Но ${coin * unit} е ${withNumber(back * unit)} повече от ${value}.`,
      { sum: { left, parts }, pay })
    const give = (on: number) => {
      const text = backFirst ? `И ${WORDS[sign].now} ${coin * unit}.` : `${capital(WORDS[sign].now)} ${coin * unit}.`
      const shown = { sum: { left, parts, on }, pay }
      if (coin === 10) change(column + 1, 1, sign, text, shown)
      else change(column, 5, sign, text, shown)
    }
    const giveBack = (on: number) =>
      change(column, back, other, `Връщаме рестото: ${WORDS[other].now} ${back * unit}.`, { sum: { left, parts, on }, pay })
    if (backFirst) { giveBack(1); give(2) } else { give(1); giveBack(2) }
    add(`${capital(WORDS[sign].did)} ${coin * unit} и върнахме ${back * unit}. Все едно ${WORDS[sign].did} ${value}.`,
      { sum: { left, parts }, pay })
  }

  const sign: Sign = amount < 0 ? -1 : 1
  const size = Math.abs(amount)
  const task = `${start} ${WORDS[sign].op} ${size}`
  add(`Имаме ${start}. Искаме да ${WORDS[sign].want} ${size}.`, { sum: { left: task, parts: [] } })
  for (let column = columns - 1; column >= 0; column--) {
    const digit = Math.floor(size / 10 ** column) % 10
    if (digit) change(column, digit, sign, undefined, { sum: { left: task, parts: [] } })
  }
  add(`${task} = ${start + amount}`, { sum: { left: task, parts: [String(start + amount)] } })
  return stages
}
