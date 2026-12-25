import { describe, expect, it, vi } from 'vitest'
import { clipKey, cutIntoClips, RecordedVoice } from './recordedVoice'

const clips = new Set(['сметни', 'двадесет', 'двадесет и три плюс', 'двадесет и три', 'пет', 'опитай пак'])

describe('cutIntoClips', () => {
  it('ignores case and punctuation', () => {
    expect(clipKey('Урок „Събиране“: Готово!')).toBe('урок събиране готово')
  })
  it('prefers the longest recording, so that speech has as few joins as possible', () => {
    expect(cutIntoClips('Сметни: двадесет и три плюс пет.', clips)).toEqual([['сметни', 'двадесет и три плюс', 'пет']])
  })
  it('gives up a longer recording when it would leave a word nobody recorded', () => {
    expect(cutIntoClips('Това е две хиляди.', new Set(['това е две', 'това е', 'две хиляди']))).toEqual([['това е', 'две хиляди']])
  })
  it('keeps sentences apart and never joins words across them', () => {
    expect(cutIntoClips('Пет. Опитай пак.', clips)).toEqual([['пет'], ['опитай пак']])
    expect(cutIntoClips('Опитай. Пак.', clips)).toBeUndefined()
  })
  it('says so when a word was never recorded', () => {
    expect(cutIntoClips('Сметни шест.', clips)).toBeUndefined()
  })
})

describe('RecordedVoice', () => {
  const setup = () => {
    const played: string[] = []
    const player = { play: vi.fn(async (key: string) => void played.push(key)), pause: vi.fn(async () => void played.push('…')), stop: vi.fn() }
    return { played, player, voice: new RecordedVoice(clips, player) }
  }
  it('plays the clips in order with a breath between sentences', async () => {
    const { played, voice } = setup()
    await voice.speak('Сметни пет. Опитай пак!')
    expect(played).toEqual(['сметни', 'пет', '…', 'опитай пак'])
  })
  it('refuses text it cannot say completely, before saying half of it', async () => {
    const { played, voice } = setup()
    await expect(voice.speak('Сметни шест.')).rejects.toThrow('шест')
    expect(played).toEqual([])
  })
  it('stops between clips', async () => {
    const { player, played, voice } = setup()
    player.play.mockImplementationOnce(async (k) => { played.push(k); voice.stop() })
    await expect(voice.speak('Сметни пет.')).rejects.toThrow('interrupted')
    expect(played).toEqual(['сметни'])
    expect(player.stop).toHaveBeenCalled()
  })
})
