/*
 * Sprachprofil Russisch (ROADMAP-Sprachen.md, Phase 9).
 * Formeln mit Quellen in formulas.ts; Silbenzählung in syllables-ru.ts;
 * Zählregeln der Fixtures in tests/fixtures/ru/README.md.
 *
 * Karten: Flesch (Oborneva), Hinweis statt Klassenstufe, LIX.
 * Ampel:
 * - Flesch (Oborneva): grün ab 60, gelb 50 bis unter 60, rot unter 50 (wie Flesch, Roadmap)
 * - LIX: wie Deutsch
 */

import { fleschBand, fleschOborneva } from "../formulas";
import { countSyllablesRu } from "../syllables-ru";
import { hasPassiveHintRu } from "./ru-passive";
import { FLESCH_LEVELS, LIX_CARD, LIX_FORMULA, clampedNote } from "./shared";
import type { FormulaDefinition, LanguageProfile } from "./types";

/**
 * Abkürzungen: zählen in genau dieser Schreibweise als **ein** Wort, ihr Punkt beendet keinen
 * Satz, ihre Silbenzahl ist fest (gesprochene, volle Form). Die README der Fixtures ist die Mindestliste.
 * Nachgestellte Abkürzungen (т. д., т. п., др., пр., siehe trailingAbbreviations) beenden den Satz
 * vor einem Großbuchstaben; vorangestellte (проф., г-н) nie.
 */
export const ABBREVIATION_WORDS_RU: ReadonlyMap<string, number> = new Map([
  // Mindestliste aus der README
  ["проф.", 4], // про-фес-со-ра
  ["г.", 2], // го-да
  // weitere Abkürzungen (Vorschlag, noch zu bestätigen; Silben der gesprochenen Langform)
  ["Проф.", 4],
  ["гг.", 2], // го-дов
  ["т. д.", 4], // так да-лее
  ["т.д.", 4],
  ["т. п.", 6], // то-му по-доб-но-е
  ["т.п.", 6],
  ["т. е.", 2], // то есть
  ["т.е.", 2],
  ["др.", 3], // дру-ги-е
  ["пр.", 3], // про-че-е
  ["см.", 2], // смо-три
  ["ср.", 2], // срав-ни
  ["напр.", 3], // на-при-мер
  ["стр.", 3], // стра-ни-ца
  ["руб.", 2], // руб-лей
  ["тыс.", 2], // ты-сяч
  ["млн", 4], // мил-ли-о-нов
  ["млрд", 4], // мил-ли-ар-дов
  ["ул.", 3], // у-ли-ца
  ["им.", 3], // и-ме-ни
  ["акад.", 5], // а-ка-де-ми-ка
  ["доц.", 3], // до-цен-та
  ["г-н", 3], // гос-по-дин
  ["г-жа", 3], // гос-по-жа
]);

/** Füllwörter (einzelne Wörter, ohne Groß-/Kleinschreibung) – Entwurf; „очень“ bewusst nicht. */
export const FILLER_WORDS_RU: ReadonlySet<string> = new Set([
  "вообще",
  "собственно",
  "буквально",
  "просто",
  "фактически",
  "практически",
  "абсолютно",
  "совершенно",
  "действительно",
  "реально",
  "попросту",
  "вроде",
]);

/** Füllwörter aus mehreren Wörtern (kleingeschrieben); zählen als ein Füllwort. */
const FILLER_PHRASES_RU: readonly (readonly string[])[] = [
  ["как", "бы"],
  ["в", "принципе"],
  ["на", "самом", "деле"],
  ["так", "сказать"],
  ["в", "общем"],
  ["в", "некотором", "роде"],
];

