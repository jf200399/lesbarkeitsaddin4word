/*
 * Sprachprofil Tschechisch (ROADMAP-Sprachen.md, Phase 8).
 * Formeln mit Quellen in formulas.ts; Silbenzählung in syllables-cs.ts;
 * Zählregeln der Fixtures in tests/fixtures/cs/README.md.
 *
 * Karten: Flesch (Bendová), Hinweis statt Klassenstufe, LIX.
 * Ampel:
 * - Flesch (Bendová): grün ab 60, gelb 50 bis unter 60, rot unter 50 (wie Flesch, Roadmap)
 * - LIX: wie Deutsch
 */

import { fleschBand, fleschBendova } from "../formulas";
import { countSyllablesCs } from "../syllables-cs";
import { hasPassiveHintCs, PASSIVE_LISTS_CS } from "./cs-passive";
import { FLESCH_LEVELS, LIX_CARD, LIX_FORMULA, clampedNote } from "./shared";
import type { FormulaDefinition, LanguageProfile } from "./types";

/**
 * Abkürzungen: zählen in genau dieser Schreibweise als **ein** Wort, ihr Punkt beendet keinen
 * Satz, ihre Silbenzahl ist fest (gesprochene, volle Form). Die README der Fixtures ist die Mindestliste.
 * Nachgestellte Abkürzungen (atd., apod., aj., siehe trailingAbbreviations) beenden den Satz vor einem
 * Großbuchstaben; vorangestellte (Titel, Anreden) nie – auch nicht am echten Satzende (bekannte Grenze).
 */
export const ABBREVIATION_WORDS_CS: ReadonlyMap<string, number> = new Map([
  // Mindestliste aus der README
  ["tzv.", 4], // tak-zva-né
  ["např.", 3], // na-pří-klad
  // weitere Abkürzungen (bestätigt; Silben der gesprochenen Langform)
  ["Např.", 3],
  ["tj.", 2], // to je
  ["atd.", 4], // a tak dá-le
  ["apod.", 4], // a po-dob-ně
  ["aj.", 3], // a ji-né
  ["resp.", 4], // re-spek-ti-ve
  ["mj.", 4], // mi-mo ji-né
  ["popř.", 4], // po-pří-pa-dě
  ["příp.", 3], // pří-pad-ně
  ["č.", 2], // čís-lo
  ["str.", 2], // stra-na
  ["ul.", 3], // u-li-ce
  ["nám.", 3], // ná-měs-tí
  ["tel.", 3], // te-le-fon
  ["tis.", 2], // ti-síc
  ["mil.", 4], // mi-li-o-nů
  ["mld.", 3], // mi-li-ard
  ["cca", 2], // cir-ka
  ["Kč", 4], // ko-run čes-kých
  ["prof.", 3], // pro-fe-sor
  ["doc.", 2], // do-cent
  // großgeschrieben am Satzanfang
  ["Prof.", 3],
  ["Doc.", 2],
  ["Ing.", 3], // in-že-nýr
  ["Mgr.", 3], // ma-gi-str
  ["Bc.", 3], // ba-ka-lář
  ["MUDr.", 2], // dok-tor
  ["JUDr.", 2], // dok-tor
  ["PhDr.", 2], // dok-tor
]);

/** Füllwörter (einzelne Wörter, ohne Groß-/Kleinschreibung); geprüft. */
export const FILLER_WORDS_CS: ReadonlySet<string> = new Set([
  "vlastně",
  "opravdu",
  "skutečně",
  "prostě",
  "naprosto",
  "totálně",
  "absolutně",
  "doslova",
  "prakticky",
  "samozřejmě",
  "jaksi",
  "takříkajíc",
  "zkrátka",
]);

/** Füllwörter aus mehreren Wörtern (kleingeschrieben); zählen als ein Füllwort. */
const FILLER_PHRASES_CS: readonly (readonly string[])[] = [
  ["v", "podstatě"],
  ["v", "zásadě"],
  ["de", "facto"],
  ["tak", "nějak"],
  ["tak", "říkajíc"],
];

