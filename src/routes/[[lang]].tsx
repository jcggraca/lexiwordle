import { Title } from "@solidjs/meta";
import { useNavigate, useParams, type RouteDefinition } from "@solidjs/router";
import { httpStatus } from "@solidjs/web";
import { For, Show, createEffect, onSettled } from "solid-js";
import BoardView from "../components/BoardView";
import Keyboard from "../components/Keyboard";
import {
  answerDisplay,
  createGame,
  rememberPair,
  savedPair,
} from "../game/createGame";
import { pairLabel } from "../game/i18n";
import { PAIRS, pairFromSegment, pairPath, type Pair } from "../game/logic";
import NotFound from "./[...404]";
import "../game/game.css";

const KEYS = new Set(["Enter", "Backspace"]);

const pairOf = (lang: string | undefined) =>
  lang === undefined ? "pt-en" : pairFromSegment(lang);

export const route = {
  preload: ({ params }) => {
    if (!pairOf(params.lang)) httpStatus(404);
  },
} satisfies RouteDefinition;

export default function Page() {
  const params = useParams<{ lang?: string }>();
  const navigate = useNavigate();

  createEffect(
    () => params.lang,
    (lang) => {
      if (lang !== undefined) {
        const named = pairFromSegment(lang);
        if (named) rememberPair(named);
        return;
      }
      const saved = savedPair();
      if (saved !== "pt-en") navigate(pairPath(saved), { replace: true });
    },
  );

  return (
    <Show when={pairOf(params.lang)} fallback={<NotFound />}>
      {(pair) => <Home pair={pair()} />}
    </Show>
  );
}

function Home(props: { pair: Pair }) {
  const gameSession = createGame(() => props.pair);
  const pairs = Object.keys(PAIRS) as Pair[];

  createEffect(
    () => gameSession.t().htmlLang,
    (lang) => {
      document.documentElement.lang = lang;
    },
  );

  onSettled(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (KEYS.has(e.key) || /^\p{L}$/u.test(e.key)) {
        e.preventDefault();
        gameSession.press(e.key);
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
        <div class="controls">
          <div
            class="modes"
            role="group"
            aria-label={gameSession.t().pairLabel}
          >
            <For each={pairs}>
              {(pair) => (
                <a
                  href={pairPath(pair)}
                  class={{ on: gameSession.game.pair === pair }}
                  aria-current={
                    gameSession.game.pair === pair ? "page" : undefined
                  }
                  onMouseDown={(e) => e.preventDefault()}
                >
                  {pairLabel(pair)}
                </a>
              )}
            </For>
          </div>
          <div
            class="modes"
            role="group"
            aria-label={gameSession.t().modeLabel}
          >
            <button
              type="button"
              class={{ on: gameSession.game.mode === "daily" }}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => gameSession.startDaily()}
            >
              {gameSession.t().daily}
            </button>
            <button
              type="button"
              class={{ on: gameSession.game.mode === "practice" }}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => gameSession.startPractice()}
            >
              {gameSession.t().practice}
            </button>
          </div>
        </div>
      </header>

      <p class="hint">{gameSession.t().hint}</p>

      <div class="boards">
        <For each={gameSession.game.boards}>
          {(board) => (
            <BoardView
              board={board}
              name={gameSession.t().names[board.lang]}
              current={gameSession.game.current}
              shaking={gameSession.game.shaking}
            />
          )}
        </For>
      </div>

      <div class="toast" role="status" aria-live="polite">
        <Show when={gameSession.toast()}>
          <span>{gameSession.toast()}</span>
        </Show>
      </div>

      <Show
        when={gameSession.finished()}
        fallback={
          <Keyboard
            langs={PAIRS[gameSession.game.pair]}
            names={gameSession.t().names}
            marks={gameSession.keyMarks()}
            label={gameSession.t().keyboard}
            backspace={gameSession.t().backspace}
            onKey={(key) => gameSession.press(key)}
          />
        }
      >
        <section class="summary">
          <p class="score">
            {gameSession.game.boards.filter((b) => b.status === "won").length}/
            {gameSession.game.boards.length}
          </p>
          <dl class="answers">
            <For each={gameSession.game.boards}>
              {(board) => (
                <div>
                  <dt>{gameSession.t().names[board.lang]}</dt>
                  <dd>{answerDisplay(board)}</dd>
                </div>
              )}
            </For>
          </dl>
          <Show when={gameSession.game.mode === "daily"}>
            <p class="muted">{gameSession.t().comeBack}</p>
          </Show>
          <button
            type="button"
            class="primary"
            onClick={() => gameSession.startPractice()}
          >
            {gameSession.t().newGame}
          </button>
        </section>
      </Show>
    </main>
  );
}
