/*
 * Sprachprofil Schwedisch (Phase 10).
 * Formeln mit Quellen in formulas.ts; Silbenzählung in syllables-sv.ts;
 * Zählregeln der Fixtures in tests/fixtures/sv/README.md.
 *
 * Karten: LIX (Hauptmaß, schwedische Einordnung), Hinweis statt Flesch (für Schwedisch ist LIX
 * das übliche Maß), Hinweis statt Klassenstufe. Details: OVIX (Wortvielfalt, vorläufig).
 * Ampel:
 * - LIX: wie alle Sprachen (grün unter 40, gelb 40 bis unter 50, rot ab 50); die fünfstufige
 *   schwedische Einordnung ist vorläufig (ratingStatus unverified).
 * - OVIX: keine Ampel.
 */

import { type LixSvBand, lixSvBand, ovix } from "../formulas";
import { countSyllablesSv } from "../syllables-sv";
import { hasPassiveHintSv, PASSIVE_LISTS_SV } from "./sv-passive";
import { LIX_FORMULA } from "./shared";
import type { FormulaDefinition, LanguageProfile, LocalizedText } from "./types";

/**
 * Abkürzungen: zählen in genau dieser Schreibweise als **ein** Wort, ihr Punkt beendet keinen
 * Satz, ihre Silbenzahl ist fest (gesprochene, volle Form). Die README der Fixtures ist die Mindestliste.
 * Nachgestellte Abkürzungen (osv., o.s.v., etc., m.m., siehe trailingAbbreviations) beenden den Satz vor einem
 * Großbuchstaben; vorangestellte (Dr.) nie – auch nicht am echten Satzende (bekannte Grenze).
 */
export const ABBREVIATION_WORDS_SV: ReadonlyMap<string, number> = new Map([
  // Mindestliste aus der README
  ["Dr.", 2], // dok-tor
  ["t.ex.", 4], // till ex-em-pel
  ["osv.", 5], // och så vi-da-re
  // weitere Abkürzungen (bestätigt)
  ["bl.a.", 3], // bland an-nat
  ["dvs.", 4], // det vill sä-ga
  ["etc.", 4], // et-ce-te-ra
  ["ca", 2], // cir-ka
  ["kr", 2], // kro-nor
  ["nr", 2], // num-mer
  ["T.ex.", 4],
  ["Bl.a.", 3],
  ["m.m.", 3], // med me-ra
  ["o.s.v.", 5], // och så vi-da-re
  ["s.k.", 3], // så kal-lad
  ["f.d.", 4], // fö-re det-ta
  ["fr.o.m.", 3], // från och med
  ["t.o.m.", 3], // till och med
]);

/** Füllwörter (einzelne Wörter, ohne Groß-/Kleinschreibung); geprüft. */
export const FILLER_WORDS_SV: ReadonlySet<string> = new Set([
  "faktiskt",
  "egentligen",
  "verkligen",
  "absolut",
  "definitivt",
  "totalt",
  "givetvis",
  "naturligtvis",
  "uppenbarligen",
  "säkerligen",
  "ganska",
]);

/** Füllwörter aus mehreren Wörtern (kleingeschrieben); zählen als ein Füllwort; geprüft. */
const FILLER_PHRASES_SV: readonly (readonly string[])[] = [
  ["helt", "enkelt"],
  ["i", "princip"],
  ["i", "stort", "sett"],
  ["i", "själva", "verket"],
  ["på", "sätt", "och", "vis"],
  ["så", "att", "säga"],
  ["mer", "eller", "mindre"],
  ["praktiskt", "taget"],
];

/** Formen eines Substantivs: unbestimmt/bestimmt, Singular/Plural, jeweils mit Genitiv-s. */
function nounForms(base: string, endings: readonly string[]): string[] {
  return endings.flatMap((e) => [base + e, base + e + "s"]);
}

