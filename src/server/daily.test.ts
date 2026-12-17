import { mkdtempSync, rmSync } from "node:fs";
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
  });
});
