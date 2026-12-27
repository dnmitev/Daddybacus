import { describeNumber, numberToWords, toSpeech } from '../core/bulgarian'
import { seeded } from '../core/random'
import { explain } from '../core/explain'
import { solve } from '../core/solver'
import { isExercise, LESSONS } from '../lessons/lessons'
import * as sayings from '../lessons/sayings'
import { FRIENDS } from '../games/friends'
import { friendHelp, friendSum, GAMES, unit } from '../games/games'
import * as talk from '../games/sayings'
import { PRAISE } from '../lessons/session'
import { clipKey } from './recordedVoice'
import { splitSentences } from './systemVoice'

const upTo = (n: number) => Array.from({ length: n + 1 }, (_, i) => i)

/** Too many to record each: a start and a number, joined. */
const SPOKEN_IN_PIECES = /^(Имаме|Искаме да|Добавяме|Махаме|И добавяме|И махаме|Все едно|Връщаме рестото:) .*\d|=/

/** The script for the recording: every sentence Topcho says, and pieces to build sentences with numbers from. */
export function recordings(): string[] {
  const script = new Map<string, string>()
  const add = (text: string) => {
    for (const sentence of splitSentences(toSpeech(text))) {
      const key = clipKey(sentence)
      if (!script.has(key)) script.set(key, sentence)
    }
  }

  for (const lesson of LESSONS) {
    add(sayings.welcomeBack(lesson.title))
    // Explanations are the same every time; what is random gets built from pieces below.
    const steps = lesson.build(seeded(1))
    for (const step of steps) if (!isExercise(step) || !/^(Направи|Сметни|Колко е|Струва)/.test(step.text)) add(step.text)
  }
  for (const praise of PRAISE) add(praise)
  for (const place of ['единиците', 'десетиците', 'стотиците', 'хилядите']) add(`Провери ${place}.`)
  add('Опитай пак. Опитай пак или натисни „Покажи ми“. Опитай пак или натисни „Помогни ми“.')
  for (const text of [sayings.WELCOME, sayings.ALL_DONE, sayings.FREE_INTRO, sayings.NEED_NUMBERS, sayings.NEED_BIGGER, sayings.TOO_BIG]) add(text)
  for (const stars of [1, 2, 3]) add(`Печелиш ${sayings.starCount(stars)}.`)

  for (const game of GAMES) add(game.intro)
  for (const text of [talk.IF_HARD, talk.TOO_FEW, talk.TOO_MANY, talk.TASTY, talk.FLYING, talk.LANDED, talk.NOT_YET, talk.OTHER_BALLOON,
    talk.DONE, talk.AGAIN, talk.WRONG_BEAD, talk.ALL_FRIENDS]) add(text)
  for (const { name } of FRIENDS) add(`${talk.newFriend(name)} ${talk.hello(name)}`)
  for (const whole of [5, 10, 100, 1000] as const) for (const n of upTo(Math.min(whole, 10) - 1).slice(1)) {
    const number = n * unit(whole)
    const round = { kind: 'friend', whole, number, options: [] } as const
    add(`${talk.askFriend(number, whole)} ${friendSum(round)} ${friendHelp(round, 0)} ${friendHelp(round, 1)}`)
  }

  // Solving on one rod, and on four at every place, with every state of the next two rods.
  for (const a of upTo(9)) for (const b of upTo(9)) {
    if (a + b <= 9) for (const move of solve(a, b, 1).moves) add(move.text)
    if (a >= b) for (const move of solve(a, -b, 1).moves) add(move.text)
  }
  for (const place of [1, 10, 100, 1000]) for (const a of upTo(999)) for (const b of upTo(9)) {
    if ((a + b) * place <= 9999) for (const move of solve(a * place, b * place, 4).moves) add(move.text)
    if (a >= b && a * place <= 9999) for (const move of solve(a * place, -b * place, 4).moves) add(move.text)
  }

  // Explanations: whole sentences where a ten or a five helps, and pieces for the numbers around them.
  for (const place of [1, 10, 100, 1000]) for (const a of upTo(18)) for (const b of upTo(9).slice(1)) for (const amount of [b, -b]) {
    if (a + amount < 0 || Math.max(a, a + amount) * place > 9999) continue
    for (const { text } of explain(a * place, amount * place, 4)) {
      for (const sentence of splitSentences(text)) if (!SPOKEN_IN_PIECES.test(sentence)) add(sentence)
    }
  }
  add('Даваш 10. Колко ще ти върнат?')
  for (const n of upTo(9).slice(1)) add(`Струва ${n}.`)
  for (const start of ['Имаме', 'Искаме да добавим', 'Искаме да махнем', 'Добавяме', 'Махаме', 'И добавяме', 'И махаме',
    'Все едно добавихме', 'Все едно махнахме', 'Връщаме рестото, добавяме', 'Връщаме рестото, махаме']) add(`${start},`)

  // Multiplying and dividing: the tables whole, everything bigger from pieces.
  for (const a of upTo(9).slice(1)) for (const b of upTo(9).slice(1)) {
    add(`${a} · ${b} = ${a * b}.`)
    if (a > 1 && b > 1) add(`${a} · ${b}. ${a * b} : ${b} = ${a}.`)
  }
  for (const n of upTo(9).slice(1)) for (const place of [1, 10, 100, 1000]) {
    add(`${n * place} ${n * place === 1 ? 'път' : 'пъти'} по,`)
    if (n > 1 && place === 1) add(`Имаме ${n} чинии. Раздай ги поравно в ${n} чинии.`)
    if (n > 1 && place < 1000) add(`Във всяка има ${n * place} ябълки.`)
    if (place < 1000) add(`${n * place} ·,`)
  }
  for (const text of ['ябълки.', '·,', 'делено на,', 'означава,', 'Слагаме,', 'Още,', 'Стават,', 'Остават,', 'Остава 1. Не остава нищо.', 'Махнахме,',
    'Делим на,', 'Затова,', 'Събираме,', 'е повече от,', 'Искаме да сметнем,', 'Затова отговорът е 0. Когато умножаваме с 0, винаги става 0.',
    sayings.TOO_BIG_PRODUCT, sayings.NO_ZERO, talk.APPLES_LEFT, talk.APPLES_SHORT, ...([1, 10, 100] as const).map(talk.tryOne)]) add(text)

  // A comma asks the voice to keep its tone up, because more follows.
  for (const start of ['Направи числото', 'Сметни със сметалото', 'Колко е', 'Гледай как се смята', 'Отговорът е',
    'Сметалото показва', 'Не е', 'Верни от първия път', 'Искам ябълки. Точно', 'Кодът е', 'Сандъкът се отвори! Числото е', 'Това е', 'плюс', 'минус', 'е равно на']) add(`${start},`)
  for (const n of upTo(99)) {
    for (const piece of [`${n}.`, `Това е ${n},`, `${n} +,`, `${n} −,`, `${n} =,`, `+ ${n}.`, `− ${n}.`]) add(piece)
  }
  for (const n of upTo(12)) add(`${n} от,`)
  for (const n of upTo(9)) add(describeNumber(n))
  for (const n of upTo(9).slice(1)) {
    add(`${numberToWords(n * 100)}.`)
    add(`${numberToWords(n * 1000)}.`)
    add(`и ${numberToWords(n * 100)}.`)
    for (const units of [['единица', 'единици'], ['десетица', 'десетици'], ['стотица', 'стотици'], ['хиляда', 'хиляди']]) {
      const unit = units[n === 1 ? 0 : 1]
      add(`${n} ${unit},`)
      add(`и ${n} ${unit}.`)
    }
  }
  for (const n of [...upTo(19).slice(1), 20, 30, 40, 50, 60, 70, 80, 90]) add(`и ${n}.`)
  return [...script.values()]
}
