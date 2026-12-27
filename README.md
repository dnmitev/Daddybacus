# Daddybacus: Сметалото на тати

Spoken, interactive lessons in Bulgarian for learning mental arithmetic on a 1 + 4 bead abacus (soroban), made for a parent and a 7-year-old to use together.

- 20 lessons: reading numbers, adding and subtracting, the friends of 5, the friends of 10, two-digit numbers, hundreds and thousands up to 9999, and finally calculating without the abacus.
- Topcho, the red bead, says everything aloud. Move the beads by tap, swipe or keyboard.
- Провери checks the answer. „Защо?“ explains the whole calculation thought by thought: what is in the way, why we take ten and give back the change, and which beads move. Every thought waits for „Нататък“; „Назад“ goes back and „Пусни наведнъж“ plays it through.
- „Монетата и рестото“ introduces the big friends as the change from a coin of 10.
- Свободно сметало is a free abacus that also solves any +, −, · or : problem with numbers up to 9999, and says what is left over when dividing.
- The number on the abacus can be shown live while beads move ("Покажи числото"). It never appears where it would give the answer away.
- Five games with the abacus: feed a hungry bead, fly a rocket to the Moon, pop the balloon with the friend of 5, 10, 100 or 1000, open a treasure chest with a code of thousands, hundreds, tens and ones, or go on a picnic: count the apples on equal plates (multiplication) and deal them out equally (division). Each has levels up to big numbers. Each finished game brings one of Topcho's 12 friends.
- „Помогни ми“ explains one move at a time, shows which beads to push and waits for the child to do it, in the games and in the lessons.
- It can be installed on a phone or tablet and then works offline.
- Stars are kept in the browser's local storage. There is no server and nothing is sent anywhere by the app.

## Use it

```sh
npm install
npm run build        # makes dist/index.html
npm run build:site   # makes dist-site, the version for the web
```

`dist/index.html` is one self-contained file: open it with a double click, or copy it to another computer. It works offline.

## Install on a phone or tablet

Open https://dnmitev.github.io/Daddybacus/ and wait a moment for the voice to download. Android and desktop browsers: press „Инсталирай приложението“ on the first screen, or use the browser menu. iPhone and iPad: Share, then Add to Home Screen. After that it works without internet. Updates download by themselves and appear the next time the app is opened; the voice is downloaded again only when it changes.

## Publish

Every push to `main` runs the tests and, if they pass, updates https://dnmitev.github.io/Daddybacus/. This needs one setting, once: Settings, Pages, Source: GitHub Actions.

## The voice

Topcho speaks with a cheerful female voice, recorded in advance with [Supertonic 3](https://huggingface.co/Supertone/supertonic-3) (OpenRAIL-M licence), so it works offline in every browser. **The voice is machine generated**, and the app says so. The browser's own natural Bulgarian voice is used only when the recording cannot load.

The phrases come from the lessons themselves (`src/speech/phrases.ts`), and `src/speech/stress.ts` says where the stress falls in every word. After changing any text, `npm test` tells you if a word or a recording is missing. To record what is missing you need ffmpeg, `pip install supertonic pyworld "setuptools<80"` and a folder with the [model files](https://huggingface.co/Supertone/supertonic-3):

```sh
npm run record -- path/to/supertonic-3
```

## Develop

```sh
npm run dev
npm test          # or: npm run test:watch
```

The code is written test first. `src/core` is the abacus, the move solver, the explanations (`explain.ts`) and Bulgarian numerals; `src/lessons` is the content, exercises and scoring; `src/games` is the games; `src/speech` is the voices; `src/ui` is what you see. To change what Topcho says, edit `src/lessons/lessons.ts`.
