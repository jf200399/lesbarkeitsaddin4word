/*
 * Sprachprofil Französisch (ROADMAP-Sprachen.md, Phase 5).
 * Formeln mit Quellen in formulas.ts; Silbenzählung in syllables-fr.ts;
 * Zählregeln der Fixtures in tests/fixtures/fr/README.md.
 *
 * Ampel:
 * - Flesch (Kandel & Moles): grün ab 60, gelb 50 bis unter 60, rot unter 50 (wie Flesch);
 *   Koeffizienten unverified → in Karte, Details und Export „vorläufig“
 * - LIX: wie Deutsch
 */

import { fleschBand, kandelMoles } from "../formulas";
import { countSyllablesFr } from "../syllables-fr";
import { hasPassiveHintFr, PASSIVE_LISTS_FR } from "./fr-passive";
import { FLESCH_LEVELS, LIX_CARD, LIX_FORMULA, clampedNote } from "./shared";
import type { FormulaDefinition, LanguageProfile } from "./types";

/**
 * Abkürzungen: zählen in genau dieser Schreibweise als **ein** Wort, ihr Punkt beendet keinen
 * Satz, ihre Silbenzahl ist fest (gesprochene Form). Die README der Fixtures ist die Mindestliste.
 * Nachgestellte Abkürzungen (etc., siehe trailingAbbreviations) beenden den Satz vor einem
 * Großbuchstaben; vorangestellte (Titel, Anreden) nie – auch nicht am echten Satzende (bekannte Grenze).
 */
export const ABBREVIATION_WORDS_FR: ReadonlyMap<string, number> = new Map([
  // Mindestliste aus der README
  ["M.", 2], // mon-sieur
  // weitere Abkürzungen (bestätigt); Silben der vollen Form nach unserer Konvention
  // (geschriebene Silben, stummes End-e nach Konsonant zählt mit)
  ["MM.", 2], // mes-sieurs
  ["Mme", 3], // ma-da-me
  ["Mmes", 3], // mes-da-mes
  ["Mlle", 5], // ma-de-moi-sel-le
  ["Mlles", 5], // mes-de-moi-sel-les
  ["Dr", 2], // doc-teur
  ["Dr.", 2],
  ["Pr", 3], // pro-fes-seur
  ["etc.", 4], // et-cé-te-ra
  ["cf.", 2], // con-fer
  ["env.", 3], // en-vi-ron
  ["art.", 3], // ar-ti-cle
  ["vol.", 3], // vo-lu-me
  ["av.", 3], // a-ve-nue
]);

/**
 * Wörter mit Apostroph, die trotz Elision **ein** Wort sind (Mechanismus wie bei den Abkürzungen:
 * genaue Schreibweise, feste Silbenzahl, geschriebene Silben). README: aujourd'hui = 3.
 */
const APOSTROPHE_WORDS_FR: ReadonlyMap<string, number> = new Map(
  (
    [
      ["aujourd'hui", 3], // au-jour-d'hui (README)
      ["quelqu'un", 2], // quel-qu'un
      ["quelqu'une", 3], // quel-qu'u-ne
      ["presqu'île", 3], // pres-qu'î-le
      ["prud'homme", 3], // pru-d'hom-me
      ["prud'hommes", 3],
    ] as const
  ).flatMap(([word, syllables]) => {
    const typographic = word.replace("'", "’");
    const capitalized = (w: string) => w[0].toUpperCase() + w.slice(1);
    return [word, typographic, capitalized(word), capitalized(typographic)].map(
      (w) => [w, syllables] as [string, number]
    );
  })
);

/** Füllwörter (einzelne Wörter, ohne Groß-/Kleinschreibung) – Entwurf. */
export const FILLER_WORDS_FR: ReadonlySet<string> = new Set([
  "vraiment",
  "franchement",
  "absolument",
  "carrément",
  "littéralement",
  "simplement",
  "justement",
  "effectivement",
  "évidemment",
  "clairement",
  "totalement",
  "complètement",
  "véritablement",
  "pratiquement",
]);

