import { createDictionary, type Dictionary, type Lang } from "./logic";
import * as en from "./words/en";
import * as nl from "./words/nl";
import * as pt from "./words/pt";

// Built once per process: these are constants, not per-request state.
export const dictionaries: Record<Lang, Dictionary> = {
  pt: createDictionary(pt.answers, pt.valid),
  en: createDictionary(en.answers, en.valid),
  nl: createDictionary(nl.answers, nl.valid),
};
