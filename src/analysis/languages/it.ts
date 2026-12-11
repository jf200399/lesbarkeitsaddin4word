/*
 * Sprachprofil Italienisch (ROADMAP-Sprachen.md, Phase 3).
 * Formeln mit Quellen in formulas.ts; Silbenzählung in syllables-it.ts;
 * Zählregeln der Fixtures in tests/fixtures/it/README.md.
 *
 * Ampel (Roadmap):
 * - Flesch-Vacca: grün ab 60, gelb 50 bis unter 60, rot unter 50 (wie Flesch)
 * - Gulpease (vorläufig, Interpretationsskala unverified): grün ab 60, gelb 40 bis unter 60, rot unter 40
 * - LIX: wie Deutsch
 */

import { type GulpeaseBand, fleschBand, fleschVacca, gulpease, gulpeaseBand } from "../formulas";
import { countSyllablesIt } from "../syllables-it";
import { hasPassiveHintIt, PASSIVE_LISTS_IT } from "./it-passive";
import { FLESCH_LEVELS, LIX_CARD, LIX_FORMULA, clampedNote } from "./shared";
import type { FormulaDefinition, LanguageProfile, LocalizedText } from "./types";

/**
 * Abkürzungen: zählen in genau dieser Schreibweise als **ein** Wort, ihr Punkt beendet keinen
 * Satz, ihre Silbenzahl ist fest (gesprochene Form). Die README der Fixtures ist die Mindestliste.
 * Silben immer nach der vollen Form („dott.“ = dot-to-re = 3, „sig.“ = si-gno-re = 3), auch wenn man
 * vor Namen oft die verkürzte Form spricht („dottor Rossi“, „signor Bianchi“) – bewusst einheitlich
 * wie in der README. Formen mit Punkt in der Mitte („dott.ssa“, „sig.ra“, „prof.ssa“) sind ein Token.
 * Nachgestellte Abkürzungen (ecc., siehe trailingAbbreviations) beenden den Satz vor einem
 * Großbuchstaben; vorangestellte (Titel, Anreden) nie – auch nicht am echten Satzende (bekannte Grenze).
 */
export const ABBREVIATION_WORDS_IT: ReadonlyMap<string, number> = new Map([
  // Mindestliste aus der README
  ["dott.", 3], // dot-to-re
  ["ecc.", 4], // ec-ce-te-ra
  // weitere Abkürzungen (bestätigt)
  ["Dott.", 3], // dot-to-re
  ["dott.ssa", 4], // dot-to-res-sa
  ["Dott.ssa", 4],
  ["sig.", 3], // si-gno-re
  ["Sig.", 3],
  ["sig.ra", 3], // si-gno-ra
  ["Sig.ra", 3],
  ["prof.", 4], // pro-fes-so-re
  ["Prof.", 4],
  ["prof.ssa", 5], // pro-fes-so-res-sa
  ["Prof.ssa", 5],
  ["avv.", 4], // av-vo-ca-to
  ["Avv.", 4],
  ["ing.", 4], // in-ge-gne-re
  ["Ing.", 4],
  ["arch.", 4], // ar-chi-tet-to
  ["pag.", 3], // pa-gi-na
  ["art.", 4], // ar-ti-co-lo
  ["cfr.", 3], // con-fron-ta
  ["es.", 3], // e-sem-pio
]);

/** Füllwörter (einzelne Wörter, ohne Groß-/Kleinschreibung) – Entwurf. */
export const FILLER_WORDS_IT: ReadonlySet<string> = new Set([
  "praticamente",
  "sostanzialmente",
  "fondamentalmente",
  "assolutamente",
  "decisamente",
  "letteralmente",
  "effettivamente",
  "ovviamente",
  "chiaramente",
  "semplicemente",
  "veramente",
  "davvero",
  "insomma",
  "diciamo",
  "appunto",
]);

/** Mehrwort-Füller – Entwurf. */
const FILLER_PHRASES_IT: readonly (readonly string[])[] = [
  ["in", "pratica"],
  ["di", "fatto"],
  ["per", "così", "dire"],
  ["in", "un", "certo", "senso"],
];

