import type { Rng } from '../core/random'
import { bigProblems, chains, expression, pickProblems, scaled, total, type Problem, type ProblemSpec } from './problems'

export type Part = 'heaven' | 'earth' | 'beam'
interface Said { readonly text: string }

/** A toy, the coin we have, and the change that comes back. */
export interface Shop { readonly coin: 5 | 10; readonly price?: number }

export type Step =
  /** The teacher talks while the abacus shows a number. */
  | (Said & { kind: 'tell'; show: number; point?: Part; shop?: Shop; change?: boolean })
  /** The teacher solves a problem on the abacus, move by move. */
  | (Said & Problem & { kind: 'watch' })
  /** The child puts a number on the abacus. */
  | (Said & { kind: 'set'; target: number })
  /** The child reads a number from the abacus. */
  | (Said & { kind: 'read'; value: number })
  /** The child says how much change comes back. */
  | (Said & { kind: 'change'; coin: 10; price: number })
  /** The child calculates on the abacus. */
  | (Said & Problem & { kind: 'calc' })
  /** The child calculates without beads. With flash, the numbers come one at a time. */
  | (Said & Problem & { kind: 'mental'; flash: boolean })

export type Exercise = Exclude<Step, { kind: 'tell' | 'watch' }>
export const isExercise = (step: Step): step is Exercise => step.kind !== 'tell' && step.kind !== 'watch'

export function answerOf(step: Exclude<Step, { kind: 'tell' }>): number {
  switch (step.kind) {
    case 'set': return step.target
    case 'read': return step.value
    case 'change': return step.coin - step.price
    default: return total(step)
  }
}

export interface Lesson {
  readonly id: string
  readonly title: string
  readonly columns: number
  build(rng: Rng): Step[]
}
export interface Chapter { readonly title: string; readonly lessons: readonly Lesson[] }

const tell = (text: string, show = 0, point?: Part): Step => ({ kind: 'tell', text, show, ...(point && { point }) })
const atShop = (text: string, shop: Shop, change = false): Step => ({ kind: 'tell', text, show: 0, shop, change })
const watch = (start: number, ...terms: number[]): Step =>
  ({ kind: 'watch', start, terms, text: `Гледай как се смята ${expression({ start, terms })}.` })
const set = (target: number): Step => ({ kind: 'set', target, text: `Направи числото ${target}.` })
const read = (value: number): Step => ({ kind: 'read', value, text: 'Кое число показва сметалото?' })
const calc = (p: Problem): Step => ({ kind: 'calc', ...p, text: `Сметни със сметалото: ${expression(p)}.` })
const mental = (p: Problem, flash = false): Step =>
  ({ kind: 'mental', ...p, flash, text: flash ? 'Слушай и смятай наум.' : `Колко е ${expression(p)}?` })

/** Different numbers from a range, in random order. */
function some(count: number, from: number, to: number, rng: Rng): number[] {
  const all = Array.from({ length: to - from + 1 }, (_, i) => from + i)
  return Array.from({ length: count }, () => all.splice(Math.floor(rng() * all.length), 1)[0]!)
}
const practise = (rng: Rng, ...specs: [ProblemSpec, number][]): Step[] =>
  specs.flatMap(([spec, count]) => pickProblems(spec, count, rng).map(calc))

const ready = (show = 0) => tell('Сега е твой ред!', show)