/** Häufige Wörter mit Nominal-Endung, die keine Nominalisierung im Sinne von Behördenstil sind. */
const NOMINAL_EXCEPTIONS_CS: ReadonlySet<string> = new Set([
  ...nounForms("starost", ["", "i", "í", "em", "ech", "mi"]),
  ...nounForms("minulost", ["", "i", "í"]),
  ...nounForms("budoucnost", ["", "i", "í"]),
  ...nounForms("přítomnost", ["", "i", "í"]),
  ...nounForms("mladost", ["", "i", "í"]),
  ...nounForms("povolání", ["", "m", "ch", "mi"]),
  ...nounForms("bydlení", ["", "m"]),
  ...nounForms("zaměstnání", ["", "m", "ch", "mi"]),
  ...nounForms("vzdělání", ["", "m", "ch", "mi"]),
  ...nounForms("umění", ["", "m", "ch", "mi"]),
  ...nounForms("místnost", ["", "i", "í", "em", "ech", "mi"]),
  ...nounForms("radost", ["", "i", "í", "em", "ech", "mi"]),
  ...nounForms("společnost", ["", "i", "í", "em", "ech", "mi"]),
  ...nounForms("situac", ["e", "i", "í", "ím", "ích", "emi"]),
  ...nounForms("organizac", ["e", "i", "í", "ím", "ích", "emi"]),
]);

function nounForms(stem: string, endings: string[]): string[] {
  return endings.map((e) => stem + e);
}

const FORMULAS: FormulaDefinition[] = [
  {
    id: "fleschBendova",
    title: { de: "Flesch (Bendová)", en: "Flesch (Bendová)" },
    status: "verified",
    source:
      "Bendová, Klára; Cinková, Silvie (2021): Adaptation of Classic Readability Metrics to Czech. " +
      "In: Text, Speech, and Dialogue (TSD 2021), LNCS 12848, Springer, S. 159–171.",
    easier: "higher",
    // Ampel: grün ab 60, gelb 50 bis unter 60, rot unter 50 (wie Flesch)
    traffic: { lower: 50, upper: 60 },
    clamp: { min: 0, max: 100 },
    compute: (s) => fleschBendova(s.avgSentenceLength, s.avgSyllablesPerWord),
    level: (value) => FLESCH_LEVELS[fleschBand(value)],
    describe: (s, r, f) => {
      const c = f.coefficient;
      return {
        formula: `${c(206.835)} − ${c(1.388)} × ASL − ${c(65.09)} × ASW`,
        substituted: `${c(206.835)} − ${c(1.388)} × ${f.number(s.avgSentenceLength, 1)} − ${c(65.09)} × ${f.number(s.avgSyllablesPerWord, 2)} = ${f.number(r.unclampedValue, 1)}`,
        note: r.unclampedValue !== r.value ? clampedNote(f.ui, f.number(r.value, 1)) : undefined,
      };
    },
  },
  LIX_FORMULA,
];

