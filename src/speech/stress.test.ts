import { expect, it } from 'vitest'
import { recordings } from './phrases'
import { withStress } from './stress'

it('marks the stressed vowel for the recording voice', () => {
  expect(withStress('Летим до Луната!')).toBe('Лети\u0301м до Луна\u0301та!')
  expect(withStress('Това е най-голямото число.')).toBe('Това\u0301 е най-голя\u0301мото число\u0301.')
})
it('knows that one thousand and many thousands are stressed differently', () => {
  expect(withStress('една хиляда, две хиляди')).toBe('една\u0301 хиля\u0301да, две хи\u0301ляди')
})
it('refuses to guess', () => {
  expect(() => withStress('непозната')).toThrow(/непозната/)
})
it('covers every word Topcho says', () => {
  for (const text of recordings()) withStress(text)
  expect(recordings().length).toBeGreaterThan(1000)
})
