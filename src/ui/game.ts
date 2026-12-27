import type { Goal } from '../core/guide'
import { FRIENDS } from '../games/friends'
import { dots } from './dots'
import { Walk } from './walk'
import { ofPlace } from '../core/bulgarian'
import { friendHelp, friendSum, ROUNDS, unit, type Game, type Level, type Round } from '../games/games'
import * as talk from '../games/sayings'
import { expression, stagesOf, total } from '../lessons/problems'
import type { Place } from '../lessons/progress'
import { PRAISE, wrongPlace } from '../lessons/session'
import { AbacusView } from './abacusView'
import type { Services } from './app'
import { Coach } from './coach'
import { el, svg } from './dom'
import { Teacher } from './teacher'
import { friend, topcho } from './topcho'

/** What a game needs from the app around it. */
export interface Shell {
  services: Services
  open(...content: Node[]): AbortSignal
  bar(title: string, extra?: Node): HTMLElement
  liveNumber(view: AbacusView, place: Place): { element: HTMLElement }
  home(): void
}

const shape = (viewBox: string, className: string, ...paths: [d: string, fill: string][]) =>
  svg('svg', { viewBox, class: className, 'aria-hidden': 'true' }, ...paths.map(([d, fill]) => svg('path', { d, fill })))

const RED = '#e5344b'
const INK = '#14224a'
const apple = () => shape('0 0 40 44', 'apple',
  ['M20 14Q30 6 37 16Q41 28 30 40Q25 45 20 41Q15 45 10 40Q-1 28 3 16Q10 6 20 14Z', RED], ['M18 13Q18 5 24 1L27 4Q22 8 22 13Z', INK], ['M24 9Q30 2 37 5Q33 12 24 9Z', '#3f9b46'])
const APPLES_ON_TOP: [string, string] = ['M8 20a8 8 0 1 1 16 0ZM22 16a8 8 0 1 1 16 0ZM36 20a8 8 0 1 1 16 0Z', RED]
const basket = () => svg('svg', { viewBox: '0 0 60 50', class: 'basket', 'aria-hidden': 'true' },
  svg('path', { d: APPLES_ON_TOP[0], fill: RED }), svg('path', { d: 'M3 19H57L50 48H10Z', fill: '#b8763a' }), svg('text', { x: '30', y: '41' }, '10'))
const crate = () => svg('svg', { viewBox: '0 0 76 58', class: 'crate', 'aria-hidden': 'true' },
  svg('path', { d: 'M3 14H73V56H3Z', fill: '#8a5426' }), svg('path', { d: 'M3 14H73V20H3ZM3 50H73V56H3Z', fill: '#6d3f19' }), svg('text', { x: '38', y: '43' }, '100'))
const truck = () => svg('svg', { viewBox: '0 0 104 58', class: 'truck', 'aria-hidden': 'true' },
  svg('path', { d: 'M2 6H72V46H2Z', fill: RED }), svg('path', { d: 'M75 18H92L102 32V46H75Z', fill: INK }), svg('path', { d: 'M80 23H89L95 32H80Z', fill: '#bfe6ff' }),
  svg('circle', { cx: '20', cy: '47', r: '10', fill: INK }), svg('circle', { cx: '56', cy: '47', r: '10', fill: INK }), svg('circle', { cx: '88', cy: '47', r: '10', fill: INK }),
  svg('text', { x: '37', y: '34' }, '1000'))
const chest = () => svg('svg', { viewBox: '0 -30 160 150', class: 'chest', 'aria-hidden': 'true' },
  svg('path', { class: 'gold', d: 'M16 62L30 44L44 54L58 36L78 50L96 34L112 52L130 42L144 62Z', fill: '#ffc928' }),
  svg('path', { class: 'gold', d: 'M50 40L60 26L70 40L60 54Z', fill: '#e5344b' }), svg('path', { class: 'gold', d: 'M96 42L105 29L114 42L105 55Z', fill: '#52c5bd' }),
  svg('path', { d: 'M8 58H152V116H8Z', fill: '#8a5426' }), svg('path', { d: 'M8 58H152V66H8ZM8 108H152V116H8ZM26 58H36V116H26ZM124 58H134V116H124Z', fill: '#e79f00' }),
  svg('g', { class: 'lid' }, svg('path', { d: 'M8 58V44Q8 14 40 14H120Q152 14 152 44V58Z', fill: '#a5672f' }),
    svg('path', { d: 'M8 50H152V58H8ZM26 58V17L36 14V58ZM124 58V14L134 17V58Z', fill: '#e79f00' }), svg('path', { d: 'M68 46H92V72H68Z', fill: '#ffc928' }), svg('circle', { cx: '80', cy: '58', r: '5', fill: INK })))
