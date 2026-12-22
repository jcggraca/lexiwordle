import { PAIRS, type Lang, type Pair } from "./logic";

const STRINGS = {
  pt: {
    htmlLang: "pt-PT",
    names: { pt: "Português", en: "Inglês", nl: "Neerlandês" },
    daily: "Diário",
    practice: "Treino",
    modeLabel: "Modo · Mode",
    pairLabel: "Línguas · Languages",
    hint: "Cada tentativa vale nos dois quadros: uma palavra em português, outra em inglês.",
    keyboard: "Teclado",
    backspace: "Apagar",
    offline: "Servidor indisponível",
    newGame: "Novo jogo",
    tooShort: "Faltam letras",
    unknown: "Palavra desconhecida",
    both: "Duas de uma vez! · Both at once!",
    solved: "acertou!",
    lost: "Perdeu",
    comeBack: "Volte amanhã",
  },
  nl: {
    htmlLang: "nl",
    names: { pt: "Portugees", en: "Engels", nl: "Nederlands" },
    daily: "Dagelijks",
    practice: "Oefenen",
    modeLabel: "Modus · Mode",
    pairLabel: "Talen · Languages",
    hint: "Elke poging telt op beide borden: een Nederlands woord en een Engels woord.",
    keyboard: "Toetsenbord",
    backspace: "Wissen",
    offline: "Server niet bereikbaar",
    newGame: "Nieuw spel",
    tooShort: "Te weinig letters",
    unknown: "Onbekend woord",
    both: "Twee tegelijk! · Both at once!",
    solved: "geraden!",
    lost: "Verloren",
    comeBack: "Kom morgen terug",
  },
} satisfies Partial<Record<Lang, unknown>>;

export type Strings = (typeof STRINGS)["pt"];

export const stringsFor = (pair: Pair): Strings =>
  STRINGS[PAIRS[pair][0] as keyof typeof STRINGS];

export const pairLabel = (pair: Pair) =>
  PAIRS[pair].map((l) => l.toUpperCase()).join(" · ");

export const pairName = (pair: Pair) => {
  const names = stringsFor(pair).names;
  return PAIRS[pair].map((l) => names[l]).join(" + ");
};
