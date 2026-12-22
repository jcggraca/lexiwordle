import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { env } from "virtual:solid-env/server";

import { dictionaries } from "../game/dictionaries";
import { LANGS, type Lang } from "../game/logic";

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

  const columns = new Set(
    (
      db.prepare("PRAGMA table_info(daily_words)").all() as { name: string }[]
    ).map((c) => c.name),
  );
  for (const lang of LANGS) {
    if (!columns.has(lang))
      db.exec(`ALTER TABLE daily_words ADD COLUMN ${lang} TEXT`);
  }

  const cols = LANGS.join(", ");
  const select = db.prepare(`SELECT ${cols} FROM daily_words WHERE day = ?`);
  const usedWords = db.prepare(`SELECT ${cols} FROM daily_words`);
  const insert = db.prepare(
    `INSERT INTO daily_words (day, ${cols}) VALUES (?, ${LANGS.map(() => "?").join(", ")}) ON CONFLICT (day) DO NOTHING`,
  );
  const fill = Object.fromEntries(
    LANGS.map((lang) => [
      lang,
      db.prepare(
        `UPDATE daily_words SET ${lang} = ? WHERE day = ? AND ${lang} IS NULL`,
      ),
    ]),
  ) as Record<Lang, ReturnType<typeof db.prepare>>;

  type Row = Record<Lang, string | null>;
  const read = (day: number) => select.get(day) as Row | undefined;
  const fresh = (lang: Lang) => {
    const used = (usedWords.all() as unknown as Row[]).map((r) => r[lang]);
    return pickFresh(
      dictionaries[lang].answers,
      new Set(used.filter((w) => w !== null)),
    );
  };

  return {
    get(day) {
      let row = read(day);
      if (!row) {
        insert.run(day, ...LANGS.map(fresh));
        row = read(day)!;
      }
      const missing = LANGS.filter((lang) => row![lang] === null);
      if (missing.length > 0) {
        for (const lang of missing) fill[lang].run(fresh(lang), day);
        row = read(day)!;
      }
      return Object.fromEntries(
        LANGS.map((lang) => [lang, row![lang]]),
      ) as DailyWords;
    },
    close: () => db.close(),
  };
}

let store: DailyStore | undefined;

export function dailyStore(): DailyStore {
  store ??= openDailyStore(env.DATABASE_PATH ?? "data/lexiwordle.db");
  return store;
}
