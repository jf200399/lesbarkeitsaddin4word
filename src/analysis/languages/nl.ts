/*
 * Sprachprofil Niederländisch (ROADMAP-Sprachen.md, Phase 4).
 * Formeln mit Quellen in formulas.ts; Silbenzählung in syllables-nl.ts;
 * Zählregeln der Fixtures in tests/fixtures/nl/README.md.
 *
 * Ampel:
 * - Flesch-Douma: grün ab 60, gelb 45 bis unter 60, rot unter 45 (passend zu Doumas Skala)
 * - Brouwer: keine Ampel, keine Einordnung (nur Details-Ansicht)
 * - LIX: wie Deutsch
 */

import { type DoumaBand, brouwer, doumaBand, fleschDouma } from "../formulas";
import { countSyllablesNl } from "../syllables-nl";
import { CLAUSE_CONJUNCTIONS_NL, hasPassiveHintNl, PASSIVE_LISTS_NL } from "./nl-passive";
import { LIX_CARD, LIX_FORMULA, clampedNote } from "./shared";
import type { FormulaDefinition, LanguageProfile, LocalizedText } from "./types";

/**
 * Abkürzungen: zählen in genau dieser Schreibweise als **ein** Wort, ihr Punkt beendet keinen
 * Satz, ihre Silbenzahl ist fest (gesprochene, volle Form). Die README der Fixtures ist die Mindestliste.
 * Nachgestellte Abkürzungen (enz., siehe trailingAbbreviations) beenden den Satz vor einem
 * Großbuchstaben; vorangestellte (Titel, Anreden) nie – auch nicht am echten Satzende (bekannte Grenze).
 */
export const ABBREVIATION_WORDS_NL: ReadonlyMap<string, number> = new Map([
  // Mindestliste aus der README
  ["dr.", 2], // dok-ter
  ["bijv.", 3], // bij-voor-beeld
  // weitere Abkürzungen (bestätigt); mehrteilige Kürzel = 1 Wort, Silben der gesprochenen Langform
  ["Dr.", 2], // dok-ter
  ["Bijv.", 3],
  ["bv.", 3], // bij-voor-beeld
  ["enz.", 3], // en-zo-voort
  ["o.a.", 5], // on-der an-de-re
  ["d.w.z.", 4], // dat wil zeg-gen
  ["m.a.w.", 6], // met an-de-re woor-den
  ["i.p.v.", 3], // in plaats van
  ["t.o.v.", 5], // ten op-zich-te van
  ["m.b.t.", 5], // met be-trek-king tot
  ["blz.", 3], // blad-zij-de
  ["nr.", 2], // num-mer
  ["ca.", 2], // cir-ca
  ["evt.", 4], // e-ven-tu-eel
  ["vgl.", 3], // ver-ge-lijk
  ["prof.", 3], // pro-fes-sor
  ["Prof.", 3],
  ["mevr.", 2], // me-vrouw
  ["Mevr.", 2],
  ["dhr.", 2], // de heer
  ["Dhr.", 2],
]);

/** Füllwörter (einzelne Wörter, ohne Groß-/Kleinschreibung). */
export const FILLER_WORDS_NL: ReadonlySet<string> = new Set([
  "eigenlijk",
  "feitelijk",
  "gewoon",
  "natuurlijk",
  "uiteraard",
  "absoluut",
  "letterlijk",
  "werkelijk",
  "ontzettend",
  "enorm",
  "hartstikke",
  "nogal",
  "simpelweg",
  "zogezegd",
  "praktisch",
]);

/**
 * Viele Füllwörter sind zugleich Adjektive („een natuurlijk product“, „een enorm huis“,
 * „geen absoluut minimum“): direkt nach „een“ oder „geen“ zählen sie nicht.
 */
const FILLER_WORDS_NOT_AFTER_NL: ReadonlySet<string> = new Set(["een", "geen"]);

/** „op zich nemen“ = übernehmen: „op zich“ zählt nicht, wenn eine Form von „nemen“ im Satz steht. */
const FILLER_PHRASES_NOT_IN_SENTENCE_WITH_NL: ReadonlyMap<string, ReadonlySet<string>> = new Map([
  ["op zich", new Set(["neem", "neemt", "nemen", "nam", "namen", "genomen"])],
]);

/** Mehrwort-Füller. */
const FILLER_PHRASES_NL: readonly (readonly string[])[] = [
  ["in", "principe"],
  ["in", "feite"],
  ["als", "het", "ware"],
  ["op", "zich"],
];