/** Mehrwort-Füller – Entwurf. */
const FILLER_PHRASES_FR: readonly (readonly string[])[] = [
  ["en", "fait"],
  ["du", "coup"],
  ["en", "quelque", "sorte"],
  ["pour", "ainsi", "dire"],
  ["quand", "même"],
];

/** Häufige Wörter mit Nominal-Endung, die keine Nominalisierung im Sinne von Behördenstil sind. */
const NOMINAL_EXCEPTIONS_FR: ReadonlySet<string> = new Set(
  [
    ["question", "questions"],
    ["station", "stations"],
    ["section", "sections"],
    ["mention", "mentions"],
    ["télévision", "télévisions"],
    ["occasion", "occasions"],
    ["université", "universités"],
    ["société", "sociétés"],
    ["qualité", "qualités"],
    ["activité", "activités"],
    ["vacances"],
    ["science", "sciences"],
    ["expérience", "expériences"],
    ["distance", "distances"],
    ["naissance", "naissances"],
    ["silence", "silences"],
    ["enfance", "enfances"],
    // -ment (nur bedingt gezählt, siehe nominalConditional)
    ["moment", "moments"],
    ["comment", "comments"],
    ["appartement", "appartements"],
    ["élément", "éléments"],
    ["document", "documents"],
    ["monument", "monuments"],
    ["instrument", "instruments"],
    ["aliment", "aliments"],
    ["vêtement", "vêtements"],
    ["bâtiment", "bâtiments"],
  ].flat()
);

const FORMULAS: FormulaDefinition[] = [
  {
    id: "kandelMoles",
    title: { de: "Flesch (Kandel & Moles)", en: "Flesch (Kandel & Moles)" },
    // Koeffizienten laut Roadmap noch nicht gegen die Originalarbeit geprüft
    status: "unverified",
    source:
      "Kandel, Liliane; Moles, Abraham (1958): Application de l'indice de Flesch à la langue " +
      "française. Cahiers d'études de radio-télévision 19, 253–274.",
    easier: "higher",
    // Ampel: grün ab 60, gelb 50 bis unter 60, rot unter 50 (wie Flesch)
    traffic: { lower: 50, upper: 60 },
    clamp: { min: 0, max: 100 },
    compute: (s) => kandelMoles(s.avgSentenceLength, s.avgSyllablesPerWord),
    level: (value) => FLESCH_LEVELS[fleschBand(value)],
    describe: (s, r, f) => {
      const c = f.coefficient;
      return {
        formula: `${c(207)} − ${c(1.015)} × ASL − ${c(73.6)} × ASW`,
        substituted: `${c(207)} − ${c(1.015)} × ${f.number(s.avgSentenceLength, 1)} − ${c(73.6)} × ${f.number(s.avgSyllablesPerWord, 2)} = ${f.number(r.unclampedValue, 1)}`,
        note: r.unclampedValue !== r.value ? clampedNote(f.ui, f.number(r.value, 1)) : undefined,
      };
    },
  },
  LIX_FORMULA,
];

