import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { env } from "virtual:solid-env/server";

import { dictionaries } from "../game/dictionaries";
import type { Lang } from "../game/logic";

export type DailyWords = Record<Lang, string>;

export interface DailyStore {
  get(day: number): DailyWords;
  close(): void;
}

function pickFresh(pool: readonly string[], used: ReadonlySet<string>): string {
  const fresh = pool.filter((w) => !used.has(w));
  const from = fresh.length > 0 ? fresh : pool;
  return from[Math.floor(Math.random() * from.length)];
}

export function openDailyStore(path: string): DailyStore {
  if (path !== ":memory:") mkdirSync(dirname(path), { recursive: true });
  const db = new DatabaseSync(path);
  db.exec(`
    PRAGMA journal_mode = WAL;
    CREATE TABLE IF NOT EXISTS daily_words (
      day        INTEGER PRIMARY KEY,
      pt         TEXT NOT NULL,
      en         TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
  `);
  const select = db.prepare("SELECT pt, en FROM daily_words WHERE day = ?");
  const usedWords = db.prepare("SELECT pt, en FROM daily_words");
  const insert = db.prepare(
    "INSERT INTO daily_words (day, pt, en) VALUES (?, ?, ?) ON CONFLICT (day) DO NOTHING",
  );

  const read = (day: number) => select.get(day) as DailyWords | undefined;

  return {
    get(day) {
      const saved = read(day);
      if (saved) return { pt: saved.pt, en: saved.en };
      const used = usedWords.all() as unknown as DailyWords[];
      insert.run(
        day,
        pickFresh(dictionaries.pt.answers, new Set(used.map((r) => r.pt))),
        pickFresh(dictionaries.en.answers, new Set(used.map((r) => r.en))),
      );
      const row = read(day)!;
      return { pt: row.pt, en: row.en };
    },
    close: () => db.close(),
  };
}

let store: DailyStore | undefined;

export function dailyStore(): DailyStore {
  store ??= openDailyStore(env.DATABASE_PATH ?? "data/lexiwordle.db");
  return store;
}
