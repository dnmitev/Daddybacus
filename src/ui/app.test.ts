import { toNumber } from '../core/abacus'
// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { seeded } from '../core/random'
import { explain } from '../core/explain'
import { solve } from '../core/solver'
import { LESSONS } from '../lessons/lessons'
import { Progress } from '../lessons/progress'
import { recordings } from '../speech/phrases'
import { clipKey, cutIntoClips } from '../speech/recordedVoice'
import { toSpeech } from '../core/bulgarian'
import { GAMES, ROUNDS } from '../games/games'
import { FRIENDS } from '../games/friends'
import * as talk from '../games/sayings'
import { mountApp } from './app'

let root: HTMLElement
let said: string[]
let speaker: { muted: boolean; say: (t: string) => Promise<boolean>; stop: () => void }
let progress: Progress

const settle = async () => { for (let i = 0; i < 80; i++) await Promise.resolve() }
const $ = <T extends Element = HTMLElement>(s: string) => root.querySelector<T>(s)
const button = (name: string) =>
  [...root.querySelectorAll('button')].find((b) => (b.getAttribute('aria-label') ?? b.textContent) === name && !b.closest('[hidden]'))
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
const skipTalk = async () => { while (!button('Провери')) await press(button('Нататък') ? 'Нататък' : 'Напред') }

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
  it('tells that the voice is made by a computer', () => {
    expect($('footer')!.textContent).toBe('Гласът на Топчо е създаден от компютър.')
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

  it('explains the whole way to the answer, and lets the child redo it', async () => {
    await open('five-add')
    await skipTalk()
    const [a, b] = /(\d) \+ (\d)/.exec($('.task')!.textContent!)!.slice(1).map(Number) as [number, number]
    expect(shown()).toBe(a)
    said.length = 0
    await press('Защо?')
    await press('Пусни наведнъж')
    expect(shown()).toBe(a + b)
    expect(said).toEqual(explain(a, b, 1).map((s) => s.text))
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
    await press('Пусни наведнъж')
    expect($('.abacus')!.classList.contains('ghost')).toBe(false)
    expect(shown()).toBe(step.terms.reduce((a, b) => a + b, step.start))
  })

  it('stops an explanation when the child leaves', async () => {
    let finish = (_: boolean) => {}
    await open('five-add')
    speaker.say = (t) => { said.push(t); return new Promise((r) => { finish = r }) }
    while (!bubble().startsWith('Гледай')) await press('Напред')
    await press('Пусни наведнъж')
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
    await press('Пусни наведнъж')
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
    await press('Пусни наведнъж')
    expect(shown()).toBe(85)
    expect(bubble()).toBe('47 + 38 = 85')
  })
  it.each([['23', '·', '4', 92, '23 · 4 = 92'], ['97', ':', '4', 24, '97 : 4 = 24. Остава 1.']])('explains %s %s %s', async (a, op, b, answer, end) => {
    await press('Свободно сметало')
    field('a', a); field('b', b); $<HTMLSelectElement>('[name="op"]')!.value = op
    await ask()
    await press('Пусни наведнъж')
    expect(shown()).toBe(answer)
    expect(bubble()).toBe(end)
  })
  it('never leaves the beads stuck when a solution is interrupted', async () => {
    await press('Свободно сметало')
    field('a', '47'); field('b', '38')
    speaker.say = () => new Promise(() => {})
    await ask()
    await press('Пусни наведнъж')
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
  it.each([['3', '−', '5'], ['', '+', '5'], ['9999', '+', '5'], ['100', '·', '100'], ['5', ':', '0']])('explains why it cannot solve %s %s %s', async (a, op, b) => {
    await press('Свободно сметало')
    field('a', a); field('b', b)
    root.querySelector<HTMLSelectElement>('[name="op"]')!.value = op
    await ask()
    expect(bubble()).toMatch(/по-голямо|от 0 до 9999|не се побира|не може да се дели/)
    expect(said.at(-1)).toBe(bubble())
  })
})

describe('step-by-step help', () => {
  const hinted = () => [...root.querySelectorAll('.bead.hint')].map((b) => b.getAttribute('data-bead'))
  const problem = () => /(\d+) \+ (\d+)/.exec($('.task')!.textContent!)!.slice(1).map(Number) as [number, number]

  it('explains only the next move, shows the beads, and goes on when the child has made it', async () => {
    await open('five-add')
    await skipTalk()
    const [a, b] = problem()
    const [first, second] = solve(a, b, 1).moves
    await press('Помогни ми')
    expect(bubble()).toBe(first!.text)
    expect(hinted()).toEqual(['heaven'])
    expect(shown()).toBe(a) // she moves them, not the app
    click(0, 'heaven')
    await settle()
    expect(bubble()).toBe(second!.text)
    show(a + b, 1)
    await settle()
    expect(bubble()).toBe(talk.DONE)
    expect(hinted()).toEqual([])
    await press('Провери')
    expect(button('Напред')).toBeTruthy()
  })
  it('notices a wrong bead and starts again when asked', async () => {
    await open('five-add')
    await skipTalk()
    const [a, b] = problem()
    await press('Помогни ми')
    show(a + b === 9 ? 0 : 9, 1)
    await settle()
    expect(bubble()).toBe(talk.WRONG_BEAD)
    await press('Помогни ми')
    expect(shown()).toBe(a)
    expect(said).toContain(talk.AGAIN)
    expect(bubble()).toBe(solve(a, b, 1).moves[0]!.text)
  })
  it('stops hinting after "Провери"', async () => {
    await open('five-add')
    await skipTalk()
    await press('Помогни ми')
    await press('Провери')
    expect(hinted()).toEqual([])
  })
})

describe('explanations with a pause', () => {
  const sum = () => $('.walk .sum')!.textContent
  const toWatch = async (id: string) => { await open(id); while (!bubble().startsWith('Гледай')) await press('Напред') }

  it('waits after every thought until the child asks for the next one, and can go back', async () => {
    await toWatch('ten-add') // 9 + 1
    const stages = explain(9, 1, 2)
    expect(shown()).toBe(9)
    for (const stage of stages.slice(0, 5)) {
      await press('Нататък')
      expect(bubble()).toBe(stage.text)
      expect(shown()).toBe(toNumber(stage.show))
      expect(button('Напред')).toBeFalsy()
    }
    expect(sum()).toBe('9 + 1 = 9 − 9 + 10')
    expect($('.walk .sum .on')!.textContent).toBe('+ 10')
    expect(root.querySelectorAll('.walk .full')).toHaveLength(1)
    expect(root.querySelectorAll('.walk .change')).toHaveLength(9)
    expect(root.querySelectorAll('.bead.mark')).toHaveLength(1)
    await press('Назад')
    expect(bubble()).toBe(stages[3]!.text)
    expect(shown()).toBe(0)
    while (button('Нататък')) await press('Нататък')
    expect(shown()).toBe(10)
    expect(button('Напред')).toBeTruthy()
    await press('Гледай пак')
    expect(shown()).toBe(9)
    expect(button('Нататък')).toBeTruthy()
  })
  it('goes on by itself when asked, even if the sound is switched off meanwhile', async () => {
    await toWatch('ten-add')
    speaker.say = async (t) => { said.push(t); return false }
    await press('Пусни наведнъж')
    expect(shown()).toBe(10)
    expect(button('Напред')).toBeTruthy()
  })
  it('can stop while running', async () => {
    await toWatch('ten-add')
    let finish = (_: boolean) => {}
    speaker.say = (t) => { said.push(t); return new Promise((r) => { finish = r }) }
    await press('Пусни наведнъж')
    const now = bubble()
    await press('Спри')
    finish(true); await settle()
    expect(bubble()).toBe(now)
    expect(button('Нататък')).toBeTruthy()
  })
  it('says why in the rocket game, then gives the beads back to the child', async () => {
    await press('Ракета до Луната')
    await press('С големи приятели')
    const task = $('.scene .task')!.textContent!
    const before = shown()
    await press('Защо?')
    expect(button('Провери')).toBeFalsy()
    await press('Нататък'); await press('Нататък')
    expect(sum()).toContain('=')
    await press('Сега аз!')
    expect($('.scene .task')!.textContent).toBe(task)
    expect(shown()).toBe(before)
    expect(button('Провери')).toBeTruthy()
    click(1, 0)
    expect(shown()).not.toBe(before)
    expect(root.querySelectorAll('.bead.mark')).toHaveLength(0)
  })
  it('teaches the change from a coin, with coins to look at', async () => {
    await open('coin')
    expect($('.shop')).toBeTruthy()
    expect($<HTMLElement>('.abacus')!.closest<HTMLElement>('.board')!.classList.contains('shopping')).toBe(true)
    await skipTalk()
    const price = Number(/Струва (\d+)/.exec(bubble())![1])
    expect(root.querySelectorAll('.shop .change')).toHaveLength(0)
    await type(10 - price)
    await press('Провери')
    expect(root.querySelectorAll('.shop .change')).toHaveLength(10 - price)
    expect(button('Напред')).toBeTruthy()
    await press('Напред')
    await press('Покажи ми')
    expect(bubble()).toMatch(/^\d и \d правят 10\.$/)
    expect(button('Напред')).toBeTruthy()
  })
})

describe('games', () => {
  const play = async (id: string, level = 0) => {
    const game = GAMES.find((g) => g.id === id)!
    await press(game.title)
    expect(said.at(-1)).toContain(game.intro)
    await press(game.levels[level]!.title)
  }
  const task = () => $('.task')!.textContent!
  const sum = (text: string) => { const [, a, op, b] = /(\d+) ([+−]) (\d+)/.exec(text)!; return op === '+' ? +a! + +b! : +a! - +b! }

  it('feeds a friend: apples follow the beads, and a finished game brings a new friend', async () => {
    await play('feed')
    for (let i = 0; i < ROUNDS; i++) {
      const want = Number(task())
      expect(said.at(-1)).toBe(talk.wants(want))
      show(want, 1)
      expect(root.querySelectorAll('.plate .apple')).toHaveLength(want)
      await press('Провери')
    }
    expect(root.textContent).toContain('Играта свърши')
    expect(said.at(-1)).toBe(talk.newFriend(FRIENDS[0]!.name))
    expect(progress.friends).toBe(1)
    await press('Всички уроци')
    await press(FRIENDS[0]!.name)
    expect(said.at(-1)).toBe(talk.hello(FRIENDS[0]!.name))
  })
  it('shows big amounts as crates and baskets', async () => {
    await play('feed', 2)
    show(213, 3)
    expect(['crate', 'basket', 'apple'].map((c) => root.querySelectorAll(`.plate .${c}`).length)).toEqual([2, 1, 3])
  })
  it('opens the treasure with a code told by places, its dials following the beads', async () => {
    await play('treasure', 2)
    for (let i = 0; i < ROUNDS; i++) {
      const worth: Record<string, number> = { единиц: 1, десетиц: 10, стотиц: 100, хиляд: 1000 }
      const code = [...root.querySelectorAll('.note li')].reduce((sum, li) => {
        const [, n, word] = /^(\d) ([а-я]+)[аи]$/.exec(li.textContent!)!
        return sum + Number(n) * worth[word!]!
      }, 0)
      if (i === 0) {
        show(code === 1000 ? 2000 : 1000, 4); await press('Провери')
        expect(bubble()).toContain('Провери ')
      }
      show(code, 4)
      expect([...root.querySelectorAll('.dial')].map((d) => d.textContent).join('')).toBe(String(code).padStart(4, '0'))
      await press('Провери')
    }
    expect(root.textContent).toContain('Играта свърши')
  })
  it('delivers thousands of apples by truck', async () => {
    await play('feed', 3)
    show(2130, 4)
    expect(['truck', 'crate', 'basket', 'apple'].map((c) => root.querySelectorAll(`.plate .${c}`).length)).toEqual([2, 1, 3, 0])
  })
  it('asks how much is missing to 1000', async () => {
    await play('balloons', 4)
    const number = Number(/Имаме (\d+)/.exec(bubble())![1])
    expect(root.querySelectorAll('.dots .full')).toHaveLength(number / 100)
    await press('Помогни ми')
    await press('Помогни ми')
    $(`.balloon[data-number="${1000 - number}"]`)!.click(); await settle()
    expect($('.track')!.getAttribute('aria-valuenow')).toBe('1')
  })
  it('multiplies at the picnic: the apples light up as they are counted', async () => {
    await play('picnic', 0)
    for (let i = 0; i < ROUNDS; i++) {
      const [plates, each] = task().split(' · ').map(Number) as [number, number]
      expect(root.querySelectorAll('.dish')).toHaveLength(plates)
      expect(root.querySelectorAll('.dish .pale')).toHaveLength(plates * each)
      if (i === 0) {
        await press('Помогни ми')
        expect(root.querySelector('.hint')).toBeTruthy()
        await press('Защо?')
        expect(bubble()).toBe(`${plates} · ${each} означава ${plates} пъти по ${each}.`)
        await press('Нататък')
        expect(root.querySelectorAll('.rows .full')).toHaveLength(each)
        await press('Сега аз!')
        show(1, 2); await press('Провери')
        expect(bubble()).toContain('Опитай пак')
      }
      show(each, 2)
      expect(root.querySelectorAll('.dish .item:not(.pale)')).toHaveLength(each)
      show(plates * each, 2); await press('Провери')
      expect(said.some((t) => t.includes(`${plates} · ${each} = ${plates * each}.`))).toBe(true)
    }
    expect(root.textContent).toContain('Играта свърши')
  })
  it('divides at the picnic: every plate gets what the abacus shows, and the rest is counted', async () => {
    await play('picnic', 2)
    const [apples, plates] = task().split(' : ').map(Number) as [number, number]
    const left = () => Number($('.left')!.textContent)
    expect(left()).toBe(apples)
    show(1, 2)
    expect(left()).toBe(apples - plates)
    expect(root.querySelectorAll('.dish .item')).toHaveLength(plates)
    await press('Провери')
    expect(bubble()).toBe(talk.APPLES_LEFT)
    show(apples / plates + 1, 2); await press('Провери')
    expect(bubble()).toBe(talk.APPLES_SHORT)
    await press('Помогни ми')
    expect(bubble()).toBe(talk.tryOne(1))
    await press('Помогни ми')
    expect(root.querySelector('.hint')).toBeTruthy()
    show(apples / plates, 2)
    expect(left()).toBe(0)
    await press('Провери')
    expect($('.track')!.getAttribute('aria-valuenow')).toBe('1')
  })
  it('says whether there are too few or too many apples, and stays', async () => {
    await play('feed')
    const want = Number(task())
    show(0, 1); await press('Провери')
    expect(bubble()).toBe(talk.TOO_FEW)
    if (want < 9) { show(9, 1); await press('Провери'); expect(bubble()).toBe(talk.TOO_MANY) }
    expect(Number(task())).toBe(want)
  })
  it('can feed with help all the way', async () => {
    await play('feed', 1)
    const want = Number(task())
    await press('Помогни ми')
    for (let i = 0; i < 4 && root.querySelector('.hint'); i++) {
      const c = Number($('.hint')!.getAttribute('data-column'))
      show(c === 1 ? Math.floor(want / 10) * 10 : want, 2)
      await settle()
    }
    expect(bubble()).toBe(talk.DONE)
  })
  it('flies the rocket forward with every right answer, never back', async () => {
    await play('rocket', 1)
    const at = () => Number($('.sky')!.getAttribute('data-at'))
    for (let i = 0; i < ROUNDS; i++) {
      expect(at()).toBe(i)
      const answer = sum(task())
      show(answer === 9 ? 8 : 9, 1); await press('Провери')
      expect(at()).toBe(i)
      show(answer, 1); await press('Провери')
    }
    expect(said.some((t) => t.includes(talk.LANDED))).toBe(true)
    expect(root.textContent).toContain('Играта свърши')
  })
  it('pops the balloon with the friend, helping first with counting', async () => {
    await play('balloons', 1)
    for (let i = 0; i < ROUNDS; i++) {
      const number = Number(/на (\d+)/.exec(bubble())![1])
      const balloon = (n: number) => $<HTMLButtonElement>(`.balloon[data-number="${n}"]`)!
      expect(root.querySelectorAll('.dots .full')).toHaveLength(number)
      expect(root.querySelectorAll('.dots circle')).toHaveLength(10)
      if (i === 0) {
        const wrong = [...root.querySelectorAll<HTMLButtonElement>('.balloon')].find((b) => Number(b.dataset.number) !== 10 - number)!
        wrong.click(); await settle()
        expect(bubble()).toBe(talk.OTHER_BALLOON)
        expect(wrong.disabled).toBe(true)
        await press('Помогни ми')
        expect(bubble()).toContain('Преброй празните')
        await press('Помогни ми')
        expect(bubble()).toContain(`Пукни балона с ${10 - number}`)
      }
      balloon(10 - number).click()
      await settle()
    }
    expect(root.textContent).toContain('Играта свърши')
  })
  it('goes on even when the sound is switched off in the middle of a sentence', async () => {
    await play('feed')
    const first = Number(task())
    speaker.say = async (t) => { said.push(t); return false }
    show(first, 1); await press('Провери')
    expect(Number(task())).not.toBe(first)
  })
  it('stops when the child leaves', async () => {
    await play('feed')
    let finish = (_: boolean) => {}
    speaker.say = (t) => { said.push(t); return new Promise((r) => { finish = r }) }
    show(Number(task()), 1); await press('Провери')
    await press('Всички уроци')
    const count = said.length
    finish(true); await settle()
    expect(said).toHaveLength(count)
    expect($('h1')!.textContent).toBe('Сметалото на тати')
  })
  it('praises when all friends are already here', async () => {
    while (progress.meetFriend(FRIENDS.length) !== undefined);
    await play('feed')
    for (let i = 0; i < ROUNDS; i++) { show(Number(task()), 1); await press('Провери') }
    expect(said.at(-1)).toBe(talk.ALL_FRIENDS)
    await press('Още веднъж')
    expect($('.task')).toBeTruthy()
  })
})
