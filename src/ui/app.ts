import { explainDivision, explainTimes } from '../core/groups'
import { fromNumber } from '../core/abacus'
import { describeNumber, numberToWords } from '../core/bulgarian'
import type { Rng } from '../core/random'
import { FRIENDS } from '../games/friends'
import { friendSum, GAMES } from '../games/games'
import { hello } from '../games/sayings'
import { answerOf, CHAPTERS, LESSONS, type Lesson, type Step } from '../lessons/lessons'
import { expression, stagesOf, total, type Problem } from '../lessons/problems'
import type { Place, Progress } from '../lessons/progress'
import * as sayings from '../lessons/sayings'
import { signed, starCount } from '../lessons/sayings'
import { Session } from '../lessons/session'
import { AbacusView } from './abacusView'
import { el } from './dom'
import { Coach } from './coach'
import { friend } from './topcho'
import { picture, playGame, type Shell } from './game'
import { shop } from './shop'
import { Walk } from './walk'
import { Teacher, type Speech } from './teacher'

export interface Services {
  speaker: Speech
  progress: Progress
  rng: Rng
  /** Short cheerful sounds for a right move and a right answer. */
  chime?(kind: 'step' | 'right'): void
  /** Present where the app can be put on the home screen. */
  installer?: { readonly available: boolean; onChange: () => void; install(): Promise<void> }
}

