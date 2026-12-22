import { For } from "solid-js";
import type { Lang, Mark } from "../game/logic";
import BackspaceIcon from "./BackspaceIcon";

const ROWS = [
  ["q", "w", "e", "r", "t", "y", "u", "i", "o", "p"],
  ["a", "s", "d", "f", "g", "h", "j", "k", "l"],
  ["Enter", "z", "x", "c", "v", "b", "n", "m", "Backspace"],
];

export default function Keyboard(props: {
  langs: readonly Lang[];
  names: Record<Lang, string>;
  marks: Record<string, Mark>[];
  label: string;
  backspace: string;
  onKey: (key: string) => void;
}) {
  return (
    <div class="keyboard" role="group" aria-label={props.label}>
      <div class="key-legend" aria-hidden="true">
        <span class={["left", props.langs[0]]}>
          <i />
          {props.names[props.langs[0]]}
        </span>
        <span class={["right", props.langs[1]]}>
          {props.names[props.langs[1]]}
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
                  data-left={props.marks[0]?.[key]}
                  data-right={props.marks[1]?.[key]}
                  aria-label={key === "Backspace" ? props.backspace : key}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => props.onKey(key)}
                >
                  {key === "Backspace" ? <BackspaceIcon /> : key}
                </button>
              )}
            </For>
          </div>
        )}
      </For>
    </div>
  );
}
