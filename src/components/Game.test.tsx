import { fireEvent, render } from "@solidjs/testing-library";
import { captureArtifact, expectNoDiagnostics } from "@solidjs/diagnostics";
import { For, createSignal, flush } from "solid-js";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { createGame, type LoadDaily } from "../game/createGame";
import {
  PAIRS,
  dayNumber,
  normalize,
  type Lang,
  type Pair,
} from "../game/logic";
import BoardView from "./BoardView";
import Keyboard from "./Keyboard";

const WORDS = { pt: "praça", en: "house", nl: "fiets" };
let loadDaily: LoadDaily;

function Harness() {
  const [pair, setPair] = createSignal<Pair>("pt-en");
  const g = createGame(pair, (day) => loadDaily(day));
  return (
    <>
      <For each={g.game.boards}>
        {(board) => (
          <BoardView
            board={board}
            name={g.t().names[board.lang]}
            current={g.game.current}
            shaking={g.game.shaking}
          />
        )}
      </For>
      <Keyboard
        langs={PAIRS[g.game.pair]}
        names={g.t().names}
        marks={g.keyMarks()}
        label={g.t().keyboard}
        backspace={g.t().backspace}
        onKey={(key) => g.press(key)}
      />
      <button type="button" onClick={() => g.startPractice()}>
        Treino
      </button>
      <button type="button" onClick={() => setPair("nl-en")}>
        NL · EN
      </button>
    </>
  );
}

const today = new Date(2026, 11, 16, 12);
const answer = (lang: Lang) => normalize(WORDS[lang]);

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
    for (const name of ["Português", "Inglês"]) {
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
    expect(board("Inglês").querySelectorAll(scored)).toHaveLength(5);
  });

  test("unknown words are rejected on both boards", async () => {
    const { type, board } = await setup();
    type("xzxzx");
    expect(board("Português").querySelectorAll(scored)).toHaveLength(0);
    expect(board("Inglês").querySelectorAll(scored)).toHaveLength(0);
  });

  test("a solved board stops taking guesses while the other continues", async () => {
    const { type, board } = await setup();
    type(answer("pt"));
    type(miss());
    expect(board("Português")).toHaveTextContent("✓");
    expect(board("Português").querySelectorAll(scored)).toHaveLength(5);
    expect(board("Inglês").querySelectorAll(scored)).toHaveLength(10);
    expect(
      JSON.parse(localStorage.getItem(`lexiwordle:daily:${dayNumber(today)}`)!),
    ).toEqual([answer("pt"), miss()]);
  });

  test("the keyboard shows each language on its own half", async () => {
    const { type, getByRole } = await setup();
    type(answer("pt"));
    const key = getByRole("button", { name: answer("pt")[0] });
    expect(key).toHaveAttribute("data-left", "correct");
    expect(key.getAttribute("data-right")).toMatch(/correct|present|absent/);
  });

  test("saved guesses are replayed on reload", async () => {
    localStorage.setItem(
      `lexiwordle:daily:${dayNumber(today)}`,
      JSON.stringify([miss()]),
    );
    const { board } = await setup();
    expect(board("Português").querySelectorAll(scored)).toHaveLength(5);
    expect(board("Inglês").querySelectorAll(scored)).toHaveLength(5);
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

  const settle = async () => {
    flush();
    await new Promise((r) => setTimeout(r));
    flush();
  };

  test("the Dutch pair plays a Dutch board beside the English one, in Dutch", async () => {
    const { type, board, getByRole } = await setup();
    fireEvent.click(getByRole("button", { name: "NL · EN" }));
    await settle();
    type("water");
    type("zomer");
    expect(board("Nederlands").querySelectorAll(scored)).toHaveLength(10);
    expect(board("Engels").querySelectorAll(scored)).toHaveLength(10);
    type("praia");
    expect(board("Nederlands").querySelectorAll(scored)).toHaveLength(10);
    expect(getByRole("group", { name: "Toetsenbord" })).toBeInTheDocument();
  });

  test("each pair keeps its own daily progress", async () => {
    const first = await setup();
    first.type(miss());
    fireEvent.click(first.getByRole("button", { name: "NL · EN" }));
    await settle();
    expect(first.board("Nederlands").querySelectorAll(scored)).toHaveLength(0);
    first.type(answer("nl"));
    expect(first.board("Nederlands")).toHaveTextContent("✓");
    first.unmount();

    const day = dayNumber(today);
    expect(
      JSON.parse(localStorage.getItem(`lexiwordle:daily:${day}`)!),
    ).toEqual([miss()]);
    expect(
      JSON.parse(localStorage.getItem(`lexiwordle:daily:nl-en:${day}`)!),
    ).toEqual([answer("nl")]);

    const again = await setup();
    expect(again.board("Português").querySelectorAll(scored)).toHaveLength(5);
    fireEvent.click(again.getByRole("button", { name: "NL · EN" }));
    await settle();
    expect(again.board("Nederlands")).toHaveTextContent("✓");
  });

  test("switching pairs in practice mode stays in practice", async () => {
    const { type, board, getByRole } = await setup();
    fireEvent.click(getByRole("button", { name: "Treino" }));
    flush();
    fireEvent.click(getByRole("button", { name: "NL · EN" }));
    await settle();
    expect(loadDaily).toHaveBeenCalledTimes(1);
    type("water");
    expect(board("Nederlands").querySelectorAll(scored)).toHaveLength(5);
    expect(
      localStorage.getItem(`lexiwordle:daily:nl-en:${dayNumber(today)}`),
    ).toBeNull();
  });

  test("typing and submitting trips no reactive diagnostic", async () => {
    const { artifact } = await captureArtifact(
      async () => {
        const { type, getByRole } = await setup();
        type(miss());
        type(answer("pt"));
        type(answer("en"));
        fireEvent.click(getByRole("button", { name: "NL · EN" }));
        await settle();
        type(answer("nl"));
      },
      { scenario: "two-board-guess" },
    );
    expectNoDiagnostics(artifact);
  });
});
