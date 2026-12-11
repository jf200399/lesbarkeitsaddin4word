/*
 * Sprachprofil Englisch (ROADMAP-Sprachen.md, Phase 1).
 * Formeln mit Quellen in formulas.ts; Silbenzählung in syllables-en.ts.
 *
 * Ampel (Festlegung im Projekt, wie bei den deutschen Formeln):
 * - Flesch Reading Ease: grün ab 60, gelb 50 bis unter 60, rot unter 50
 * - Flesch-Kincaid Grade: grün unter 8, gelb 8 bis unter 11, rot ab 11
 * - LIX: wie Deutsch
 */

import {
  automatedReadabilityIndex,
  colemanLiau,
  fleschBand,
  fleschKincaidGrade,
  fleschReadingEase,
} from "../formulas";
import { countSyllablesEn } from "../syllables-en";
import { hasPassiveHintEn, PASSIVE_LISTS_EN } from "./en-passive";
import { FLESCH_LEVELS, LIX_CARD, LIX_FORMULA, clampedNote } from "./shared";
import type { FormulaDefinition, LanguageProfile, LocalizedText } from "./types";

/**
 * Abkürzungen (Zählregeln in tests/fixtures/en/README-en.md; die README ist die Mindestliste).
 * Jede Abkürzung der Liste wird einheitlich behandelt:
 * - Sie zählt in genau dieser Schreibweise (Groß-/Kleinschreibung zählt) als **ein** Wort.
 * - Ihr Punkt beendet keinen Satz.
 * - Ihre Silbenzahl ist fest: gesprochene Form, bei Buchstabenkürzeln die Buchstaben.
 * Als Buchstaben zählen nur die Buchstaben („U.S.“ = 2).
 *
 * Bekannte, hingenommene Grenze: Steht eine Abkürzung am Satzende („… on Main St. The next
 * day …“), wird der Satz nicht getrennt – der Punkt der Abkürzung ist zugleich Satzende,
 * und das lässt sich ohne Sprachverständnis nicht vom Normalfall („St. John“) unterscheiden.
 */
