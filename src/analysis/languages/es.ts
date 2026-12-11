/*
 * Sprachprofil Spanisch (ROADMAP-Sprachen.md, Phase 2).
 * Formeln mit Quellen in formulas.ts; Silbenzählung in syllables-es.ts;
 * Zählregeln der Fixtures in tests/fixtures/es/README.md.
 *
 * Ampel (Roadmap):
 * - Flesch-Szigriszt (INFLESZ): grün ab 55, gelb 40 bis unter 55, rot unter 40
 * - Crawford: keine Ampel (an Grundschultexten kalibriert)
 * - LIX: wie Deutsch
 */

import { type InfleszBand, crawford, fleschSzigriszt, infleszBand } from "../formulas";
import { countSyllablesEs } from "../syllables-es";
import { hasPassiveHintEs, PASSIVE_LISTS_ES } from "./es-passive";
import { LIX_CARD, LIX_FORMULA, clampedNote } from "./shared";
import type { FormulaDefinition, LanguageProfile, LocalizedText } from "./types";

/**
 * Abkürzungen: zählen in genau dieser Schreibweise als **ein** Wort, ihr Punkt beendet keinen
 * Satz, ihre Silbenzahl ist fest (gesprochene Form). Die README der Fixtures ist die Mindestliste.
 * Nachgestellte Abkürzungen (etc., siehe trailingAbbreviations) beenden den Satz vor einem
 * Großbuchstaben; vorangestellte (Titel, Anreden) nie – auch nicht am echten Satzende (bekannte Grenze).
 */
export const ABBREVIATION_WORDS_ES: ReadonlyMap<string, number> = new Map([
  // Mindestliste aus der README
  ["Sra.", 3], // se-ño-ra
  ["etc.", 4], // et-cé-te-ra
  // weitere Abkürzungen
  ["Sr.", 2], // se-ñor
  ["Sres.", 3], // se-ño-res
  ["Srta.", 4], // se-ño-ri-ta
  ["Dr.", 2], // doc-tor
  ["Dra.", 3], // doc-to-ra
  ["Ud.", 2], // us-ted
  ["Uds.", 3], // us-te-des
  ["pág.", 3], // pá-gi-na
  ["núm.", 3], // nú-me-ro
  ["Lic.", 4], // li-cen-cia-do
  ["aprox.", 7], // a-pro-xi-ma-da-men-te
]);

/** Füllwörter (einzelne Wörter, ohne Groß-/Kleinschreibung); geprüft, „muy“ fehlt bewusst. */
export const FILLER_WORDS_ES: ReadonlySet<string> = new Set([
  "realmente",
  "básicamente",
  "simplemente",
  "sencillamente",
  "literalmente",
  "prácticamente",
  "totalmente",
  "absolutamente",
  "verdaderamente",
  "francamente",
  "obviamente",
  "evidentemente",
  "ciertamente",
  "definitivamente",
  "digamos",
]);

/** Mehrwort-Füller. */
const FILLER_PHRASES_ES: readonly (readonly string[])[] = [
  ["o", "sea"],
  ["en", "realidad"],
];

/** Häufige Wörter mit Nominal-Endung, die keine Nominalisierung im Sinne von Behördenstil sind. */
const NOMINAL_EXCEPTIONS_ES: ReadonlySet<string> = new Set(
  [
    ["estación", "estaciones"],
    ["sección", "secciones"],
    ["canción", "canciones"],
    ["habitación", "habitaciones"],
    ["oración", "oraciones"],
    ["ciudad", "ciudades"],
    ["universidad", "universidades"],
    ["comunidad", "comunidades"],
    ["actividad", "actividades"],
    ["calidad", "calidades"],
    ["verdad", "verdades"],
    ["experiencia", "experiencias"],
    ["ciencia", "ciencias"],
    ["audiencia", "audiencias"],
    ["evidencia", "evidencias"],
    ["sociedad", "sociedades"],
    ["cantidad", "cantidades"],
    ["propiedad", "propiedades"],
    ["voluntad", "voluntades"],
    ["navidad", "navidades"],
    ["televisión", "televisiones"],
    ["religión", "religiones"],
    ["ocasión", "ocasiones"],
  ].flat()
);

