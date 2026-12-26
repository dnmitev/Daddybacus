// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { seeded } from '../core/random'
import { solve } from '../core/solver'
import { LESSONS } from '../lessons/lessons'
import { Progress } from '../lessons/progress'
import { recordings } from '../speech/phrases'
import { clipKey, cutIntoClips } from '../speech/recordedVoice'
import { toSpeech } from '../core/bulgarian'
import { mountApp } from './app'

let root: HTMLElement
let said: string[]
let speaker: { muted: boolean; say: (t: string) => Promise<boolean>; stop: () => void }
let progress: Progress

const settle = async () => { for (let i = 0; i < 80; i++) await Promise.resolve() }
const $ = <T extends Element = HTMLElement>(s: string) => root.querySelector<T>(s)
const button = (name: string) =>
  [...root.querySelectorAll('button')].find((b) => (b.getAttribute('aria-label') ?? b.textContent) === name && !b.hidden)
const press = async (name: string) => {
  const b = button(name)
  if (!b) throw new Error(`no button „${name}“ in: ${[...root.querySelectorAll('button')].map((x) => x.textContent).join(' | ')}`)
  if (b.disabled) throw new Error(`„${name}“ is disabled`)
  b.click()
  await settle()
}
const bubble = () => $('.bubble')!.textContent!
const shown = () => Number($('.abacus')!.getAttribute('data-value'))
const click = (column: number, bead: string | number) =>
  $(`[data-column="${column}"][data-bead="${bead}"]`)!.dispatchEvent(new MouseEvent('click', { bubbles: true }))
/** Moves beads by hand until the abacus shows n. */
const show = (n: number, columns: number) => {
  for (let c = 0; c < columns; c++) {
    const want = Math.floor(n / 10 ** c) % 10
    const heaven = () => $(`[data-column="${c}"][data-bead="heaven"]`)!.getAttribute('aria-pressed') === 'true'
    if (heaven() !== want >= 5) click(c, 'heaven')
    const earth = () => root.querySelectorAll(`[data-column="${c}"][aria-pressed="true"]:not([data-bead="heaven"])`).length
    if (earth() > want % 5) click(c, want % 5)
    else if (earth() < want % 5) click(c, (want % 5) - 1)
  }
}
const type = async (n: number) => { for (const d of String(n)) await press(d) }
const open = async (id: string) => { await press(LESSONS.find((l) => l.id === id)!.title) }
const skipTalk = async () => { while (button('Напред') && !button('Провери')) await press('Напред') }

beforeEach(() => {
  document.body.innerHTML = '<div id="app"></div>'
  root = document.querySelector('#app')!
  said = []
  speaker = { muted: false, say: async (t) => { said.push(t); return true }, stop: vi.fn() }
  progress = new Progress(undefined)
  mountApp(root, { speaker, progress, rng: seeded(7) })
})

const recorded = new Set(recordings().map(clipKey))
afterEach(() => {
  for (const text of said) expect(cutIntoClips(toSpeech(text), recorded), `„${text}“ is not recorded`).toBeDefined()
})

describe('home', () => {
  it('offers every lesson and suggests the first one', async () => {
    for (const l of LESSONS) expect(button(l.title)).toBeTruthy()
    await press('Започни')
    expect($('h1')!.textContent).toBe(LESSONS[0]!.title)
  })
  it('suggests the first unfinished lesson', async () => {
    progress.award('meet', 3)
    mountApp(root, { speaker, progress, rng: seeded(7) })
    expect(button('Запознай се със сметалото, 3 звезди')).toBeTruthy()
    await press('Продължи')
    expect($('h1')!.textContent).toBe(LESSONS[1]!.title)
  })
  it('offers installing only while the browser allows it', async () => {
    const installer = { available: false, onChange: () => {}, install: vi.fn(async () => {}) }
    mountApp(root, { speaker, progress, rng: seeded(7), installer })
    const install = () => button('Инсталирай приложението')
    expect(install()).toBeFalsy()
    installer.available = true
    installer.onChange()
    await press('Инсталирай приложението')
    expect(installer.install).toHaveBeenCalled()
    installer.available = false
    installer.onChange()
    expect(install()).toBeFalsy()
  })
  it('remembers that the sound is off', async () => {
    await press('Спри звука')
    expect(speaker.muted).toBe(true)
    expect(progress.muted).toBe(true)
    expect(button('Пусни звука')).toBeTruthy()
  })
})

