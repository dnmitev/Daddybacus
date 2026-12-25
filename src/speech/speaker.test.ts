import { describe, expect, it, vi } from 'vitest'
import { pickBulgarianVoice, splitSentences, SystemVoice } from './systemVoice'
import { Speaker, type Voice } from './speaker'

const voice = (lang: string, name = lang, localService = true) => ({ lang, name, localService }) as SpeechSynthesisVoice

describe('pickBulgarianVoice', () => {
  it('finds Bulgarian in the forms browsers use and prefers natural voices', () => {
    expect(pickBulgarianVoice([voice('en-US'), voice('bg_BG')])?.lang).toBe('bg_BG')
    expect(pickBulgarianVoice([
      voice('bg-BG', 'Microsoft Ivan'),
      voice('bg-BG', 'Microsoft Kalina Online (Natural)', false),
    ])?.name).toContain('Kalina')
  })
  it('never settles for another language', () => {
    expect(pickBulgarianVoice([voice('ru-RU'), voice('en-US')])).toBeUndefined()
  })
})

it('splits long text into sentences so that browsers do not cut it off', () => {
  expect(splitSentences('Здравей! Аз съм Топчо. Готови ли сте?')).toEqual(['Здравей!', 'Аз съм Топчо.', 'Готови ли сте?'])
})

describe('SystemVoice', () => {
  const setup = (behave: (u: SpeechSynthesisUtterance) => void) => {
    const said: string[] = []
    const synth = {
      getVoices: () => [voice('bg-BG')], cancel: vi.fn(),
      speak: (u: SpeechSynthesisUtterance) => { said.push(u.text); behave(u) },
    } as unknown as SpeechSynthesis
    const utter = (text: string) => ({ text }) as SpeechSynthesisUtterance
    return { said, system: new SystemVoice(synth, utter) }
  }
  it('speaks sentence after sentence with a Bulgarian voice', async () => {
    const { said, system } = setup((u) => queueMicrotask(() => u.onend?.({} as SpeechSynthesisEvent)))
    await system.speak('Едно. Две.')
    expect(said).toEqual(['Едно.', 'Две.'])
  })
  it('reports failure so that another voice can take over', async () => {
    const { system } = setup((u) => queueMicrotask(() => u.onerror?.({ error: 'network' } as SpeechSynthesisErrorEvent)))
    await expect(system.speak('Едно.')).rejects.toThrow('network')
  })
  it('does not hang when the browser never says it has finished', async () => {
    vi.useFakeTimers()
    const { system } = setup(() => {})
    const result = expect(system.speak('Едно.')).rejects.toThrow('timeout')
    await vi.runAllTimersAsync()
    await result
    vi.useRealTimers()
  })
})

describe('Speaker', () => {
  const fake = (over: Partial<Voice> = {}): Voice & { said: string[] } => {
    const said: string[] = []
    return { said, available: true, speak: async (t) => void said.push(t), stop: vi.fn(), ...over }
  }
  const pause = async () => {}

  it('says maths in words with the first available voice', async () => {
    const system = fake(), robot = fake()
    expect(await new Speaker([system, robot], pause).say('3 + 4')).toBe(true)
    expect(system.said).toEqual(['три плюс четири'])
    expect(robot.said).toEqual([])
  })
  it('uses the built-in voice when the device has no Bulgarian', async () => {
    const system = fake({ available: false }), robot = fake()
    await new Speaker([system, robot], pause).say('Здравей')
    expect(robot.said).toEqual(['Здравей'])
  })
  it('falls back when a voice fails', async () => {
    const system = fake({ speak: async () => { throw new Error('network') } }), robot = fake()
    await new Speaker([system, robot], pause).say('Здравей')
    expect(robot.said).toEqual(['Здравей'])
  })
  it('leaves reading time instead of speaking when muted or when all voices fail', async () => {
    const wait = vi.fn(async (_ms: number) => {})
    const system = fake()
    const muted = new Speaker([system], wait)
    muted.muted = true
    expect(await muted.say('Здравей')).toBe(true)
    expect(system.said).toEqual([])
    await new Speaker([], wait).say('Здравей')
    expect(wait).toHaveBeenCalledTimes(2)
  })
  it('interrupts old speech when something new is said', async () => {
    let finish = () => {}
    const system = fake({ speak: (t) => (t === 'старо' ? new Promise<void>((r) => { finish = r }) : Promise.resolve()) })
    const speaker = new Speaker([system], pause)
    const old = speaker.say('старо')
    const fresh = speaker.say('ново')
    finish()
    expect(await old).toBe(false)
    expect(await fresh).toBe(true)
    expect(system.stop).toHaveBeenCalled()
  })
  it('does not let a stopped voice fall back to the next one', async () => {
    let fail = (_: Error) => {}
    const system = fake({ speak: () => new Promise<void>((_, r) => { fail = r }) }), robot = fake()
    const speaker = new Speaker([system, robot], pause)
    const old = speaker.say('старо')
    speaker.stop()
    fail(new Error('interrupted'))
    expect(await old).toBe(false)
    expect(robot.said).toEqual([])
  })
})