const rocket = () => svg('svg', { viewBox: '0 0 120 70', class: 'rocket', 'aria-hidden': 'true' },
  svg('path', { class: 'flame', d: 'M26 24L0 35L26 46Z', fill: '#ffc928' }),
  svg('path', { d: 'M24 14H76Q104 18 118 35Q104 52 76 56H24Z', fill: '#fff' }), svg('path', { d: 'M88 17Q106 22 118 35Q106 48 88 53Z', fill: RED }),
  svg('path', { d: 'M20 14L38 14L18 0H8ZM20 56L38 56L18 70H8Z', fill: RED }), svg('circle', { cx: '60', cy: '35', r: '15', fill: '#52c5bd' }),
  svg('path', { d: 'M54 27H66L74 35L66 43H54L46 35Z', fill: RED }), svg('circle', { cx: '56', cy: '34', r: '2.5', fill: '#fff' }), svg('circle', { cx: '64', cy: '34', r: '2.5', fill: '#fff' }))
const disc = (cx: number, cy: number, r: number, fill: string) => svg('circle', { cx: `${cx}`, cy: `${cy}`, r: `${r}`, fill })
const moon = () => svg('svg', { viewBox: '0 0 100 100', class: 'moon', 'aria-hidden': 'true' }, disc(50, 50, 48, '#ffe58a'),
  disc(32, 32, 11, '#f0c552'), disc(62, 58, 15, '#f0c552'), disc(28, 68, 7, '#f0c552'), disc(66, 24, 6, '#f0c552'))
const balloon = (colour: string) => shape('0 0 80 110', '',
  ['M40 2C64 2 78 20 78 42C78 64 56 84 40 86C24 84 2 64 2 42C2 20 16 2 40 2Z', colour], ['M40 84L48 95H32Z', colour], ['M39 95H41V110H39Z', INK])
const COLOURS = ['#ffc928', '#ff9440', '#ff7fae', '#a9d640'] as const

export const picture = (id: Game['id']): Node => {
  if (id === 'feed') return el('span', { class: 'art' }, apple(), friend(FRIENDS[0]!), apple())
  if (id === 'rocket') return el('span', { class: 'art night' }, rocket(), moon())
  if (id === 'treasure') return el('span', { class: 'art cave' }, chest())
  return el('span', { class: 'art' }, balloon(COLOURS[0]), balloon(COLOURS[2]), balloon(COLOURS[3]))
}

export function playGame(shell: Shell, game: Game): void {
  const teacher = new Teacher(shell.services.speaker)
  shell.open(shell.bar(game.title), el('main', { class: 'levels' },
    el('div', { class: `cover cover-${game.id}` }, picture(game.id)), teacher.element,
    el('div', { class: 'choose' }, ...game.levels.map((level) =>
      el('button', { class: 'primary', click: () => playLevel(shell, game, level) }, level.title)))))
  void teacher.say(`${game.intro} ${talk.IF_HARD}`)
}

/** The picture of a game, and what changes in it. */
interface Scene {
  element: HTMLElement
  enter(round: Round, index: number): void
  /** The abacus shows this number now. */
  count(value: number): void
  win(index: number): void
}

function feedScene(guests: readonly (typeof FRIENDS)[number][]): Scene {
  const task = el('p', { class: 'task' })
  const guest = el('div', { class: 'guest' })
  const plate = el('div', { class: 'plate' })
  return {
    element: el('div', { class: 'scene table' }, guest, el('div', { class: 'wish' }, task, apple()), plate),
    enter(round, index) {
      if (round.kind !== 'feed') return
      task.textContent = String(round.target)
      plate.classList.toggle('many', round.target > 999)
      guest.replaceChildren(friend(guests[index % guests.length]!))
      guest.classList.remove('eating')
      plate.classList.remove('eaten')
    },
    count(value) {
      const things = [[truck, Math.floor(value / 1000)], [crate, Math.floor(value / 100) % 10], [basket, Math.floor(value / 10) % 10], [apple, value % 10]] as const
      plate.replaceChildren(...things.flatMap(([thing, n]) => Array.from({ length: n }, thing)))
    },
    win() {
      guest.classList.add('eating')
      plate.classList.add('eaten')
    },
  }
}

