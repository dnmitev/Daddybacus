import { describe, expect, it } from 'vitest'
import { Progress } from './progress'

const memory = (initial?: string) => {
  const data = new Map<string, string>(initial === undefined ? [] : [['daddybacus', initial]])
  return { getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: string) => void data.set(k, v) }
}

describe('Progress', () => {
  it('remembers stars and settings between visits', () => {
    const store = memory()
    const p = new Progress(store)
    p.award('meet', 2)
    p.muted = true
    const again = new Progress(store)
    expect(again.stars('meet')).toBe(2)
    expect(again.stars('other')).toBe(0)
    expect(again.muted).toBe(true)
  })
  it('remembers where the live number is shown, also for people who used the app before it existed', () => {
    const store = memory('{"stars":{"meet":2},"muted":false}')
    const p = new Progress(store)
    expect([p.showsNumber('free'), p.showsNumber('lesson')]).toEqual([true, false])
    p.setShowsNumber('free', false)
    p.setShowsNumber('lesson', true)
    const again = new Progress(store)
    expect([again.showsNumber('free'), again.showsNumber('lesson'), again.stars('meet')]).toEqual([false, true, 2])
  })
  it('collects friends one by one, up to all of them, and keeps them', () => {
    const store = memory('{"stars":{"meet":2}}')
    const p = new Progress(store)
    expect(p.friends).toBe(0)
    expect(p.meetFriend(2)).toBe(0)
    expect(p.meetFriend(2)).toBe(1)
    expect(p.meetFriend(2)).toBeUndefined()
    expect(new Progress(store).friends).toBe(2)
    expect(new Progress(memory('{"friends":-3}')).friends).toBe(0)
    expect(new Progress(memory('{"friends":"many"}')).friends).toBe(0)
  })
  it('keeps the best result', () => {
    const p = new Progress(memory())
    p.award('meet', 3)
    p.award('meet', 1)
    expect(p.stars('meet')).toBe(3)
  })
  it.each(['{broken', 'null', '[]', '{"stars":null}', '{"stars":{"meet":"x"}}'])('survives damaged data %s', (raw) => {
    expect(new Progress(memory(raw)).stars('meet')).toBe(0)
  })
  it('works when storage is blocked', () => {
    const blocked = { getItem() { throw new Error('no') }, setItem() { throw new Error('no') } }
    const p = new Progress(blocked as unknown as Storage)
    p.award('meet', 3)
    expect(p.stars('meet')).toBe(3)
    expect(new Progress(undefined).stars('meet')).toBe(0)
  })
})