/** Häufige Wörter mit Nominal-Endung, die keine Nominalisierung im Sinne von Behördenstil sind. */
const NOMINAL_EXCEPTIONS_NL: ReadonlySet<string> = new Set(
  [
    ["koning", "koningen"],
    ["woning", "woningen"],
    ["leerling", "leerlingen"],
    ["tekening", "tekeningen"],
    ["overheid", "overheden"],
    ["gelegenheid", "gelegenheden"],
    ["waarheid"],
    ["gezondheid"],
    ["vakantie", "vakanties"],
    ["politie"],
    ["universiteit", "universiteiten"],
    ["kwaliteit", "kwaliteiten"],
    ["activiteit", "activiteiten"],
    ["geschiedenis", "geschiedenissen"],
    ["gevangenis", "gevangenissen"],
    ["begrafenis", "begrafenissen"],
    ["regering", "regeringen"],
    ["rekening", "rekeningen"],
    ["richting", "richtingen"],
    ["afdeling", "afdelingen"],
    ["vergadering", "vergaderingen"],
    ["kleding", "kledingen"],
    ["omgeving", "omgevingen"],
    ["verzekering", "verzekeringen"],
    ["opleiding", "opleidingen"],
    ["ervaring", "ervaringen"],
  ].flat()
);

const DOUMA_LEVELS: Record<DoumaBand, LocalizedText> = {
  veryDifficult: { de: "sehr schwer (Universität)", en: "very difficult (university)" },
  difficult: { de: "schwer", en: "difficult" },
  fairlyDifficult: { de: "ziemlich schwer", en: "fairly difficult" },
  normal: { de: "normal", en: "normal" },
  fairlyEasy: { de: "ziemlich leicht", en: "fairly easy" },
  easy: { de: "leicht", en: "easy" },
  veryEasy: { de: "sehr leicht", en: "very easy" },
};

/** Brouwer hat keine belegte Einordnung, nur die Leserichtung der Skala. */
const BROUWER_SCALE: LocalizedText = {
  de: "0–100, höher = leichter",
  en: "0–100, higher = easier",
};

const FORMULAS: FormulaDefinition[] = [
  {
    id: "fleschDouma",
    title: { de: "Flesch-Douma", en: "Flesch-Douma" },
    status: "verified",
    source:
      "Douma, W. H. (1960): De leesbaarheid van landbouwbladen. Bulletin 17, Afdeling Sociologie en " +
      "Sociografie, Landbouwhogeschool Wageningen. Skala: Douma, Onze Taal 1977 (DBNL).",
    easier: "higher",
    // Ampel: grün ab 60, gelb 45 bis unter 60, rot unter 45
    traffic: { lower: 45, upper: 60 },
    clamp: { min: 0, max: 100 },
    compute: (s) => fleschDouma(s.avgSentenceLength, s.avgSyllablesPerWord),
    level: (value) => DOUMA_LEVELS[doumaBand(value)],
    describe: (s, r, f) => {
      const c = f.coefficient;
      return {
        formula: `${c(206.84)} − ${c(0.93)} × ASL − ${c(77)} × ASW`,
        substituted: `${c(206.84)} − ${c(0.93)} × ${f.number(s.avgSentenceLength, 1)} − ${c(77)} × ${f.number(s.avgSyllablesPerWord, 2)} = ${f.number(r.unclampedValue, 1)}`,
        note: r.unclampedValue !== r.value ? clampedNote(f.ui, f.number(r.value, 1)) : undefined,
      };
    },
  },
  LIX_FORMULA,
  // Nur Details-Ansicht (keine Karte, keine Ampel, keine Einordnung)
  {
    id: "brouwer",
    title: { de: "Leesindex Brouwer", en: "Brouwer reading index" },
    status: "verified",
    source:
      "Brouwer, R. H. M. (1963): Onderzoek naar de leesmoeilijkheden van Nederlands proza. " +
      "Pedagogische Studiën 40, 454–464.",
    easier: "higher",
    traffic: null,
    clamp: { min: 0, max: 100 },
    compute: (s) => brouwer(s.avgSentenceLength, s.avgSyllablesPerWord),
    level: () => BROUWER_SCALE,
    describe: (s, r, f) => {
      const c = f.coefficient;
      const scale = BROUWER_SCALE[f.ui];
      const clamped = r.unclampedValue !== r.value ? clampedNote(f.ui, f.number(r.value, 1)) : "";
      return {
        formula: `${c(195)} − ${c(2)} × ASL − ${c(67)} × ASW`,
        substituted: `${c(195)} − ${c(2)} × ${f.number(s.avgSentenceLength, 1)} − ${c(67)} × ${f.number(s.avgSyllablesPerWord, 2)} = ${f.number(r.unclampedValue, 1)}`,
        note: clamped ? `${scale}. ${clamped}` : `${scale}.`,
      };
    },
  },
];