/** Endungen der Nominalisierungen mit allen Formen (geprüft). */
const NOMINAL_ENDINGS_SV: readonly string[] = [
  ...nounForms("ing", ["", "en", "ar", "arna"]), // förklaring, undersökning, utveckling
  ...nounForms("het", ["", "en", "er", "erna"]), // möjlighet, tydlighet
  ...nounForms("tion", ["", "en", "er", "erna"]), // information
  ...nounForms("sion", ["", "en", "er", "erna"]), // diskussion
  ...nounForms("itet", ["", "en", "er", "erna"]), // kapacitet
  ...nounForms("ism", ["", "en", "er", "erna"]), // byråkratism
  ...nounForms("else", ["", "n", "r", "rna"]), // betydelse, förvaltelse
];

/** Alltagswörter mit Nominal-Endung, die nicht zählen (alle Formen); geprüft. */
const NOMINAL_EXCEPTIONS_SV: ReadonlySet<string> = new Set([
  ...nounForms("tidning", ["", "en", "ar", "arna"]),
  // Personen und andere Wörter auf -ing, die keine Nominalisierungen sind
  ...nounForms("flykting", ["", "en", "ar", "arna"]),
  ...nounForms("främling", ["", "en", "ar", "arna"]),
  ...nounForms("yngling", ["", "en", "ar", "arna"]),
  ...nounForms("älskling", ["", "en", "ar", "arna"]),
  ...nounForms("lärling", ["", "en", "ar", "arna"]),
  ...nounForms("kyckling", ["", "en", "ar", "arna"]),
  ...nounForms("pudding", ["", "en", "ar", "arna"]),
  ...nounForms("camping", ["", "en", "ar", "arna"]),
  "omkring",
  "runtomkring",
  ...nounForms("regering", ["", "en", "ar", "arna"]),
  ...nounForms("mening", ["", "en", "ar", "arna"]),
  ...nounForms("sanning", ["", "en", "ar", "arna"]),
  ...nounForms("lägenhet", ["", "en", "er", "erna"]),
  // Behörde als Einrichtung (wie nl „overheid“)
  ...nounForms("myndighet", ["", "en", "er", "erna"]),
  ...nounForms("nyhet", ["", "en", "er", "erna"]),
  ...nounForms("enhet", ["", "en", "er", "erna"]),
  ...nounForms("station", ["", "en", "er", "erna"]),
  ...nounForms("nation", ["", "en", "er", "erna"]),
  ...nounForms("lektion", ["", "en", "er", "erna"]),
  ...nounForms("region", ["", "en", "er", "erna"]),
  ...nounForms("religion", ["", "en", "er", "erna"]),
  ...nounForms("version", ["", "en", "er", "erna"]),
  ...nounForms("pension", ["", "en", "er", "erna"]),
  ...nounForms("television", ["", "en", "er", "erna"]),
  ...nounForms("kvalitet", ["", "en", "er", "erna"]),
  ...nounForms("universitet", ["", "et", "en", "erna"]),
  ...nounForms("händelse", ["", "n", "r", "rna"]),
]);

/** Einordnung des LIX nach Björnsson für Schwedisch (vorläufig). */
const LIX_SV_LEVELS: Record<LixSvBand, LocalizedText> = {
  veryEasy: { de: "sehr leicht (Kinderbücher)", en: "very easy (children's books)" },
  easy: { de: "leicht (Belletristik)", en: "easy (fiction)" },
  medium: { de: "mittel (Zeitungstexte)", en: "medium (newspaper texts)" },
  difficult: {
    de: "schwer (Sach- und Behördentexte)",
    en: "difficult (non-fiction and official texts)",
  },
  veryDifficult: { de: "sehr schwer (Fachtexte)", en: "very difficult (technical texts)" },
};

/** OVIX zeigt erst ab dieser Wortzahl einen Wert (stark längenabhängig). */
export const OVIX_MIN_WORDS = 100;

