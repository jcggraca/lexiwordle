import { describe, expect, test } from "vitest";

import { dictionaries } from "./dictionaries";
import * as en from "./words/en";
import * as nl from "./words/nl";
import * as pt from "./words/pt";
import { createDictionary, letterMarks, normalize, score } from "./logic";

describe("score", () => {
  test("exact, misplaced and missing letters", () => {
    expect(score("crane", "react")).toEqual([
      "present",
      "present",
      "correct",
      "absent",
      "present",
    ]);
    expect(score("react", "react")).toEqual(Array(5).fill("correct"));
  });

  test("a repeated letter is marked only as often as it occurs", () => {
    expect(score("geese", "those")).toEqual([
      "absent",
      "absent",
      "absent",
      "correct",
      "correct",
    ]);
    expect(score("llama", "lucid")).toEqual([
      "correct",
      "absent",
      "absent",
      "absent",
      "absent",
    ]);
    expect(score("allee", "apple")).toEqual([
      "correct",
      "present",
      "absent",
      "absent",
      "correct",
    ]);
  });
});

describe("Portuguese spelling", () => {
  test("accents and cedilla are ignored when matching", () => {
    expect(normalize("Ação")).toBe("acao");
    expect(normalize("ÓRFÃO")).toBe("orfao");
  });

  test("a typed key comes back with its accented spelling", () => {
    expect(dictionaries.pt.lookup("saude")).toBe("saúde");
    expect(dictionaries.pt.lookup("licao")).toBe("lição");
    expect(dictionaries.pt.lookup("xzxzx")).toBeUndefined();
  });

  test("spellings follow European Portuguese (words-pt)", () => {
    expect(dictionaries.pt.lookup("genio")).toBe("génio");
    expect(dictionaries.pt.lookup("tenis")).toBe("ténis");
    expect(dictionaries.pt.lookup("maria")).toBeUndefined(); // names are left out
  });

  test("answers are picked by European Portuguese usage", () => {
    const answers = dictionaries.pt.answers;
    expect(answers).toContain("génio");
    expect(answers).toContain("miúdo");
    expect(answers).not.toContain("gênio");
    expect(answers).not.toContain("papai");
  });

  test("the first listed spelling wins a shared key", () => {
    const dict = createDictionary("sabia", "sábia sabiá");
    expect(dict.lookup("sabia")).toBe("sabia");
  });
});

describe("dictionaries", () => {
  test.each([
    ["pt", pt],
    ["en", en],
    ["nl", nl],
  ])("%s answers are five letters and in the valid list", (_, words) => {
    const valid = new Set(words.valid.split(" "));
    const missing = words.answers
      .split(" ")
      .filter((w) => !valid.has(w) || !/^[a-z]{5}$/.test(normalize(w)));
    expect(missing).toEqual([]);
  });

  test.each([
    ["pt", pt],
    ["en", en],
    ["nl", nl],
  ])("no two %s answers differ only by accents", (_, words) => {
    const keys = words.answers.split(" ").map(normalize);
    const repeated = keys.filter((k, i) => keys.indexOf(k) !== i);
    expect(repeated).toEqual([]);
  });
});

test("letterMarks keeps the best mark per letter", () => {
  const marks = letterMarks([
    {
      key: "abcde",
      marks: ["present", "absent", "absent", "absent", "absent"],
    },
    {
      key: "axxxx",
      marks: ["correct", "absent", "absent", "absent", "absent"],
    },
  ]);
  expect(marks.a).toBe("correct");
  expect(marks.b).toBe("absent");
});
