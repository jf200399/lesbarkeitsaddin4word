/*
 * Formeln und Karten, die in mehreren Sprachprofilen gleich sind.
 */

import { type FleschBand, lix, lixBand, type LixBand } from "../formulas";
import type { CardDefinition, FormulaDefinition, LocalizedText } from "./types";

/** Unicode-NFC: vorkomponiert („ó“) und zerlegt („o“ + U+0301) werden gleich verglichen. */
export function nfc(text: string): string {
  return text.normalize("NFC");
}

/** Wortliste als Set in NFC (für Listen, die an Wörtern aus dem Text gemessen werden). */
export function nfcSet(words: Iterable<string>): ReadonlySet<string> {
  return new Set([...words].map(nfc));
}

/** Hinweis zur Begrenzung eines Wertes auf 0–100 (Flesch-Skalen). */
export function clampedNote(ui: keyof LocalizedText, value: string): string {
  return ui === "de"
    ? `auf den Bereich 0–100 begrenzt: ${value}`
    : `limited to the range 0–100: ${value}`;
}

/** Einordnungsstufen der Flesch-Skala (Flesch 1948, von Amstad übernommen). */
export const FLESCH_LEVELS: Record<FleschBand, LocalizedText> = {
  veryDifficult: { de: "sehr schwer (wissenschaftlich)", en: "very difficult (academic)" },
  difficult: { de: "schwer", en: "difficult" },
  fairlyDifficult: { de: "mittelschwer", en: "fairly difficult" },
  standard: { de: "mittel", en: "standard" },
  fairlyEasy: { de: "mittelleicht", en: "fairly easy" },
  easy: { de: "leicht", en: "easy" },
  veryEasy: { de: "sehr leicht", en: "very easy" },
};

const LIX_LEVELS: Record<LixBand, LocalizedText> = {
  easy: { de: "leicht", en: "easy" },
  medium: { de: "mittel", en: "medium" },
  difficult: { de: "schwer", en: "difficult" },
  veryDifficult: { de: "sehr schwer (Fachtext)", en: "very difficult (technical text)" },
};

/*
 * LIX (Lesbarkeitsindex)
 * Quelle: Björnsson, Carl-Hugo (1968): Läsbarhet. Stockholm: Liber.
 * LIX = Wörter / Sätze + lange Wörter × 100 / Wörter; lange Wörter = mehr als 6 Buchstaben.
 * Sprachunabhängig, weil er nur Wort- und Satzlänge zählt.
 * Ampel (Festlegung im Projekt): grün unter 40, gelb 40 bis unter 50, rot ab 50.
 */
export const LIX_FORMULA: FormulaDefinition = {
  id: "lix",
  title: { de: "LIX", en: "LIX" },
  status: "verified",
  source: "Björnsson, Carl-Hugo (1968): Läsbarhet. Stockholm: Liber.",
  easier: "lower",
  traffic: { lower: 40, upper: 50 },
  clamp: null,
  compute: (s) => lix(s.avgSentenceLength, s.longWordShare).value,
  level: (value) => LIX_LEVELS[lixBand(value)],
  describe: (s, r, f) => ({
    formula:
      f.ui === "de"
        ? "Wörter / Sätze + lange Wörter × 100 / Wörter"
        : "words / sentences + long words × 100 / words",
    substituted: `${s.words} / ${s.sentences} + ${s.longWords} × 100 / ${s.words} = ${f.number(r.value, 1)}`,
  }),
};

export const LIX_CARD: CardDefinition = {
  kind: "formula",
  formula: "lix",
  explanation: {
    de: "Ø Satzlänge + Anteil Wörter mit > 6 Buchstaben. Niedriger = leichter.",
    en: "Avg. sentence length + share of words with > 6 letters. Lower = easier.",
  },
};

/**
 * Wörter einer Regex-Alternative „(?:a|b|c)“ (z. B. trennbare Vorsilben), für die Anzeige
 * der Wortlisten. Nimmt die erste Gruppe im Ausdruck.
 */
export function alternatives(pattern: string): string[] {
  const match = /\(\?:([^()]*)\)/u.exec(pattern);
  return match ? match[1].split("|").filter((w) => w !== "") : [];
}