const INFLESZ_LEVELS: Record<InfleszBand, LocalizedText> = {
  veryDifficult: { de: "sehr schwer (muy difícil)", en: "very difficult (muy difícil)" },
  somewhatDifficult: { de: "etwas schwer (algo difícil)", en: "somewhat difficult (algo difícil)" },
  normal: { de: "normal", en: "normal" },
  fairlyEasy: { de: "ziemlich leicht (bastante fácil)", en: "fairly easy (bastante fácil)" },
  veryEasy: { de: "sehr leicht (muy fácil)", en: "very easy (muy fácil)" },
};

/** Einordnung des Crawford-Wertes als ungefähres Schuljahr. */
function schoolYear(value: number): LocalizedText {
  const year = Math.round(value);
  return { de: `≈ Schuljahr ${year}`, en: `≈ school year ${year}` };
}

const FORMULAS: FormulaDefinition[] = [
  {
    id: "fleschSzigriszt",
    title: { de: "Flesch-Szigriszt", en: "Flesch-Szigriszt" },
    status: "verified",
    source:
      "Szigriszt Pazos, Francisco (1993): Sistemas predictivos de legibilidad del mensaje escrito: " +
      "fórmula de perspicuidad. Dissertation, Universidad Complutense de Madrid. " +
      "Skala: Barrio-Cantalejo, Inés M. u. a. (2008): Validación de la Escala INFLESZ. " +
      "Anales del Sistema Sanitario de Navarra 31 (2), 135–152.",
    easier: "higher",
    // Ampel (INFLESZ): grün ab 55, gelb 40 bis unter 55, rot unter 40
    traffic: { lower: 40, upper: 55 },
    clamp: { min: 0, max: 100 },
    compute: (s) => fleschSzigriszt(s.avgSentenceLength, s.avgSyllablesPerWord),
    level: (value) => INFLESZ_LEVELS[infleszBand(value)],
    describe: (s, r, f) => {
      const c = f.coefficient;
      return {
        formula: `${c(206.835)} − ${c(62.3)} × ASW − ASL`,
        substituted: `${c(206.835)} − ${c(62.3)} × ${f.number(s.avgSyllablesPerWord, 2)} − ${f.number(s.avgSentenceLength, 1)} = ${f.number(r.unclampedValue, 1)}`,
        note: r.unclampedValue !== r.value ? clampedNote(f.ui, f.number(r.value, 1)) : undefined,
      };
    },
  },
  {
    id: "crawford",
    title: { de: "Crawford", en: "Crawford" },
    status: "verified",
    source:
      "Crawford, Alan N. (1984): A Spanish Language Fry-Type Readability Procedure: Elementary Level. " +
      "Bilingual Education Paper Series 7 (8). Los Angeles: California State University.",
    easier: "lower",
    // keine Ampel: kalibriert an Grundschultexten
    traffic: null,
    clamp: null,
    compute: (s) => crawford(s.sentences, s.words, s.syllables),
    level: schoolYear,
    describe: (s, r, f) => {
      const c = f.coefficient;
      const n = (v: number) => f.number(v, 1);
      return {
        formula: `−${c(0.205)} × OF + ${c(0.049)} × SP − ${c(3.407)}`,
        substituted: `−${c(0.205)} × ${n((s.sentences * 100) / s.words)} + ${c(0.049)} × ${n((s.syllables * 100) / s.words)} − ${c(3.407)} = ${n(r.value)}`,
      };
    },
  },
  LIX_FORMULA,
];

