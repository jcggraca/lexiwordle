import { mkdtempSync, rmSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, test } from "vitest";

import { dictionaries } from "../game/dictionaries";
import { openDailyStore, type DailyStore } from "./daily";

describe("daily words in SQLite", () => {
  const opened: DailyStore[] = [];
  const open = (path: string) => {
    const store = openDailyStore(path);
    opened.push(store);
    return store;
  };
  afterEach(() => {
    for (const s of opened.splice(0)) s.close();
  });

  test("a day keeps its words once picked", () => {
    const store = open(":memory:");
    const first = store.get(350);
    expect(dictionaries.pt.answers).toContain(first.pt);
    expect(dictionaries.en.answers).toContain(first.en);
    expect(dictionaries.nl.answers).toContain(first.nl);
    expect(store.get(350)).toEqual(first);
  });

  test("the words survive closing and reopening the database (a restart)", () => {
    const dir = mkdtempSync(join(tmpdir(), "lexiwordle-"));
    try {
      const path = join(dir, "nested", "daily.db"); // missing folders are created
      const before = openDailyStore(path);
      const words = before.get(10);
      before.close();
      expect(open(path).get(10)).toEqual(words);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  test("no word repeats while the pool has unused ones", () => {
    const store = open(":memory:");
    const days = Array.from({ length: 200 }, (_, d) => store.get(d));
    expect(new Set(days.map((w) => w.pt)).size).toBe(200);
    expect(new Set(days.map((w) => w.en)).size).toBe(200);
    expect(new Set(days.map((w) => w.nl)).size).toBe(200);
  });

  test("a database from before Dutch keeps its days and gains Dutch words", () => {
    const dir = mkdtempSync(join(tmpdir(), "lexiwordle-"));
    try {
      const path = join(dir, "old.db");
      const old = new DatabaseSync(path);
      old.exec(`
        CREATE TABLE daily_words (
          day INTEGER PRIMARY KEY, pt TEXT NOT NULL, en TEXT NOT NULL,
          created_at TEXT NOT NULL DEFAULT (datetime('now'))
        );
        INSERT INTO daily_words (day, pt, en) VALUES (5, 'praça', 'house');
      `);
      old.close();
      const store = open(path);
      const words = store.get(5);
      expect(words).toMatchObject({ pt: "praça", en: "house" });
      expect(dictionaries.nl.answers).toContain(words.nl);
      expect(store.get(5)).toEqual(words);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
