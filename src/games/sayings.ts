import { ofPlace } from '../core/bulgarian'

/** What two friends make together. */
export type Whole = 5 | 10 | 100 | 1000
export const IF_HARD = 'Ако ти е трудно, натисни „Помогни ми“.'
export const wants = (apples: number): string => `Искам ябълки. Точно ${apples}!`
export const TOO_FEW = 'Малко са! Искам още.'
export const TOO_MANY = 'Много са! Махни няколко.'
export const TASTY = 'Много вкусно!'
export const FLYING = 'Ракетата лети напред!'
export const LANDED = 'Кацнахме на Луната!'
/** One digit of a code: „3 хиляди“ is digit 3 at place 3. */
export interface Part { readonly digit: number; readonly place: number }
export const code = (parts: readonly Part[]): string => {
  const words = parts.map((p) => ofPlace(p.digit, p.place))
  return `Кодът е ${words.slice(0, -1).join(', ')} и ${words.at(-1)}.`
}
export const NOT_YET = 'Сандъкът още е заключен.'
export const opened = (target: number): string => `Сандъкът се отвори! Числото е ${target}.`
export const askFriend = (number: number, whole: Whole): string =>
  whole > 10 ? `Имаме ${number}. Колко още трябват до ${whole}?` : `Кой е ${whole === 5 ? 'малкият' : 'големият'} приятел на ${number}?`
export const OTHER_BALLOON = 'Опитай с друг балон.'

export const DONE = 'Готово! Сега натисни „Провери“.'
export const AGAIN = 'Да започнем отначало.'
export const WRONG_BEAD = 'Опа, друго топче беше. Натисни „Помогни ми“ и ще ти покажа.'

export const newFriend = (name: string): string => `Дойде нов приятел! Казва се ${name}.`
export const hello = (name: string): string => `Здравей! Аз съм ${name}.`
export const ALL_FRIENDS = 'Браво! Всички приятели вече са тук.'

/** What one apple in the picture stands for. */
export type Unit = 1 | 10 | 100
export const countPlates = (plates: number, each: number): string => `Имаме ${plates} чинии. Във всяка има ${each} ябълки. Колко е ${plates} · ${each}?`
export const shareOut = (apples: number, plates: number): string => `Имаме ${apples} ябълки. Раздай ги поравно в ${plates} чинии. Колко е ${apples} : ${plates}?`
export const tryOne = (unit: Unit): string => `Сложи по ${unit} във всяка чиния. После добавяй, докато ябълките свършат.`
export const APPLES_LEFT = 'Още има ябълки. Раздай и тях поравно.'
export const APPLES_SHORT = 'Ябълките не стигат за всички чинии. Махни няколко топчета.'
