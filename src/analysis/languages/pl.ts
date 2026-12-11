/*
 * Sprachprofil Polnisch (ROADMAP-Sprachen.md, Phase 7).
 * Formeln mit Quellen in formulas.ts; Silbenzählung in syllables-pl.ts;
 * Zählregeln der Fixtures in tests/fixtures/pl/README.md.
 *
 * Karten: Hinweis statt Flesch (keine etablierte Anpassung), FOG-PL, LIX.
 * Ampel:
 * - FOG-PL: grün unter 11, gelb 11 bis unter 13, rot ab 13 (polnische Empfehlung für öffentliche
 *   Kommunikation: FOG 9–10; abweichend von WSTF und Flesch-Kincaid)
 * - LIX: wie Deutsch
 */

import { type FogPlBand, fogPl, fogPlBand } from "../formulas";
import { countSyllablesPl } from "../syllables-pl";
import { hasImpersonalHintPl, hasPassiveHintPl, PASSIVE_LISTS_PL } from "./pl-passive";
import { LIX_CARD, LIX_FORMULA } from "./shared";
import type { FormulaDefinition, LanguageProfile, LocalizedText } from "./types";

/**
 * Abkürzungen: zählen in genau dieser Schreibweise als **ein** Wort, ihr Punkt beendet keinen
 * Satz, ihre Silbenzahl ist fest (gesprochene, volle Form). Die README der Fixtures ist die Mindestliste.
 * Polnische Kürzel, die mit dem letzten Buchstaben des Wortes enden, stehen ohne Punkt (dr, mgr, nr).
 * Nachgestellte Abkürzungen (itd., itp., siehe trailingAbbreviations) beenden den Satz vor einem
 * Großbuchstaben; vorangestellte (Titel, Anreden) nie – auch nicht am echten Satzende (bekannte Grenze).
 */
export const ABBREVIATION_WORDS_PL: ReadonlyMap<string, number> = new Map([
  // Mindestliste aus der README
  ["prof.", 4], // pro-fe-so-ra
  ["r.", 2], // ro-ku
  ["np.", 3], // na przy-kład
  // weitere Abkürzungen (bestätigt; Silben der ausgeschriebenen Form)
  ["Prof.", 4], // pro-fe-so-ra
  ["Np.", 3], // na przy-kład
  ["dr", 2], // dok-tor
  ["Dr", 2],
  ["mgr", 3], // ma-gi-ster
  ["inż.", 3], // in-ży-nier
  ["ul.", 3], // u-li-ca
  ["nr", 2], // nu-mer
  ["Nr", 2],
  ["tj.", 2], // to jest
  ["tzn.", 3], // to zna-czy
  ["itd.", 4], // i tak da-lej
  ["itp.", 5], // i tym po-dob-ne
  ["m.in.", 5], // mię-dzy in-ny-mi
  ["ok.", 3], // o-ko-ło
  ["tys.", 3], // ty-się-cy
  ["mln", 3], // mi-lio-nów
  ["mld", 3], // mi-liar-dów
  ["godz.", 3], // go-dzi-na
  ["wg", 2], // we-dług
  ["por.", 3], // po-rów-naj
  ["zob.", 2], // zo-bacz
  ["św.", 2], // świę-ty
]);

/** Füllwörter (einzelne Wörter, ohne Groß-/Kleinschreibung); geprüft, „bardzo“ bewusst nicht. */
export const FILLER_WORDS_PL: ReadonlySet<string> = new Set([
  "właściwie",
  "naprawdę",
  "generalnie",
  "zasadniczo",
  "absolutnie",
  "totalnie",
  "kompletnie",
  "dosłownie",
  "praktycznie",
  "oczywiście",
  "rzeczywiście",
  "faktycznie",
  "zwyczajnie",
]);

/** Füllwörter aus mehreren Wörtern (kleingeschrieben); zählen als ein Füllwort. */
const FILLER_PHRASES_PL: readonly (readonly string[])[] = [
  ["tak", "naprawdę"],
  ["po", "prostu"],
  ["w", "zasadzie"],
  ["w", "sumie"],
  ["tak", "jakby"],
];

/** Häufige Wörter mit Nominal-Endung, die keine Nominalisierung im Sinne von Behördenstil sind. */
const NOMINAL_EXCEPTIONS_PL: ReadonlySet<string> = new Set([
  // Verbalsubstantive mit eigener Alltagsbedeutung (alle Kasus)
  ...nounForms("śniadani", ["e", "a", "u", "em", "ach", "ami", "om"]),
  ...nounForms("mieszkani", ["e", "a", "u", "em", "ach", "ami", "om"]),
  ...nounForms("pytani", ["e", "a", "u", "em", "ach", "ami", "om"]),
  ...nounForms("zadani", ["e", "a", "u", "em", "ach", "ami", "om"]),
  ...nounForms("ubrani", ["e", "a", "u", "em", "ach", "ami", "om"]),
  ...nounForms("jedzeni", ["e", "a", "u", "em"]),
  ...nounForms("wiadomoś", ["ć", "ci", "cią", "ciach", "ciami", "ciom"]),
  ...nounForms("przyszłoś", ["ć", "ci", "cią"]),
  ...nounForms("przeszłoś", ["ć", "ci", "cią"]),
  ...nounForms("wakacj", ["e", "i", "ach", "ami", "om"]),
  ...nounForms("kolacj", ["a", "i", "ę", "ą", "e", "ach", "ami", "om"]),
  "pytań",
  "zadań",
  "mieszkań",
  // Monate und Wörter auf -eń
  "tydzień",
  "styczeń",
  "kwiecień",
  "sierpień",
  "wrzesień",
  "grudzień",
  "pierścień",
]);