/** Häufige Wörter mit Nominal-Endung, die keine Nominalisierung im Sinne von Behördenstil sind. */
const NOMINAL_EXCEPTIONS_RU: ReadonlySet<string> = new Set([
  // Substantive auf -ние mit eigener Alltagsbedeutung (alle Kasus)
  ...nounForms("здани", NIE_ENDINGS()),
  ...nounForms("задани", NIE_ENDINGS()),
  ...nounForms("желани", NIE_ENDINGS()),
  ...nounForms("названи", NIE_ENDINGS()),
  ...nounForms("расписани", NIE_ENDINGS()),
  ...nounForms("свидани", NIE_ENDINGS()),
  ...nounForms("внимани", NIE_ENDINGS()),
  // -ость
  ...nounForms("новост", OST_ENDINGS()),
  ...nounForms("радост", OST_ENDINGS()),
  ...nounForms("молодост", OST_ENDINGS()),
  ...nounForms("старост", OST_ENDINGS()),
  ...nounForms("крепост", OST_ENDINGS()),
  // -ция
  ...nounForms("станци", CIYA_ENDINGS()),
  ...nounForms("полици", CIYA_ENDINGS()),
]);

function NIE_ENDINGS(): string[] {
  return ["е", "я", "ю", "ем", "и", "й", "ям", "ями", "ях"];
}

function OST_ENDINGS(): string[] {
  return ["ь", "и", "ью", "ей", "ям", "ями", "ях"];
}

function CIYA_ENDINGS(): string[] {
  return ["я", "и", "ю", "ей", "й", "ям", "ями", "ях"];
}

function nounForms(stem: string, endings: string[]): string[] {
  return endings.map((e) => stem + e);
}

const FORMULAS: FormulaDefinition[] = [
  {
    id: "fleschOborneva",
    title: { de: "Flesch (Oborneva)", en: "Flesch (Oborneva)" },
    status: "verified",
    source:
      "Oborneva, I. V. (2006): Avtomatizirovannaja ocenka složnosti učebnych tekstov na osnove " +
      "statističeskich parametrov. Dissertation, Moskau.",
    easier: "higher",
    // Ampel: grün ab 60, gelb 50 bis unter 60, rot unter 50 (wie Flesch)
    traffic: { lower: 50, upper: 60 },
    clamp: { min: 0, max: 100 },
    compute: (s) => fleschOborneva(s.avgSentenceLength, s.avgSyllablesPerWord),
    level: (value) => FLESCH_LEVELS[fleschBand(value)],
    describe: (s, r, f) => {
      const c = f.coefficient;
      return {
        formula: `${c(206.835)} − ${c(1.3)} × ASL − ${c(60.1)} × ASW`,
        substituted: `${c(206.835)} − ${c(1.3)} × ${f.number(s.avgSentenceLength, 1)} − ${c(60.1)} × ${f.number(s.avgSyllablesPerWord, 2)} = ${f.number(r.unclampedValue, 1)}`,
        note: r.unclampedValue !== r.value ? clampedNote(f.ui, f.number(r.value, 1)) : undefined,
      };
    },
  },
  LIX_FORMULA,
];

