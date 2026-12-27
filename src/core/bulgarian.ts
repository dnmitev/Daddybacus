const SMALL = [
  'нула', 'едно', 'две', 'три', 'четири', 'пет', 'шест', 'седем', 'осем', 'девет', 'десет',
  'единадесет', 'дванадесет', 'тринадесет', 'четиринадесет', 'петнадесет', 'шестнадесет',
  'седемнадесет', 'осемнадесет', 'деветнадесет',
] as const
const TENS = ['', '', 'двадесет', 'тридесет', 'четиридесет', 'петдесет', 'шестдесет', 'седемдесет',
  'осемдесет', 'деветдесет'] as const
const HUNDREDS = [
  '', 'сто', 'двеста', 'триста', 'четиристотин', 'петстотин', 'шестстотин', 'седемстотин',
  'осемстотин', 'деветстотин',
] as const

/** Neuter form, as used for counting and for "топче": едно, две, двадесет и едно. */
export function numberToWords(n: number): string {
  if (!Number.isInteger(n) || n < 0 || n > 9999) throw new RangeError(`cannot say ${n}`)
  if (n < 20) return SMALL[n]!
  const thousands = Math.floor(n / 1000)
  const hundreds = Math.floor(n / 100) % 10
  const rest = n % 100
  const parts: string[] = []
  if (thousands === 1) parts.push('хиляда')
  else if (thousands > 1) parts.push(`${SMALL[thousands]} хиляди`)
  if (hundreds) parts.push(HUNDREDS[hundreds]!)
  if (rest >= 20) {
    parts.push(TENS[Math.floor(rest / 10)]!)
    if (rest % 10) parts.push(SMALL[rest % 10]!)
  } else if (rest) parts.push(SMALL[rest]!)
  const last = parts.pop()!
  return parts.length ? `${parts.join(' ')} и ${last}` : last
}

/** Turns on-screen text into words, so that every voice reads the maths correctly. */
export function toSpeech(text: string): string {
  return text
    .replace(/\s*\+\s*/g, ' плюс ')
    .replace(/\s*−\s*/g, ' минус ')
    .replace(/\s*·\s*/g, ' по ')
    .replace(/(?<=\d) : (?=\d)/g, ' делено на ')
    .replace(/(?<!\d)1(?= път)/g, 'един')
    .replace(/(?<!\d)2(?= пъти)/g, 'два')
    .replace(/\s*=\s*/g, ' е равно на ')
    .replace(/(?<!\d)1(?= (?:единица|десетица|стотица|хиляда|звезда))/g, 'една')
    .replace(/\d+/g, (digits) => numberToWords(Number(digits)))
    .trim()
}

const PLACE_NAMES = [['единица', 'единици'], ['десетица', 'десетици'], ['стотица', 'стотици'], ['хиляда', 'хиляди']] as const

/** „3 хиляди“, „1 десетица“ */
export const ofPlace = (digit: number, place: number): string => `${digit} ${PLACE_NAMES[place]![digit === 1 ? 0 : 1]}`

/** „с“ or „със“: the latter before a word that starts with с or з. */
export const withNumber = (n: number): string => `${/^[сз]/.test(numberToWords(n)) ? 'със' : 'с'} ${n}`

/** How a number looks on the abacus, in the words the lessons use. */
export function describeNumber(n: number): string {
  if (n === 0) return 'Това е 0: нито едно топче не се допира до гредата.'
  if (n === 1) return 'Това е 1: 1 жълто топче.'
  if (n < 5) return `Това е ${n}: ${n} жълти топчета.`
  if (n === 5) return 'Това е 5: само червеното топче.'
  if (n < 10) return `Това е ${n}: червеното топче е 5 и още ${n - 5}.`
  const parts = [...String(n)].map(Number)
    .map((digit, i, all) => digit && ofPlace(digit, all.length - 1 - i))
    .filter(Boolean)
  const last = parts.pop()
  return `Това е ${n}: ${parts.length ? `${parts.join(', ')} и ${last}` : last}.`
}