function nounForms(stem: string, endings: string[]): string[] {
  return endings.map((e) => stem + e);
}

/** Einordnung von FOG-PL nach der polnischen Skala (Bildungsstufe). */
const FOG_PL_LEVELS: Record<FogPlBand, LocalizedText> = {
  primary: { de: "Grundschule", en: "primary school" },
  lowerSecondary: {
    de: "Mittelstufe (früher Gymnasium)",
    en: "lower secondary school",
  },
  upperSecondary: { de: "Oberstufe", en: "upper secondary school" },
  bachelor: { de: "Bachelorstudium", en: "bachelor's studies" },
  master: { de: "Masterstudium", en: "master's studies" },
  doctoralStudies: { de: "Promotionsstudium", en: "doctoral studies" },
  doctorate: { de: "erfordert Promotion", en: "requires a doctorate" },
};

const FORMULAS: FormulaDefinition[] = [
  {
    id: "fogPl",
    title: { de: "FOG-PL", en: "FOG-PL" },
    // geprüft: Schwelle „schweres Wort = mindestens 4 Silben“ belegt
    status: "verified",
    source:
      "Polnische Fog-Adaptation (FOG-PL), Pracownia Prostej Polszczyzny, Universität Wrocław " +
      "(logios.pl, Jasnopis). Grundlage: Gunning, Robert (1952): The Technique of Clear Writing.",
    easier: "lower",
    // Ampel: grün unter 11, gelb 11 bis unter 13, rot ab 13 (Empfehlung öffentliche Kommunikation)
    traffic: { lower: 11, upper: 13 },
    clamp: null,
    compute: (s) => fogPl(s.avgSentenceLength, s.words, s.fourPlusSyllableWords),
    level: (value) => FOG_PL_LEVELS[fogPlBand(value)],
    describe: (s, r, f) => {
      const c = f.coefficient;
      const hard = s.words === 0 ? 0 : (100 * s.fourPlusSyllableWords) / s.words;
      return {
        formula: `${c(0.4)} × (ASL + PSW)`,
        substituted: `${c(0.4)} × (${f.number(s.avgSentenceLength, 1)} + ${f.number(hard, 1)}) = ${f.number(r.value, 1)}`,
      };
    },
  },
  LIX_FORMULA,
];

