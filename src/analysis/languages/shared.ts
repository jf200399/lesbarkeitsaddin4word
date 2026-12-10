/*
 * Formeln und Karten, die in mehreren Sprachprofilen gleich sind.
 */

import { lix, lixBand, type LixBand } from "../formulas";
import type { CardDefinition, FormulaDefinition, LocalizedText } from "./types";

/** Hinweis zur Begrenzung eines Wertes auf 0–100 (Flesch-Skalen). */
export function clampedNote(ui: keyof LocalizedText, value: string): string {
  return ui === "de"
    ? `auf den Bereich 0–100 begrenzt: ${value}`
    : `limited to the range 0–100: ${value}`;
}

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