export const ru: LanguageProfile = {
  code: "ru",
  name: { de: "Russisch", en: "Russian" },
  countSyllables: countSyllablesRu,

  text: {
    // Alle Abkürzungen stehen in abbreviationWords (ein Wort, kein Satzende, feste Silben).
    abbreviations: new Set(),
    // Nachgestellt (Aufzählungsende): beenden den Satz vor einem Großbuchstaben
    trailingAbbreviations: new Set(["т. д.", "т.д.", "т. п.", "т.п.", "др.", "пр."]),
    abbreviationWords: ABBREVIATION_WORDS_RU,
    apostrophe: "joins",
    sentenceStartChars: "",
    // «…» und „…“
    openingQuotes: '"«„',
    closingQuotes: '"»“',
    ordinalDot: false,
    // wörtliche Rede: „Он ушёл. — Куда?“
    dialogueDash: true,
  },

  formulas: FORMULAS,

  cards: [
    {
      kind: "formula",
      formula: "fleschOborneva",
      explanation: {
        de: "0–100, höher = leichter lesbar. Russische Anpassung von Flesch, aus Satzlänge und Silben pro Wort.",
        en: "0–100, higher = easier to read. Russian adaptation of Flesch, based on sentence length and syllables per word.",
      },
    },
    {
      kind: "hint",
      id: "schoolGradeRu",
      title: { de: "Schulstufe", en: "School grade" },
      text: {
        de:
          "Für Russisch gibt es keine einfache, anerkannte Formel, die eine Schulstufe angibt. " +
          "Deshalb gibt es hier keinen Wert.",
        en:
          "There is no simple, established formula giving a school grade for Russian. " +
          "So there is no value here.",
      },
    },
    LIX_CARD,
  ],

  formulaLegend: {
    de:
      "ASL = Ø Wörter pro Satz, ASW = Ø Silben pro Wort (Silben = Vokalbuchstaben). " +
      "Präpositionen ohne Vokal (в, с, к) zählen als Wort mit 0 Silben. Eingesetzte Werte sind gerundet.",
    en:
      "ASL = avg. words per sentence, ASW = avg. syllables per word (syllables = vowel letters). " +
      "Prepositions without a vowel (в, с, к) count as words with 0 syllables. Inserted values are rounded.",
  },

  style: {
    fillerWords: FILLER_WORDS_RU,
    fillerPhrases: FILLER_PHRASES_RU,
    nominalEndings: [
      // -ние (alle Kasus)
      "ние",
      "ния",
      "нию",
      "нием",
      "нии",
      "ний",
      "ниям",
      "ниями",
      "ниях",
      // -ость
      "ость",
      "ости",
      "остью",
      "остей",
      "остям",
      "остями",
      "остях",
      // -ция
      "ция",
      "ции",
      "цию",
      "цией",
      "ций",
      "циям",
      "циями",
      "циях",
      // -изм
      "изм",
      "изма",
      "изму",
      "измом",
      "изме",
      "измы",
      "измов",
      "измам",
      "измами",
      "измах",
    ],
    nominalExceptions: NOMINAL_EXCEPTIONS_RU,
    nominalMinLength: 7,
    nominalCapitalizedOnly: false,
    hasPassiveHint: hasPassiveHintRu,
    explanations: {
      nominal: {
        de:
          "Wörter ab 7 Buchstaben auf -ние, -ость, -ция, -изм (in allen Fällen), ohne Alltagswörter " +
          "wie „здание“, „новость“, „станция“. Viele davon machen Texte oft abstrakt – manchmal ist " +
          "ein Verb anschaulicher.",
        en:
          "Words of 7+ letters ending in -ние, -ость, -ция, -изм (all cases), except everyday words " +
          "such as “здание”, “новость”, “станция”. Many of them often make a text abstract – " +
          "sometimes a verb is clearer.",
      },
      filler: {
        de:
          "Wörter wie „вообще“, „собственно“, „на самом деле“ (Liste im russischen Sprachprofil). " +
          "Oft verzichtbar, manchmal aber bewusst gesetzt.",
        en:
          "Words such as “вообще”, “собственно”, “на самом деле” (list in the Russian language profile). " +
          "Often dispensable, but sometimes used on purpose.",
      },
      passive: {
        de:
          "Sätze mit einer Form von „быть“ und direkt danach einem mutmaßlichen kurzen Partizip " +
          "(„был построен“, „было решено“). Passiv ist nicht falsch – es verschweigt nur oft, wer handelt.",
        en:
          "Sentences with a form of “быть” directly followed by a likely short past participle " +
          "(“был построен”, “было решено”). The passive is not wrong – it just often hides who acts.",
      },
    },
    passiveNote: {
      de: "Passiv mit -ся und Passiv ohne Hilfsverb im Präsens („Дом построен“) werden nicht erkannt.",
      en: "Passive with -ся and passive without auxiliary in the present (“Дом построен”) are not detected.",
    },
  },
};
