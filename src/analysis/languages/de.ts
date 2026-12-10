/*
 * Sprachprofil Deutsch.
 * Formeln und Ampelgrenzen siehe CLAUDE.md, Abschnitt „Kennzahlen und Formeln“;
 * die Rechnung selbst steht in formulas.ts (mit Quellenangaben).
 */

import { ABBREVIATIONS } from "../abbreviations";
import { FILLER_WORDS } from "../fillerWords";
import {
  type FleschBand,
  fleschAmstad,
  fleschBand,
  wienerSachtextformel1,
  wienerSachtextformel2,
  wienerSachtextformel3,
  wienerSachtextformel4,
} from "../formulas";
import { countSyllables } from "../syllables";
import { hasPassiveHint } from "./de-passive";
import { LIX_CARD, LIX_FORMULA, clampedNote } from "./shared";
import type { FormulaDefinition, LanguageProfile, LocalizedText, TextStatistics } from "./types";

const BAMBERGER_VANECEK =
  "Bamberger, Richard; Vanecek, Erich (1984): Lesen – Verstehen – Lernen – Schreiben. " +
  "Die Schwierigkeitsstufen von Texten in deutscher Sprache. Wien: Jugend und Volk.";

const FLESCH_LEVELS: Record<FleschBand, LocalizedText> = {
  veryDifficult: { de: "sehr schwer (wissenschaftlich)", en: "very difficult (academic)" },
  difficult: { de: "schwer", en: "difficult" },
  fairlyDifficult: { de: "mittelschwer", en: "fairly difficult" },
  standard: { de: "mittel", en: "standard" },
  fairlyEasy: { de: "mittelleicht", en: "fairly easy" },
  easy: { de: "leicht", en: "easy" },
  veryEasy: { de: "sehr leicht", en: "very easy" },
};

/** Einordnung der Wiener Sachtextformeln als ungefähre Schulstufe. */
function schoolGrade(value: number): LocalizedText {
  const grade = Math.round(value);
  return { de: `≈ Schulstufe ${grade}`, en: `≈ school grade ${grade}` };
}

/** Kurzschreibweise der WSTF-Größen (Anteile in Prozent). */
function wstfInputs(s: TextStatistics) {
  return {
    ms: s.polysyllableShare,
    sl: s.avgSentenceLength,
    iw: s.longWordShare,
    es: s.monosyllableShare,
  };
}

/** Gemeinsame Felder der vier Wiener Sachtextformeln. Ampel: grün unter 8, rot ab 11. */
const WSTF_COMMON = {
  status: "verified",
  source: BAMBERGER_VANECEK,
  easier: "lower",
  traffic: { lower: 8, upper: 11 },
  clamp: null,
  level: schoolGrade,
} as const;

const FORMULAS: FormulaDefinition[] = [
  {
    id: "fleschAmstad",
    title: { de: "Flesch (Amstad)", en: "Flesch (Amstad)" },
    status: "verified",
    source:
      "Amstad, Toni (1978): Wie verständlich sind unsere Zeitungen? Dissertation, Universität Zürich.",
    easier: "higher",
    // Ampel: grün ab 60, gelb 50 bis unter 60, rot unter 50
    traffic: { lower: 50, upper: 60 },
    clamp: { min: 0, max: 100 },
    compute: (s) => fleschAmstad(s.avgSentenceLength, s.avgSyllablesPerWord).unclampedValue,
    level: (value) => FLESCH_LEVELS[fleschBand(value)],
    describe: (s, r, f) => {
      const c = f.coefficient;
      return {
        formula: `${c(180)} − ASL − ${c(58.5)} × ASW`,
        substituted: `${c(180)} − ${f.number(s.avgSentenceLength, 1)} − ${c(58.5)} × ${f.number(s.avgSyllablesPerWord, 2)} = ${f.number(r.unclampedValue, 1)}`,
        note: r.unclampedValue !== r.value ? clampedNote(f.ui, f.number(r.value, 1)) : undefined,
      };
    },
  },
  {
    id: "wstf1",
    title: { de: "Wiener Sachtextformel 1", en: "Wiener Sachtextformel 1" },
    ...WSTF_COMMON,
    compute: (s) => {
      const { ms, sl, iw, es } = wstfInputs(s);
      return wienerSachtextformel1(ms, sl, iw, es).value;
    },
    describe: (s, r, f) => {
      const c = f.coefficient;
      const n = (v: number) => f.number(v, 1);
      const { ms, sl, iw, es } = wstfInputs(s);
      return {
        formula: `${c(0.1935)} × MS + ${c(0.1672)} × SL + ${c(0.1297)} × IW − ${c(0.0327)} × ES − ${c(0.875)}`,
        substituted: `${c(0.1935)} × ${n(ms)} + ${c(0.1672)} × ${n(sl)} + ${c(0.1297)} × ${n(iw)} − ${c(0.0327)} × ${n(es)} − ${c(0.875)} = ${n(r.value)}`,
      };
    },
  },
  {
    id: "wstf2",
    title: { de: "Wiener Sachtextformel 2", en: "Wiener Sachtextformel 2" },
    ...WSTF_COMMON,
    compute: (s) => {
      const { ms, sl, iw } = wstfInputs(s);
      return wienerSachtextformel2(ms, sl, iw).value;
    },
    describe: (s, r, f) => {
      const c = f.coefficient;
      const n = (v: number) => f.number(v, 1);
      const { ms, sl, iw } = wstfInputs(s);
      return {
        formula: `${c(0.2007)} × MS + ${c(0.1682)} × SL + ${c(0.1373)} × IW − ${c(2.779)}`,
        substituted: `${c(0.2007)} × ${n(ms)} + ${c(0.1682)} × ${n(sl)} + ${c(0.1373)} × ${n(iw)} − ${c(2.779)} = ${n(r.value)}`,
      };
    },
  },
  {
    id: "wstf3",
    title: { de: "Wiener Sachtextformel 3", en: "Wiener Sachtextformel 3" },
    ...WSTF_COMMON,
    compute: (s) => {
      const { ms, sl } = wstfInputs(s);
      return wienerSachtextformel3(ms, sl).value;
    },
    describe: (s, r, f) => {
      const c = f.coefficient;
      const n = (v: number) => f.number(v, 1);
      const { ms, sl } = wstfInputs(s);
      return {
        formula: `${c(0.2963)} × MS + ${c(0.1905)} × SL − ${c(1.1144)}`,
        substituted: `${c(0.2963)} × ${n(ms)} + ${c(0.1905)} × ${n(sl)} − ${c(1.1144)} = ${n(r.value)}`,
      };
    },
  },
  {
    id: "wstf4",
    title: { de: "Wiener Sachtextformel 4", en: "Wiener Sachtextformel 4" },
    ...WSTF_COMMON,
    compute: (s) => {
      const { ms, sl } = wstfInputs(s);
      return wienerSachtextformel4(ms, sl).value;
    },
    describe: (s, r, f) => {
      const c = f.coefficient;
      const n = (v: number) => f.number(v, 1);
      const { ms, sl } = wstfInputs(s);
      return {
        formula: `${c(0.2744)} × MS + ${c(0.2656)} × SL − ${c(1.693)}`,
        substituted: `${c(0.2744)} × ${n(ms)} + ${c(0.2656)} × ${n(sl)} − ${c(1.693)} = ${n(r.value)}`,
      };
    },
  },
  LIX_FORMULA,
];