const beads: Lesson[] = [
  {
    id: 'meet', title: 'Запознай се със сметалото', columns: 1,
    build: (rng) => [
      tell('Здравей! Аз съм Топчо и живея в сметалото. Ще се учим да смятаме заедно.'),
      tell('Това е средната греда. Топчетата се броят само когато се допират до нея.', 0, 'beam'),
      tell('Долу има 4 жълти топчета. Всяко от тях е 1.', 0, 'earth'),
      tell('Горе има 1 червено топче. То е по-важно, защото само то е 5.', 0, 'heaven'),
      tell('Сега нито едно топче не се допира до гредата. Сметалото показва 0.', 0),
      tell('Едно жълто топче се качи до гредата. Сметалото показва 1.', 1),
      tell('Червеното топче слезе до гредата. Сметалото показва 5.', 5),
      { kind: 'set', target: 1, text: 'Опитай ти! Бутни едно жълто топче нагоре, за да стане 1.' },
      { kind: 'set', target: 5, text: 'Чудесно! Сега свали жълтото топче и дръпни червеното надолу, за да стане 5.' },
      { kind: 'set', target: 0, text: 'Върни всички топчета по местата им, за да стане 0.' },
      ...some(3, 1, 3, rng).map(set),
    ],
  },
  {
    id: 'one-to-four', title: 'Числата от 1 до 4', columns: 1,
    build: (rng) => [
      tell('Да преброим с жълтите топчета. Едно.', 1),
      tell('Две.', 2), tell('Три.', 3), tell('Четири. Жълтите топчета свършиха!', 4),
      tell('Една хитрост: палецът бута жълтите топчета нагоре, а показалецът ги сваля надолу.', 0, 'earth'),
      ready(),
      ...some(3, 1, 4, rng).map(set),
      ...some(3, 1, 4, rng).map(read),
    ],
  },
  {
    id: 'five-to-nine', title: 'Числата от 5 до 9', columns: 1,
    build: (rng) => [
      tell('Имаме само 4 жълти топчета. Как да направим 5? С червеното топче!', 5, 'heaven'),
      tell('5 и още 1 прави 6.', 6), tell('5 и още 2 прави 7.', 7),
      tell('5 и още 3 прави 8.', 8), tell('5 и още 4 прави 9. Това е най-голямото число на една пръчка.', 9),
      tell('Червеното и жълтите топчета се местят заедно: показалецът сваля червеното, а палецът бута жълтите.', 7),
      ready(),
      ...some(4, 5, 9, rng).map(set),
      ...some(4, 1, 9, rng).map(read),
    ],
  },
  {
    id: 'places', title: 'Десетици и стотици', columns: 3,
    build: (rng) => [
      tell('Сега сметалото има повече пръчки. Най-дясната пръчка е за единиците.', 3),
      tell('Пръчката до нея е за десетиците. Едно жълто топче там е 10.', 10),
      tell('Червеното топче при десетиците е 50.', 50),
      tell('Третата пръчка е за стотиците. Едно жълто топче там е 100.', 100),
      tell('Ето числото 27: 2 десетици и 7 единици. Четем отляво надясно.', 27),
      ready(),
      ...some(3, 11, 99, rng).map(set),
      ...some(2, 11, 99, rng).map(read),
      ...some(2, 101, 999, rng).map(set),
      ...some(1, 101, 999, rng).map(read),
    ],
  },
]