const FORMULAS: FormulaDefinition[] = [
  {
    ...LIX_FORMULA,
    // Formel wie überall geprüft; die schwedischen Grenzen sind in der Literatur uneinheitlich.
    // Die Ampel ist die gemeinsame aller Sprachen, also nicht vorläufig.
    ratingStatus: "unverified",
    trafficStatus: "verified",
    level: (value) => LIX_SV_LEVELS[lixSvBand(value)],
  },
  {
    id: "ovix",
    title: { de: "OVIX (Wortvielfalt)", en: "OVIX (lexical variation)" },
    // Formel noch nicht gegen das Original geprüft
    status: "unverified",
    source: "Hultman, Tor G.; Westman, Margareta (1977): Gymnasistsvenska. Lund: Liber Läromedel.",
    // Richtung nur formal; im Vergleich ohne Wertung (Wortvielfalt ist weder gut noch schlecht)
    easier: "lower",
    neutralInComparison: true,
    traffic: null,
    clamp: null,
    compute: (s) => (s.words < OVIX_MIN_WORDS ? NaN : ovix(s.words, s.wordTypes)),
    level: () => ({
      de: "höher = vielfältigerer Wortschatz",
      en: "higher = more varied vocabulary",
    }),
    describe: (s, r, f) => {
      const de = f.ui === "de";
      const formula = de
        ? "ln(Wörter) / ln(2 − ln(verschiedene Wörter) / ln(Wörter))"
        : "ln(words) / ln(2 − ln(different words) / ln(words))";
      const inserted = `ln(${s.words}) / ln(2 − ln(${s.wordTypes}) / ln(${s.words}))`;
      if (!Number.isNaN(r.value)) {
        return {
          formula,
          substituted: `${inserted} = ${f.number(r.value, 1)}`,
          note: de
            ? "Höher = vielfältigerer Wortschatz. Misst nicht Satz- oder Wortlänge."
            : "Higher = more varied vocabulary. Does not measure sentence or word length.",
        };
      }
      const reason =
        s.words < OVIX_MIN_WORDS
          ? de
            ? `Kein Wert: OVIX braucht mindestens ${OVIX_MIN_WORDS} Wörter.`
            : `No value: OVIX needs at least ${OVIX_MIN_WORDS} words.`
          : de
            ? "Kein Wert: Alle Wörter sind verschieden."
            : "No value: all words are different.";
      return { formula, substituted: `${inserted} = –`, note: reason };
    },
  },
];