export const ABBREVIATION_WORDS_EN: ReadonlyMap<string, number> = new Map([
  // Mindestliste aus der README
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
  // weitere Abkürzungen
  ["Prof.", 3], // pro-fes-sor
  ["St.", 1], // saint / street
  ["Jr.", 3], // jun-ior
  ["Sr.", 2], // se-nior
  ["vs.", 2], // ver-sus
  ["U.K.", 2], // U-K (Buchstaben)
  ["cf.", 2], // c-f (Buchstaben)
  ["fig.", 2], // fig-ure
  ["vol.", 2], // vol-ume
  ["approx.", 5], // ap-prox-i-mate-ly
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

/** „rather than“ ist kein Füllwort. */
const FILLER_NOT_BEFORE_EN: ReadonlyMap<string, ReadonlySet<string>> = new Map([
  ["rather", new Set(["than"])],
]);

/** Mehrwort-Füller; sie zählen nicht nach einem Artikel oder Begleiter („a kind of tree“). */
const FILLER_PHRASES_EN: readonly (readonly string[])[] = [
  ["kind", "of"],
  ["sort", "of"],
];

const DETERMINERS_EN: ReadonlySet<string> = new Set([
  "a",
  "an",
  "the",
  "this",
  "that",
  "what",
  "which",
  "any",
  "some",
  "every",
  "each",
  "no",
  "another",
  "same",
  "my",
  "your",
  "his",
  "her",
  "its",
  "our",
  "their",
]);

/** Häufige Wörter mit Nominal-Endung, die keine Nominalisierung im Sinne von Behördenstil sind. */
const NOMINAL_EXCEPTIONS_EN: ReadonlySet<string> = new Set(
  [
    ["station", "stations"],
    ["question", "questions"],
    ["section", "sections"],
    ["mention", "mentions"],
    ["comment", "comments"],
    ["element", "elements"],
    ["segment", "segments"],
    ["moment", "moments"],
    ["apartment", "apartments"],
    ["department", "departments"],
    ["instrument", "instruments"],
    ["document", "documents"],
    ["balance", "balances"],
    ["distance", "distances"],
    ["instance", "instances"],
    ["finance", "finances"],
    ["science", "sciences"],
    ["sentence", "sentences"],
    ["evidence", "evidences"],
    ["audience", "audiences"],
    ["experience", "experiences"],
    ["business", "businesses"],
    ["witness", "witnesses"],
    ["quality", "qualities"],
    ["community", "communities"],
    ["university", "universities"],
    ["city", "cities"],
    ["activity", "activities"],
  ].flat()
);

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
  // Nur Details-Ansicht (keine Karte, keine Ampel): buchstabenbasierte Formeln
  {
    id: "colemanLiau",
    title: { de: "Coleman-Liau", en: "Coleman-Liau" },
    status: "verified",
    source:
      "Coleman, Meri; Liau, T. L. (1975): A computer readability formula designed for machine scoring. " +
      "Journal of Applied Psychology 60 (2), 283–284.",
    easier: "lower",
    traffic: null,
    clamp: null,
    compute: (s) => colemanLiau(s.letters, s.words, s.sentences),
    level: usGrade,
    describe: (s, r, f) => {
      const c = f.coefficient;
      const n = (v: number) => f.number(v, 1);
      return {
        formula: `${c(0.0588)} × L − ${c(0.296)} × S − ${c(15.8)}`,
        substituted: `${c(0.0588)} × ${n((s.letters * 100) / s.words)} − ${c(0.296)} × ${n((s.sentences * 100) / s.words)} − ${c(15.8)} = ${n(r.value)}`,
      };
    },
  },
  {
    id: "ari",
    title: { de: "ARI", en: "ARI" },
    status: "verified",
    source:
      "Senter, R. J.; Smith, E. A. (1967): Automated Readability Index. AMRL-TR-66-220, " +
      "Aerospace Medical Research Laboratories, Wright-Patterson AFB (Ohio).",
    easier: "lower",
    traffic: null,
    clamp: null,
    compute: (s) => automatedReadabilityIndex(s.letters, s.words, s.avgSentenceLength),
    level: usGrade,
    describe: (s, r, f) => {
      const c = f.coefficient;
      return {
        formula: `${c(4.71)} × BW + ${c(0.5)} × ASL − ${c(21.43)}`,
        substituted: `${c(4.71)} × ${f.number(s.letters / s.words, 2)} + ${c(0.5)} × ${f.number(s.avgSentenceLength, 1)} − ${c(21.43)} = ${f.number(r.value, 1)}`,
      };
    },
  },
];

export const en: LanguageProfile = {
  code: "en",
  name: { de: "Englisch", en: "English" },
  countSyllables: countSyllablesEn,

  text: {
    // Alle Abkürzungen stehen in abbreviationWords (ein Wort, kein Satzende, feste Silben).
    abbreviations: new Set(),
    // Nachgestellt (Aufzählungsende): beenden den Satz vor einem Großbuchstaben
    trailingAbbreviations: new Set(["etc."]),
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
      "z. B. „jumped“ = 1, „table“ = 2). Coleman-Liau: L = Buchstaben je 100 Wörter, " +
      "S = Sätze je 100 Wörter. ARI: BW = Ø Buchstaben pro Wort. Buchstaben ohne Ziffern. " +
      "Coleman-Liau und ARI ergeben eine ungefähre US-Klassenstufe. Eingesetzte Werte sind gerundet.",
    en:
      "ASL = avg. words per sentence, ASW = avg. syllables per word (spoken syllables, " +
      "e.g. “jumped” = 1, “table” = 2). Coleman-Liau: L = letters per 100 words, " +
      "S = sentences per 100 words. ARI: BW = avg. letters per word. Letters exclude digits. " +
      "Coleman-Liau and ARI give an approximate US school grade. Inserted values are rounded.",
  },

  style: {
    fillerWords: FILLER_WORDS_EN,
    fillerNotBefore: FILLER_NOT_BEFORE_EN,
    fillerPhrases: FILLER_PHRASES_EN,
    fillerPhrasesNotAfter: DETERMINERS_EN,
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
    nominalExceptions: NOMINAL_EXCEPTIONS_EN,
    nominalMinLength: 7,
    nominalCapitalizedOnly: false,
    passiveLists: PASSIVE_LISTS_EN,
    hasPassiveHint: hasPassiveHintEn,
    explanations: {
      nominal: {
        de:
          "Wörter ab 7 Buchstaben auf -tion, -sion, -ment, -ness, -ity, -ance, -ence (auch im Plural), " +
          "ohne häufige Alltagswörter wie „question“, „moment“, „experience“. Viele davon machen Texte oft abstrakt – manchmal ist ein Verb anschaulicher.",
        en:
          "Words of 7+ letters ending in -tion, -sion, -ment, -ness, -ity, -ance, -ence (also plural), " +
          "except common words such as “question”, “moment”, “experience”. Many of them often make a text abstract – sometimes a verb is clearer.",
      },
      filler: {
        de:
          "Wörter wie „actually“, „basically“, „really“, „very“, „kind of“ (Liste im englischen Sprachprofil; " +
          "nicht „rather than“, nicht „a kind of …“). " +
          "Oft verzichtbar, manchmal aber bewusst gesetzt.",
        en:
          "Words such as “actually”, “basically”, “really”, “very”, “kind of” (list in the English language profile; " +
          "not “rather than”, not “a kind of …”). " +
          "Often dispensable, but sometimes used on purpose.",
      },
      passive: {
        de:
          "Sätze mit einer Form von „be“ und direkt danach einem mutmaßlichen Partizip („was approved“, " +
          "„was quickly approved“; dazwischen nur „not“ oder Adverbien wie „already“). " +
          "Passiv ist nicht falsch – es verschweigt nur oft, wer handelt.",
        en:
          "Sentences with a form of “be” directly followed by a likely past participle (“was approved”, " +
          "“was quickly approved”; only “not” or adverbs such as “already” in between). " +
          "The passive is not wrong – it just often hides who acts.",
      },
    },
  },
};