export const fr: LanguageProfile = {
  code: "fr",
  name: { de: "Französisch", en: "French" },
  countSyllables: countSyllablesFr,

  text: {
    // Abkürzungen und Wörter wie „aujourd'hui“: ein Wort, kein Satzende, feste Silben
    abbreviations: new Set(),
    // Nachgestellt (Aufzählungsende): beenden den Satz vor einem Großbuchstaben
    trailingAbbreviations: new Set(["etc."]),
    abbreviationWords: new Map([...ABBREVIATION_WORDS_FR, ...APOSTROPHE_WORDS_FR]),
    // Elision trennt: „L'eau“ = „L'“ + „eau“, „qu'environ“ = „qu'“ + „environ“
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
      formula: "kandelMoles",
      explanation: {
        de: "0–100, höher = leichter lesbar. Französische Anpassung von Flesch, aus Satzlänge und Silben pro Wort.",
        en: "0–100, higher = easier to read. French adaptation of Flesch, based on sentence length and syllables per word.",
      },
    },
    {
      kind: "hint",
      id: "schoolGradeFr",
      title: { de: "Schulstufe", en: "School grade" },
      text: {
        de:
          "Für Französisch gibt es keine einfache, anerkannte Formel, die eine Schulstufe angibt. " +
          "Deshalb gibt es hier keinen Wert.",
        en:
          "There is no simple, established formula giving a school grade for French. " +
          "So there is no value here.",
      },
    },
    LIX_CARD,
  ],

  formulaLegend: {
    de:
      "ASL = Ø Wörter pro Satz, ASW = Ø Silben pro Wort. Silben werden geschrieben gezählt, " +
      "stummes End-e nach Konsonant mit („une“ = 2). Elidierte Formen („l'“, „qu'“) zählen als " +
      "eigene Wörter. Eingesetzte Werte sind gerundet.",
    en:
      "ASL = avg. words per sentence, ASW = avg. syllables per word. Syllables are counted as written, " +
      "including a silent final e after a consonant (“une” = 2). Elided forms (“l'”, “qu'”) count as " +
      "separate words. Inserted values are rounded.",
  },

  style: {
    fillerWords: FILLER_WORDS_FR,
    fillerPhrases: FILLER_PHRASES_FR,
    nominalEndings: [
      "tion",
      "tions",
      "sion",
      "sions",
      "ité",
      "ités",
      "isme",
      "ismes",
      "ance",
      "ances",
      "ence",
      "ences",
    ],
    nominalExceptions: NOMINAL_EXCEPTIONS_FR,
    // -ment endet auch bei Adverbien (rapidement): Plural „-ments“ zählt immer (Adverbien haben
    // kein Plural-s), Singular nur direkt nach einem Begleiter („le gouvernement“, „du développement“)
    nominalConditional: {
      endings: ["ment"],
      pluralEndings: ["ments"],
      determiners: new Set([
        "le",
        "la",
        "l'",
        "l’",
        "les",
        "un",
        "une",
        "des",
        "du",
        "au",
        "aux",
        "ce",
        "cet",
        "cette",
        "ces",
        "son",
        "sa",
        "ses",
        "leur",
        "leurs",
        "mon",
        "ma",
        "mes",
        "notre",
        "nos",
        "votre",
        "vos",
      ]),
    },
    nominalMinLength: 7,
    nominalCapitalizedOnly: false,
    passiveLists: PASSIVE_LISTS_FR,
    hasPassiveHint: hasPassiveHintFr,
    explanations: {
      nominal: {
        de:
          "Wörter ab 7 Buchstaben auf -tion, -sion, -ité, -isme, -ance, -ence (auch im Plural) und auf " +
          "-ment nach einem Begleiter oder im Plural („le gouvernement“, nicht „rapidement“), " +
          "ohne häufige Alltagswörter wie „question“, „société“, „moment“. Viele davon machen Texte oft " +
          "abstrakt – manchmal ist ein Verb anschaulicher.",
        en:
          "Words of 7+ letters ending in -tion, -sion, -ité, -isme, -ance, -ence (also plural) and in " +
          "-ment after a determiner or in the plural (“le gouvernement”, not “rapidement”), " +
          "except common words such as “question”, “société”, “moment”. Many of them often make a text " +
          "abstract – sometimes a verb is clearer.",
      },
      filler: {
        de:
          "Wörter wie „vraiment“, „franchement“, „en fait“ (Liste im französischen Sprachprofil). " +
          "Oft verzichtbar, manchmal aber bewusst gesetzt.",
        en:
          "Words such as “vraiment”, “franchement”, “en fait” (list in the French language profile). " +
          "Often dispensable, but sometimes used on purpose.",
      },
      passive: {
        de:
          "Sätze mit einer Form von „être“ oder „été“ und direkt danach einem mutmaßlichen Partizip " +
          "(„est publié“, „a été construit“). Passiv ist nicht falsch – es verschweigt nur oft, wer handelt.",
        en:
          "Sentences with a form of “être” or “été” directly followed by a likely past participle " +
          "(“est publié”, “a été construit”). The passive is not wrong – it just often hides who acts.",
      },
    },
    // Passiv mit „se“ und Sätze mit „on“ erkennt die Heuristik nicht (Werte eher zu niedrig).
    passiveNote: {
      de: "Passiv mit se und Sätze mit on werden nicht erkannt.",
      en: "Passive with se and sentences with on are not detected.",
    },
  },
};
