import { createEffect, createMemo, createSignal, createStore } from "solid-js";

import { getDailyWords } from "../lib/daily";
import { dictionaries } from "./dictionaries";
import { stringsFor } from "./i18n";
import {
  MAX_GUESSES,
  PAIRS,
  WORD_LENGTH,
  dayNumber,
  isPair,
  letterMarks,
  normalize,
  pick,
  score,
  type Lang,
  type Mark,
  type Pair,
  type Status,
} from "./logic";

export interface Row {
  key: string;
  display: string;
  marks: Mark[];
}

export interface Board {
  lang: Lang;
  answer: string;
  rows: Row[];
  status: Status;
}

export type Mode = "daily" | "practice";

interface GameState {
  mode: Mode;
  pair: Pair;
  day: number;
  current: string;
  guesses: string[];
  shaking: boolean;
  boards: Board[];
}

const storageKey = (pair: Pair, day: number) =>
  pair === "pt-en"
    ? `lexiwordle:daily:${day}`
    : `lexiwordle:daily:${pair}:${day}`;
const PAIR_KEY = "lexiwordle:pair";

export function savedPair(): Pair {
  try {
    const saved = localStorage.getItem(PAIR_KEY);
    return isPair(saved) ? saved : "pt-en";
  } catch {
    return "pt-en";
  }
}

export function rememberPair(pair: Pair) {
  try {
    localStorage.setItem(PAIR_KEY, pair);
  } catch {}
}

const emptyBoard = (lang: Lang): Board => ({
  lang,
  answer: "",
  rows: [],
  status: "playing",
});

const scoreRow = (lang: Lang, key: string, answer: string): Row => ({
  key,
  display: dictionaries[lang].lookup(key) ?? key,
  marks: score(key, answer),
});

function boardRows(
  lang: Lang,
  answer: string,
  guesses: readonly string[],
): Row[] {
  const solvedAt = guesses.indexOf(answer);
  const used = solvedAt === -1 ? guesses : guesses.slice(0, solvedAt + 1);
  return used.map((key) => scoreRow(lang, key, answer));
}

function statusOf(
  rows: readonly Row[],
  answer: string,
  guessCount: number,
): Status {
  if (rows.at(-1)?.key === answer) return "won";
  return guessCount >= MAX_GUESSES ? "lost" : "playing";
}

export const answerDisplay = (board: Board) =>
  dictionaries[board.lang].lookup(board.answer) ?? board.answer;

const isWord = (pair: Pair, key: string) =>
  PAIRS[pair].some((lang) => dictionaries[lang].lookup(key));

const emptyBoards = (pair: Pair) => PAIRS[pair].map(emptyBoard);

export type LoadDaily = (day: number) => Promise<Record<Lang, string>>;

