# Daddybacus: Сметалото на тати

Spoken, interactive lessons in Bulgarian for learning mental arithmetic on a 1 + 4 bead abacus (soroban), made for a parent and a 7-year-old to use together.

- 15 lessons: reading numbers, adding and subtracting, the friends of 5, the friends of 10, two-digit numbers, and finally calculating without the abacus.
- Topcho, the red bead, says everything aloud. Move the beads by tap, swipe or keyboard.
- Провери checks the answer. Покажи ми solves the exercise bead by bead and explains each move.
- Свободно сметало is a free abacus that also solves any + or − problem with numbers up to 999.
- Stars are kept in the browser's local storage. There is no server and nothing is sent anywhere by the app.

## Use it

```sh
npm install
npm run build     # makes dist/index.html
```

`dist/index.html` is one self-contained file: open it with a double click, or copy it to another computer. It works offline.

## The voice

The app uses the device's Bulgarian voice when there is one. Microsoft Edge has natural Bulgarian voices, which need internet. Otherwise it uses a built-in voice (eSpeak NG): understandable and offline, but robotic.

## Develop

```sh
npm run dev
npm test          # or: npm run test:watch
```

The code is written test first. `src/core` is the abacus, the move solver and Bulgarian numerals; `src/lessons` is the content, exercises and scoring; `src/speech` is the voices; `src/ui` is what you see. To change what Topcho says, edit `src/lessons/lessons.ts`.

The build contains eSpeak NG, which is licensed under GPL-3.0. Keep that in mind if you distribute the built file.