describe('lesson', () => {
  it('says aloud what it shows, and repeats it on request', async () => {
    await open('meet')
    expect(said).toEqual([bubble()])
    await press('Чуй пак')
    expect(said).toEqual([bubble(), bubble()])
  })

  it('can be finished by moving beads, and awards stars', async () => {
    await open('meet')
    const steps = LESSONS[0]!.build(seeded(7))
    for (const step of steps) {
      if (step.kind === 'set') { show(step.target, 1); await press('Провери') }
      await press('Напред')
    }
    expect(root.textContent).toContain('Урокът е готов')
    expect(progress.stars('meet')).toBe(3)
    expect(said.at(-1)).toContain('3 звезди')
    await press('Следващ урок')
    expect($('h1')!.textContent).toBe(LESSONS[1]!.title)
  })

  it('answers a mistake kindly and stays on the exercise', async () => {
    await open('add')
    await skipTalk()
    const [a, b] = /(\d) \+ (\d)/.exec($('.task')!.textContent!)!.slice(1).map(Number) as [number, number]
    show(a + b === 9 ? 1 : 9, 1)
    await press('Провери')
    expect(bubble()).toContain('Опитай пак')
    expect(said.at(-1)).toBe(bubble())
    expect(button('Напред')).toBeFalsy()
  })

  it('shows how to get the answer, move by move, and lets the child redo it', async () => {
    await open('five-add')
    await skipTalk()
    const [a, b] = /(\d) \+ (\d)/.exec($('.task')!.textContent!)!.slice(1).map(Number) as [number, number]
    expect(shown()).toBe(a)
    said.length = 0
    await press('Покажи ми')
    expect(shown()).toBe(a + b)
    for (const move of solve(a, b, 1).moves) expect(said).toContain(move.text)
    expect(button('Напред')).toBeTruthy()
    await press('Отначало')
    expect(shown()).toBe(a)
    show(a + b, 1)
    await press('Провери')
    expect(bubble()).toContain(String(a + b))
  })

  it('locks the beads and asks for the number when reading', async () => {
    await open('one-to-four')
    await skipTalk()
    for (const step of LESSONS[1]!.build(seeded(7)).filter((s) => s.kind === 'set')) {
      if (step.kind !== 'set') continue
      show(step.target, 1); await press('Провери'); await press('Напред')
    }
    const value = shown()
    click(0, 'heaven')
    expect(shown()).toBe(value)
    await type(value)
    await press('Провери')
    expect(button('Напред')).toBeTruthy()
  })
  it('does not accept an empty answer', async () => {
    await open('imagine')
    await skipTalk()
    expect(button('Провери')!.disabled).toBe(true)
    await press('1')
    expect(button('Провери')!.disabled).toBe(false)
    await press('Изтрий')
    expect(button('Провери')!.disabled).toBe(true)
  })
  it('takes the answer from a keyboard too', async () => {
    await open('imagine')
    await skipTalk()
    document.dispatchEvent(new KeyboardEvent('keydown', { key: '7' }))
    expect($('.answer')!.textContent).toBe('7')
  })

  it('hides the beads for mental arithmetic and says numbers one at a time', async () => {
    await open('listen')
    await skipTalk()
    const step = LESSONS.find((l) => l.id === 'listen')!.build(seeded(7)).find((s) => s.kind === 'mental')!
    if (step.kind !== 'mental') throw new Error()
    expect($('.abacus')!.classList.contains('ghost')).toBe(true)
    expect(said.slice(-4)).toEqual([
      step.text, String(step.start),
      ...step.terms.map((t) => `${t < 0 ? '−' : '+'} ${Math.abs(t)}`),
    ])
    expect($('.abacus')!.getAttribute('aria-label')).not.toMatch(/\d/)
    await press('Покажи ми')
    expect($('.abacus')!.classList.contains('ghost')).toBe(false)
    expect(shown()).toBe(step.terms.reduce((a, b) => a + b, step.start))
  })

  it('stops an explanation when the child leaves', async () => {
    let finish = (_: boolean) => {}
    await open('five-add')
    speaker.say = (t) => { said.push(t); return new Promise((r) => { finish = r }) }
    while (!bubble().startsWith('Гледай')) await press('Напред')
    await press('Всички уроци')
    const count = said.length
    finish(false)
    await settle()
    expect(said).toHaveLength(count)
    expect(speaker.stop).toHaveBeenCalled()
  })
})

