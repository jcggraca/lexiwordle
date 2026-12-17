import { fireEvent, render } from "@solidjs/testing-library";
import { captureArtifact, expectNoDiagnostics } from "@solidjs/diagnostics";
import { For, flush, onSettled } from "solid-js";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { createGame, type LoadDaily } from "../game/createGame";
import { LANGS, dayNumber, normalize } from "../game/logic";
import BoardView from "./BoardView";
import Keyboard from "./Keyboard";

const WORDS = { pt: "praça", en: "house" };
let loadDaily: LoadDaily;

function Harness() {
  const g = createGame((day) => loadDaily(day));
  onSettled(() => {
    void g.startDaily();
  });
  return (
    <>
      <For each={LANGS}>
        {(lang) => (
          <BoardView
            board={g.game.boards[lang]}
            current={g.game.current}
            shaking={g.game.shaking}
          />
        )}
      </For>
      <Keyboard marks={g.keyMarks()} onKey={(key) => g.press(key)} />
    </>
  );
}

const today = new Date(2026, 11, 16, 12);
const answer = (lang: "pt" | "en") => normalize(WORDS[lang]);

async function setup() {
  const view = render(() => <Harness />);
  flush();
  await new Promise((r) => setTimeout(r));
  flush();
  const type = (word: string) => {
    for (const key of [...word, "Enter"]) {
      fireEvent.click(view.getByRole("button", { name: key }));
      flush();
    }
  };
  const board = (name: string) => view.getByRole("region", { name });
  return { ...view, type, board };
}

describe("two-board game", () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(today);
    localStorage.clear();
    loadDaily = vi.fn(async () => WORDS);
  });
  afterEach(() => vi.useRealTimers());

  const miss = () => "tempo";
  const scored = ".tile.correct, .tile.present, .tile.absent";

  test("one guess is scored on both boards", async () => {
    const { type, board } = await setup();
    type(miss());
    for (const name of ["Português", "English"]) {
      const tiles = board(name)
        .querySelectorAll(".row")[0]
        .querySelectorAll(".tile");
      expect([...tiles].map((t) => t.textContent).join("")).toBe(miss());
      expect(tiles[0].className).toMatch(/correct|present|absent/);
    }
  });

  test("a word valid in only one language still counts on both boards", async () => {
    const { type, board } = await setup();
    type("saude");
    expect(board("Português").querySelector(".row")).toHaveTextContent("saúde");
    expect(board("English").querySelectorAll(scored)).toHaveLength(5);
  });

  test("unknown words are rejected on both boards", async () => {
    const { type, board } = await setup();
    type("xzxzx");
    expect(board("Português").querySelectorAll(scored)).toHaveLength(0);
    expect(board("English").querySelectorAll(scored)).toHaveLength(0);
  });

  test("a solved board stops taking guesses while the other continues", async () => {
    const { type, board } = await setup();
    type(answer("pt"));
    type(miss());
    expect(board("Português")).toHaveTextContent("✓");
    expect(board("Português").querySelectorAll(scored)).toHaveLength(5);
    expect(board("English").querySelectorAll(scored)).toHaveLength(10);
    expect(
      JSON.parse(localStorage.getItem(`lexiwordle:daily:${dayNumber(today)}`)!),
    ).toEqual([answer("pt"), miss()]);
  });

  test("the keyboard shows each language on its own half", async () => {
    const { type, getByRole } = await setup();
    type(answer("pt"));
    const key = getByRole("button", { name: answer("pt")[0] });
    expect(key).toHaveAttribute("data-pt", "correct");
    expect(key.getAttribute("data-en")).toMatch(/correct|present|absent/);
  });

  test("saved guesses are replayed on reload", async () => {
    localStorage.setItem(
      `lexiwordle:daily:${dayNumber(today)}`,
      JSON.stringify([miss()]),
    );
    const { board } = await setup();
    expect(board("Português").querySelectorAll(scored)).toHaveLength(5);
    expect(board("English").querySelectorAll(scored)).toHaveLength(5);
  });

  test("the words come from the server for the local day", async () => {
    await setup();
    expect(loadDaily).toHaveBeenCalledWith(dayNumber(today));
  });

  test("a lost game reveals the accented answer", async () => {
    const { type, board } = await setup();
    for (let i = 0; i < 7; i++) type(miss());
    expect(board("Português").querySelector(".reveal")).toHaveTextContent(
      "praça",
    );
  });

  test("if the server is down, the boards stay locked", async () => {
    loadDaily = vi.fn(async () => {
      throw new Error("offline");
    });
    const { type, board } = await setup();
    type(miss());
    expect(board("Português").querySelectorAll(scored)).toHaveLength(0);
  });

  test("typing and submitting trips no reactive diagnostic", async () => {
    const { artifact } = await captureArtifact(
      async () => {
        const { type } = await setup();
        type(miss());
        type(answer("pt"));
        type(answer("en"));
      },
      { scenario: "two-board-guess" },
    );
    expectNoDiagnostics(artifact);
  });
});
