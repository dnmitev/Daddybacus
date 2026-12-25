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
    .replace(/\s*=\s*/g, ' е равно на ')
    .replace(/(?<!\d)1(?= (?:единица|десетица|стотица|хиляда))/g, 'една')
    .replace(/\d+/g, (digits) => numberToWords(Number(digits)))
    .trim()
}