export function createGame(
  pair: () => Pair,
  loadDaily: LoadDaily = getDailyWords,
) {
  const [game, setGame] = createStore<GameState>(
    (s) => {
      const p = pair();
      s.pair = p;
      s.current = "";
      s.guesses = [];
      s.boards = emptyBoards(p);
    },
    {
      mode: "daily",
      pair: "pt-en",
      day: -1,
      current: "",
      guesses: [],
      shaking: false,
      boards: emptyBoards("pt-en"),
    },
  );
  const [toast, setToast] = createSignal("");
  let toastTimer: ReturnType<typeof setTimeout> | undefined;
  let generation = 0;
  let mode: Mode = "daily";

  const t = createMemo(() => stringsFor(game.pair));
  const keyMarks = createMemo(() =>
    game.boards.map((board) => letterMarks(board.rows)),
  );
  const finished = createMemo(() =>
    game.boards.every((board) => board.status !== "playing"),
  );

  function say(message: string, ms = 1800) {
    clearTimeout(toastTimer);
    setToast(message);
    toastTimer = setTimeout(() => setToast(""), ms);
  }

  function loadSaved(pair: Pair, day: number): string[] {
    try {
      const saved: unknown = JSON.parse(
        localStorage.getItem(storageKey(pair, day)) ?? "[]",
      );
      return Array.isArray(saved)
        ? saved.filter((k) => typeof k === "string")
        : [];
    } catch {
      return [];
    }
  }

  function save(guesses: string[]) {
    if (game.mode !== "daily") return;
    try {
      localStorage.setItem(
        storageKey(game.pair, game.day),
        JSON.stringify(guesses),
      );
    } catch {}
  }

  function begin(
    nextMode: Mode,
    pair: Pair,
    day: number,
    answers: Partial<Record<Lang, string>>,
    guesses: string[],
  ) {
    mode = nextMode;
    setGame((s) => {
      s.mode = nextMode;
      s.pair = pair;
      s.day = day;
      s.current = "";
      s.guesses = guesses;
      s.shaking = false;
      s.boards = PAIRS[pair].map((lang) => {
        const answer = normalize(answers[lang] ?? "");
        const rows = boardRows(lang, answer, guesses);
        return {
          lang,
          answer,
          rows,
          status: statusOf(rows, answer, guesses.length),
        };
      });
    });
  }

  async function startDaily(p: Pair = pair()) {
    const mine = ++generation;
    const day = dayNumber();
    let words: Record<Lang, string>;
    try {
      words = await loadDaily(day);
    } catch {
      if (mine === generation) say(stringsFor(p).offline, 4000);
      return;
    }
    if (mine !== generation) return;
    begin("daily", p, day, words, loadSaved(p, day).slice(0, MAX_GUESSES));
  }

  function startPractice(p: Pair = pair()) {
    generation++;
    const seed = Math.floor(Math.random() * 2 ** 31);
    const answers: Partial<Record<Lang, string>> = {};
    PAIRS[p].forEach((lang, i) => {
      answers[lang] = pick(dictionaries[lang].answers, seed + i * 7919);
    });
    begin("practice", p, dayNumber(), answers, []);
    say(stringsFor(p).newGame);
  }

  createEffect(pair, (p) => {
    if (mode === "practice") startPractice(p);
    else void startDaily(p);
  });

  function reject(message: string) {
    setGame((s) => {
      s.shaking = true;
    });
    setTimeout(() => {
      setGame((s) => {
        s.shaking = false;
      });
    }, 500);
    say(message);
  }

  function submit() {
    const key = game.current;
    const text = t();
    if (key.length < WORD_LENGTH) return reject(text.tooShort);
    if (!isWord(game.pair, key)) return reject(text.unknown);

    const guesses = [...game.guesses, key];
    const outcome: (Status | undefined)[] = [];
    setGame((s) => {
      s.guesses.push(key);
      s.current = "";
      s.boards.forEach((board, i) => {
        if (board.status !== "playing") return;
        board.rows.push(scoreRow(board.lang, key, board.answer));
        board.status = outcome[i] = statusOf(
          board.rows,
          board.answer,
          guesses.length,
        );
      });
    });
    save(guesses);

    const won = game.boards.filter((_, i) => outcome[i] === "won");
    if (won.length === 2) say(text.both);
    else if (won.length === 1)
      say(`${text.names[won[0].lang]}: ${text.solved}`);
    else if (outcome.includes("lost")) say(text.lost, 2500);
  }

  function press(key: string) {
    if (!game.boards[0].answer || finished()) return;
    if (key === "Enter") return submit();
    if (key === "Backspace") {
      setGame((s) => {
        s.current = s.current.slice(0, -1);
      });
      return;
    }
    const letter = normalize(key);
    if (/^[a-z]$/.test(letter) && game.current.length < WORD_LENGTH) {
      setGame((s) => {
        s.current += letter;
      });
    }
  }

  return {
    game,
    t,
    toast,
    keyMarks,
    finished,
    startDaily,
    startPractice,
    press,
  };
}

export type Game = ReturnType<typeof createGame>;