export const sv: LanguageProfile = {
  code: "sv",
  name: { de: "Schwedisch", en: "Swedish" },
  countSyllables: countSyllablesSv,

  text: {
    // Alle Abkürzungen stehen in abbreviationWords (ein Wort, kein Satzende, feste Silben).
    abbreviations: new Set(),
    // Nachgestellt (Aufzählungsende): beenden den Satz vor einem Großbuchstaben
    trailingAbbreviations: new Set(["osv.", "o.s.v.", "etc.", "m.m."]),
    abbreviationWords: ABBREVIATION_WORDS_SV,
    apostrophe: "joins",
    sentenceStartChars: "",
    // Schwedisch setzt ”…” und »…» (gleiches Zeichen vorn und hinten), auch ’…’
    openingQuotes: '"”»’',
    closingQuotes: '"”»’',
    // Kein Ordnungspunkt im Schwedischen („den 3 maj“, „3:e“)
    ordinalDot: false,
    // Gedankenstrich vor wörtlicher Rede: „Han gick. – Vart ska du?“
    dialogueDash: true,
  },

  formulas: FORMULAS,

  cards: [
    {
      kind: "formula",
      formula: "lix",
      explanation: {
        de: "Ø Satzlänge + Anteil Wörter mit > 6 Buchstaben. In Schweden entwickelt und dort das übliche Maß. Niedriger = leichter.",
        en: "Avg. sentence length + share of words with > 6 letters. Developed in Sweden and the usual measure there. Lower = easier.",
      },
    },
    {
      kind: "hint",
      id: "fleschSv",
      title: { de: "Flesch", en: "Flesch" },
      text: {
        de: "Für Schwedisch ist LIX das übliche Maß. Eine Flesch-Formel gibt es hier deshalb nicht.",
        en: "For Swedish, LIX is the usual measure. So there is no Flesch formula here.",
      },
    },
    {
      kind: "hint",
      id: "schoolGradeSv",
      title: { de: "Schulstufe", en: "School grade" },
      text: {
        de:
          "Für Schwedisch gibt es keine einfache, anerkannte Formel, die eine Schulstufe angibt. " +
          "Deshalb gibt es hier keinen Wert.",
        en:
          "There is no simple, established formula giving a school grade for Swedish. " +
          "So there is no value here.",
      },
    },
  ],

  formulaLegend: {
    de:
      "Lange Wörter = mehr als 6 Buchstaben. Verschiedene Wörter = ohne Groß-/Kleinschreibung, " +
      "Abkürzungen zählen als eigenes Wort. Eingesetzte Werte sind gerundet.",
    en:
      "Long words = more than 6 letters. Different words = ignoring case; abbreviations count " +
      "as words of their own. Inserted values are rounded.",
  },

  style: {
    fillerWords: FILLER_WORDS_SV,
    fillerPhrases: FILLER_PHRASES_SV,
    // „totalt 1,5 miljoner“ = insgesamt, „absolut 0“ = Nullpunkt
    fillerNotBeforeNumber: new Set(["totalt", "absolut"]),
    nominalEndings: NOMINAL_ENDINGS_SV,
    nominalExceptions: NOMINAL_EXCEPTIONS_SV,
    nominalMinLength: 7,
    nominalCapitalizedOnly: false,
    passiveLists: PASSIVE_LISTS_SV,
    hasPassiveHint: hasPassiveHintSv,
    explanations: {
      nominal: {
        de:
          "Wörter ab 7 Buchstaben auf -ing, -het, -tion, -sion, -itet, -ism, -else (in allen Formen), " +
          "ohne Alltagswörter wie „tidning“, „lägenhet“, „station“. Viele davon machen Texte oft " +
          "abstrakt – manchmal ist ein Verb anschaulicher.",
        en:
          "Words of 7+ letters ending in -ing, -het, -tion, -sion, -itet, -ism, -else (all forms), " +
          "except everyday words such as “tidning”, “lägenhet”, “station”. Many of them often make a text " +
          "abstract – sometimes a verb is clearer.",
      },
      filler: {
        de:
          "Wörter wie „faktiskt“, „egentligen“, „i princip“ (Liste im schwedischen Sprachprofil). " +
          "Oft verzichtbar, manchmal aber bewusst gesetzt.",
        en:
          "Words such as “faktiskt”, “egentligen”, “i princip” (list in the Swedish language profile). " +
          "Often dispensable, but sometimes used on purpose.",
      },
      passive: {
        de:
          "Sätze mit einer typischen Form des s-Passivs („byggdes“, „har genomförts“, „kan göras“, " +
          "„används“) oder mit „bli“ + Partizip („blev godkänd“). Passiv ist nicht falsch – es " +
          "verschweigt nur oft, wer handelt.",
        en:
          "Sentences with a typical s-passive form (“byggdes”, “har genomförts”, “kan göras”, " +
          "“används”) or with “bli” + participle (“blev godkänd”). The passive is not wrong – it just " +
          "often hides who acts.",
      },
    },
    passiveNote: {
      de: "Das s-Passiv im Präsens wird nur bei häufigen Verben erkannt („Huset byggs“ nicht).",
      en: "The present-tense s-passive is detected only for common verbs (not “Huset byggs”).",
    },
  },
};
