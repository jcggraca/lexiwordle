export type Lang = "pt" | "en" | "nl";
export type Mark = "correct" | "present" | "absent";
export type Status = "playing" | "won" | "lost";

export const WORD_LENGTH = 5;
export const MAX_GUESSES = 7;
export const LANGS: readonly Lang[] = ["pt", "en", "nl"];

export type Pair = "pt-en" | "nl-en";
export const PAIRS: Record<Pair, readonly [Lang, Lang]> = {
  "pt-en": ["pt", "en"],
  "nl-en": ["nl", "en"],
};
export const isPair = (value: unknown): value is Pair =>
  typeof value === "string" && Object.hasOwn(PAIRS, value);

export const pairPath = (pair: Pair) => `/${PAIRS[pair][0]}`;
export const pairFromSegment = (segment: string): Pair | undefined =>
  (Object.keys(PAIRS) as Pair[]).find((pair) => PAIRS[pair][0] === segment);

export function normalize(word: string): string {
  return word
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

export function score(guess: string, answer: string): Mark[] {
  const marks: Mark[] = Array.from({ length: guess.length }, () => "absent");
  const unmatched = new Map<string, number>();
  for (let i = 0; i < guess.length; i++) {
    if (guess[i] === answer[i]) marks[i] = "correct";
    else unmatched.set(answer[i], (unmatched.get(answer[i]) ?? 0) + 1);
  }
  for (let i = 0; i < guess.length; i++) {
    const left = unmatched.get(guess[i]) ?? 0;
    if (marks[i] !== "correct" && left > 0) {
      marks[i] = "present";
      unmatched.set(guess[i], left - 1);
    }
  }
  return marks;
}

const RANK: Record<Mark, number> = { absent: 0, present: 1, correct: 2 };

export function letterMarks(
  rows: readonly { key: string; marks: readonly Mark[] }[],
): Record<string, Mark> {
  const best: Record<string, Mark> = {};
  for (const row of rows) {
    row.marks.forEach((mark, i) => {
      const letter = row.key[i];
      if (!best[letter] || RANK[mark] > RANK[best[letter]]) best[letter] = mark;
    });
  }
  return best;
}

export interface Dictionary {
  readonly answers: readonly string[];
  lookup(key: string): string | undefined;
}

export function createDictionary(answers: string, valid: string): Dictionary {
  const display = new Map<string, string>();
  const answerList = answers.split(" ");
  for (const word of [...answerList, ...valid.split(" ")]) {
    const key = normalize(word);
    if (!display.has(key)) display.set(key, word.normalize("NFC"));
  }
  return { answers: answerList, lookup: (key) => display.get(key) };
}

export function dayNumber(date: Date = new Date()): number {
  const local = Date.UTC(date.getFullYear(), date.getMonth(), date.getDate());
  return Math.floor((local - Date.UTC(2026, 0, 1)) / 86_400_000);
}

export function pick<T>(list: readonly T[], seed: number): T {
  let h = (seed ^ 0x9e3779b9) >>> 0;
  h = Math.imul(h ^ (h >>> 16), 0x85ebca6b) >>> 0;
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35) >>> 0;
  h = (h ^ (h >>> 16)) >>> 0;
  return list[h % list.length];
}
