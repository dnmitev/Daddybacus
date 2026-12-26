import { readFileSync, statSync } from 'node:fs'
import { expect, it } from 'vitest'
import { recordings } from './phrases'
import { clipKey } from './recordedVoice'

const file = (name: string) => new URL(`./recording/${name}`, import.meta.url)
const index = JSON.parse(readFileSync(file('voice.json'), 'utf8')) as Record<string, [number, number]>

it('has every phrase of the script; if this fails, run: npm run record', () => {
  expect(recordings().map(clipKey).filter((key) => !index[key])).toEqual([])
})
it('matches the audio file', () => {
  const [offset, length] = Object.values(index).at(-1)!
  expect(offset + length).toBe(statSync(file('voice.mp3')).size)
})
