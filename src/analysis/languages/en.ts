/*
 * Sprachprofil Englisch (ROADMAP-Sprachen.md, Phase 1).
 * Formeln mit Quellen in formulas.ts; Silbenzählung in syllables-en.ts.
 *
 * Ampel (Festlegung im Projekt, wie bei den deutschen Formeln):
 * - Flesch Reading Ease: grün ab 60, gelb 50 bis unter 60, rot unter 50
 * - Flesch-Kincaid Grade: grün unter 8, gelb 8 bis unter 11, rot ab 11
 * - LIX: wie Deutsch
 */

import { fleschBand, fleschKincaidGrade, fleschReadingEase } from "../formulas";
import { countSyllablesEn } from "../syllables-en";
import { hasPassiveHintEn } from "./en-passive";
import { FLESCH_LEVELS, LIX_CARD, LIX_FORMULA, clampedNote } from "./shared";
import type { FormulaDefinition, LanguageProfile, LocalizedText } from "./types";

/**
 * Abkürzungen, deren Punkt kein Satzende ist (kleingeschrieben, ohne Schlusspunkt,
 * mehrteilige ohne Leerzeichen). Einzelbuchstaben mit Punkt (Initialen, „U.S.“)
 * beenden ohnehin keinen Satz (tokenize.ts).
 */
export const ABBREVIATIONS_EN: ReadonlySet<string> = new Set([
  "mr",
  "mrs",
  "ms",
  "dr",
  "prof",
  "st",
  "jr",
  "sr",
  "vs",
  "etc",
  "e.g",
  "i.e",
  "u.s",
  "u.k",
  "a.m",
  "p.m",
  "cf",
  "fig",
  "vol",
  "approx",
]);

/**
 * Abkürzungen, die als **ein** Wort zählen, mit fester Silbenzahl der gesprochenen Form
 * (Zählregeln in tests/fixtures/en/README-en.md). Groß-/Kleinschreibung zählt.
 * Buchstaben: nur die Buchstaben („U.S.“ = 2).
 */
export const ABBREVIATION_WORDS_EN: ReadonlyMap<string, number> = new Map([
  ["Dr.", 2], // doc-tor
  ["Mr.", 2], // mis-ter
  ["Mrs.", 2], // mis-sus
  ["Ms.", 1], // miz
  ["e.g.", 2], // e-g (Buchstaben)
  ["i.e.", 2], // i-e (Buchstaben)
  ["etc.", 4], // et cet-er-a
  ["U.S.", 2], // U-S (Buchstaben)
  ["a.m.", 2], // a-m (Buchstaben)
  ["p.m.", 2], // p-m (Buchstaben)
]);

/**
 * Füllwörter (einzelne Wörter, ohne Groß-/Kleinschreibung). Wie im Deutschen nur
 * Wörter, die meist verzichtbar sind; mehrdeutige wie „just, pretty, well“ fehlen bewusst.
 */
export const FILLER_WORDS_EN: ReadonlySet<string> = new Set([
  "actually",
  "basically",
  "essentially",
  "literally",
  "really",
  "very",
  "quite",
  "rather",
  "somewhat",
  "simply",
  "totally",
  "definitely",
  "certainly",
  "obviously",
  "practically",
  "virtually",
  "absolutely",
  "extremely",
]);

/** Einordnung des Flesch-Kincaid-Wertes als ungefähre US-Klassenstufe. */
function usGrade(value: number): LocalizedText {
  const grade = Math.round(value);
  return { de: `≈ US-Klassenstufe ${grade}`, en: `≈ US grade ${grade}` };
}