const digit = [1, 9] as const
const small: Lesson[] = [
  {
    id: 'add', title: 'Събиране', columns: 1,
    build: (rng) => [
      tell('Да съберем 1 + 2. Първо слагаме 1 на сметалото.', 1),
      tell('После добавяме още 2 топчета. Готово: 1 + 2 = 3.', 3),
      watch(2, 6),
      ready(),
      ...practise(rng, [{ op: '+', start: digit, amount: digit, max: 9, focus: 'direct', allow: [] }, 6]),
    ],
  },
  {
    id: 'subtract', title: 'Изваждане', columns: 1,
    build: (rng) => [
      tell('Да извадим 4 − 1. Първо слагаме 4 на сметалото.', 4),
      tell('После махаме 1 топче. Готово: 4 − 1 = 3.', 3),
      watch(8, -6),
      ready(),
      ...practise(rng, [{ op: '-', start: digit, amount: digit, max: 9, focus: 'direct', allow: [] }, 6]),
    ],
  },
  {
    id: 'five-add', title: 'Малки приятели: събиране', columns: 1,
    build: (rng) => [
      tell('Две числа, които заедно правят 5, са малки приятели.', 5),
      tell('1 и 4 са малки приятели. 2 и 3 също са малки приятели.', 5),
      tell('Червеното топче е като монета от 5. Ако ни трябват 4, даваме 5 и ни връщат 1. Приятелят е рестото!', 5, 'heaven'),
      tell('Искаме да сметнем 4 + 1, но жълтите топчета свършиха. Приятелят ще помогне!', 4),
      watch(4, 1),
      tell('Добавяме 5 и махаме приятеля. Нека видим още веднъж.', 3),
      watch(3, 4),
      ready(),
      ...practise(rng, [{ op: '+', start: [1, 4], amount: [1, 4], max: 9, focus: 'five', allow: [] }, 6]),
    ],
  },
  {
    id: 'five-subtract', title: 'Малки приятели: изваждане', columns: 1,
    build: (rng) => [
      tell('Искаме да сметнем 5 − 1, но няма жълто топче за махане. Малкият приятел пак ще помогне!', 5),
      watch(5, -1),
      tell('Когато изваждаме, първо добавяме приятеля и после махаме 5.', 7),
      watch(7, -4),
      ready(),
      ...practise(rng, [{ op: '-', start: [5, 8], amount: [1, 4], max: 9, focus: 'five', allow: [] }, 6]),
    ],
  },
]

const big: Lesson[] = [
  {
    id: 'coin', title: 'Монетата и рестото', columns: 2,
    build: (rng) => [
      atShop('Да поиграем на магазин! Имаш само една монета. Тя е от 10.', { coin: 10 }),
      atShop('Играчката струва 7. Нямаш точно 7, затова даваш цялата монета.', { coin: 10, price: 7 }),
      atShop('Даде 3 повече. Затова ти връщат 3. Това се казва ресто.', { coin: 10, price: 7 }, true),
      atShop('7 и 3 заедно правят 10. Затова 3 е големият приятел на 7. Приятелят е рестото!', { coin: 10, price: 7 }, true),
      ...some(5, 1, 9, rng).map((price): Step => ({ kind: 'change', coin: 10, price, text: `Струва ${price}. Даваш 10. Колко ще ти върнат?` })),
      tell('Сметалото прави същото. Тук искаме да добавим 7, но няма толкова място при единиците.', 8),
      tell('Затова добавяме цяла десетица. Тя е нашата монета от 10. После си вземаме рестото.', 8),
      watch(8, 7),
      tell('Сега е твой ред! Ако не е ясно, натисни „Защо“.', 0),
      ...practise(rng, [{ op: '+', start: digit, amount: digit, max: 18, focus: 'ten', allow: [] }, 2]),
    ],
  },
  {
    id: 'ten-add', title: 'Големи приятели: събиране', columns: 2,
    build: (rng) => [
      tell('Две числа, които заедно правят 10, са големи приятели.', 10),
      tell('1 и 9, 2 и 8, 3 и 7, 4 и 6, 5 и 5. Кажи ги на глас!', 10),
      tell('Искаме да сметнем 9 + 1, но няма повече място при единиците.', 9),
      watch(9, 1),
      tell('Махаме големия приятел и добавяме 1 десетица.', 4),
      watch(4, 8),
      ready(),
      ...practise(rng,
        [{ op: '+', start: digit, amount: digit, max: 18, focus: 'ten', allow: [] }, 5],
        [{ op: '+', start: [11, 39], amount: digit, max: 49, focus: 'ten', allow: [] }, 2]),
    ],
  },
  {
    id: 'ten-subtract', title: 'Големи приятели: изваждане', columns: 2,
    build: (rng) => [
      tell('Искаме да сметнем 10 − 1, но при единиците няма нищо.', 10),
      watch(10, -1),
      tell('Махаме 1 десетица и добавяме големия приятел.', 12),
      watch(12, -8),
      ready(),
      ...practise(rng,
        [{ op: '-', start: [10, 18], amount: digit, max: 18, focus: 'ten', allow: [] }, 5],
        [{ op: '-', start: [21, 49], amount: digit, max: 49, focus: 'ten', allow: [] }, 2]),
    ],
  },
  {
    id: 'both-friends', title: 'Двамата приятели заедно', columns: 2,
    build: (rng) => [
      tell('Понякога големият приятел вика на помощ и малкия.', 7),
      watch(7, 6),
      tell('Същото става и при изваждане.', 13),
      watch(13, -6),
      ready(),
      ...practise(rng,
        [{ op: '+', start: digit, amount: digit, max: 18, focus: 'ten-five', allow: [] }, 3],
        [{ op: '-', start: [10, 18], amount: digit, max: 18, focus: 'ten-five', allow: [] }, 3]),
    ],
  },
  {
    id: 'two-digits', title: 'Двуцифрени числа', columns: 3,
    build: (rng) => {
      const all = ['direct', 'five', 'ten', 'ten-five'] as const
      return [
        tell('С двуцифрени числа започваме отляво: първо десетиците, после единиците.', 23),
        watch(23, 45),
        watch(68, -27),
        ready(),
        ...practise(rng,
          [{ op: '+', start: [11, 88], amount: [11, 88], max: 99, focus: 'direct', allow: ['five'] }, 2],
          [{ op: '-', start: [11, 99], amount: [11, 88], max: 99, focus: 'direct', allow: ['five'] }, 2],
          [{ op: '+', start: [11, 99], amount: [11, 99], max: 198, focus: 'ten', allow: all }, 2],
          [{ op: '-', start: [21, 99], amount: [11, 88], max: 99, focus: 'ten', allow: all }, 2]),
      ]
    },
  },
]

