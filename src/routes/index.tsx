import { Title } from "@solidjs/meta";
import { For, Show, onSettled } from "solid-js";
import BoardView from "../components/BoardView";
import Keyboard from "../components/Keyboard";
import { answerDisplay, createGame } from "../game/createGame";
import { LANGS } from "../game/logic";
import "../game/game.css";

const KEYS = new Set(["Enter", "Backspace"]);

export default function Home() {
  const g = createGame();

  onSettled(() => {
    void g.startDaily();
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (KEYS.has(e.key) || /^\p{L}$/u.test(e.key)) {
        e.preventDefault();
        g.press(e.key);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  });

  return (
    <main class="game">
      <Title>Lexiwordle</Title>
      <header class="top">
        <h1>Lexiwordle</h1>
        <div class="modes" role="group" aria-label="Modo · Mode">
          <button
            type="button"
            class={{ on: g.game.mode === "daily" }}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => g.startDaily()}
          >
            Diário
          </button>
          <button
            type="button"
            class={{ on: g.game.mode === "practice" }}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => g.startPractice()}
          >
            Treino
          </button>
        </div>
      </header>

      <p class="hint">
        Cada tentativa vale nos dois quadros: uma palavra em português, outra em
        inglês.
      </p>

      <div class="boards">
        <For each={LANGS}>
          {(lang) => (
            <BoardView
              board={g.game.boards[lang]}
              current={g.game.current}
              shaking={g.game.shaking}
            />
          )}
        </For>
      </div>

      <div class="toast" role="status" aria-live="polite">
        <Show when={g.toast()}>
          <span>{g.toast()}</span>
        </Show>
      </div>

      <Show
        when={g.finished()}
        fallback={
          <Keyboard marks={g.keyMarks()} onKey={(key) => g.press(key)} />
        }
      >
        <section class="summary">
          <p class="score">
            {LANGS.filter((l) => g.game.boards[l].status === "won").length}/2
          </p>
          <dl class="answers">
            <div>
              <dt>Português</dt>
              <dd>{answerDisplay(g.game.boards.pt)}</dd>
            </div>
            <div>
              <dt>Inglês</dt>
              <dd>{answerDisplay(g.game.boards.en)}</dd>
            </div>
          </dl>
          <Show when={g.game.mode === "daily"}>
            <p class="muted">Volte amanhã</p>
          </Show>
          <button
            type="button"
            class="primary"
            onClick={() => g.startPractice()}
          >
            Novo jogo
          </button>
        </section>
      </Show>
    </main>
  );
}