export function mountApp(root: HTMLElement, services: Services): void {
  const { speaker, progress, rng } = services
  speaker.muted = progress.muted
  let leave = new AbortController()

  /** Replaces the screen; everything the old one was doing stops. */
  const open = (...content: Node[]): AbortSignal => {
    leave.abort()
    leave = new AbortController()
    speaker.stop()
    root.replaceChildren(...content)
    if (typeof scrollTo === 'function' && root.scrollIntoView) root.scrollIntoView()
    return leave.signal
  }

  const soundButton = () => {
    const button = el('button', { class: 'quiet sound', click: () => {
      speaker.muted = progress.muted = !speaker.muted
      label()
    } })
    const label = () => { button.textContent = speaker.muted ? 'Пусни звука' : 'Спри звука' }
    label()
    return button
  }
  /** The number on the abacus, live, with a button to show or hide it. `allowed` guards answers. */
  const liveNumber = (view: AbacusView, place: Place, allowed: () => boolean = () => true) => {
    const digits = el('b')
    const words = el('span')
    const output = el('output', {}, digits, ' ', words)
    const toggle = el('button', { class: 'quiet', click: () => {
      progress.setShowsNumber(place, !progress.showsNumber(place))
      update()
    } })
    const element = el('div', { class: `live ${place}` }, output, toggle)
    const update = () => {
      const on = progress.showsNumber(place)
      digits.textContent = String(view.value)
      words.textContent = numberToWords(view.value)
      output.hidden = !on
      toggle.textContent = on ? 'Скрий числото' : 'Покажи числото'
      element.hidden = !allowed()
      view.element.classList.toggle('no-digits', !on)
    }
    view.onShow = update
    update()
    return { element, update }
  }
  const bar = (title: string, extra?: Node) =>
    el('header', { class: 'bar' },
      el('button', { class: 'quiet', click: home }, 'Всички уроци'),
      el('h1', {}, title), extra, soundButton())

  function home(): void {
    const next = LESSONS.find((l) => !progress.stars(l.id))
    const started = LESSONS.some((l) => progress.stars(l.id))
    const teacher = new Teacher(speaker)
    teacher.write(next
      ? started ? sayings.welcomeBack(next.title) : sayings.WELCOME
      : sayings.ALL_DONE)
    const { installer } = services
    const install = el('button', { click: () => void installer?.install() }, 'Инсталирай приложението')
    const offer = () => { install.hidden = !installer?.available }
    if (installer) installer.onChange = offer
    offer()
    const bead = (lesson: Lesson) => {
      const won = progress.stars(lesson.id)
      return el('button', {
        class: `lesson${won ? ' done' : ''}`,
        'aria-label': won ? `${lesson.title}, ${starCount(won)}` : lesson.title,
        click: () => openLesson(lesson),
      }, el('span', {}, lesson.title), won > 0 && el('span', { class: 'won' }, '★'.repeat(won) + '☆'.repeat(3 - won)))
    }
    open(
      el('header', { class: 'bar home' }, el('h1', {}, 'Сметалото на тати'), soundButton()),
      el('main', { class: 'home' },
        el('section', { class: 'hello' }, teacher.element,
          el('div', { class: 'actions' },
            next && el('button', { class: 'primary', click: () => openLesson(next) }, started ? 'Продължи' : 'Започни'),
            el('button', { click: free }, 'Свободно сметало'), install)),
        el('section', { class: 'games' }, el('h2', {}, 'Игри'),
          el('div', { class: 'pick' }, ...GAMES.map((game) =>
            el('button', { class: `game game-${game.id}`, 'aria-label': game.title, click: () => playGame(shell, game) }, picture(game.id), el('span', {}, game.title))))),
        el('section', { class: 'friends' }, el('h2', {}, `Приятелите на Топчо: ${progress.friends} от ${FRIENDS.length}`),
          el('div', { class: 'pals' }, ...FRIENDS.map((f, i) => i < progress.friends
            ? el('button', { 'aria-label': f.name, click: () => void teacher.say(hello(f.name)) }, friend(f))
            : el('span', { class: 'unknown' }, friend(f))))),
        el('div', { class: 'rods' }, ...CHAPTERS.map((chapter) =>
          el('section', { class: 'chapter' }, el('h2', {}, chapter.title),
            el('div', { class: 'rod', style: `--lessons:${Math.max(4, chapter.lessons.length)}` }, ...chapter.lessons.map(bead)))))),
      el('footer', {}, 'Гласът на Топчо е създаден от компютър.'),
    )
  }

  function openLesson(lesson: Lesson): void {
    const session = new Session(lesson.build(rng), lesson.columns)
    const teacher = new Teacher(speaker)
    const view = new AbacusView(lesson.columns)
    const task = el('p', { class: 'task' })
    const answer = el('output', { class: 'answer', 'aria-label': 'Отговор' })
    const pad = el('div', { class: 'pad' }, answer,
      ...['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'].map((d) => el('button', { click: () => type(d) }, d)),
      el('button', { class: 'erase', click: () => type('') }, 'Изтрий'))
    const live = liveNumber(view, 'lesson', () =>
      !view.isGhost && !session.finished && (!['read', 'mental'].includes(session.step.kind) || session.canContinue))
    const walk = new Walk(view, teacher)
    const counter = el('div')
    const track = el('div', { class: 'track', role: 'progressbar', 'aria-label': 'Напредък', 'aria-valuemin': '0', 'aria-valuemax': `${session.steps.length}` },
      ...session.steps.map(() => el('i')))
    const again = el('button', { click: () => restart() })
    const coach = new Coach(view, teacher, services.chime)
    const help = el('button', { click: () => {
      const step = session.step
      if (step.kind !== 'set' && step.kind !== 'calc') return
      session.help()
      mood()
      void coach.help(step)
    } }, 'Помогни ми')
    const reveal = el('button', { click: () => void showAnswer() }, 'Покажи ми')
    const check = el('button', { class: 'primary', click: () => checkAnswer() }, 'Провери')
    const next = el('button', { class: 'primary', click: () => { session.next(); enter() } }, 'Напред')
    const board = el('section', { class: 'board' }, counter, view.element, live.element)
    const stage = el('main', { class: 'stage' },
      el('section', { class: 'talk' }, teacher.element, task, walk.picture, pad, walk.buttons, el('div', { class: 'actions' }, check, next, help, reveal, again)),
      board)
    const signal = open(bar(lesson.title, track), stage)
    let typed = ''
    let previous: Step['kind'] | undefined

    const byPad = (step: Step) => step.kind === 'read' || step.kind === 'mental' || step.kind === 'change'
    const type = (d: string) => {
      typed = d === '' ? '' : (typed + d).replace(/^0(?=\d)/, '').slice(0, 4)
      answer.textContent = typed
      check.disabled = typed === ''
    }
    const mood = (name?: 'right' | 'wrong') => {
      stage.classList.remove('right', 'wrong')
      if (name) { void stage.offsetWidth; stage.classList.add(name) }
    }

    /** Buttons for the current moment. While the teacher is showing, only "next" can be pressed. */
    const controls = (showing = false) => {
      const step = session.step
      const talk = step.kind === 'tell' || step.kind === 'watch'
      check.hidden = talk || showing
      check.disabled = byPad(step) && typed === ''
      reveal.hidden = talk || showing
      reveal.textContent = step.kind === 'calc' ? 'Защо?' : 'Покажи ми'
      help.hidden = showing || !(step.kind === 'set' || step.kind === 'calc')
      next.hidden = !session.canContinue || showing
      again.hidden = step.kind === 'tell' || showing || step.kind === 'read' || step.kind === 'change' || (step.kind === 'mental' && !step.flash)
      again.textContent = step.kind === 'watch' ? 'Гледай пак' : step.kind === 'mental' ? 'Чуй задачата' : step.kind === 'set' ? 'Изчисти' : 'Отначало'
      pad.hidden = !byPad(step) || showing
      view.lock(showing || !(step.kind === 'set' || step.kind === 'calc'))
      live.update()
    }

    const enter = () => {
      coach.stop()
      walk.end()
      if (session.finished) { finish(); return }
      const step = session.step
      const done = session.position
      track.setAttribute('aria-valuenow', String(done))
      ;[...track.children].forEach((i, n) => i.classList.toggle('on', n <= done))
      type('')
      mood()
      view.point(step.kind === 'tell' ? step.point : undefined)
      view.ghost(step.kind === 'mental')
      if (step.kind === 'tell') view.value = step.show
      else if (step.kind === 'read') view.value = step.value
      else if (step.kind === 'change') view.value = 0
      else if (step.kind !== 'set') view.value = step.start
      else if (previous !== 'set') view.value = 0
      previous = step.kind
      task.textContent = step.kind === 'set' ? String(step.target)
        : step.kind === 'tell' || step.kind === 'read' || step.kind === 'change' || (step.kind === 'mental' && step.flash) ? '' : expression(step)
      task.hidden = step.kind === 'tell' || step.kind === 'read' || step.kind === 'change'
      atShop(step.kind === 'tell' && step.change === true)
      controls()
      void begin(step)
    }

    /** In the shop there are coins instead of beads. */
    const atShop = (change: boolean) => {
      const step = session.step
      const goods = step.kind === 'change' ? step : step.kind === 'tell' ? step.shop : undefined
      board.classList.toggle('shopping', goods !== undefined)
      counter.replaceChildren(...(goods ? [shop(goods, change)] : []))
    }

    /** Explains a whole problem, thought by thought. */
    const explainAll = (problem: Problem, intro?: string) => {
      task.hidden = true
      controls(true)
      const stages = stagesOf(problem, lesson.columns)
      walk.begin(intro ? [{ text: intro, show: stages[0]!.show }, ...stages] : stages, () => controls())
    }

    const begin = async (step: Step) => {
      if (step.kind === 'watch') {
        explainAll(step, step.text)
      } else if (step.kind === 'mental' && step.flash) {
        task.textContent = ''
        if (!(await teacher.say(step.text))) return
        for (const [i, n] of [step.start, ...step.terms].entries()) {
          task.textContent = i === 0 ? String(n) : signed(n)
          if (!(await teacher.sayOnly(task.textContent))) return
        }
        task.textContent = '= ?'
      } else {
        await teacher.say(step.text)
      }
    }

    const restart = () => {
      coach.stop()
      walk.end()
      const step = session.step
      task.hidden = false
      mood()
      if (step.kind === 'watch' || step.kind === 'mental') {
        view.ghost(step.kind === 'mental')
        void begin(step)
        return
      }
      view.value = step.kind === 'calc' ? step.start : 0
      void teacher.say(step.text)
    }

    const checkAnswer = () => {
      coach.stop()
      walk.end()
      task.hidden = task.textContent === ''
      const step = session.step
      const verdict = session.check(byPad(step) ? Number(typed) : view.value)
      mood(verdict.correct ? 'right' : 'wrong')
      if (verdict.correct) services.chime?.('right')
      if (step.kind === 'mental' && verdict.correct) {
        view.value = answerOf(step)
        view.ghost(false)
      }
      if (step.kind === 'change' && verdict.correct) atShop(true)
      if (!verdict.correct) type('')
      controls()
      if (verdict.correct) check.hidden = help.hidden = reveal.hidden = again.hidden = true
      void teacher.say(verdict.text)
    }

    const showAnswer = async () => {
      const step = session.step
      if (step.kind === 'tell' || step.kind === 'watch') return
      coach.stop()
      session.reveal()
      mood()
      view.ghost(false)
      if (step.kind === 'change') {
        atShop(true)
        controls()
        check.hidden = reveal.hidden = pad.hidden = true
        await teacher.say(friendSum({ whole: step.coin, number: step.price }))
        return
      }
      controls(true)
      if (step.kind === 'set' || step.kind === 'read') {
        view.value = answerOf(step)
        if (await teacher.say(describeNumber(answerOf(step)))) controls()
      } else {
        task.textContent = expression(step)
        explainAll(step)
      }
    }

    const finish = () => {
      const { points, total: all, stars: won } = session.score
      progress.award(lesson.id, won)
      const following = LESSONS[LESSONS.indexOf(lesson) + 1]
      const end = new Teacher(speaker)
      open(bar(lesson.title), el('main', { class: 'finish' },
        el('h2', {}, 'Урокът е готов'),
        el('p', { class: 'won', role: 'img', 'aria-label': starCount(won) }, '★'.repeat(won) + '☆'.repeat(3 - won)),
        end.element,
        el('div', { class: 'actions' },
          following && el('button', { class: 'primary', click: () => openLesson(following) }, 'Следващ урок'),
          el('button', { click: () => openLesson(lesson) }, 'Още веднъж'),
          el('button', { click: free }, 'Свободно сметало'))))
      void end.say(sayings.result(points, all, won))
    }

    document.addEventListener('keydown', (e) => {
      if (session.finished || !byPad(session.step) || pad.hidden || e.ctrlKey || e.metaKey || e.altKey) return
      if (/^\d$/.test(e.key)) type(e.key)
      else if (e.key === 'Backspace') type('')
      else if (e.key === 'Enter' && typed && !check.hidden && !(e.target instanceof HTMLButtonElement)) checkAnswer()
    }, { signal })
    enter()
  }

  function free(): void {
    const teacher = new Teacher(speaker)
    const view = new AbacusView(4, true)
    const number = (name: string, label: string) =>
      el('input', { name, 'aria-label': label, inputmode: 'numeric', autocomplete: 'off', maxlength: '4' })
    const a = number('a', 'Първо число')
    const b = number('b', 'Второ число')
    const op = el('select', { name: 'op', 'aria-label': 'Действие' }, el('option', { value: '+' }, '+'), el('option', { value: '−' }, '−'),
      el('option', { value: '·' }, '·'), el('option', { value: ':' }, ':'))
    const parse = (input: HTMLInputElement) => (/^\d{1,4}$/.test(input.value.trim()) ? Number(input.value) : undefined)

    const walk = new Walk(view, teacher)
    const showing = (on: boolean) => {
      walk.end()
      view.lock(on)
    }
    const show = () => {
      showing(false)
      const x = parse(a)
      const y = parse(b)
      if (x === undefined || y === undefined) return void teacher.say(sayings.NEED_NUMBERS)
      if (op.value === '·' || op.value === ':') {
        if (op.value === ':' && y === 0) return void teacher.say(sayings.NO_ZERO)
        if (op.value === '·' && x * y > 9999) return void teacher.say(sayings.TOO_BIG_PRODUCT)
        showing(true)
        walk.begin((op.value === '·' ? explainTimes : explainDivision)(x, y, view.columns), () => view.lock(false))
        return
      }
      const problem = { start: x, terms: [op.value === '+' ? y : -y] }
      if (total(problem) < 0) return void teacher.say(sayings.NEED_BIGGER)
      if (total(problem) > 9999) return void teacher.say(sayings.TOO_BIG)
      showing(true)
      walk.begin(stagesOf(problem, view.columns), () => view.lock(false))
    }
    open(bar('Свободно сметало'), el('main', { class: 'stage' },
      el('section', { class: 'talk' }, teacher.element,
        el('form', { submit: (e) => { e.preventDefault(); void show() } }, a, op, b, el('button', { class: 'primary' }, 'Покажи ми как')),
        walk.picture, walk.buttons,
        el('div', { class: 'actions' },
          el('button', { click: () => { showing(false); void teacher.say(describeNumber(view.value)) } }, 'Кажи числото'),
          el('button', { click: () => { showing(false); speaker.stop(); view.show(fromNumber(0, 4)) } }, 'Изчисти'))),
      el('section', { class: 'board' }, view.element, liveNumber(view, 'free').element)))
    void teacher.say(sayings.FREE_INTRO)
  }

  const shell: Shell = { services, open, bar, liveNumber, home }
  home()
}
