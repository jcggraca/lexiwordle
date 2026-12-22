import type { ParentProps } from "solid-js";
import { HydrationScript, getRequestEvent } from "@solidjs/web";

// The document shell (the index.html replacement), picked up by the
// src/Document.* convention; it must render the full <html> and ships no
// client JS. <HydrationScript /> is stripped from the prerendered shell in
// client mode and activates under `ssr: true`. Delete this file to fall
// back to the plugin's built-in shell.
export default function Document(props: ParentProps) {
  const request = getRequestEvent()?.request;
  const dutch = request && /^\/nl\/?$/.test(new URL(request.url).pathname);
  return (
    <html lang={dutch ? "nl" : "pt-PT"}>
      <head>
        <meta charset="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <link rel="icon" href="/favicon.ico" sizes="32x32" />
        <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
        <script
          defer
          src="https://umami.jgraca.xyz/script.js"
          data-website-id="98d7cd81-8561-4b32-99f5-6156f43f46c5"
        />
        <title>Lexiwordle</title>
        <meta
          name="description"
          content={
            dutch
              ? "Een dagelijks woordspel: elke poging telt op een Nederlands en een Engels bord."
              : "Um jogo diário de palavras: cada tentativa vale num quadro em português e noutro em inglês."
          }
        />
        <HydrationScript />
      </head>
      <body>{props.children}</body>
    </html>
  );
}
