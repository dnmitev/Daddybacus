import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { AudioClipPlayer } from './clipPlayer'

const played: number[] = []
beforeEach(() => {
  played.length = 0
  vi.stubGlobal('AudioContext', class {
    state = 'running'
    decodeAudioData = async (b: ArrayBuffer) => ({ duration: 0.01, first: new Uint8Array(b)[0] })
    createBufferSource() {
      const source = { buffer: { first: 0 }, onended: () => {}, connect() {}, stop() {}, start() { played.push(source.buffer.first); queueMicrotask(() => source.onended()) } }
      return source
    }
  })
})
afterEach(() => vi.unstubAllGlobals())
const index = { a: [0, 2], b: [2, 2] } as const

it('loads the recording once and plays the right piece of it', async () => {
  const load = vi.fn(async () => new Uint8Array([1, 1, 2, 2]))
  const player = new AudioClipPlayer(index, load)
  await player.play('b'); await player.play('a')
  expect(played).toEqual([2, 1])
  expect(load).toHaveBeenCalledTimes(1)
})
it('tries again after a failed download', async () => {
  const load = vi.fn(async () => new Uint8Array([1, 1, 2, 2])).mockRejectedValueOnce(new Error('offline'))
  const player = new AudioClipPlayer(index, load)
  await expect(player.play('a')).rejects.toThrow('offline')
  await player.play('a')
  expect(played).toEqual([1])
})
it('stays quiet when stopped before the recording has arrived', async () => {
  let arrive = (_: Uint8Array) => {}
  const player = new AudioClipPlayer(index, () => new Promise((r) => { arrive = r }))
  const playing = player.play('a')
  player.stop()
  arrive(new Uint8Array([1, 1, 2, 2]))
  await playing
  expect(played).toEqual([])
})