const direct = (op: '+' | '-'): ProblemSpec => ({ op, start: digit, amount: digit, max: 9, focus: 'direct', allow: [] })
const huge: Lesson[] = [
  {
    id: 'thousands', title: 'Числата до 9999', columns: 4,
    build: (rng) => [
      tell('10 единици правят 1 десетица. 10 десетици правят 1 стотица.', 100),
      tell('А 10 стотици правят 1 хиляда! Тя живее на четвъртата пръчка.', 1000),
      tell('Ето 3 хиляди, 2 стотици, 4 десетици и 5 единици.', 3245),
      tell('Ако някъде няма нищо, пишем 0. Тук няма стотици и няма единици.', 2060),
      ready(),
      ...some(2, 1, 9, rng).map((n) => set(n * 1000)),
      ...some(2, 1001, 9999, rng).map(set),
      ...some(1, 1, 9, rng).map((n) => set(n * 1000 + 1 + Math.floor(rng() * 9))),
      ...some(2, 1001, 9999, rng).map(read),
      ...some(1, 1, 9, rng).map((n) => read(n * 1000 + 10 * (1 + Math.floor(rng() * 9)))),
    ],
  },
  {
    id: 'round', title: 'Кръгли числа', columns: 4,
    build: (rng) => [
      tell('Знаеш ли колко е 3 + 1? Тогава знаеш и колко е 300 + 100!', 300),
      tell('Топчетата се местят по същия начин, само че на друга пръчка.', 400),
      watch(2000, 6000),
      watch(80, -60),
      ready(),
      ...[10, 100, 1000].flatMap((by) => [
        ...pickProblems(direct('+'), 1, rng), ...pickProblems(direct('-'), 1, rng),
      ].map((p) => calc(scaled(p, by)))),
      tell('А сега наум. Представи си само една пръчка.'),
      ...[100, 1000].flatMap((by) => pickProblems(direct('+'), 1, rng).map((p) => mental(scaled(p, by)))),
    ],
  },
  {
    id: 'big-add', title: 'Събиране до 9999', columns: 4,
    build: (rng) => [
      tell('Голямото число е просто няколко малки. Събираме пръчка по пръчка, отляво надясно.', 1234),
      watch(1234, 5010),
      tell('И тук големият приятел помага: 10 стотици стават 1 хиляда.', 2700),
      watch(2700, 500),
      ready(),
      ...bigProblems({ op: '+', columns: 3, parts: 2, carry: false }, 2, rng).map(calc),
      ...bigProblems({ op: '+', columns: 4, parts: 2, carry: false }, 2, rng).map(calc),
      ...bigProblems({ op: '+', columns: 4, parts: 1, carry: true }, 2, rng).map(calc),
    ],
  },
  {
    id: 'big-subtract', title: 'Изваждане до 9999', columns: 4,
    build: (rng) => [
      tell('Изваждаме също отляво надясно: хиляди, стотици, десетици, единици.', 6789),
      watch(6789, -1050),
      tell('Ако стотиците не стигат, вземаме 1 хиляда и връщаме големия приятел.', 3200),
      watch(3200, -400),
      ready(),
      ...bigProblems({ op: '-', columns: 3, parts: 2, carry: false }, 2, rng).map(calc),
      ...bigProblems({ op: '-', columns: 4, parts: 2, carry: false }, 2, rng).map(calc),
      ...bigProblems({ op: '-', columns: 4, parts: 1, carry: true }, 2, rng).map(calc),
    ],
  },
]

