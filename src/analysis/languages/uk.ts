/*
 * Sprachprofil Ukrainisch (Phase 11).
 * Silbenzählung in syllables-uk.ts; Zählregeln der Fixtures in tests/fixtures/uk/README.md.
 *
 * Karten: Hinweis statt Flesch und statt Schulstufe – für Ukrainisch gibt es keine etablierte
 * Lesbarkeitsformel (die russische Oborneva-Formel wird bewusst nicht übertragen), dazu LIX.
 * Ampel: LIX wie Deutsch.
 */

import { countSyllablesUk } from "../syllables-uk";
import { hasImpersonalHintUk, hasPassiveHintUk, PASSIVE_LISTS_UK } from "./uk-passive";
import { LIX_CARD, LIX_FORMULA } from "./shared";
import type { LanguageProfile } from "./types";

/**
 * Abkürzungen: zählen in genau dieser Schreibweise als **ein** Wort, ihr Punkt beendet keinen
 * Satz, ihre Silbenzahl ist fest (gesprochene, volle Form). Die README der Fixtures ist die Mindestliste.
 * Nachgestellte Abkürzungen (р., рр., т. д., т. ін., siehe trailingAbbreviations) beenden den Satz vor einem
 * Großbuchstaben; vorangestellte (проф.) nie – auch nicht am echten Satzende (bekannte Grenze).
 */
export const ABBREVIATION_WORDS_UK: ReadonlyMap<string, number> = new Map([
  // Mindestliste aus der README
  ["проф.", 4], // про-фе-со-ра
  ["р.", 2], // ро-ку
  ["напр.", 3], // на-при-клад
  // weitere Abkürzungen (bestätigt)
  ["див.", 2], // ди-вись
  ["тис.", 2], // ти-сяч
  ["млн", 3], // мі-льйо-нів
  ["грн", 2], // гри-вень
  ["вул.", 3], // ву-ли-ця
  ["ім.", 3], // і-ме-ні
  ["т. д.", 3], // так да-лі
  ["т.д.", 3],
  ["т. ін.", 4], // та-ке ін-ше
  ["т.ін.", 4],
  ["рр.", 2], // ро-ки
  // Großschreibung am Satzanfang
  ["Проф.", 4],
  ["Напр.", 3],
  ["Див.", 2],
]);

/** Füllwörter (einzelne Wörter, ohne Groß-/Kleinschreibung) – Entwurf; „дуже“ bewusst nicht. */
export const FILLER_WORDS_UK: ReadonlySet<string> = new Set([
  "власне",
  "справді",
  "насправді",
  "фактично",
  "практично",
  "абсолютно",
  "буквально",
  "взагалі",
  "загалом",
  "звичайно",
  "очевидно",
  "безумовно",
  "просто",
]);

/** Füllwörter aus mehreren Wörtern (kleingeschrieben); zählen als ein Füllwort – Entwurf. */
const FILLER_PHRASES_UK: readonly (readonly string[])[] = [
  ["в", "принципі"],
  ["у", "принципі"],
  ["по", "суті"],
  ["так", "би", "мовити"],
  ["загалом", "кажучи"],
  ["у", "певному", "сенсі"],
  ["в", "цілому"],
  ["у", "цілому"],
];

/** Formen eines Substantivs: Stamm + Endungen. */
function nounForms(stem: string, endings: readonly string[]): string[] {
  return endings.map((e) => stem + e);
}

/** Endungen von -ння (ohne Gen. Pl. -нь, der mit Monaten wie „вересень“ zusammenfällt). */
const NNIA = ["ння", "нню", "нням", "нні", "ннями", "ннях"];
/** Endungen von -ість. */
const IST = ["ість", "ості", "істю", "остей", "остям", "остями", "остях"];
/** Endungen von -ація. */
const ATSIIA = ["ація", "ації", "ацію", "ацією", "ацій", "аціям", "аціями", "аціях"];
/**
 * Endungen von -ізм/-изм (nach д, т, з, с, р … „-изм“: бюрократизм, туризм). Verlangt „ізм“ bzw.
 * „изм“, damit -азм (сарказм, ентузіазм) nicht zählt.
 */
const IZM = ["зм", "зму", "змом", "змі", "зми", "змів", "змам", "змами", "змах"].flatMap((e) => [
  "і" + e,
  "и" + e,
]);

/** Alltagswörter mit Nominal-Endung, die nicht zählen (alle Formen) – Entwurf. */
const NOMINAL_EXCEPTIONS_UK: ReadonlySet<string> = new Set([
  ...nounForms("завда", NNIA),
  ...nounForms("пита", NNIA),
  ...nounForms("запита", NNIA),
  ...nounForms("навча", NNIA),
  ...nounForms("бажа", NNIA),
  ...nounForms("побаче", NNIA),
  ...nounForms("коха", NNIA),
  ...nounForms("рад", IST),
  ...nounForms("молод", IST),
  ...nounForms("стар", IST),
  ...nounForms("юн", IST),
  ...nounForms("кільк", IST),
  ...nounForms("власн", IST),
  ...nounForms("організм", ["", "у", "ом", "і", "и", "ів", "ам", "ами", "ах"]),
  ...nounForms("організ", ATSIIA),
  ...nounForms("ситу", ATSIIA),
]);