const FORMULAS: FormulaDefinition[] = [
  {
    id: "fleschReadingEase",
    title: { de: "Flesch Reading Ease", en: "Flesch Reading Ease" },
    status: "verified",
    source:
      "Flesch, Rudolf (1948): A new readability yardstick. Journal of Applied Psychology 32 (3), 221–233.",
    easier: "higher",
    // Ampel: grün ab 60, gelb 50 bis unter 60, rot unter 50
    traffic: { lower: 50, upper: 60 },
    clamp: { min: 0, max: 100 },
    compute: (s) => fleschReadingEase(s.avgSentenceLength, s.avgSyllablesPerWord),
    level: (value) => FLESCH_LEVELS[fleschBand(value)],
    describe: (s, r, f) => {
      const c = f.coefficient;
      return {
        formula: `${c(206.835)} − ${c(1.015)} × ASL − ${c(84.6)} × ASW`,
        substituted: `${c(206.835)} − ${c(1.015)} × ${f.number(s.avgSentenceLength, 1)} − ${c(84.6)} × ${f.number(s.avgSyllablesPerWord, 2)} = ${f.number(r.unclampedValue, 1)}`,
        note: r.unclampedValue !== r.value ? clampedNote(f.ui, f.number(r.value, 1)) : undefined,
      };
    },
  },
  {
    id: "fleschKincaid",
    title: { de: "Flesch-Kincaid Grade", en: "Flesch-Kincaid Grade" },
    status: "verified",
    source:
      "Kincaid, J. Peter; Fishburne, Robert P.; Rogers, Richard L.; Chissom, Brad S. (1975): " +
      "Derivation of New Readability Formulas (Automated Readability Index, Fog Count and Flesch " +
      "Reading Ease Formula) for Navy Enlisted Personnel. Research Branch Report 8-75, " +
      "Naval Technical Training Command, Millington (Tennessee).",
    easier: "lower",
    // Ampel: grün unter 8, gelb 8 bis unter 11, rot ab 11
    traffic: { lower: 8, upper: 11 },
    clamp: null,
    compute: (s) => fleschKincaidGrade(s.avgSentenceLength, s.avgSyllablesPerWord),
    level: usGrade,
    describe: (s, r, f) => {
      const c = f.coefficient;
      return {
        formula: `${c(0.39)} × ASL + ${c(11.8)} × ASW − ${c(15.59)}`,
        substituted: `${c(0.39)} × ${f.number(s.avgSentenceLength, 1)} + ${c(11.8)} × ${f.number(s.avgSyllablesPerWord, 2)} − ${c(15.59)} = ${f.number(r.value, 1)}`,
      };
    },
  },
  LIX_FORMULA,
];

export const en: LanguageProfile = {
  code: "en",
  name: { de: "Englisch", en: "English" },
  countSyllables: countSyllablesEn,

  text: {
    abbreviations: ABBREVIATIONS_EN,
    abbreviationWords: ABBREVIATION_WORDS_EN,
    apostrophe: "joins",
    sentenceStartChars: "",
    openingQuotes: "\"'“‘",
    closingQuotes: "\"'”’",
    // „in 2024.“ und „chapter 3.“ beenden im Englischen den Satz (Ordinalzahlen: 3rd)
    ordinalDot: false,
  },

  formulas: FORMULAS,

  cards: [
    {
      kind: "formula",
      formula: "fleschReadingEase",
      explanation: {
        de: "0–100, höher = leichter lesbar. Englische Originalformel, aus Satzlänge und Silben pro Wort.",
        en: "0–100, higher = easier to read. Based on sentence length and syllables per word.",
      },
    },
    {
      kind: "formula",
      formula: "fleschKincaid",
      explanation: {
        de: "Ungefähre US-Klassenstufe, für die der Text geeignet ist. Aus Satzlänge und Silben pro Wort.",
        en: "Approximate US school grade the text suits. Based on sentence length and syllables per word.",
      },
    },
    LIX_CARD,
  ],

  formulaLegend: {
    de:
      "ASL = Ø Wörter pro Satz, ASW = Ø Silben pro Wort (Silben nach englischer Aussprache, " +
      "z. B. „jumped“ = 1, „table“ = 2). Eingesetzte Werte sind gerundet.",
    en:
      "ASL = avg. words per sentence, ASW = avg. syllables per word (spoken syllables, " +
      "e.g. “jumped” = 1, “table” = 2). Inserted values are rounded.",
  },

  style: {
    fillerWords: FILLER_WORDS_EN,
    nominalEndings: [
      "tion",
      "tions",
      "sion",
      "sions",
      "ment",
      "ments",
      "ness",
      "nesses",
      "ity",
      "ities",
      "ance",
      "ances",
      "ence",
      "ences",
    ],
    nominalMinLength: 7,
    nominalCapitalizedOnly: false,
    hasPassiveHint: hasPassiveHintEn,
    explanations: {
      nominal: {
        de:
          "Wörter ab 7 Buchstaben auf -tion, -sion, -ment, -ness, -ity, -ance, -ence (auch im Plural). " +
          "Viele davon machen Texte oft abstrakt – manchmal ist ein Verb anschaulicher.",
        en:
          "Words of 7+ letters ending in -tion, -sion, -ment, -ness, -ity, -ance, -ence (also plural). " +
          "Many of them often make a text abstract – sometimes a verb is clearer.",
      },
      filler: {
        de:
          "Wörter wie „actually“, „basically“, „really“, „very“ (Liste im englischen Sprachprofil). " +
          "Oft verzichtbar, manchmal aber bewusst gesetzt.",
        en:
          "Words such as “actually”, “basically”, “really”, “very” (list in the English language profile). " +
          "Often dispensable, but sometimes used on purpose.",
      },
      passive: {
        de:
          "Sätze mit einer Form von „be“ und kurz danach einem mutmaßlichen Partizip („was approved“). " +
          "Passiv ist nicht falsch – es verschweigt nur oft, wer handelt.",
        en:
          "Sentences with a form of “be” followed closely by a likely past participle (“was approved”). " +
          "The passive is not wrong – it just often hides who acts.",
      },
    },
  },
};