const mind: Lesson[] = [
  {
    id: 'imagine', title: 'Представи си сметалото', columns: 1,
    build: (rng) => [
      tell('Сега ще смятаме наум. Погледни добре: това е 3.', 3),
      tell('Затвори очи и си представи същите топчета. После мислено добави още 1.', 3),
      tell('Видя ли 4 топчета? Точно така се смята наум. Пръстите могат да се движат във въздуха.', 4),
      ready(),
      ...[
        ...pickProblems({ op: '+', start: digit, amount: digit, max: 9, focus: 'direct', allow: [] }, 2, rng),
        ...pickProblems({ op: '-', start: digit, amount: digit, max: 9, focus: 'direct', allow: [] }, 2, rng),
        ...pickProblems({ op: '+', start: [1, 4], amount: [1, 4], max: 9, focus: 'five', allow: [] }, 2, rng),
      ].map((p) => mental(p)),
    ],
  },
  {
    id: 'listen', title: 'Слушай и смятай', columns: 2,
    build: (rng) => [
      tell('Ще казвам числата едно след друго. Мести топчетата в главата си след всяко число.'),
      tell('Накрая напиши отговора. Ако искаш, чуй задачата отново.'),
      ready(),
      ...chains({ count: 3, terms: 2, max: 9, amount: [1, 5] }, rng).map((p) => mental(p, true)),
      ...chains({ count: 3, terms: 2, max: 20, amount: [1, 9] }, rng).map((p) => mental(p, true)),
    ],
  },
  {
    id: 'champion', title: 'Шампиони на сметалото', columns: 2,
    build: (rng) => [
      tell('Това е урокът за шампиони. Числата са повече, а сметалото е само в главата ти.'),
      ready(),
      ...chains({ count: 3, terms: 4, max: 20, amount: [1, 9] }, rng).map((p) => mental(p, true)),
      ...chains({ count: 3, terms: 3, max: 99, amount: [5, 30] }, rng).map((p) => mental(p, true)),
    ],
  },
]

export const CHAPTERS: readonly Chapter[] = [
  { title: 'Числата', lessons: beads },
  { title: 'Малките приятели', lessons: small },
  { title: 'Големите приятели', lessons: big },
  { title: 'Стотици и хиляди', lessons: huge },
  { title: 'Смятане наум', lessons: mind },
]
export const LESSONS: readonly Lesson[] = CHAPTERS.flatMap((c) => c.lessons)
