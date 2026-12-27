/** What Topcho says outside the lessons. */
export const starCount = (n: number): string => `${n} ${n === 1 ? 'звезда' : 'звезди'}`
export const signed = (t: number): string => `${t < 0 ? '−' : '+'} ${Math.abs(t)}`

export const WELCOME = 'Здравей! Аз съм Топчо. Хайде да се научим да смятаме със сметало!'
export const welcomeBack = (next: string): string => `Здравей отново! Следващият урок е „${next}“.`
export const ALL_DONE = 'Браво! Всички уроци са готови. Избери любимия си и го повтори.'
export const result = (points: number, total: number, stars: number): string =>
  `Браво! Печелиш ${starCount(stars)}. Верни от първия път: ${points} от ${total}.`

export const FREE_INTRO = 'Мести топчетата, както искаш. Или напиши задача и ще ти покажа как се смята.'
export const NEED_NUMBERS = 'Напиши две числа от 0 до 9999.'
export const TOO_BIG = 'Сборът не се побира на сметалото. Опитай с по-малки числа.'
export const TOO_BIG_PRODUCT = 'Отговорът не се побира на сметалото. Опитай с по-малки числа.'
export const NO_ZERO = 'На 0 не може да се дели.'
export const NEED_BIGGER = 'Първото число трябва да е по-голямо от второто.'
