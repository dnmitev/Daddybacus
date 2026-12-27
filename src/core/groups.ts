import { fromNumber } from './abacus'
import type { Stage } from './explain'

const times = (n: number) => `${n} ${n === 1 ? 'път' : 'пъти'}`
export const leftOver = (n: number): string => (n === 0 ? 'Не остава нищо.' : n === 1 ? 'Остава 1.' : `Остават ${n}.`)
/** 304 is 300 and 4. */
const byPlace = (n: number): number[] =>
  [...String(n)].map((digit, i, all) => Number(digit) * 10 ** (all.length - 1 - i)).filter(Boolean)
const firstDigit = (n: number) => Number(String(n)[0])
const joined = (parts: readonly number[]) => parts.map((part, i) => (i ? `+ ${part}` : String(part)))

function script(columns: number) {
  const stages: Stage[] = []
  return { stages, add: (text: string, value: number, more: Omit<Stage, 'text' | 'show'>) => { stages.push({ text, show: fromNumber(value, columns), ...more }) } }
}

/** Small numbers: the same number put again and again. Bigger ones: place by place. */
export function explainTimes(a: number, b: number, columns: number): Stage[] {
  const answer = a * b
  fromNumber(answer, columns) // throws when the answer does not fit
  const { stages, add } = script(columns)
  const task = `${a} · ${b}`
  let picture: Pick<Stage, 'groups'> = {}
  if (answer === 0) add('Когато умножаваме с 0, винаги става 0.', 0, { sum: { left: task, parts: [] } })
  else if (a <= 9 && b <= 9) {
    const groups = (lit: number) => ({ groups: { count: a, each: b, lit, rest: 0 } })
    add(`${task} означава ${times(a)} по ${b}.`, 0, { sum: { left: task, parts: [] }, ...groups(0) })
    for (let i = 1; i <= a; i++) {
      add(i === 1 ? `Слагаме ${b}.` : `Още ${b}. Стават ${i * b}.`, i * b,
        { sum: { left: Array(i).fill(b).join(' + '), parts: i === 1 ? [] : [String(i * b)] }, ...groups(i) })
    }
    picture = groups(a)
  } else {
    const pairs = byPlace(a).flatMap((x) => byPlace(b).map((y) => [x, y] as const))
    const parts = joined(pairs.map(([x, y]) => x * y))
    add(`Искаме да сметнем ${task}.`, 0, { sum: { left: task, parts: [] } })
    let value = 0
    pairs.forEach(([x, y], on) => {
      const [m, n] = [firstDigit(x), firstDigit(y)]
      value += x * y
      add(`${m} · ${n} = ${m * n}. ${x * y > m * n ? `Затова ${x} · ${y} = ${x * y}. ` : ''}Добавяме ${x * y}.`, value, { sum: { left: task, parts, on } })
    })
  }
  add(`${task} = ${answer}`, answer, { sum: { left: task, parts: [String(answer)] }, ...picture })
  return stages
}

/** How many times can b be taken away from a? One by one with small numbers, many at once with bigger ones. */
export function explainDivision(a: number, b: number, columns: number): Stage[] {
  if (b === 0) throw new RangeError('cannot divide by 0')
  const { stages, add } = script(columns)
  const task = `${a} : ${b}`
  const answer = Math.floor(a / b)
  const rest = a % b
  let left = a
  let picture: Pick<Stage, 'groups'> = {}
  const small = b <= 9 && answer >= 1 && answer <= 9
  const groups = (lit: number) => (small ? { groups: { count: answer, each: b, lit, rest } } : {})
  add(`Имаме ${a}. Делим на ${b}.`, a, { sum: { left: task, parts: [] }, ...groups(0) })
  if (answer === 0) add(`${b} е повече от ${a}. Затова отговорът е 0.`, a, { sum: { left: task, parts: [] } })
  else if (small) {
    for (let i = 1; i <= answer; i++) {
      left -= b
      add(`Махаме ${b}. ${leftOver(left)}`, left, { sum: { left: [a, ...Array(i).fill(b)].join(' − '), parts: [String(left)] }, ...groups(i) })
    }
    picture = groups(answer)
    add(`Махнахме ${times(answer)} по ${b}.`, left, { sum: { left: task, parts: [] }, ...picture })
  } else {
    const parts = byPlace(answer)
    for (const part of parts) {
      const before = left
      left -= part * b
      add(`Махаме ${times(part)} по ${b}. Това е ${part * b}. ${leftOver(left)}`, left, { sum: { left: `${before} − ${part * b}`, parts: [String(left)] } })
    }
    if (parts.length > 1) add(`Събираме: ${joined(parts).join(' ')} = ${answer}.`, left, { sum: { left: joined(parts).join(' '), parts: [String(answer)] } })
  }
  add(rest ? `${task} = ${answer}. ${leftOver(rest)}` : `${task} = ${answer}`, answer,
    { sum: { left: task, parts: [String(answer), ...(rest ? [`и остават ${rest}`.replace(/остават 1$/, 'остава 1')] : [])] }, ...picture })
  return stages
}
