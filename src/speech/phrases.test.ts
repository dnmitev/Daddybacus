import { expect, it } from 'vitest'
import { describeNumber, toSpeech } from '../core/bulgarian'
import { seeded } from '../core/random'
import { explain } from '../core/explain'
import { explainDivision, explainTimes } from '../core/groups'
import { solve } from '../core/solver'
import { answerOf, isExercise, LESSONS } from '../lessons/lessons'
import { expression } from '../lessons/problems'
import * as sayings from '../lessons/sayings'
import { Session } from '../lessons/session'
import { friendHelp, friendSum, GAMES, picnicAnswer, picnicTask } from '../games/games'
import * as talk from '../games/sayings'
import { recordings } from './phrases'
import { clipKey, cutIntoClips } from './recordedVoice'
import { splitSentences } from './systemVoice'

const script = recordings()
const keys = new Set(script.map(clipKey))
const missing = new Set<string>()
/** Sentences are cut one by one, and most come back thousands of times: checking each once is enough. */
const checked = new Set<string>()
const mustSay = (text: string) => {
  for (const sentence of splitSentences(text)) {
    if (checked.has(sentence)) continue
    checked.add(sentence)
    if (!cutIntoClips(toSpeech(sentence), keys)) missing.add(sentence)
  }
}
const allSaid = () => { const list = [...missing].slice(0, 10); missing.clear(); expect(list).toEqual([]) }

it('has no phrase twice and stays small enough to ship', () => {
  expect(keys.size).toBe(script.length)
  expect(script.length).toBeLessThan(2000)
})
it('covers everything in the lessons, with right and wrong answers', () => {
  for (const lesson of LESSONS) for (let seed = 0; seed < 60; seed++) {
    const steps = lesson.build(seeded(seed))
    for (const step of steps) {
      mustSay(step.text)
      if ('terms' in step) {
        mustSay(`${expression(step)} = ${answerOf(step)}`)
        let value = step.start
        mustSay(String(value))
        for (const t of step.terms) {
          mustSay(`${value} ${sayings.signed(t)}`); mustSay(sayings.signed(t))
          for (const m of solve(value, t, lesson.columns).moves) mustSay(m.text)
          for (const s of explain(value, t, lesson.columns)) mustSay(s.text)
          value += t
        }
      }
      if (!isExercise(step)) continue
      const session = new Session([step], lesson.columns)
      for (const wrong of [0, 1, 7, 9]) if (wrong !== answerOf(step)) mustSay(session.check(wrong).text)
      mustSay(session.check(answerOf(step)).text)
    }
  }
  allSaid()
})
it('covers every round of the games, with wrong answers', () => {
  for (const game of GAMES) for (const level of game.levels) for (let seed = 0; seed < 60; seed++) {
    for (const round of level.build(seeded(seed))) {
      if (round.kind === 'feed') mustSay(talk.wants(round.target))
      else if (round.kind === 'code') { mustSay(talk.code(round.parts)); mustSay(talk.opened(round.target)) }
      else if (round.kind === 'friend') { mustSay(talk.askFriend(round.number, round.whole)); mustSay(friendSum(round)); mustSay(friendHelp(round, 0)); mustSay(friendHelp(round, 1)) }
      else if (round.kind === 'times' || round.kind === 'share') {
        mustSay(round.kind === 'times' ? talk.countPlates(round.plates, round.each) : talk.shareOut(round.apples, round.plates))
        mustSay(`${picnicTask(round)} = ${picnicAnswer(round)}.`); mustSay(talk.tryOne(round.unit))
        const stages = round.kind === 'times' ? explainTimes(round.plates, round.each, level.columns) : explainDivision(round.apples, round.plates, level.columns)
        for (const s of stages) mustSay(s.text)
      }
      else { mustSay(`Сметни със сметалото: ${expression(round)}.`); for (const m of solve(round.start, round.terms[0]!, level.columns).moves) mustSay(m.text); for (const s of explain(round.start, round.terms[0]!, level.columns)) mustSay(s.text) }
    }
  }
  allSaid()
})
it('covers reading any number on the free abacus', () => {
  for (let n = 0; n <= 9999; n++) mustSay(describeNumber(n))
  allSaid()
})
it('covers solving any problem typed in free play', () => {
  const rng = seeded(1)
  for (let i = 0; i < 20000; i++) {
    const a = Math.floor(rng() * 10000), b = Math.floor(rng() * 10000)
    for (const t of a >= b ? [b, -b] : [b]) {
      if (a + t > 9999) continue
      for (const s of explain(a, t, 4)) mustSay(s.text)
      mustSay(`${expression({ start: a, terms: [t] })} = ${a + t}`)
    }
  }
  allSaid()
})
it('covers multiplying and dividing in free play', () => {
  const rng = seeded(2)
  const pairs = Array.from({ length: 1300 }, (_, i) => [i % 100, Math.floor(i / 100)] as const)
  for (let i = 0; i < 3000; i++) pairs.push([Math.floor(10 ** (rng() * 4)), Math.floor(10 ** (rng() * 4))])
  for (const [a, b] of pairs) {
    if (a * b <= 9999) for (const s of explainTimes(a, b, 4)) mustSay(s.text)
    if (b) for (const s of explainDivision(a, b, 4)) mustSay(s.text)
  }
  allSaid()
})
it('covers greetings and results', () => {
  for (const text of [sayings.WELCOME, sayings.ALL_DONE, sayings.FREE_INTRO, sayings.NEED_NUMBERS, sayings.NEED_BIGGER, sayings.TOO_BIG, sayings.TOO_BIG_PRODUCT, sayings.NO_ZERO, talk.APPLES_LEFT, talk.APPLES_SHORT]) mustSay(text)
  for (const l of LESSONS) mustSay(sayings.welcomeBack(l.title))
  for (let all = 1; all <= 12; all++) for (let good = 0; good <= all; good++) mustSay(sayings.result(good, all, good === all ? 3 : 1))
  mustSay(sayings.result(4, 6, 2))
  allSaid()
})