/** Häufige Wörter mit Nominal-Endung, die keine Nominalisierung im Sinne von Behördenstil sind. */
const NOMINAL_EXCEPTIONS_IT: ReadonlySet<string> = new Set(
  [
    ["stazione", "stazioni"],
    ["lezione", "lezioni"],
    ["colazione", "colazioni"],
    ["università"],
    ["comunità"],
    ["qualità"],
    ["società"],
    ["attività"],
    ["città"],
    ["momento", "momenti"],
    ["elemento", "elementi"],
    ["documento", "documenti"],
    ["argomento", "argomenti"],
    ["appartamento", "appartamenti"],
    ["strumento", "strumenti"],
    ["commento", "commenti"],
    ["esperienza", "esperienze"],
    ["scienza", "scienze"],
    ["distanza", "distanze"],
    ["stanza", "stanze"],
    ["televisione", "televisioni"],
    ["occasione", "occasioni"],
    ["nazione", "nazioni"],
    ["pensione", "pensioni"],
    ["pavimento", "pavimenti"],
    ["monumento", "monumenti"],
  ].flat()
);

const GULPEASE_LEVELS: Record<GulpeaseBand, LocalizedText> = {
  hardForHighSchool: {
    de: "schwer, auch mit höherer Schulbildung",
    en: "difficult, even with secondary education",
  },
  easyForHighSchool: {
    de: "verständlich mit höherer Schulbildung",
    en: "understandable with secondary education",
  },
  easyForMiddleSchool: {
    de: "verständlich mit Mittelschulbildung",
    en: "understandable with middle-school education",
  },
  easyForElementary: {
    de: "verständlich mit Grundschulbildung",
    en: "understandable with primary education",
  },
};

const FORMULAS: FormulaDefinition[] = [
  {
    id: "fleschVacca",
    title: { de: "Flesch-Vacca", en: "Flesch-Vacca" },
    status: "verified",
    source:
      "Franchina, Valerio; Vacca, Roberto (1986): Adaptation of Flesch readability index on a bilingual " +
      "text written by the same author both in Italian and English languages. Linguaggi 3, 47–49.",
    easier: "higher",
    // Ampel: grün ab 60, gelb 50 bis unter 60, rot unter 50
    traffic: { lower: 50, upper: 60 },
    clamp: { min: 0, max: 100 },
    compute: (s) => fleschVacca(s.avgSentenceLength, s.avgSyllablesPerWord),
    level: (value) => FLESCH_LEVELS[fleschBand(value)],
    describe: (s, r, f) => {
      const c = f.coefficient;
      return {
        formula: `${c(206)} − ${c(60)} × ASW − ASL`,
        substituted: `${c(206)} − ${c(60)} × ${f.number(s.avgSyllablesPerWord, 2)} − ${f.number(s.avgSentenceLength, 1)} = ${f.number(r.unclampedValue, 1)}`,
        note: r.unclampedValue !== r.value ? clampedNote(f.ui, f.number(r.value, 1)) : undefined,
      };
    },
  },
  {
    id: "gulpease",
    title: { de: "Gulpease", en: "Gulpease" },
    // Formel geprüft; die Interpretationsskala (Stufen, Ampel) ist noch unverified:
    // unter der Karte „Einordnung und Ampel vorläufig“, die Ampelfarbe bleibt.
    status: "verified",
    ratingStatus: "unverified",
    source:
      "Lucisano, Pietro; Piemontese, Maria Emanuela (1988): GULPEASE: una formula per la predizione " +
      "della difficoltà dei testi in lingua italiana. Scuola e città 39 (3), 110–124.",
    easier: "higher",
    // Ampel (vorläufig): grün ab 60, gelb 40 bis unter 60, rot unter 40
    traffic: { lower: 40, upper: 60 },
    clamp: { min: 0, max: 100 },
    compute: (s) => gulpease(s.sentences, s.words, s.letters),
    level: (value) => GULPEASE_LEVELS[gulpeaseBand(value)],
    describe: (s, r, f) => {
      const c = f.coefficient;
      const isDe = f.ui === "de";
      return {
        formula: isDe
          ? `${c(89)} + (${c(300)} × Sätze − ${c(10)} × Buchstaben) / Wörter`
          : `${c(89)} + (${c(300)} × sentences − ${c(10)} × letters) / words`,
        substituted: `${c(89)} + (${c(300)} × ${s.sentences} − ${c(10)} × ${s.letters}) / ${s.words} = ${f.number(r.unclampedValue, 1)}`,
        note: r.unclampedValue !== r.value ? clampedNote(f.ui, f.number(r.value, 1)) : undefined,
      };
    },
  },
  LIX_FORMULA,
];

