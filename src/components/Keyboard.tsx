import { For } from "solid-js";
import type { Lang, Mark } from "../game/logic";

const ROWS = [
  ["q", "w", "e", "r", "t", "y", "u", "i", "o", "p"],
  ["a", "s", "d", "f", "g", "h", "j", "k", "l"],
  ["Enter", "z", "x", "c", "v", "b", "n", "m", "Backspace"],
];

const LABELS: Record<string, string> = { Enter: "Enter", Backspace: "⌫" };

export default function Keyboard(props: {
  marks: Record<Lang, Record<string, Mark>>;
  onKey: (key: string) => void;
}) {
  return (
    <div class="keyboard" role="group" aria-label="Teclado">
      <div class="key-legend" aria-hidden="true">
        <span class="pt">
          <i />
          Português
        </span>
        <span class="en">
          Inglês
          <i />
        </span>
      </div>
      <For each={ROWS}>
        {(row) => (
          <div class="key-row">
            <For each={row}>
              {(key) => (
                <button
                  type="button"
                  class={["key", { wide: key.length > 1 }]}
                  data-pt={props.marks.pt[key]}
                  data-en={props.marks.en[key]}
                  aria-label={key === "Backspace" ? "Apagar" : key}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => props.onKey(key)}
                >
                  {LABELS[key] ?? key}
                </button>
              )}
            </For>
          </div>
        )}
      </For>
    </div>
  );
}