export const es: LanguageProfile = {
  code: "es",
  name: { de: "Spanisch", en: "Spanish" },
  countSyllables: countSyllablesEs,

  text: {
    // Alle Abkürzungen stehen in abbreviationWords (ein Wort, kein Satzende, feste Silben).
    abbreviations: new Set(),
    // Nachgestellt (Aufzählungsende): beenden den Satz vor einem Großbuchstaben
    trailingAbbreviations: new Set(["etc."]),
    abbreviationWords: ABBREVIATION_WORDS_ES,
    apostrophe: "joins",
    // ¿ und ¡ stehen bei den öffnenden Zeichen: Nach ihnen muss ein Großbuchstabe folgen
    // („¿Quieres venir?“), wie nach einem öffnenden Anführungszeichen.
    sentenceStartChars: "",
    openingQuotes: "\"'«“‘¿¡",
    closingQuotes: "\"'»”’",
    ordinalDot: false,
  },

  formulas: FORMULAS,

  cards: [
    {
      kind: "formula",
      formula: "fleschSzigriszt",
      explanation: {
        de: "0–100, höher = leichter lesbar. Spanische Anpassung von Flesch, Einordnung nach der INFLESZ-Skala.",
        en: "0–100, higher = easier to read. Spanish adaptation of Flesch, rated on the INFLESZ scale.",
      },
    },
    {
      kind: "formula",
      formula: "crawford",
      explanation: {
        de: "Ungefähre Zahl der Schuljahre, die der Text voraussetzt. Kalibriert an Grundschultexten – bei schwierigen Texten nur grob deutbar, deshalb ohne Ampel.",
        en: "Approximate years of schooling the text requires. Calibrated on primary-school texts – only a rough guide for difficult texts, hence no traffic light.",
      },
    },
    LIX_CARD,
  ],

  formulaLegend: {
    de:
      "ASL = Ø Wörter pro Satz, ASW = Ø Silben pro Wort, OF = Sätze je 100 Wörter, " +
      "SP = Silben je 100 Wörter. Eingesetzte Werte sind gerundet.",
    en:
      "ASL = avg. words per sentence, ASW = avg. syllables per word, OF = sentences per 100 words, " +
      "SP = syllables per 100 words. Inserted values are rounded.",
  },

  style: {
    fillerWords: FILLER_WORDS_ES,
    fillerPhrases: FILLER_PHRASES_ES,
    nominalEndings: [
      "ción",
      "ciones",
      "sión",
      "siones",
      "miento",
      "mientos",
      "dad",
      "dades",
      "encia",
      "encias",
      "anza",
      "anzas",
    ],
    nominalExceptions: NOMINAL_EXCEPTIONS_ES,
    nominalMinLength: 7,
    nominalCapitalizedOnly: false,
    passiveLists: PASSIVE_LISTS_ES,
    hasPassiveHint: hasPassiveHintEs,
    explanations: {
      nominal: {
        de:
          "Wörter ab 7 Buchstaben auf -ción, -sión, -miento, -dad, -encia, -anza (auch im Plural), " +
          "ohne häufige Alltagswörter wie „ciudad“, „experiencia“. Viele davon machen Texte oft abstrakt – " +
          "manchmal ist ein Verb anschaulicher.",
        en:
          "Words of 7+ letters ending in -ción, -sión, -miento, -dad, -encia, -anza (also plural), " +
          "except common words such as “ciudad”, “experiencia”. Many of them often make a text abstract – " +
          "sometimes a verb is clearer.",
      },
      filler: {
        de:
          "Wörter wie „realmente“, „básicamente“, „o sea“ (Liste im spanischen Sprachprofil). " +
          "Oft verzichtbar, manchmal aber bewusst gesetzt.",
        en:
          "Words such as “realmente”, “básicamente”, “o sea” (list in the Spanish language profile). " +
          "Often dispensable, but sometimes used on purpose.",
      },
      passive: {
        de:
          "Sätze mit einer Form von „ser“ und direkt danach einem mutmaßlichen Partizip („fue aprobado“). " +
          "Passiv ist nicht falsch – es verschweigt nur oft, wer handelt.",
        en:
          "Sentences with a form of “ser” directly followed by a likely past participle (“fue aprobado”). " +
          "The passive is not wrong – it just often hides who acts.",
      },
    },
    // Spanisch nutzt das Passiv mit „se“ sehr häufig; die Heuristik erkennt es nicht (Werte eher zu niedrig).
    passiveNote: {
      de: "Passiv mit se wird nicht erkannt.",
      en: "Passive with se is not detected.",
    },
  },
};