export const de: LanguageProfile = {
  code: "de",
  name: { de: "Deutsch", en: "German" },
  countSyllables,

  text: {
    abbreviations: ABBREVIATIONS,
    apostrophe: "joins",
    sentenceStartChars: "",
    openingQuotes: "\"'„‚»«“‘",
    closingQuotes: "\"'»«“”‘’",
    ordinalDot: true,
  },

  formulas: FORMULAS,

  cards: [
    {
      kind: "formula",
      formula: "fleschAmstad",
      explanation: {
        de: "0–100, höher = leichter lesbar. Aus Satzlänge und Silben pro Wort.",
        en: "0–100, higher = easier to read. German adaptation of Flesch Reading Ease, based on sentence length and syllables per word.",
      },
    },
    {
      kind: "formula",
      formula: "wstf1",
      title: { de: "Wiener Sachtextformel", en: "Wiener Sachtextformel" },
      explanation: {
        de: "Ungefähre Schulstufe, für die der Text geeignet ist (4 = sehr leicht, 15 = sehr schwer).",
        en: "Approximate school grade the text suits (4 = very easy, 15 = very difficult). German formula.",
      },
    },
    LIX_CARD,
  ],

  formulaLegend: {
    de:
      "MS = Anteil Wörter mit ≥ 3 Silben, SL = ASL = Ø Wörter pro Satz, IW = Anteil Wörter mit > 6 Buchstaben, " +
      "ES = Anteil einsilbiger Wörter (jeweils in Prozent). Eingesetzte Werte sind gerundet. " +
      "WSTF 2–4 sind Varianten der Wiener Sachtextformel mit weniger Größen; maßgeblich ist WSTF 1.",
    en:
      "ASL = avg. words per sentence, ASW = avg. syllables per word, MS = share of words with ≥ 3 syllables, " +
      "SL = ASL, IW = share of words with > 6 letters, ES = share of one-syllable words (shares in percent). " +
      "Inserted values are rounded. WSTF 2–4 are variants of the Wiener Sachtextformel with fewer inputs; WSTF 1 is the main one.",
  },

  style: {
    fillerWords: FILLER_WORDS,
    nominalEndings: [
      "ung",
      "ungen",
      "heit",
      "heiten",
      "keit",
      "keiten",
      "ität",
      "itäten",
      "ion",
      "ionen",
      "ismus",
      "ismen",
      "nis",
      "nisse",
      "nissen",
    ],
    nominalMinLength: 5,
    nominalCapitalizedOnly: true,
    hasPassiveHint,
    explanations: {
      nominal: {
        de:
          "Substantive auf -ung, -heit, -keit, -ität, -ion, -ismus, -nis (auch im Plural). " +
          "Viele davon machen Texte oft abstrakt – manchmal ist ein Verb anschaulicher.",
        en:
          "Nouns ending in -ung, -heit, -keit, -ität, -ion, -ismus, -nis (also plural). " +
          "Many of them often make a text abstract – sometimes a verb is clearer.",
      },
      filler: {
        de:
          "Wörter wie „eigentlich“, „quasi“, „sozusagen“ (Liste in fillerWords.ts). " +
          "Oft verzichtbar, manchmal aber bewusst gesetzt.",
        en:
          "Words such as “eigentlich”, “quasi”, “sozusagen” (list in fillerWords.ts). " +
          "Often dispensable, but sometimes used on purpose.",
      },
      passive: {
        de:
          "Sätze mit einer Form von „werden“ und einem mutmaßlichen Partizip II („wird geprüft“). " +
          "Passiv ist nicht falsch – es verschweigt nur oft, wer handelt.",
        en:
          "Sentences with a form of “werden” and a likely past participle (“wird geprüft”). " +
          "The passive is not wrong – it just often hides who acts.",
      },
    },
  },
};