describe('live number', () => {
  const live = () => $('.live output')!.textContent
  it('follows every bead on the free abacus, in digits and words', async () => {
    await press('Свободно сметало')
    expect(live()).toBe('0 нула')
    show(266, 4)
    expect(live()).toBe('266 двеста шестдесет и шест')
    expect([...root.querySelectorAll('.digit')].map((d) => d.textContent)).toEqual(['6', '6', '2', ''])
  })
  it('follows the teacher too', async () => {
    await press('Свободно сметало')
    $<HTMLInputElement>('[name="a"]')!.value = '47'
    $<HTMLInputElement>('[name="b"]')!.value = '38'
    $('form')!.dispatchEvent(new Event('submit', { cancelable: true, bubbles: true })); await settle()
    expect(live()).toContain('85')
  })
  it('can be hidden, and that is remembered', async () => {
    await press('Свободно сметало')
    await press('Скрий числото')
    expect($<HTMLElement>('.live output')!.hidden).toBe(true)
    expect($('.abacus')!.classList.contains('no-digits')).toBe(true)
    await press('Всички уроци')
    await press('Свободно сметало')
    expect($<HTMLElement>('.live output')!.hidden).toBe(true)
    await press('Покажи числото')
    expect($<HTMLElement>('.live output')!.hidden).toBe(false)
  })
  it('is off in lessons until asked for', async () => {
    await open('five-add')
    expect($<HTMLElement>('.live output')!.hidden).toBe(true)
    await press('Покажи числото')
    await skipTalk()
    show(4, 1)
    expect(live()).toBe('4 четири')
    expect($<HTMLElement>('.live output')!.hidden).toBe(false)
  })
  it('never gives away the answer when the number has to be read or worked out in the head', async () => {
    progress.setShowsNumber('lesson', true)
    await open('imagine')
    await skipTalk()
    expect($<HTMLElement>('.live')!.hidden).toBe(true)
    await press('Покажи ми')
    expect($<HTMLElement>('.live')!.hidden).toBe(false)
    await press('Всички уроци')
    await open('one-to-four')
    await skipTalk()
    while ($('.task')!.textContent) { show(Number($('.task')!.textContent), 1); await press('Провери'); await press('Напред') }
    expect(bubble()).toContain('Кое число')
    expect($<HTMLElement>('.live')!.hidden).toBe(true)
    await type(shown())
    await press('Провери')
    expect($<HTMLElement>('.live')!.hidden).toBe(false)
  })
})

describe('free play', () => {
  const field = (name: string, value: string) => { $<HTMLInputElement>(`[name="${name}"]`)!.value = value }
  const ask = async () => { $('form')!.dispatchEvent(new Event('submit', { cancelable: true, bubbles: true })); await settle() }

  it('reads the number on the abacus', async () => {
    await press('Свободно сметало')
    show(27, 4)
    await press('Кажи числото')
    expect(said.at(-1)).toBe('Това е 27: 2 десетици и 7 единици.')
  })
  it('solves any problem step by step', async () => {
    await press('Свободно сметало')
    field('a', '47'); field('b', '38')
    await ask()
    expect(shown()).toBe(85)
    expect(bubble()).toBe('47 + 38 = 85')
  })
  it('never leaves the beads stuck when a solution is interrupted', async () => {
    await press('Свободно сметало')
    field('a', '47'); field('b', '38')
    speaker.say = () => new Promise(() => {})
    await ask()
    click(3, 'heaven')
    expect(shown()).toBeLessThan(5000) // the teacher is showing: hands off
    expect(button('Чуй пак')).toBeFalsy()
    field('a', '')
    await ask()
    const before = shown()
    click(3, 'heaven')
    expect(shown()).toBe(before + 5000)
    expect(button('Чуй пак')).toBeTruthy()
  })
  it.each([['3', '−', '5'], ['', '+', '5'], ['1000', '+', '5']])('explains why it cannot solve %s %s %s', async (a, op, b) => {
    await press('Свободно сметало')
    field('a', a); field('b', b)
    root.querySelector<HTMLSelectElement>('[name="op"]')!.value = op
    await ask()
    expect(bubble()).toMatch(/по-голямо|от 0 до 999/)
    expect(said.at(-1)).toBe(bubble())
  })
})
