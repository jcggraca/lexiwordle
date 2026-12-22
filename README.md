# Lexiwordle

A daily word game in two languages at once: every guess is played on two boards, and you have 7 tries to find both 5-letter words.

![Lexiwordle screenshot](./screenshot.png)

## Tech stack

- [Solid 2.0](https://v2.solidjs.com) with `@solidjs/vite-plugin`: streaming SSR and server functions
- Node's built-in `node:sqlite` for the daily words
- TypeScript, Vite, Vitest

## Features

- Two language pairs, each with its own URL and interface language: Portuguese + English at `/pt`, Dutch + English at `/nl`
- Daily mode with the same words for everyone and progress saved in the browser, plus unlimited practice games
- One guess scores on both boards, and each keyboard key shows both languages' results
- Accents are ignored when typing (`acido` matches `ácido`), and the boards show the accented spelling
- `/` opens the pair you played last

## Getting started

Requires Node.js 22.13+.

```bash
pnpm install
cp .env.example .env    # then set SESSION_SECRET (openssl rand -base64 32)
pnpm dev                # start the dev server at http://localhost:3000
pnpm build              # build to ./dist
pnpm start              # run the production build
pnpm test               # run the tests
```

| Variable         | Required | Default              | Purpose                                 |
| ---------------- | -------- | -------------------- | --------------------------------------- |
| `SESSION_SECRET` | yes      | none                 | Signs the session cookie (32+ chars)    |
| `DATABASE_PATH`  | no       | `data/lexiwordle.db` | SQLite file that stores each day's words |

The daily words live in a local SQLite file, so the app needs a long-running Node process with persistent disk (not a serverless host).

## Word lists

Each language has a file in `src/game/words/` with two space-separated lists: `answers` (the words a game can pick) and `valid` (every accepted guess):

```ts
export const answers = "abril abrir abuso …";
export const valid = "ábaco abade abafa …";
```

## License

[MIT](./LICENSE), except the word lists, which keep their sources' licenses:

- Portuguese: derived from the [Natura](https://natura.di.uminho.pt/) Hunspell pt_PT dictionary (MPL 1.1), filtered with the [FrequencyWords](https://github.com/hermitdave/FrequencyWords) lists (CC BY-SA 4.0)
- English: [dwyl/english-words](https://github.com/dwyl/english-words) (Unlicense)
- Dutch: [OpenTaal word list](https://github.com/OpenTaal/opentaal-wordlist) (BSD / CC BY 3.0)