export const nl: LanguageProfile = {
  code: "nl",
  name: { de: "Niederländisch", en: "Dutch" },
  countSyllables: countSyllablesNl,

  text: {
    // Alle Abkürzungen stehen in abbreviationWords (ein Wort, kein Satzende, feste Silben).
    abbreviations: new Set(),
    // Nachgestellt (Aufzählungsende): beenden den Satz vor einem Großbuchstaben
    trailingAbbreviations: new Set(["enz."]),
    abbreviationWords: ABBREVIATION_WORDS_NL,
    // Apostroph gehört zum Wort: auto's, foto's
    apostrophe: "joins",
    sentenceStartChars: "",
    openingQuotes: "\"'„“‘",
    closingQuotes: "\"'”’",
    ordinalDot: false,
  },

  formulas: FORMULAS,

  cards: [
    {
      kind: "formula",
      formula: "fleschDouma",
      explanation: {
        de: "0–100, höher = leichter lesbar. Niederländische Anpassung von Flesch, aus Satzlänge und Silben pro Wort.",
        en: "0–100, higher = easier to read. Dutch adaptation of Flesch, based on sentence length and syllables per word.",
      },
    },
    {
      kind: "hint",
      id: "schoolGradeNl",
      title: { de: "Schulstufe", en: "School grade" },
      text: {
        de:
          "Niederländische Schulstufen-Formeln wie CLIB (Staphorsius) brauchen Listen mit " +
          "Worthäufigkeiten, die das Add-in nicht enthält. Deshalb gibt es hier keinen Wert.",
        en:
          "Dutch school-grade formulas such as CLIB (Staphorsius) need word-frequency lists " +
          "that the add-in does not include. So there is no value here.",
      },
    },
    LIX_CARD,
  ],

  formulaLegend: {
    de:
      "ASL = Ø Wörter pro Satz, ASW = Ø Silben pro Wort. Buchstaben ohne Apostrophe und Ziffern. " +
      "Eingesetzte Werte sind gerundet.",
    en:
      "ASL = avg. words per sentence, ASW = avg. syllables per word. Letters exclude apostrophes " +
      "and digits. Inserted values are rounded.",
  },

  style: {
    fillerWords: FILLER_WORDS_NL,
    fillerPhrases: FILLER_PHRASES_NL,
    fillerWordsNotAfter: FILLER_WORDS_NOT_AFTER_NL,
    fillerPhrasesNotInSentenceWith: FILLER_PHRASES_NOT_IN_SENTENCE_WITH_NL,
    nominalEndings: [
      "ing",
      "ingen",
      "heid",
      "heden",
      "tie",
      "ties",
      "teit",
      "teiten",
      "isme",
      "ismen",
      "nis",
      "nissen",
    ],
    nominalExceptions: NOMINAL_EXCEPTIONS_NL,
    nominalMinLength: 7,
    nominalCapitalizedOnly: false,
    passiveLists: PASSIVE_LISTS_NL,
    hasPassiveHint: hasPassiveHintNl,
    // Hilfsverb und Partizip müssen im selben Teilsatz stehen
    passiveClauseConjunctions: CLAUSE_CONJUNCTIONS_NL,
    explanations: {
      nominal: {
        de:
          "Wörter ab 7 Buchstaben auf -ing, -heid, -tie, -teit, -isme, -nis (auch im Plural), " +
          "ohne häufige Alltagswörter wie „woning“, „overheid“, „vakantie“. Viele davon machen Texte oft " +
          "abstrakt – manchmal ist ein Verb anschaulicher.",
        en:
          "Words of 7+ letters ending in -ing, -heid, -tie, -teit, -isme, -nis (also plural), " +
          "except common words such as “woning”, “overheid”, “vakantie”. Many of them often make a text " +
          "abstract – sometimes a verb is clearer.",
      },
      filler: {
        de:
          "Wörter wie „eigenlijk“, „gewoon“, „in principe“ (Liste im niederländischen Sprachprofil). " +
          "Oft verzichtbar, manchmal aber bewusst gesetzt.",
        en:
          "Words such as “eigenlijk”, “gewoon”, “in principe” (list in the Dutch language profile). " +
          "Often dispensable, but sometimes used on purpose.",
      },
      passive: {
        de:
          "Sätze mit einer Form von „worden“ oder „zijn“ und einem mutmaßlichen Partizip " +
          "(„wordt aangepast“, „is gebouwd“). Passiv ist nicht falsch – es verschweigt nur oft, wer handelt.",
        en:
          "Sentences with a form of “worden” or “zijn” and a likely past participle " +
          "(“wordt aangepast”, “is gebouwd”). The passive is not wrong – it just often hides who acts.",
      },
    },
  },
};
