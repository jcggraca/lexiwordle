import { Title } from "@solidjs/meta";
import type { RouteDefinition } from "@solidjs/router";
import { httpStatus } from "@solidjs/web";
import { For } from "solid-js";
import { pairName } from "../game/i18n";
import { PAIRS, pairPath, type Pair } from "../game/logic";
import "../game/game.css";

// The catch-all route. httpStatus() sets the response status during SSR
// (a no-op in the browser); it runs in preload so the status code is set
// before the response head flushes.
export const route = {
  preload: () => httpStatus(404),
} satisfies RouteDefinition;

const pairs = Object.keys(PAIRS) as Pair[];

export default function NotFound() {
  return (
    <main class="game not-found">
      <Title>Not Found - Lexiwordle</Title>
      <h1>Lexiwordle</h1>
      <p class="muted">
        Página não encontrada · Pagina niet gevonden · Page not found
      </p>
      <nav aria-label="Línguas · Talen · Languages">
        <ul class="lang-list">
          <For each={pairs}>
            {(pair) => (
              <li>
                <a class="primary" href={pairPath(pair)}>
                  {pairName(pair)}
                </a>
              </li>
            )}
          </For>
        </ul>
      </nav>
    </main>
  );
}
