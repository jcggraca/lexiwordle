import { createMemo, createSignal, createStore } from "solid-js";

import { getDailyWords } from "../lib/daily";
import { dictionaries } from "./dictionaries";
import {
  LANGS,
  MAX_GUESSES,
  WORD_LENGTH,
  dayNumber,
  letterMarks,
  normalize,
  pick,
  score,
  type Lang,
  type Mark,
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
  day: number;
  current: string;
  guesses: string[];
  shaking: boolean;
  boards: Record<Lang, Board>;
}

const storageKey = (day: number) => `lexiwordle:daily:${day}`;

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

const isWord = (key: string) =>
  LANGS.some((lang) => dictionaries[lang].lookup(key));

export type LoadDaily = (day: number) => Promise<Record<Lang, string>>;

export function createGame(loadDaily: LoadDaily = getDailyWords) {
  const [game, setGame] = createStore<GameState>({
    mode: "daily",
    day: -1,
    current: "",
    guesses: [],
    shaking: false,
    boards: { pt: emptyBoard("pt"), en: emptyBoard("en") },
  });
  const [toast, setToast] = createSignal("");
  let toastTimer: ReturnType<typeof setTimeout> | undefined;

  const keyMarks = createMemo(() => ({
    pt: letterMarks(game.boards.pt.rows),
    en: letterMarks(game.boards.en.rows),
  }));
  const finished = createMemo(() =>
    LANGS.every((l) => game.boards[l].status !== "playing"),
  );

  function say(message: string, ms = 1800) {
    clearTimeout(toastTimer);
    setToast(message);
    toastTimer = setTimeout(() => setToast(""), ms);
  }

  function loadSaved(day: number): string[] {
    try {
      const saved: unknown = JSON.parse(
        localStorage.getItem(storageKey(day)) ?? "[]",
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
      localStorage.setItem(storageKey(game.day), JSON.stringify(guesses));
    } catch {}
  }

  function begin(
    mode: Mode,
    day: number,
    answers: Record<Lang, string>,
    guesses: string[],
  ) {
    setGame((s) => {
      s.mode = mode;
      s.day = day;
      s.current = "";
      s.guesses = guesses;
      s.shaking = false;
      for (const lang of LANGS) {
        const rows = boardRows(lang, answers[lang], guesses);
        s.boards[lang].answer = answers[lang];
        s.boards[lang].rows = rows;
        s.boards[lang].status = statusOf(rows, answers[lang], guesses.length);
      }
    });
  }

  async function startDaily() {
    const day = dayNumber();
    let words: Record<Lang, string>;
    try {
      words = await loadDaily(day);
    } catch {
      say("Servidor indisponível", 4000);
      return;
    }
    const answers = { pt: normalize(words.pt), en: normalize(words.en) };
    begin("daily", day, answers, loadSaved(day).slice(0, MAX_GUESSES));
  }

  function startPractice() {
    const seed = Math.floor(Math.random() * 2 ** 31);
    const answer = (lang: Lang, salt: number) =>
      normalize(pick(dictionaries[lang].answers, seed + salt));
    begin(
      "practice",
      game.day,
      { pt: answer("pt", 0), en: answer("en", 7919) },
      [],
    );
    say("Novo jogo");
  }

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
    if (key.length < WORD_LENGTH) return reject("Faltam letras");
    if (!isWord(key)) return reject("Palavra desconhecida");

    const guesses = [...game.guesses, key];
    const outcome = {} as Record<Lang, Status>;
    setGame((s) => {
      s.guesses.push(key);
      s.current = "";
      for (const lang of LANGS) {
        const board = s.boards[lang];
        if (board.status !== "playing") continue;
        board.rows.push(scoreRow(lang, key, board.answer));
        board.status = outcome[lang] = statusOf(
          board.rows,
          board.answer,
          guesses.length,
        );
      }
    });
    save(guesses);

    if (outcome.pt === "won" && outcome.en === "won")
      say("Duas de uma vez! · Both at once!");
    else if (outcome.pt === "won") say("Português: acertou!");
    else if (outcome.en === "won") say("Inglês: acertou!");
    else if (outcome.pt === "lost" || outcome.en === "lost")
      say("Perdeu", 2500);
  }

  function press(key: string) {
    if (!game.boards.pt.answer || finished()) return;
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

  return { game, toast, keyMarks, finished, startDaily, startPractice, press };
}

export type Game = ReturnType<typeof createGame>;