export const cs: LanguageProfile = {
  code: "cs",
  name: { de: "Tschechisch", en: "Czech" },
  countSyllables: countSyllablesCs,

  text: {
    // Alle Abkürzungen stehen in abbreviationWords (ein Wort, kein Satzende, feste Silben).
    abbreviations: new Set(),
    // Nachgestellt (Aufzählungsende): beenden den Satz vor einem Großbuchstaben
    trailingAbbreviations: new Set(["atd.", "apod.", "aj."]),
    abbreviationWords: ABBREVIATION_WORDS_CS,
    apostrophe: "joins",
    sentenceStartChars: "",
    // „…“, ‚…‘ und »…«
    openingQuotes: '"„‚»',
    closingQuotes: '"“‘«',
    // Keine Ordnungszahl-Regel nötig (wie Polnisch): „Zahl + Punkt“ beendet den Satz nur vor
    // einem Großbuchstaben; „28. října“ (Monatsnamen klein) bleibt ein Satz.
    ordinalDot: false,
  },

  formulas: FORMULAS,

  cards: [
    {
      kind: "formula",
      formula: "fleschBendova",
      explanation: {
        de: "0–100, höher = leichter lesbar. Tschechische Anpassung von Flesch, aus Satzlänge und Silben pro Wort.",
        en: "0–100, higher = easier to read. Czech adaptation of Flesch, based on sentence length and syllables per word.",
      },
    },
    {
      kind: "hint",
      id: "schoolGradeCs",
      title: { de: "Schulstufe", en: "School grade" },
      text: {
        de:
          "Für Tschechisch gibt es keine einfache, anerkannte Formel, die eine Schulstufe angibt. " +
          "Deshalb gibt es hier keinen Wert.",
        en:
          "There is no simple, established formula giving a school grade for Czech. " +
          "So there is no value here.",
      },
    },
    LIX_CARD,
  ],

  formulaLegend: {
    de:
      "ASL = Ø Wörter pro Satz, ASW = Ø Silben pro Wort. Silbisches r/l zählt als Silbe (vlk = 1, " +
      "Brno = 2); Präpositionen ohne Vokal (v, k, s, z) zählen als Wort mit 0 Silben. Eingesetzte Werte sind gerundet.",
    en:
      "ASL = avg. words per sentence, ASW = avg. syllables per word. Syllabic r/l counts as a syllable (vlk = 1, " +
      "Brno = 2); prepositions without a vowel (v, k, s, z) count as words with 0 syllables. Inserted values are rounded.",
  },

  style: {
    fillerWords: FILLER_WORDS_CS,
    fillerPhrases: FILLER_PHRASES_CS,
    nominalEndings: [
      // Verbalsubstantive auf -ání/-ení (alle Fälle)
      "ání",
      "áním",
      "áních",
      "áními",
      "ení",
      "ením",
      "eních",
      "eními",
      // -ost
      "ost",
      "osti",
      "ostí",
      "ostem",
      "ostech",
      "ostmi",
      // -ace
      "ace",
      "aci",
      "ací",
      "acím",
      "acích",
      "acemi",
      // -ismus
      "ismus",
      "ismu",
      "ismem",
      "ismy",
      "ismů",
      "ismech",
    ],
    nominalExceptions: NOMINAL_EXCEPTIONS_CS,
    nominalMinLength: 7,
    nominalCapitalizedOnly: false,
    passiveLists: PASSIVE_LISTS_CS,
    hasPassiveHint: hasPassiveHintCs,
    explanations: {
      nominal: {
        de:
          "Wörter ab 7 Buchstaben auf -ání, -ení, -ost, -ace, -ismus (in allen Fällen), " +
          "ohne Alltagswörter wie „starost“, „budoucnost“, „povolání“. Viele davon machen Texte oft " +
          "abstrakt – manchmal ist ein Verb anschaulicher.",
        en:
          "Words of 7+ letters ending in -ání, -ení, -ost, -ace, -ismus (all cases), " +
          "except everyday words such as “starost”, “budoucnost”, “povolání”. Many of them often make a text " +
          "abstract – sometimes a verb is clearer.",
      },
      filler: {
        de:
          "Wörter wie „vlastně“, „prostě“, „v podstatě“ (Liste im tschechischen Sprachprofil). " +
          "Oft verzichtbar, manchmal aber bewusst gesetzt.",
        en:
          "Words such as “vlastně”, “prostě”, “v podstatě” (list in the Czech language profile). " +
          "Often dispensable, but sometimes used on purpose.",
      },
      passive: {
        de:
          "Sätze mit einer Form von „být“ und direkt danach einem mutmaßlichen Passivpartizip " +
          "(„byl schválen“, „je zakázáno“). Passiv ist nicht falsch – es verschweigt nur oft, wer handelt.",
        en:
          "Sentences with a form of “být” directly followed by a likely passive participle " +
          "(“byl schválen”, “je zakázáno”). The passive is not wrong – it just often hides who acts.",
      },
    },
    passiveNote: {
      de: "Passiv mit se wird nicht erkannt.",
      en: "Passive with se is not detected.",
    },
  },
};