export const uk: LanguageProfile = {
  code: "uk",
  name: { de: "Ukrainisch", en: "Ukrainian" },
  countSyllables: countSyllablesUk,

  text: {
    // Alle Abkürzungen stehen in abbreviationWords (ein Wort, kein Satzende, feste Silben).
    abbreviations: new Set(),
    // Nachgestellt: beenden den Satz vor einem Großbuchstaben („У 2023 р. Потім …“)
    trailingAbbreviations: new Set(["р.", "рр.", "т. д.", "т.д.", "т. ін.", "т.ін."]),
    abbreviationWords: ABBREVIATION_WORDS_UK,
    // Apostroph gehört zum Wort (сім'я, здоров’я, пʼять); er zählt nicht als Buchstabe
    apostrophe: "joins",
    sentenceStartChars: "",
    // «…» und „…“
    openingQuotes: '"«„',
    closingQuotes: '"»“',
    ordinalDot: false,
    // wörtliche Rede: „Він пішов. — Куди?“
    dialogueDash: true,
  },

  formulas: [LIX_FORMULA],

  cards: [
    {
      kind: "hint",
      id: "fleschUk",
      title: { de: "Flesch", en: "Flesch" },
      text: {
        de:
          "Für Ukrainisch gibt es keine etablierte Lesbarkeitsformel. Formeln anderer Sprachen " +
          "lassen sich nicht übertragen. Deshalb gibt es hier keinen Wert.",
        en:
          "There is no established readability formula for Ukrainian. Formulas for other " +
          "languages cannot be carried over. So there is no value here.",
      },
    },
    {
      kind: "hint",
      id: "schoolGradeUk",
      title: { de: "Schulstufe", en: "School grade" },
      text: {
        de:
          "Für Ukrainisch gibt es keine etablierte Lesbarkeitsformel, die eine Schulstufe angibt. " +
          "Deshalb gibt es hier keinen Wert.",
        en:
          "There is no established readability formula giving a school grade for Ukrainian. " +
          "So there is no value here.",
      },
    },
    LIX_CARD,
  ],

  formulaLegend: {
    de:
      "Lange Wörter = mehr als 6 Buchstaben; der Apostroph (сім'я, пʼять) zählt nicht als Buchstabe. " +
      "Präpositionen ohne Vokal (в, з) zählen als Wort mit 0 Silben. Eingesetzte Werte sind gerundet.",
    en:
      "Long words = more than 6 letters; the apostrophe (сім'я, пʼять) does not count as a letter. " +
      "Prepositions without a vowel (в, з) count as words with 0 syllables. Inserted values are rounded.",
  },

  style: {
    fillerWords: FILLER_WORDS_UK,
    fillerPhrases: FILLER_PHRASES_UK,
    // „це просто“ = „das ist einfach“ (wie ru „просто“)
    fillerNotAfter: new Map([
      ["просто", new Set(["це", "було", "не", "дуже", "так", "зовсім", "досить"])],
    ]),
    nominalEndings: [...NNIA, ...IST, ...ATSIIA, ...IZM],
    nominalExceptions: NOMINAL_EXCEPTIONS_UK,
    nominalMinLength: 7,
    nominalCapitalizedOnly: false,
    passiveLists: PASSIVE_LISTS_UK,
    hasPassiveHint: hasPassiveHintUk,
    explanations: {
      nominal: {
        de:
          "Wörter ab 7 Buchstaben auf -ння, -ість, -ація, -ізм/-изм (in allen Fällen), ohne Alltagswörter " +
          "wie „завдання“, „питання“, „радість“. Viele davon machen Texte oft abstrakt – manchmal " +
          "ist ein Verb anschaulicher.",
        en:
          "Words of 7+ letters ending in -ння, -ість, -ація, -ізм/-изм (all cases), except everyday words " +
          "such as “завдання”, “питання”, “радість”. Many of them often make a text abstract – " +
          "sometimes a verb is clearer.",
      },
      filler: {
        de:
          "Wörter wie „власне“, „насправді“, „по суті“ (Liste im ukrainischen Sprachprofil). " +
          "Oft verzichtbar, manchmal aber bewusst gesetzt.",
        en:
          "Words such as “власне”, “насправді”, “по суті” (list in the Ukrainian language profile). " +
          "Often dispensable, but sometimes used on purpose.",
      },
      passive: {
        de:
          "Sätze mit einer Form von „бути“ und direkt danach einem mutmaßlichen Passivpartizip " +
          "(„був підписаний“, „буде прийнята“). Passiv ist nicht falsch – es verschweigt nur oft, " +
          "wer handelt.",
        en:
          "Sentences with a form of “бути” directly followed by a likely passive participle " +
          "(“був підписаний”, “буде прийнята”). The passive is not wrong – it just often hides " +
          "who acts.",
      },
    },
    passiveNote: {
      de: "Passiv mit -ся wird nicht erkannt.",
      en: "Passive with -ся is not detected.",
    },
    secondaryPassive: {
      title: {
        de: "Unpersönliche Form auf -но/-то (Verdacht)",
        en: "Impersonal form in -но/-то (suspected)",
      },
      explanation: {
        de:
          "Sätze mit einer unpersönlichen Form auf -но oder -то („зроблено“, „підписано“, " +
          "„прийнято“). Typisch für Amtssprache: Wie das Passiv verschweigt sie, wer handelt. " +
          "Getrennt vom Passiv-Verdacht gezählt.",
        en:
          "Sentences with an impersonal form in -но or -то (“зроблено”, “підписано”, " +
          "“прийнято”). Typical of official language: like the passive, it hides who acts. " +
          "Counted separately from the suspected passive.",
      },
      note: {
        de: "Adverbien gleicher Form („організовано“) können mitgezählt werden.",
        en: "Adverbs of the same form (“організовано”) may be counted as well.",
      },
      hasHint: hasImpersonalHintUk,
    },
  },
};
