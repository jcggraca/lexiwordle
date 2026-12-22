import { Repeat, Show } from "solid-js";
import { answerDisplay, type Board } from "../game/createGame";
import { MAX_GUESSES, WORD_LENGTH } from "../game/logic";

export default function BoardView(props: {
  board: Board;
  name: string;
  current: string;
  shaking: boolean;
}) {
  const isInputRow = (row: number) =>
    row === props.board.rows.length && props.board.status === "playing";
  const letter = (row: number, col: number) => {
    const done = props.board.rows[row];
    if (done) return Array.from(done.display)[col] ?? "";
    return isInputRow(row) ? (props.current[col] ?? "") : "";
  };
  const mark = (row: number, col: number) => props.board.rows[row]?.marks[col];

  return (
    <section
      class={["board", `board-${props.board.lang}`, props.board.status]}
      aria-label={props.name}
    >
      <header class="board-head">
        <span class="lang-name">{props.name}</span>
        <span class="board-state">
          <Show
            when={props.board.status !== "playing"}
            fallback={`${props.board.rows.length}/${MAX_GUESSES}`}
          >
            {props.board.status === "won" ? "✓" : "✗"}
          </Show>
        </span>
      </header>
      <div class="grid">
        <Repeat count={MAX_GUESSES}>
          {(row) => (
            <div
              class={[
                "row",
                {
                  input: isInputRow(row),
                  shake: isInputRow(row) && props.shaking,
                },
              ]}
            >
              <Repeat count={WORD_LENGTH}>
                {(col) => (
                  <div
                    class={[
                      "tile",
                      mark(row, col) ?? (letter(row, col) ? "filled" : "empty"),
                    ]}
                    style={{ "--col": col }}
                  >
                    {letter(row, col)}
                  </div>
                )}
              </Repeat>
            </div>
          )}
        </Repeat>
      </div>
      <p class="reveal">
        <Show when={props.board.status === "lost"}>
          {answerDisplay(props.board)}
        </Show>
      </p>
    </section>
  );
}