function rocketScene(): Scene {
  const task = el('p', { class: 'task' })
  const sky = el('div', { class: 'scene sky' }, rocket(), moon(), task)
  const at = (n: number) => {
    sky.setAttribute('data-at', String(n))
    sky.style.setProperty('--at', String(n / ROUNDS))
  }
  return {
    element: sky,
    enter(round, index) {
      if (round.kind === 'calc') task.textContent = expression(round)
      at(index)
    },
    count() {},
    win: (index) => at(index + 1),
  }
}

function chestScene(columns: number): Scene {
  const note = el('ul', { class: 'note' })
  const dials = Array.from({ length: columns }, () => el('b', { class: 'dial' }, '0'))
  const box = el('div', { class: 'box' }, chest(), el('div', { class: 'dials' }, ...dials))
  return {
    element: el('div', { class: 'scene cave' }, note, box),
    enter(round) {
      if (round.kind === 'code') note.replaceChildren(...round.parts.map((p) => el('li', {}, ofPlace(p.digit, p.place))))
      box.classList.remove('open')
    },
    count(value) {
      ;[...String(value).padStart(columns, '0')].forEach((digit, i) => { dials[i]!.textContent = digit })
    },
    win: () => box.classList.add('open'),
  }
}

function playLevel(shell: Shell, game: Game, level: Level): void {
  const { services } = shell
  const rounds = level.build(services.rng)
  const teacher = new Teacher(services.speaker)
  const track = el('div', { class: 'track', role: 'progressbar', 'aria-label': 'Напредък', 'aria-valuemin': '0', 'aria-valuemax': `${ROUNDS}` },
    ...rounds.map(() => el('i')))
  let index = 0
  let mistakes = 0

  const enter = () => {
    mistakes = 0
    track.setAttribute('aria-valuenow', String(index))
    ;[...track.children].forEach((bead, n) => bead.classList.toggle('on', n < index))
  }
  /** Says the good news, and goes on even if the sound was switched off meanwhile. */
  const won = async (text: string, signal: AbortSignal, next: () => void) => {
    services.chime?.('right')
    track.children[index]!.classList.add('on')
    teacher.repeat.hidden = true
    await teacher.say(text)
    if (signal.aborted) return
    index++
    teacher.repeat.hidden = false
    if (index < rounds.length) next()
    else finish(shell, game, level)
  }
  const praise = () => PRAISE[index % PRAISE.length]!

  if (game.id === 'balloons') {
    const circles = el('div', { class: 'circles' })
    const sky = el('div', { class: 'balloons' })
    let asked = 0
    const helpButton = el('button', { click: () => {
      const round = rounds[index]!
      if (round.kind === 'friend') void teacher.say(friendHelp(round, asked++))
    } }, 'Помогни ми')
    const show = () => {
      enter()
      asked = 0
      helpButton.hidden = false
      const round = rounds[index]!
      if (round.kind !== 'friend') return
      const one = unit(round.whole)
      circles.replaceChildren(dots(round.whole / one, round.number / one, one, 'empty'))
      sky.classList.toggle('wide', one > 1)
      sky.replaceChildren(...round.options.map((n, i) =>
        el('button', { class: 'balloon', 'data-number': String(n), 'aria-label': `Балон ${n}`, click: (e) => pop(n, e.currentTarget as HTMLButtonElement) },
          balloon(COLOURS[i % COLOURS.length]!), el('b', {}, String(n)))))
      void teacher.say(talk.askFriend(round.number, round.whole))
    }
    const pop = (n: number, button: HTMLButtonElement) => {
      const round = rounds[index]!
      if (round.kind !== 'friend') return
      if (n + round.number !== round.whole) {
        button.disabled = true
        void teacher.say(talk.OTHER_BALLOON)
        return
      }
      for (const b of sky.querySelectorAll('button')) b.disabled = b !== button
      button.classList.add('popped')
      button.disabled = true
      helpButton.hidden = true
      for (const dot of circles.querySelectorAll('.empty')) dot.setAttribute('class', 'joined')
      void won(`${praise()} ${friendSum(round)}`, signal, show)
    }
    const signal = shell.open(shell.bar(game.title, track), el('main', { class: 'play air' },
      el('section', { class: 'side' }, circles, teacher.element, el('div', { class: 'actions' }, helpButton)), sky))
    show()
    return
  }

  const view = new AbacusView(level.columns)
  const coach = new Coach(view, teacher, services.chime)
  const live = shell.liveNumber(view, 'lesson')
  const walk = new Walk(view, teacher)
  const mine = el('button', { click: () => {
    explaining(false)
    show()
  } }, 'Сега аз!')
  const explaining = (on: boolean) => {
    if (!on) walk.end()
    mine.hidden = !on
    scene.element.hidden = on
    actions.hidden = on
    view.lock(on)
  }
  const why = () => {
    const round = rounds[index]!
    if (round.kind !== 'calc') return
    coach.stop()
    explaining(true)
    walk.begin(stagesOf(round, level.columns), () => {})
  }
  const guests = progressGuests(services.progress.friends)
  const scene = game.id === 'feed' ? feedScene(guests) : game.id === 'treasure' ? chestScene(level.columns) : rocketScene()
  const updateNumber = view.onShow
  view.onShow = () => { updateNumber(); scene.count(view.value) }

  const goal = (): Goal => {
    const round = rounds[index]!
    if (round.kind === 'feed' || round.kind === 'code') return { kind: 'set', target: round.target }
    if (round.kind === 'calc') return { kind: 'calc', start: round.start, terms: round.terms }
    throw new Error('no abacus in this game')
  }
  const start = () => { const g = goal(); return g.kind === 'calc' ? g.start : 0 }
  const reset = () => {
    coach.stop()
    view.value = start()
  }
  const show = () => {
    enter()
    const round = rounds[index]!
    scene.enter(round, index)
    reset()
    view.lock(false)
    actions.hidden = false
    void teacher.say(round.kind === 'feed' ? talk.wants(round.target) : round.kind === 'code' ? talk.code(round.parts) : round.kind === 'calc' ? `Сметни със сметалото: ${expression(round)}.` : '')
  }
  const check = () => {
    coach.stop()
    const round = rounds[index]!
    const answer = round.kind === 'feed' || round.kind === 'code' ? round.target : round.kind === 'calc' ? total(round) : 0
    if (view.value === answer) {
      view.lock(true)
      actions.hidden = true
      scene.win(index)
      const news = round.kind === 'feed' ? talk.TASTY : round.kind === 'code' ? talk.opened(round.target) : index + 1 === rounds.length ? talk.LANDED : talk.FLYING
      void won(`${praise()} ${news}`, signal, show)
      return
    }
    mistakes++
    if (round.kind === 'feed') void teacher.say(view.value < answer ? talk.TOO_FEW : talk.TOO_MANY)
    else if (round.kind === 'code') void teacher.say(`${talk.NOT_YET} ${wrongPlace(view.value, answer, level.columns)}`)
    else void teacher.say(`Сметалото показва ${view.value}. ${mistakes > 1 ? 'Опитай пак или натисни „Помогни ми“.' : 'Опитай пак.'}`)
  }
  const actions = el('div', { class: 'actions' },
    el('button', { class: 'primary', click: check }, 'Провери'),
    el('button', { click: () => void coach.help(goal()) }, 'Помогни ми'),
    game.id === 'rocket' && el('button', { click: why }, 'Защо?'),
    el('button', { click: reset }, 'Отначало'))
  mine.hidden = true
  const signal = shell.open(shell.bar(game.title, track), el('main', { class: 'play' },
    el('section', { class: 'side' }, scene.element, walk.picture, teacher.element),
    el('section', { class: 'board' }, view.element, live.element), actions, el('div', { class: 'explaining' }, walk.buttons, mine)))
  show()
}

/** Friends who already came are the first to be fed; the others may visit too. */
const progressGuests = (met: number) => [...FRIENDS.slice(0, met).reverse(), ...FRIENDS.slice(met)]

function finish(shell: Shell, game: Game, level: Level): void {
  const teacher = new Teacher(shell.services.speaker)
  const next = shell.services.progress.meetFriend(FRIENDS.length)
  const guest = next === undefined ? undefined : FRIENDS[next]
  shell.open(shell.bar(game.title), el('main', { class: 'finish' },
    el('h2', {}, 'Играта свърши'),
    el('div', { class: 'newcomer' }, guest ? friend(guest) : topcho()),
    teacher.element,
    el('div', { class: 'actions' },
      el('button', { class: 'primary', click: () => playLevel(shell, game, level) }, 'Още веднъж'),
      el('button', { click: () => playGame(shell, game) }, 'Друго ниво'),
      el('button', { click: shell.home }, 'Към игрите'))))
  void teacher.say(guest ? talk.newFriend(guest.name) : talk.ALL_FRIENDS)
}
