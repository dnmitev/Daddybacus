// @vitest-environment jsdom
import { expect, it } from 'vitest'
import { synthesize } from './espeak'

it('turns Bulgarian text into a wav without any network', async () => {
  const wav = await synthesize('Здравей! Две топчета и три топчета правят пет.')
  expect(new TextDecoder().decode(wav.slice(0, 4))).toBe('RIFF')
  expect(wav.length).toBeGreaterThan(60_000) // well over a second at 22 kHz
})
it('can speak again and says longer things for longer', async () => {
  const short = await synthesize('Да.')
  const long = await synthesize('Не стигат жълти топчета за четири.')
  expect(long.length).toBeGreaterThan(short.length * 2)
})