export const pl: LanguageProfile = {
  code: "pl",
  name: { de: "Polnisch", en: "Polish" },
  countSyllables: countSyllablesPl,

  text: {
    // Alle Abkürzungen stehen in abbreviationWords (ein Wort, kein Satzende, feste Silben).
    abbreviations: new Set(),
    // Nachgestellt (Aufzählungsende): beenden den Satz vor einem Großbuchstaben
    trailingAbbreviations: new Set(["itd.", "itp."]),
    abbreviationWords: ABBREVIATION_WORDS_PL,
    apostrophe: "joins",
    sentenceStartChars: "",
    // „…” und «…» bzw. »…«
    openingQuotes: '"„«»',
    closingQuotes: '"”»«',
    // Keine Ordnungszahl-Regel nötig: „Zahl + Punkt“ beendet den Satz nur, wenn ein Großbuchstabe
    // folgt. „3. maja“ (Monatsnamen klein) bleibt so ein Satz, „w 2021. Potem“ sind zwei.
    ordinalDot: false,
  },

  formulas: FORMULAS,

  cards: [
    {
      kind: "hint",
      id: "fleschPl",
      title: { de: "Flesch", en: "Flesch" },
      text: {
        de:
          "Für Polnisch gibt es keine etablierte Anpassung der Flesch-Formel. " +
          "Deshalb gibt es hier keinen Wert.",
        en:
          "There is no established adaptation of the Flesch formula for Polish. " +
          "So there is no value here.",
      },
    },
    {
      kind: "formula",
      formula: "fogPl",
      explanation: {
        de: "Bildungsstufe, die der Text ungefähr voraussetzt – aus Satzlänge und dem Anteil von Wörtern mit mindestens 4 Silben. Niedriger = leichter.",
        en: "Approximate level of education the text requires – based on sentence length and the share of words with 4 or more syllables. Lower = easier.",
      },
      tooltip: {
        de:
          "Das Original zählt die Grundformen (Nominativ bzw. Infinitiv) und lässt Eigennamen und " +
          "Konjunktionen weg. Hier zählen die gebeugten Formen, daher liegen die Werte eher etwas höher.",
        en:
          "The original counts base forms (nominative or infinitive) and leaves out proper names and " +
          "conjunctions. Here the inflected forms count, so values tend to be slightly higher.",
      },
    },
    LIX_CARD,
  ],

  formulaLegend: {
    de:
      "ASL = Ø Wörter pro Satz, PSW = Prozentanteil der Wörter mit mindestens 4 Silben. " +
      "Präpositionen ohne Vokal (w, z) zählen als Wort mit 0 Silben. Eingesetzte Werte sind gerundet.",
    en:
      "ASL = avg. words per sentence, PSW = percentage of words with 4 or more syllables. " +
      "Prepositions without a vowel (w, z) count as words with 0 syllables. Inserted values are rounded.",
  },

  style: {
    fillerWords: FILLER_WORDS_PL,
    fillerPhrases: FILLER_PHRASES_PL,
    nominalEndings: [
      // Verbalsubstantive auf -anie/-enie (alle Kasus)
      "anie",
      "ania",
      "aniu",
      "aniem",
      "ań",
      "aniach",
      "aniami",
      "aniom",
      "enie",
      "enia",
      "eniu",
      "eniem",
      "eń",
      "eniach",
      "eniami",
      "eniom",
      // -ość
      "ość",
      "ości",
      "ością",
      "ościach",
      "ościami",
      "ościom",
      // -acja
      "acja",
      "acji",
      "ację",
      "acją",
      "acje",
      "acjach",
      "acjami",
      "acjom",
      // -izm
      "izm",
      "izmu",
      "izmem",
      "izmie",
      "izmy",
      "izmów",
      "izmach",
      "izmami",
      "izmom",
      // -yzm (biurokratyzm, realizm hat -izm)
      "yzm",
      "yzmu",
      "yzmem",
      "yzmie",
      "yzmy",
      "yzmów",
      "yzmach",
      "yzmami",
      "yzmom",
    ],
    nominalExceptions: NOMINAL_EXCEPTIONS_PL,
    nominalMinLength: 7,
    nominalCapitalizedOnly: false,
    passiveLists: PASSIVE_LISTS_PL,
    hasPassiveHint: hasPassiveHintPl,
    explanations: {
      nominal: {
        de:
          "Wörter ab 7 Buchstaben auf -anie, -enie, -ość, -acja, -izm/-yzm (in allen Fällen), " +
          "ohne Alltagswörter wie „śniadanie“, „mieszkanie“, „wiadomość“. Viele davon machen Texte oft " +
          "abstrakt – manchmal ist ein Verb anschaulicher.",
        en:
          "Words of 7+ letters ending in -anie, -enie, -ość, -acja, -izm/-yzm (all cases), " +
          "except everyday words such as “śniadanie”, “mieszkanie”, “wiadomość”. Many of them often make a text " +
          "abstract – sometimes a verb is clearer.",
      },
      filler: {
        de:
          "Wörter wie „właściwie“, „naprawdę“, „po prostu“ (Liste im polnischen Sprachprofil). " +
          "Oft verzichtbar, manchmal aber bewusst gesetzt.",
        en:
          "Words such as “właściwie”, “naprawdę”, “po prostu” (list in the Polish language profile). " +
          "Often dispensable, but sometimes used on purpose.",
      },
      passive: {
        de:
          "Sätze mit einer Form von „być“ oder „zostać“ und direkt danach einem mutmaßlichen " +
          "Passivpartizip („został przeprowadzony“, „są wydawane“). Passiv ist nicht falsch – es " +
          "verschweigt nur oft, wer handelt.",
        en:
          "Sentences with a form of “być” or “zostać” directly followed by a likely passive " +
          "participle (“został przeprowadzony”, “są wydawane”). The passive is not wrong – it just " +
          "often hides who acts.",
      },
    },
    passiveNote: {
      de: "Passiv mit się wird nicht erkannt.",
      en: "Passive with się is not detected.",
    },
    secondaryPassive: {
      title: {
        de: "Unpersönliche Form auf -no/-to (Verdacht)",
        en: "Impersonal form in -no/-to (suspected)",
      },
      explanation: {
        de:
          "Sätze mit einer unpersönlichen Verbform auf -no oder -to („przeprowadzono“, „stwierdzono“, " +
          "„przyjęto“). Typisch für Amtssprache: Wie das Passiv verschweigt sie, wer handelt. " +
          "Getrennt vom Passiv-Verdacht gezählt.",
        en:
          "Sentences with an impersonal verb form in -no or -to (“przeprowadzono”, “stwierdzono”, " +
          "“przyjęto”). Typical of official language: like the passive, it hides who acts. " +
          "Counted separately from the suspected passive.",
      },
      hasHint: hasImpersonalHintPl,
    },
  },
};