export const it: LanguageProfile = {
  code: "it",
  name: { de: "Italienisch", en: "Italian" },
  countSyllables: countSyllablesIt,

  text: {
    // Alle Abkürzungen stehen in abbreviationWords (ein Wort, kein Satzende, feste Silben).
    abbreviations: new Set(),
    // Nachgestellt (Aufzählungsende): beenden den Satz vor einem Großbuchstaben
    trailingAbbreviations: new Set(["ecc."]),
    abbreviationWords: ABBREVIATION_WORDS_IT,
    // Elision trennt: „L'acqua“ = „L'“ + „acqua“, „dell'amministrazione“ = „dell'“ + „amministrazione“
    apostrophe: "splits",
    sentenceStartChars: "",
    openingQuotes: '"«“‘',
    closingQuotes: '"»”’',
    ordinalDot: false,
  },

  formulas: FORMULAS,

  cards: [
    {
      kind: "formula",
      formula: "fleschVacca",
      explanation: {
        de: "0–100, höher = leichter lesbar. Italienische Anpassung von Flesch, aus Satzlänge und Silben pro Wort.",
        en: "0–100, higher = easier to read. Italian adaptation of Flesch, based on sentence length and syllables per word.",
      },
    },
    {
      kind: "formula",
      formula: "gulpease",
      explanation: {
        de: "0–100, höher = leichter lesbar. Aus Satz- und Wortlänge in Buchstaben (ohne Silben), Einordnung nach Schulbildung der Leser. Gedacht für Textproben ab 100 Wörtern.",
        en: "0–100, higher = easier to read. Based on sentence and word length in letters (no syllables), rated by the readers' education level. Intended for samples of 100 words or more.",
      },
    },
    LIX_CARD,
  ],

  // Gulpease ist für Textproben ab 100 Wörtern gedacht – der Hinweis bei kurzen Texten gilt hier besonders.
  shortTextNote: {
    de: "Gulpease ist für Textproben ab 100 Wörtern gedacht.",
    en: "Gulpease is intended for samples of 100 words or more.",
  },

  formulaLegend: {
    de:
      "ASL = Ø Wörter pro Satz, ASW = Ø Silben pro Wort. Buchstaben ohne Apostrophe und Ziffern; " +
      "elidierte Formen („l'“, „dell'“) zählen als eigene Wörter. Eingesetzte Werte sind gerundet.",
    en:
      "ASL = avg. words per sentence, ASW = avg. syllables per word. Letters exclude apostrophes and digits; " +
      "elided forms (“l'”, “dell'”) count as separate words. Inserted values are rounded.",
  },

  style: {
    fillerWords: FILLER_WORDS_IT,
    fillerPhrases: FILLER_PHRASES_IT,
    nominalEndings: [
      "zione",
      "zioni",
      "sione",
      "sioni",
      "mento",
      "menti",
      "ità",
      "ezza",
      "ezze",
      "anza",
      "anze",
      "enza",
      "enze",
    ],
    nominalExceptions: NOMINAL_EXCEPTIONS_IT,
    nominalMinLength: 7,
    nominalCapitalizedOnly: false,
    passiveLists: PASSIVE_LISTS_IT,
    hasPassiveHint: hasPassiveHintIt,
    explanations: {
      nominal: {
        de:
          "Wörter ab 7 Buchstaben auf -zione, -sione, -mento, -ità, -ezza, -anza, -enza (auch im Plural), " +
          "ohne häufige Alltagswörter wie „stazione“, „momento“, „esperienza“. Viele davon machen Texte oft " +
          "abstrakt – manchmal ist ein Verb anschaulicher.",
        en:
          "Words of 7+ letters ending in -zione, -sione, -mento, -ità, -ezza, -anza, -enza (also plural), " +
          "except common words such as “stazione”, “momento”, “esperienza”. Many of them often make a text " +
          "abstract – sometimes a verb is clearer.",
      },
      filler: {
        de:
          "Wörter wie „praticamente“, „sostanzialmente“, „in pratica“ (Liste im italienischen Sprachprofil). " +
          "Oft verzichtbar, manchmal aber bewusst gesetzt.",
        en:
          "Words such as “praticamente”, “sostanzialmente”, “in pratica” (list in the Italian language profile). " +
          "Often dispensable, but sometimes used on purpose.",
      },
      passive: {
        de:
          "Sätze mit einer Form von „essere“ oder „venire“ und direkt danach einem mutmaßlichen Partizip " +
          "(„è approvato“, „viene controllato“). Passiv ist nicht falsch – es verschweigt nur oft, wer handelt.",
        en:
          "Sentences with a form of “essere” or “venire” directly followed by a likely past participle " +
          "(“è approvato”, “viene controllato”). The passive is not wrong – it just often hides who acts.",
      },
    },
    // Italienisch nutzt das Passiv mit „si“ häufig; die Heuristik erkennt es nicht (Werte eher zu niedrig).
    passiveNote: {
      de: "Passiv mit si wird nicht erkannt.",
      en: "Passive with si is not detected.",
    },
  },
};
